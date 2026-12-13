<?php

namespace App\Http\Controllers;

use App\Models\Tugas;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/** Hasil pemeriksaan milik petugas yang login (tabel pemeriksaan_drainase, drainase, dokumentasi). */
class HasilController extends Controller
{
    private const POLA = '/^Kondisi: (.*?) \| TMA: ([\d.]+) cm \| Sedimen: ([\d.]+) cm\n?(.*)$/s';

    private function milik(Request $r)
    {
        return Tugas::where('id_pengguna', $r->user()->id_pengguna);
    }

    private function baris(Tugas $t): array
    {
        $d = DB::table('drainase')->where('id_drainase', $t->id_drainase)->first();
        $ada = preg_match(self::POLA, (string) $t->hasil_pemeriksaan, $m);

        return [
            'id' => $t->id_pemeriksaan,
            'id_drainase' => $t->id_drainase,
            'tanggal' => substr((string) $t->tanggal_pemeriksaan, 0, 10),
            'titik' => $d->nama_saluran ?? '',
            'kondisi' => $ada ? $m[1] : ($d->kondisi_saluran ?? ''),
            'tma' => $ada ? (float) $m[2] : round(($d->tinggi_muka_air ?? 0) * 100),
            'sedimen' => $ada ? (float) $m[3] : 0,
            'catatan' => $ada ? $m[4] : $t->hasil_pemeriksaan,
            'foto' => DB::table('dokumentasi')->where('id_pemeriksaan', $t->id_pemeriksaan)->count(),
        ];
    }

    public function index(Request $r)
    {
        return response()->json($this->milik($r)->where('hasil_pemeriksaan', '!=', '')
            ->orderByDesc('tanggal_pemeriksaan')->orderByDesc('id_pemeriksaan')
            ->get()->map(fn ($t) => $this->baris($t))->values());
    }

    public function titik()
    {
        return response()->json(DB::table('drainase')->orderBy('nama_saluran')->get()->map(fn ($d) => [
            'id' => $d->id_drainase,
            'label' => $d->nama_saluran,
            'kecamatan' => $d->kode_drainase,
            'kondisi' => $d->kondisi_saluran,
            'tma' => round($d->tinggi_muka_air * 100),
        ]));
    }

    private function simpan(Request $r, ?Tugas $t)
    {
        $v = $r->validate([
            'id_drainase' => ['required', 'integer', Rule::exists('drainase', 'id_drainase')],
            'kondisi' => ['required', 'string', 'max:50'],
            'tma' => ['required', 'numeric', 'min:0', 'max:999999'],
            'sedimen' => ['required', 'numeric', 'min:0', 'max:999999'],
            'catatan' => ['nullable', 'string', 'max:2000'],
        ], ['required' => 'Kolom :attribute wajib diisi.']);

        $t = DB::transaction(function () use ($r, $v, $t) {
            // Hasil baru mengisi tugas terbuka di saluran yang sama, kalau ada.
            $t ??= $this->milik($r)->where('id_drainase', $v['id_drainase'])->where('hasil_pemeriksaan', '')
                ->whereIn('keterangan', ['Baru', 'Proses'])->orderBy('tanggal_pemeriksaan')->first();
            $baru = ! $t || $t->hasil_pemeriksaan === '';
            $t ??= new Tugas(['id_pengguna' => $r->user()->id_pengguna, 'tindakan' => 'Pemeriksaan lapangan']);

            $t->id_drainase = $v['id_drainase'];
            $t->hasil_pemeriksaan = "Kondisi: {$v['kondisi']} | TMA: {$v['tma']} cm | Sedimen: {$v['sedimen']} cm\n" . ($v['catatan'] ?? '');
            if ($baru) {
                $t->tanggal_pemeriksaan = now('Asia/Makassar')->toDateString();
                $t->keterangan = 'Selesai';
            }
            $t->save();

            // Kondisi saluran hanya diperbarui oleh pemeriksaan yang paling baru.
            $terbaru = Tugas::where('id_drainase', $t->id_drainase)->where('hasil_pemeriksaan', '!=', '')
                ->orderByDesc('tanggal_pemeriksaan')->orderByDesc('id_pemeriksaan')->value('id_pemeriksaan');
            if ($terbaru == $t->id_pemeriksaan) {
                DB::table('drainase')->where('id_drainase', $t->id_drainase)->update([
                    'kondisi_saluran' => $v['kondisi'],
                    'tinggi_muka_air' => $v['tma'] / 100, // kolom database memakai meter
                ]);
            }
            return $t;
        });

        return response()->json($this->baris($t));
    }

    public function store(Request $r)
    {
        return $this->simpan($r, null);
    }

    public function update(Request $r, int $id)
    {
        return $this->simpan($r, $this->milik($r)->findOrFail($id));
    }

    public function fotoDaftar(Request $r, int $id)
    {
        $this->milik($r)->findOrFail($id);
        return response()->json(DB::table('dokumentasi')->where('id_pemeriksaan', $id)
            ->get(['file_foto', 'jenis_dokumentasi', 'Keterangan']));
    }

    public function fotoUnggah(Request $r, int $id)
    {
        $this->milik($r)->findOrFail($id);
        $v = $r->validate([
            'foto' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'jenis' => ['required', 'string', 'max:50'],
            'keterangan' => ['nullable', 'string', 'max:1000'],
        ], [
            'required' => 'Kolom :attribute wajib diisi.',
            'foto.uploaded' => 'Foto gagal diunggah. Ukuran maksimal 2 MB.',
            'foto.max' => 'Ukuran foto maksimal 2 MB.',
            'foto.image' => 'File harus berupa gambar.',
            'foto.mimes' => 'Format foto harus JPG, PNG, atau WEBP.',
        ]);

        $nama = Str::uuid() . '.' . $v['foto']->extension();
        $v['foto']->move(public_path('uploads/drainase'), $nama);
        DB::table('dokumentasi')->insert([
            'id_pemeriksaan' => $id,
            'jenis_dokumentasi' => $v['jenis'],
            'file_foto' => 'uploads/drainase/' . $nama,
            'Keterangan' => $v['keterangan'] ?? null,
            'tanggal_upload' => now('Asia/Makassar'),
        ]);
        return response()->json(['ok' => true], 201);
    }
}
