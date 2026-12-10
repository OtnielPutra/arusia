<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GeokodeTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
    }

    public function test_mengembalikan_koordinat_dari_nominatim(): void
    {
        Http::fake(['nominatim.openstreetmap.org/*' => Http::response([
            ['lat' => '-0.4420', 'lon' => '117.1960', 'display_name' => 'Lempake, Samarinda Utara'],
        ])]);

        $this->getJson('/api/geokode?q=Lempake&kec=Samarinda Utara')
            ->assertOk()
            ->assertJsonPath('lat', -0.442)
            ->assertJsonPath('lon', 117.196);

        Http::assertSent(fn ($r) => str_contains($r->url(), 'bounded=1')
            && str_contains($r->header('User-Agent')[0] ?? '', 'ARUSIA'));
    }

    public function test_hasil_di_cache_sehingga_nominatim_dipanggil_sekali(): void
    {
        Http::fake(['nominatim.openstreetmap.org/*' => Http::response([
            ['lat' => '-0.5', 'lon' => '117.15', 'display_name' => 'Pasar Pagi'],
        ])]);

        $this->getJson('/api/geokode?q=Pasar Pagi')->assertOk();
        $this->getJson('/api/geokode?q=Pasar Pagi')->assertOk();

        Http::assertSentCount(1);
    }

    public function test_404_jika_tidak_ditemukan(): void
    {
        Http::fake(['nominatim.openstreetmap.org/*' => Http::response([])]);

        $this->getJson('/api/geokode?q=Tempat Tidak Ada')->assertNotFound();
    }

    public function test_404_jika_hasil_di_luar_samarinda(): void
    {
        Http::fake(['nominatim.openstreetmap.org/*' => Http::response([
            ['lat' => '-6.2', 'lon' => '106.8', 'display_name' => 'Jakarta'],
        ])]);

        $this->getJson('/api/geokode?q=Pasar Pagi')->assertNotFound();
    }

    public function test_q_wajib_diisi(): void
    {
        $this->getJson('/api/geokode')->assertStatus(422);
    }
}
