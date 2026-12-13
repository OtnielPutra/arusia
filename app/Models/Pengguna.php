<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;

/**
 * Model untuk tabel `pengguna` pada database arusia.
 */
class Pengguna extends Authenticatable
{
    protected $table = 'pengguna';
    protected $primaryKey = 'id_pengguna';
    public $timestamps = false;

    protected $fillable = [
        'Nama_lengkap', 'username', 'email', 'password',
        'no_hp', 'role', 'status_akun', 'tanggal_dibuat',
    ];

    protected $hidden = ['password'];

    // Tabel `pengguna` tidak punya kolom remember_token.
    public function getRememberToken() { return null; }
    public function setRememberToken($value) {}
    public function getRememberTokenName() { return ''; }

    public function aktif(): bool
    {
        return mb_strtolower(trim((string) $this->status_akun)) === 'aktif';
    }

    /**
     * Deteksi otomatis dashboard dari kolom `role` (lihat config/arusia.php).
     * Mengembalikan 'admin', 'petugas', atau null jika role tidak dikenal.
     */
    public function dashboardRole(): ?string
    {
        $peta = config('arusia.roles', []);
        return $peta[mb_strtolower(trim((string) $this->role))] ?? null;
    }
}
