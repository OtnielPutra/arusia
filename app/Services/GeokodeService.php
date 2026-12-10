<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Cari koordinat nama tempat di Samarinda lewat Nominatim (OpenStreetMap).
 * Sesuai kebijakan Nominatim: hasil di-cache, User-Agent jelas, maks 1 permintaan/detik.
 */
class GeokodeService
{
    private const JEDA_DETIK = 1.1;

    /** @return array{lat: float, lon: float, nama: string}|null */
    public function cari(string $nama, ?string $kecamatan = null): ?array
    {
        $kunci = 'geokode2:' . md5(mb_strtolower($nama . '|' . $kecamatan));

        if (Cache::has($kunci)) {
            return Cache::get($kunci) ?: null; // false = pernah dicari dan tidak ada
        }

        // dari yang paling spesifik ke yang lebih longgar; ambil hasil pertama di dalam Samarinda
        $percobaan = array_values(array_unique(array_filter([
            $kecamatan ? "$nama, $kecamatan, Samarinda, Kalimantan Timur" : null,
            "Kelurahan $nama, Samarinda, Kalimantan Timur",
            "$nama, Samarinda, Kalimantan Timur",
        ])));

        $hasil = null;
        try {
            foreach ($percobaan as $q) {
                $hasil = $this->tanyaNominatim($q);
                if ($hasil) {
                    break;
                }
            }
        } catch (Throwable $e) {
            Log::warning('[geokode] Nominatim gagal: ' . $e->getMessage());

            return null; // jangan di-cache: mungkin hanya gangguan sesaat
        }

        Cache::put($kunci, $hasil ?: false, $hasil ? config('arusia.osm.ttl') : 86400);

        return $hasil;
    }

    private function tanyaNominatim(string $q): ?array
    {
        $cfg = config('arusia.osm');
        [$kiri, $atas, $kanan, $bawah] = $cfg['viewbox'];

        // jaga jeda >= 1 detik antar-permintaan ke Nominatim (semua pengguna berbagi jeda ini)
        $lock = Cache::lock('geokode:nominatim', 10);
        $lock->block(10);
        try {
            $terakhir = (float) Cache::get('geokode:terakhir', 0);
            $tunggu = self::JEDA_DETIK - (microtime(true) - $terakhir);
            if ($tunggu > 0) {
                usleep((int) ($tunggu * 1_000_000));
            }

            $res = Http::timeout(10)
                ->withHeaders(['User-Agent' => 'ARUSIA/1.0 (' . $cfg['kontak'] . ')'])
                ->acceptJson()
                ->get($cfg['nominatim'], [
                    'q' => $q,
                    'format' => 'jsonv2',
                    'limit' => 5,
                    'countrycodes' => 'id',
                    'viewbox' => "$kiri,$atas,$kanan,$bawah",
                    'bounded' => 1,
                ]);
            Cache::put('geokode:terakhir', microtime(true), 60);
            $res->throw();
        } finally {
            $lock->release();
        }

        foreach ((array) $res->json() as $t) {
            $lat = (float) ($t['lat'] ?? 0);
            $lon = (float) ($t['lon'] ?? 0);
            // pastikan benar-benar di dalam kotak Samarinda
            if ($lon >= $kiri && $lon <= $kanan && $lat <= $atas && $lat >= $bawah) {
                return ['lat' => $lat, 'lon' => $lon, 'nama' => (string) ($t['display_name'] ?? $q)];
            }
        }

        return null;
    }
}
