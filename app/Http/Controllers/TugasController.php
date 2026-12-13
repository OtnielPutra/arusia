<?php

namespace App\Http\Controllers;

use App\Models\Pengguna;
use App\Models\Tugas;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class TugasController extends Controller
{
    private const STATUS = ['Baru', 'Proses', 'Selesai'];

    private function baris(Tugas $t, $saluran = null): array
    {
        $saluran ??= DB::table('drainase')->pluck('nama_saluran', 'id_drainase');
        return [
            'id' => $t->id_pemeriksaan,
            'id_pengguna' => $t->id_pengguna,
            'id_drainase' => $t->id_drainase,
            'petugas' => $t->petugas?->Nama_lengkap,
            'titik' => $saluran[$t->id_drainase] ?? '',
            'tugas' => $t->tindakan,
            'tenggat' => substr((string) $t->tanggal_pemeriksaan, 0, 10),
            // Catatan pemeriksaan lama (bukan status) dianggap sudah selesai.
            'status' => in_array($t->keterangan, self::STATUS, true) ? $t->keterangan : 'Selesai',
        ];
    }

    public function titik()
    {
        return response()->json(DB::table('drainase')->orderBy('nama_saluran')
            ->get(['id_drainase as id', 'nama_saluran as label', 'kode_drainase as kecamatan']));
    }

    private function daftar($query)
    {
        return response()->json($query->with('petugas')->orderByDesc('id_pemeriksaan')->get()->map(fn ($t) => $this->baris($t))->values());
    }

    public function index()
    {
        return $this->daftar(Tugas::query());
    }

    /** Hanya tugas milik petugas yang sedang login. */
    public function saya(Request $request)
    {
        return $this->daftar(Tugas::where('id_pengguna', $request->user()->id_pengguna));
    }

    private function validasi(Request $request, ?Tugas $lama = null): array
    {
        $v = $request->validate([
            'id_pengguna' => ['required', 'integer'],
            'id_drainase' => ['required', 'integer', Rule::exists('drainase', 'id_drainase')],
            'tugas' => ['required', 'string', 'max:500'],
            'tenggat' => ['required', 'date'],
            'status' => ['required', Rule::in(self::STATUS)],
        ], ['required' => 'Kolom :attribute wajib diisi.']);

        // Petugas lama boleh dipertahankan; petugas baru harus aktif.
        if (! $lama || (int) $v['id_pengguna'] !== (int) $lama->id_pengguna) {
            $p = Pengguna::find($v['id_pengguna']);
            abort_unless($p && $p->aktif() && $p->dashboardRole() === 'petugas', 422, 'Pilih petugas yang aktif.');
        }

        // Catatan lama tidak ditimpa selama statusnya tetap Selesai.
        $catatanLama = $lama && $v['status'] === 'Selesai' && ! in_array($lama->keterangan, self::STATUS, true);

        return [
            'id_pengguna' => $v['id_pengguna'],
            'id_drainase' => $v['id_drainase'],
            'tindakan' => $v['tugas'],
            'tanggal_pemeriksaan' => $v['tenggat'],
            'keterangan' => $catatanLama ? $lama->keterangan : $v['status'],
        ];
    }

    public function store(Request $request)
    {
        $t = Tugas::create($this->validasi($request) + ['hasil_pemeriksaan' => '']);
        return response()->json($this->baris($t), 201);
    }

    public function update(Request $request, int $id)
    {
        $t = Tugas::findOrFail($id);
        $t->update($this->validasi($request, $t));
        return response()->json($this->baris($t->fresh()));
    }

    public function destroy(int $id)
    {
        $t = Tugas::findOrFail($id);
        if (trim((string) $t->hasil_pemeriksaan) !== '') {
            return response()->json(['message' => 'Data ini sudah berisi hasil pemeriksaan, jadi tidak bisa dihapus.'], 409);
        }
        $t->delete();
        return response()->json(['ok' => true]);
    }
}
