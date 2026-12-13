<?php

namespace App\Http\Controllers;

use App\Models\LokasiPantau;
use App\Models\Peringatan;
use App\Services\KelurahanSamarinda;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

/** CRUD Peringatan Dini -> tabel `peringatan_banjir`. Hanya untuk Admin. */
class PeringatanController extends Controller
{
    private const LEVEL = ['Siaga 1', 'Siaga 2', 'Siaga', 'Waspada', 'Aman'];
    private const STATUS = ['Aktif', 'Selesai'];
    private const SEP = ' · ';

    private const PESAN = [
        'required' => 'Kolom :attribute wajib diisi.',
        'in' => 'Pilihan :attribute tidak valid.',
        'numeric' => 'Kolom :attribute harus berupa angka.',
        'tinggi.min' => 'Tinggi air tidak boleh negatif.',
        'tinggi.max' => 'Tinggi air maksimal 9999,99 meter.',
        'waktu.date' => 'Format waktu terbit tidak valid.',
        'judul.max' => 'Judul maksimal 150 karakter.',
        'lokasi.required' => 'Lokasi terdampak wajib dipilih dari daftar kelurahan.',
    ];

    /** Kelurahan resmi tampil sebagai namanya saja; baris lama (LOK-xxx) tetap "kode · nama". */
    private function label(?LokasiPantau $l): string
    {
        if (! $l) {
            return '';
        }
        return KelurahanSamarinda::cari((string) $l->nama_lokasi) ? $l->nama_lokasi : $l->kode_lokasi . self::SEP . $l->nama_lokasi;
    }

    private function baris(Peringatan $p): array
    {
        $t = Carbon::parse($p->waktu_peringatan);
        return [
            'id' => $p->id_peringatan,
            'judul' => $p->judul_peringatan,
            'isi' => $p->isi_peringatan,
            'level' => $p->level_peringatan,
            'lokasi' => $this->label($p->lokasi),
            'area' => $p->lokasi->nama_lokasi ?? '-',
            'tinggi' => (float) $p->tinggi_air,
            'waktu' => $t->format('Y-m-d\TH:i'),
            'terbit' => $t->locale('id')->translatedFormat('d M Y') . ' · ' . $t->format('H.i'),
            'status' => $p->status_peringatan,
        ];
    }

    /** Publik (tanpa login): peringatan aktif untuk beranda. Level 'Aman' tidak ditampilkan. */
    public function publik()
    {
        $urut = ['Siaga 1' => 1, 'Siaga 2' => 2, 'Siaga' => 2, 'Waspada' => 3];
        try {
            $daftar = Peringatan::with('lokasi')
                ->where('status_peringatan', 'Aktif')
                ->whereIn('level_peringatan', array_keys($urut))
                ->orderByDesc('waktu_peringatan')
                ->limit(20)->get()
                ->sortBy(fn ($p) => $urut[$p->level_peringatan])->values()->take(5);
        } catch (QueryException $e) {
            Log::error('Peringatan publik gagal dimuat', ['error' => $e->getMessage()]);
            return response()->json(['message' => 'Peringatan belum dapat dimuat.'], 500);
        }

        return response()->json($daftar->map(function ($p) {
            $t = Carbon::parse($p->waktu_peringatan);
            return [
                'level' => strtoupper($p->level_peringatan),
                'judul' => $p->judul_peringatan,
                'isi' => $p->isi_peringatan,
                'area' => $p->lokasi->nama_lokasi ?? '',
                'tinggi_cm' => (int) round((float) $p->tinggi_air * 100),
                'terbit' => 'Terbit ' . $t->locale('id')->translatedFormat('d M Y') . ' · ' . $t->format('H.i') . ' WITA',
            ];
        })->values())->header('Cache-Control', 'no-store');
    }

    /** Daftar kelurahan Samarinda untuk pilihan "Lokasi terdampak". */
    public function lokasi()
    {
        return response()->json(array_map(fn ($k) => [
            'label' => $k['kelurahan'],
            'kecamatan' => $k['kecamatan'],
            'kelurahan' => $k['kelurahan'],
        ], KelurahanSamarinda::semua()));
    }

    /** Ubah teks pilihan menjadi baris lokasi_pantau (dibuat otomatis untuk kelurahan yang belum ada). */
    private function cariLokasi(string $teks): LokasiPantau
    {
        $kel = KelurahanSamarinda::cari($teks);
        try {
            if ($kel) {
                $l = LokasiPantau::where('nama_lokasi', $kel['kelurahan'])->first();
                if (! $l) {
                    $l = new LokasiPantau();
                    $l->kode_lokasi = $kel['kode'];
                    $l->nama_lokasi = $kel['kelurahan'];
                    $l->kecamatan = $kel['kecamatan'];
                    $l->kelurahan = $kel['kelurahan'];
                    // Kolom wajib lain di tabel lokasi_pantau (tanpa nilai bawaan).
                    $l->alamat = 'Kelurahan ' . $kel['kelurahan'] . ', Kecamatan ' . $kel['kecamatan'] . ', Samarinda';
                    $l->latitude = $kel['lat'];
                    $l->longtitude = $kel['lng'];   // ejaan kolom di database memang "longtitude"
                    $l->kategori_zona = $kel['zona'];
                    $l->status_lokasi = 'Aktif';
                    $l->save();
                }
                return $l;
            }
            // Data lama (format "LOK-001 · Nama") tetap bisa dipertahankan saat peringatan lama diubah.
            $l = LokasiPantau::where('kode_lokasi', trim(explode(self::SEP, $teks)[0]))->first();
        } catch (QueryException $e) {
            Log::error('Peringatan: lokasi gagal diproses', ['error' => $e->getMessage()]);
            abort(response()->json(['message' => 'Lokasi terdampak tidak dapat diproses karena masalah database. Coba lagi nanti.'], 500));
        }
        if (! $l) {
            abort(response()->json(['message' => 'Lokasi terdampak tidak valid. Pilih salah satu kelurahan dari daftar.'], 422));
        }
        return $l;
    }

    public function index()
    {
        return response()->json(
            Peringatan::with('lokasi')->orderByDesc('waktu_peringatan')->get()->map(fn ($p) => $this->baris($p))->values()
        );
    }

    private function validasi(Request $request): array
    {
        $v = $request->validate([
            'judul' => ['required', 'string', 'max:150'],
            'isi' => ['required', 'string', 'max:2000'],
            'level' => ['required', Rule::in(self::LEVEL)],
            'lokasi' => ['required', 'string', 'max:150'],
            'tinggi' => ['required', 'numeric', 'min:0', 'max:9999.99'],
            'waktu' => ['required', 'date'],
            'status' => ['required', Rule::in(self::STATUS)],
        ], self::PESAN);

        $v['id_lokasi'] = $this->cariLokasi($v['lokasi'])->id_lokasi;
        return $v;
    }

    private function isi(Peringatan $p, array $v): void
    {
        $p->id_lokasi = $v['id_lokasi'];
        $p->judul_peringatan = $v['judul'];
        $p->isi_peringatan = $v['isi'];
        $p->level_peringatan = $v['level'];
        $p->tinggi_air = round((float) $v['tinggi'], 2);
        $p->waktu_peringatan = Carbon::parse($v['waktu'])->format('Y-m-d H:i:s');
        $p->status_peringatan = $v['status'];
    }

    private function gagal(QueryException $e, string $aksi)
    {
        Log::error("Peringatan: gagal {$aksi}", ['error' => $e->getMessage()]);
        return response()->json(['message' => "Gagal {$aksi} peringatan karena masalah database. Coba lagi nanti."], 500);
    }

    public function store(Request $request)
    {
        $v = $this->validasi($request);
        $p = new Peringatan();
        $this->isi($p, $v);
        $p->id_pengguna = $request->user()->id_pengguna;
        try {
            $p->save();
        } catch (QueryException $e) {
            return $this->gagal($e, 'menyimpan');
        }
        return response()->json($this->baris($p->load('lokasi')), 201);
    }

    public function update(Request $request, int $id)
    {
        $p = Peringatan::find($id);
        if (! $p) {
            return response()->json(['message' => 'Peringatan tidak ditemukan. Mungkin sudah dihapus.'], 404);
        }
        $this->isi($p, $this->validasi($request));
        try {
            $p->save();
        } catch (QueryException $e) {
            return $this->gagal($e, 'mengubah');
        }
        return response()->json($this->baris($p->load('lokasi')));
    }

    public function destroy(int $id)
    {
        $p = Peringatan::find($id);
        if (! $p) {
            return response()->json(['message' => 'Peringatan tidak ditemukan. Mungkin sudah dihapus.'], 404);
        }
        try {
            $p->delete();
        } catch (QueryException $e) {
            return $this->gagal($e, 'menghapus');
        }
        return response()->json(['ok' => true]);
    }
}
