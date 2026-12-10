<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class CuacaService
{
    private const KEY = 'cuaca:samarinda';
    private const KEY_LAMA = 'cuaca:samarinda:lama';

    /** Kode cuaca WMO -> teks Indonesia */
    private const KONDISI = [
        0 => 'Cerah', 1 => 'Cerah Berawan', 2 => 'Berawan Sebagian', 3 => 'Berawan',
        45 => 'Berkabut', 48 => 'Berkabut',
        51 => 'Gerimis Ringan', 53 => 'Gerimis', 55 => 'Gerimis Lebat', 56 => 'Gerimis Dingin', 57 => 'Gerimis Dingin',
        61 => 'Hujan Ringan', 63 => 'Hujan Sedang', 65 => 'Hujan Lebat', 66 => 'Hujan Dingin', 67 => 'Hujan Dingin',
        71 => 'Salju Ringan', 73 => 'Salju', 75 => 'Salju Lebat', 77 => 'Butiran Salju',
        80 => 'Hujan Lokal Ringan', 81 => 'Hujan Lokal', 82 => 'Hujan Sangat Lebat',
        85 => 'Hujan Salju', 86 => 'Hujan Salju Lebat',
        95 => 'Badai Petir', 96 => 'Badai Petir & Hujan Es', 99 => 'Badai Petir & Hujan Es',
    ];

    /**
     * Cuaca terkini Samarinda + prakiraan 6 jam.
     * Dari cache jika masih segar; jika Open-Meteo gangguan, pakai data lama (ditandai "basi").
     *
     * @throws Throwable bila belum ada data sama sekali
     */
    public function ambil(): array
    {
        $segar = Cache::get(self::KEY);
        if ($segar) {
            return $segar;
        }

        try {
            $data = $this->olah($this->ambilDariOpenMeteo());
            Cache::put(self::KEY, $data, now()->addSeconds(config('arusia.cuaca.ttl')));
            Cache::put(self::KEY_LAMA, $data, now()->addDay());

            return $data;
        } catch (Throwable $e) {
            Log::warning('[cuaca] gagal mengambil data: ' . $e->getMessage());
            $lama = Cache::get(self::KEY_LAMA);
            if ($lama) {
                return $lama + ['basi' => true];
            }
            throw $e;
        }
    }

    private function ambilDariOpenMeteo(): array
    {
        $cfg = config('arusia.cuaca');

        return Http::timeout(8)
            ->acceptJson()
            ->get($cfg['url'], [
                'latitude' => $cfg['lat'],
                'longitude' => $cfg['lon'],
                'current' => 'temperature_2m,relative_humidity_2m,precipitation,weather_code',
                'hourly' => 'temperature_2m,precipitation,precipitation_probability',
                'timezone' => $cfg['timezone'],
                'past_days' => 1,
                'forecast_days' => 2,
            ])
            ->throw()
            ->json();
    }

    private function olah(array $raw): array
    {
        $c = $raw['current'] ?? null;
        $h = $raw['hourly'] ?? null;
        if (!$c || !$h || !isset($h['time'])) {
            throw new RuntimeException('Format data cuaca tidak dikenali');
        }

        // posisi jam sekarang pada data per-jam (waktu sudah WITA)
        $i = array_search(substr($c['time'], 0, 13) . ':00', $h['time'], true);
        if ($i === false) {
            throw new RuntimeException('Jam sekarang tidak ada di data per-jam');
        }

        $dari = max(0, $i - 23);
        $hujan24 = array_sum(array_map('floatval', array_slice($h['precipitation'], $dari, $i - $dari + 1)));

        $prakiraan = [];
        for ($k = $i + 1; $k <= $i + 6 && $k < count($h['time']); $k++) {
            $prakiraan[] = [
                'jam' => str_replace(':', '.', substr($h['time'][$k], 11, 5)),
                'suhu' => (int) round($h['temperature_2m'][$k]),
                'peluangHujan' => (int) round($h['precipitation_probability'][$k] ?? 0),
            ];
        }

        return [
            'lokasi' => 'Samarinda',
            'zona' => 'WITA',
            'diperbarui' => str_replace(':', '.', substr($c['time'], 11, 5)),
            'suhu' => (int) round($c['temperature_2m']),
            'kelembapan' => (int) round($c['relative_humidity_2m']),
            'hujan24Jam' => round($hujan24, 1),
            'hujanSaatIni' => $c['precipitation'],
            'kodeCuaca' => $c['weather_code'],
            'kondisi' => self::KONDISI[$c['weather_code']] ?? 'Tidak diketahui',
            'prakiraan' => $prakiraan,
            'sumber' => 'Open-Meteo',
        ];
    }
}
