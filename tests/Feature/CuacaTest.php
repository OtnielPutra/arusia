<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class CuacaTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
    }

    /** Data tiruan berformat Open-Meteo: 8-10 Des 2026, sekarang 9 Des 15.30 WITA */
    private function dataTiruan(): array
    {
        $waktu = $suhu = $hujan = $peluang = [];
        foreach ([8, 9, 10] as $tgl) {
            for ($jam = 0; $jam < 24; $jam++) {
                $waktu[] = sprintf('2026-12-%02dT%02d:00', $tgl, $jam);
                $suhu[] = 26.4;
                $hujan[] = $jam % 3 === 0 ? 1.2 : 0.3;
                $peluang[] = min(95, 40 + $jam * 2);
            }
        }

        return [
            'current' => [
                'time' => '2026-12-09T15:30',
                'temperature_2m' => 27.6,
                'relative_humidity_2m' => 91,
                'precipitation' => 2.4,
                'weather_code' => 65,
            ],
            'hourly' => [
                'time' => $waktu,
                'temperature_2m' => $suhu,
                'precipitation' => $hujan,
                'precipitation_probability' => $peluang,
            ],
        ];
    }

    public function test_mengembalikan_cuaca_samarinda(): void
    {
        Http::fake(['api.open-meteo.com/*' => Http::response($this->dataTiruan())]);

        $this->getJson('/api/cuaca')
            ->assertOk()
            ->assertJsonPath('lokasi', 'Samarinda')
            ->assertJsonPath('suhu', 28)
            ->assertJsonPath('kelembapan', 91)
            ->assertJsonPath('hujan24Jam', 14.4)
            ->assertJsonPath('kondisi', 'Hujan Lebat')
            ->assertJsonPath('diperbarui', '15.30')
            ->assertJsonPath('prakiraan.0.jam', '16.00')
            ->assertJsonCount(6, 'prakiraan');
    }

    public function test_hasil_disimpan_di_cache(): void
    {
        Http::fake(['api.open-meteo.com/*' => Http::response($this->dataTiruan())]);

        $this->getJson('/api/cuaca')->assertOk();
        $this->getJson('/api/cuaca')->assertOk();

        Http::assertSentCount(1);
    }

    public function test_502_jika_sumber_mati_dan_belum_ada_data(): void
    {
        Http::fake(['api.open-meteo.com/*' => Http::response([], 500)]);

        $this->getJson('/api/cuaca')->assertStatus(502);
    }

    public function test_pakai_data_lama_jika_sumber_mati(): void
    {
        Http::fake([
            'api.open-meteo.com/*' => Http::sequence()
                ->push($this->dataTiruan())
                ->pushStatus(500),
        ]);

        $this->getJson('/api/cuaca')->assertOk();

        Cache::forget('cuaca:samarinda'); // paksa data dianggap kedaluwarsa

        $this->getJson('/api/cuaca')
            ->assertOk()
            ->assertJsonPath('basi', true)
            ->assertJsonPath('kondisi', 'Hujan Lebat');
    }
}
