<?php

namespace App\Http\Controllers;

use App\Models\Pengguna;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/** Kelola akun (tabel `pengguna`). Hanya untuk Admin. */
class AkunController extends Controller
{
    private const ROLE = ['Petugas Lapangan', 'Admin'];
    private const STATUS = ['Aktif', 'Nonaktif'];

    private function baris(Pengguna $p): array
    {
        return [
            'id' => $p->id_pengguna,
            'nama' => $p->Nama_lengkap,
            'email' => $p->email,
            'role' => $p->role,
            'status' => $p->status_akun,
        ];
    }

    public function index()
    {
        return response()->json(Pengguna::orderBy('id_pengguna')->get()->map(fn ($p) => $this->baris($p))->values());
    }

    private function aturan(?int $id, bool $baru): array
    {
        return [
            'nama' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:120', Rule::unique('pengguna', 'email')->ignore($id, 'id_pengguna')],
            'role' => ['required', Rule::in(self::ROLE)],
            'status' => ['required', Rule::in(self::STATUS)],
            'sandi' => [$baru ? 'required' : 'nullable', 'string', 'min:8', 'max:100'],
        ];
    }

    private const PESAN = [
        'required' => 'Kolom :attribute wajib diisi.',
        'email.email' => 'Format email tidak valid.',
        'email.unique' => 'Email sudah dipakai akun lain.',
        'sandi.min' => 'Kata sandi minimal 8 karakter.',
        'in' => 'Pilihan :attribute tidak valid.',
    ];

    private function usernameUnik(string $email): string
    {
        $dasar = Str::limit(Str::slug(Str::before($email, '@'), '_') ?: 'user', 50, '');
        $nama = $dasar;
        for ($i = 2; Pengguna::where('username', $nama)->exists(); $i++) {
            $nama = $dasar . '_' . $i;
        }
        return $nama;
    }

    public function store(Request $request)
    {
        $v = $request->validate($this->aturan(null, true), self::PESAN);

        $p = Pengguna::create([
            'Nama_lengkap' => $v['nama'],
            'username' => $this->usernameUnik($v['email']),
            'email' => $v['email'],
            'password' => Hash::make($v['sandi']),
            'role' => $v['role'],
            'status_akun' => $v['status'],
            'tanggal_dibuat' => now(),
        ]);
        return response()->json($this->baris($p), 201);
    }

    public function update(Request $request, int $id)
    {
        $p = Pengguna::findOrFail($id);
        $v = $request->validate($this->aturan($id, false), self::PESAN);

        if ($p->id_pengguna === $request->user()->id_pengguna
            && ($v['status'] !== 'Aktif' || $v['role'] !== $p->role)) {
            return response()->json(['message' => 'Anda tidak bisa menonaktifkan atau mengubah role akun Anda sendiri.'], 422);
        }

        $p->Nama_lengkap = $v['nama'];
        $p->email = $v['email'];
        $p->role = $v['role'];
        $p->status_akun = $v['status'];
        if (! empty($v['sandi'])) {
            $p->password = Hash::make($v['sandi']);
        }
        $p->save();
        return response()->json($this->baris($p));
    }

    public function destroy(Request $request, int $id)
    {
        $p = Pengguna::findOrFail($id);
        if ($p->id_pengguna === $request->user()->id_pengguna) {
            return response()->json(['message' => 'Anda tidak bisa menghapus akun Anda sendiri.'], 422);
        }
        try {
            $p->delete();
        } catch (QueryException $e) {
            Log::warning('Hapus akun gagal', ['id' => $id, 'error' => $e->getMessage()]);
            return response()->json(['message' => 'Akun ini sudah punya riwayat pemeriksaan/peringatan, jadi tidak bisa dihapus. Nonaktifkan saja.'], 409);
        }
        return response()->json(['ok' => true]);
    }
}
