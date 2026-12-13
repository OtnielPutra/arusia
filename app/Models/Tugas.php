<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Tugas extends Model
{
    // Tugas = baris pemeriksaan yang dijadwalkan untuk seorang petugas.
    protected $table = 'pemeriksaan_drainase';
    protected $primaryKey = 'id_pemeriksaan';
    public $timestamps = false;
    protected $fillable = ['id_pengguna', 'id_drainase', 'tanggal_pemeriksaan', 'hasil_pemeriksaan', 'tindakan', 'keterangan'];

    public function petugas()
    {
        return $this->belongsTo(Pengguna::class, 'id_pengguna', 'id_pengguna');
    }
}
