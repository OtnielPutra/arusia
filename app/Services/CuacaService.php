<?php

namespace App\Services;

use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

/** Cuaca Samarinda dari API Prakiraan Cuaca Terbuka BMKG (per 3 jam, 3 hari). */
class CuacaService
{
    private const KEY = 'cuaca:bmkg';
    private const KEY_LAMA = 'cuaca:bmkg:lama';
    private const KEY_GAGAL = 'cuaca:bmkg:gagal';

    /**
     * Cuaca terkini + prakiraan beberapa slot berikutnya.
     * Dari cache jika masih segar; jika BMKG gangguan, pakai data lama (ditandai "basi").
     *
     * @throws Throwable bila belum ada data sama sekali
     */
    public function ambil(): array
    {
        $segar = Cache::get(self::KEY);
        if ($segar) {
            return $segar;
        }

        $cfg = config('arusia.cuaca');

        // Baru saja gagal: jangan menunggu BMKG lagi (server lokal satu proses akan ikut tersendat).
        if (! Cache::has(self::KEY_GAGAL)) {
            try {
                $data = $this->olah($this->ambilDariBmkg($cfg), $cfg);
                Cache::put(self::KEY, $data, now()->addSeconds($cfg['ttl']));
                Cache::put(self::KEY_LAMA, $data, now()->addDays(2));

                return $data;
            } catch (Throwable $e) {
                Log::warning('[cuaca] BMKG gagal: ' . $e->getMessage());
                Cache::put(self::KEY_GAGAL, mb_substr($e->getMessage(), 0, 300), now()->addSeconds($cfg['jeda_gagal']));
            }
        }

        $lama = Cache::get(self::KEY_LAMA);
        if ($lama) {
            return $lama + ['basi' => true];
        }
        throw new RuntimeException('Data cuaca BMKG belum tersedia. ' . Cache::get(self::KEY_GAGAL));
    }

    private function ambilDariBmkg(array $cfg): array
    {
        return Http::connectTimeout($cfg['connect_timeout'])
            ->timeout($cfg['timeout'])
            ->acceptJson()
            ->withHeaders(['User-Agent' => 'ARUSIA/1.0 (+prakiraan banjir Samarinda)'])
            ->withOptions(['verify' => $cfg['verify_ssl']])
            ->get($cfg['url'], ['adm4' => $cfg['adm4']])
            ->throw()
            ->json() ?? [];
    }

    /** Ubah respons BMKG menjadi bentuk yang dipakai beranda. */
    private function olah(array $raw, array $cfg): array
    {
        $hari = $raw['data'][0]['cuaca'] ?? null;
        if (! is_array($hari)) {
            throw new RuntimeException('Format data BMKG tidak dikenali.');
        }

        // Ratakan: [[slot,...],[slot,...]] -> [slot,...] urut waktu lokal.
        $slot = [];
        foreach ($hari as $harian) {
            foreach ((array) $harian as $s) {
                if (isset($s['local_datetime'], $s['t'])) {
                    $slot[] = $s;
                }
            }
        }
        usort($slot, fn ($a, $b) => strcmp($a['local_datetime'], $b['local_datetime']));
        if (! $slot) {
            throw new RuntimeException('BMKG tidak mengirim data prakiraan.');
        }

        // Slot saat ini = slot terakhir yang waktunya sudah lewat (waktu lokal = WITA).
        $sekarang = Carbon::now($cfg['timezone'])->format('Y-m-d H:i:s');
        $i = 0;
        foreach ($slot as $k => $s) {
            if ($s['local_datetime'] <= $sekarang) {
                $i = $k;
            }
        }
        $kini = $slot[$i];

        // Prakiraan hujan 24 jam = jumlah curah hujan (mm) 8 slot per-3-jam mulai slot ini.
        $hujan24 = 0.0;
        foreach (array_slice($slot, $i, 8) as $s) {
            $hujan24 += (float) ($s['tp'] ?? 0);
        }

        $prakiraan = [];
        foreach (array_slice($slot, $i + 1, 6) as $s) {
            $prakiraan[] = [
                'jam' => str_replace(':', '.', substr($s['local_datetime'], 11, 5)),
                'suhu' => (int) round((float) $s['t']),
                'kondisi' => (string) ($s['weather_desc'] ?? '-'),
                'hujan' => round((float) ($s['tp'] ?? 0), 1),
            ];
        }

        $lok = $raw['lokasi'] ?? [];
        $bmkg = $kini['analysis_date'] ?? null;

        return [
            'lokasi' => $cfg['lokasi'] . (! empty($lok['desa']) ? ' (Kel. ' . $lok['desa'] . ')' : ''),
            'zona' => 'WITA',
            'diperbarui' => str_replace(':', '.', substr($kini['local_datetime'], 11, 5)),
            'analisisBmkg' => $bmkg ? Carbon::parse($bmkg, 'UTC')->setTimezone($cfg['timezone'])->locale('id')->translatedFormat('d M Y H.i') : null,
            'suhu' => (int) round((float) $kini['t']),
            'kelembapan' => isset($kini['hu']) ? (int) round((float) $kini['hu']) : null,
            'hujan24Jam' => round($hujan24, 1),
            'kondisi' => (string) ($kini['weather_desc'] ?? 'Tidak diketahui'),
            'prakiraan' => $prakiraan,
            'sumber' => 'BMKG (Badan Meteorologi, Klimatologi, dan Geofisika)',
        ];
    }
}
