<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Tabel `lokasi_pantau` (titik/area yang dipantau). */
class LokasiPantau extends Model
{
    protected $table = 'lokasi_pantau';
    protected $primaryKey = 'id_lokasi';
    public $timestamps = false;
}
