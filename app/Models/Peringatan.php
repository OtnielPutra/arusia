<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Tabel `peringatan_banjir` (menu Peringatan Dini). */
class Peringatan extends Model
{
    protected $table = 'peringatan_banjir';
    protected $primaryKey = 'id_peringatan';
    public $timestamps = false;

    protected $fillable = [
        'id_lokasi', 'id_pengukuran', 'id_pengguna', 'judul_peringatan',
        'isi_peringatan', 'level_peringatan', 'tinggi_air', 'waktu_peringatan', 'status_peringatan',
    ];

    public function lokasi()
    {
        return $this->belongsTo(LokasiPantau::class, 'id_lokasi', 'id_lokasi');
    }
}
