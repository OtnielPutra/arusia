<?php

namespace App\Services;

/** Daftar resmi 10 kecamatan dan 59 kelurahan di Kota Samarinda (sumber pilihan "Lokasi terdampak"). */
class KelurahanSamarinda
{
    public const DAFTAR = [
        'Loa Janan Ilir' => ['Harapan Baru', 'Rapak Dalam', 'Sengkotek', 'Simpang Tiga', 'Tani Aman'],
        'Palaran' => ['Bantuas', 'Bukuan', 'Handil Bakti', 'Rawa Makmur', 'Simpang Pasir'],
        'Samarinda Ilir' => ['Pelita', 'Selili', 'Sidodamai', 'Sidomulyo', 'Sungai Dama'],
        'Samarinda Kota' => ['Bugis', 'Karang Mumus', 'Pasar Pagi', 'Pelabuhan', 'Sungai Pinang Luar'],
        'Samarinda Seberang' => ['Baqa', 'Gunung Panjang', 'Mangkupalas', 'Mesjid', 'Sungai Keledang', 'Tenun'],
        'Samarinda Ulu' => ['Air Hitam', 'Air Putih', 'Bukit Pinang', 'Dadi Mulya', 'Gunung Kelua', 'Jawa', 'Sidodadi', 'Teluk Lerong Ilir'],
        'Samarinda Utara' => ['Budaya Pampang', 'Lempake', 'Sempaja Barat', 'Sempaja Selatan', 'Sempaja Timur', 'Sempaja Utara', 'Sungai Siring', 'Tanah Merah'],
        'Sambutan' => ['Makroman', 'Pulau Atas', 'Sambutan', 'Sindang Sari', 'Sungai Kapih'],
        'Sungai Kunjang' => ['Karang Anyar', 'Karang Asam Ilir', 'Karang Asam Ulu', 'Loa Bahu', 'Loa Bakung', 'Loa Buah', 'Teluk Lerong Ulu'],
        'Sungai Pinang' => ['Bandara', 'Gunung Lingai', 'Mugirejo', 'Sungai Pinang Dalam', 'Temindung Permai'],
    ];

    /** Tingkat kerawanan per kecamatan (sama dengan data halaman Daerah) -> kolom kategori_zona. */
    public const KERAWANAN = [
        'Samarinda Utara' => 'Tinggi', 'Samarinda Ulu' => 'Tinggi', 'Sungai Kunjang' => 'Sedang',
        'Samarinda Seberang' => 'Sedang', 'Samarinda Ilir' => 'Sedang', 'Palaran' => 'Rendah',
        'Samarinda Kota' => 'Rendah', 'Loa Janan Ilir' => 'Sedang', 'Sambutan' => 'Rendah', 'Sungai Pinang' => 'Sedang',
    ];

    /** Titik tengah kelurahan [lat, lng] (dari data peta daerah-geo.js). */
    public const KOORDINAT = [
        'Air Hitam' => [-0.4337500, 117.1157500],
        'Air Putih' => [-0.4838800, 117.1246400],
        'Bandara' => [-0.4834000, 117.1542400],
        'Bantuas' => [-0.6830200, 117.1688800],
        'Baqa' => [-0.5095500, 117.1390700],
        'Budaya Pampang' => [-0.3415800, 117.2167200],
        'Bugis' => [-0.4931600, 117.1471400],
        'Bukit Pinang' => [-0.4626400, 117.1037100],
        'Bukuan' => [-0.5929900, 117.2167000],
        'Dadi Mulya' => [-0.4884400, 117.1434800],
        'Gunung Kelua' => [-0.4691700, 117.1486300],
        'Gunung Lingai' => [-0.4484100, 117.1794100],
        'Gunung Panjang' => [-0.5319100, 117.1223200],
        'Handil Bakti' => [-0.6187400, 117.1724900],
        'Harapan Baru' => [-0.5593900, 117.1169500],
        'Jawa' => [-0.4994500, 117.1380100],
        'Karang Anyar' => [-0.4955700, 117.1200500],
        'Karang Asam Ilir' => [-0.5121400, 117.1174600],
        'Karang Asam Ulu' => [-0.5226900, 117.1102800],
        'Karang Mumus' => [-0.5091500, 117.1535100],
        'Lempake' => [-0.4203300, 117.1918800],
        'Loa Bahu' => [-0.4890500, 117.0829000],
        'Loa Bakung' => [-0.5253500, 117.0831800],
        'Loa Buah' => [-0.5527100, 117.0714100],
        'Makroman' => [-0.5250100, 117.2394300],
        'Mangkupalas' => [-0.5301700, 117.1514000],
        'Mesjid' => [-0.5180400, 117.1511600],
        'Mugirejo' => [-0.4756100, 117.1945800],
        'Pasar Pagi' => [-0.5039300, 117.1454500],
        'Pelabuhan' => [-0.5028700, 117.1520000],
        'Pelita' => [-0.4875100, 117.1590300],
        'Pulau Atas' => [-0.5491300, 117.2047100],
        'Rapak Dalam' => [-0.5384600, 117.1352500],
        'Rawa Makmur' => [-0.5704600, 117.1780100],
        'Sambutan' => [-0.5085600, 117.2011700],
        'Selili' => [-0.5220700, 117.1589600],
        'Sempaja Barat' => [-0.4447000, 117.1498800],
        'Sempaja Selatan' => [-0.4614500, 117.1627600],
        'Sempaja Timur' => [-0.4423100, 117.1632200],
        'Sempaja Utara' => [-0.3915500, 117.1562800],
        'Sengkotek' => [-0.5570000, 117.0931000],
        'Sidodadi' => [-0.4786800, 117.1418300],
        'Sidodamai' => [-0.4971900, 117.1719600],
        'Sidomulyo' => [-0.4949800, 117.1648400],
        'Simpang Pasir' => [-0.5937300, 117.1311600],
        'Simpang Tiga' => [-0.5718300, 117.0910100],
        'Sindang Sari' => [-0.5449000, 117.2585300],
        'Sungai Dama' => [-0.5076500, 117.1626100],
        'Sungai Kapih' => [-0.5305900, 117.1707700],
        'Sungai Keledang' => [-0.5175100, 117.1278700],
        'Sungai Pinang Dalam' => [-0.4804300, 117.1683800],
        'Sungai Pinang Luar' => [-0.4948600, 117.1562800],
        'Sungai Siring' => [-0.3908200, 117.2672400],
        'Tanah Merah' => [-0.4433200, 117.2354100],
        'Tani Aman' => [-0.5876900, 117.1056200],
        'Teluk Lerong Ilir' => [-0.5001700, 117.1316500],
        'Teluk Lerong Ulu' => [-0.5022600, 117.1226500],
        'Temindung Permai' => [-0.4743700, 117.1571700],
        'Tenun' => [-0.5114400, 117.1499100],
    ];

    /** @return array<int, array{kode:string, kelurahan:string, kecamatan:string, lat:float, lng:float, zona:string}> urut abjad */
    public static function semua(): array
    {
        $out = [];
        $i = 0;
        foreach (self::DAFTAR as $kec => $kels) {
            foreach ($kels as $kel) {
                $out[] = [
                    'kode' => sprintf('KEL-%02d', ++$i),
                    'kelurahan' => $kel,
                    'kecamatan' => $kec,
                    'lat' => self::KOORDINAT[$kel][0],
                    'lng' => self::KOORDINAT[$kel][1],
                    'zona' => 'Zona Rawan ' . self::KERAWANAN[$kec],
                ];
            }
        }
        usort($out, fn ($a, $b) => strcasecmp($a['kelurahan'], $b['kelurahan']));
        return $out;
    }

    /** Cari kelurahan dari teks (tanpa membedakan huruf besar/kecil & spasi ganda). */
    public static function cari(string $nama): ?array
    {
        $n = mb_strtolower(preg_replace('/\s+/', ' ', trim($nama)));
        foreach (self::semua() as $k) {
            if (mb_strtolower($k['kelurahan']) === $n) {
                return $k;
            }
        }
        return null;
    }
}
