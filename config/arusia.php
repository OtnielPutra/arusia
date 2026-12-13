<?php

return [
    // Peta isi kolom `pengguna.role` (huruf kecil) -> dashboard yang dibuka.
    'roles' => [
        'admin' => 'admin',
        'petugas lapangan' => 'petugas',
        'petugas drainase' => 'petugas',
    ],

    'cuaca' => [
        // Sumber data: BMKG - Prakiraan Cuaca Terbuka (gratis, tanpa API key, 60 permintaan/menit per IP).
        // Wajib mencantumkan BMKG sebagai sumber data (sudah ditampilkan di beranda).
        'url' => env('ARUSIA_BMKG_URL', 'https://api.bmkg.go.id/publik/prakiraan-cuaca'),
        // Kode wilayah tingkat IV (kelurahan, Kemendagri). Bawaan: Kel. Pelabuhan, Kec. Samarinda Kota.
        // Ganti lewat .env: ARUSIA_BMKG_ADM4=64.72.xx.xxxx
        'adm4' => env('ARUSIA_BMKG_ADM4', '64.72.09.1002'),
        'lokasi' => env('ARUSIA_CUACA_LOKASI', 'Samarinda'),
        'timezone' => 'Asia/Makassar', // WITA
        // Data BMKG hanya diperbarui 2x sehari, jadi cache 15 menit sudah lebih dari cukup.
        'ttl' => (int) env('ARUSIA_CUACA_TTL', 900),
        // Batas tunggu (detik). Dibuat pendek supaya server lokal (satu proses) tidak macet saat BMKG lambat.
        'connect_timeout' => (int) env('ARUSIA_CUACA_CONNECT_TIMEOUT', 3),
        'timeout' => (int) env('ARUSIA_CUACA_TIMEOUT', 6),
        // Setelah gagal, jangan coba lagi selama N detik (data lama tetap dipakai bila ada).
        'jeda_gagal' => (int) env('ARUSIA_CUACA_JEDA_GAGAL', 60),
        // Isi false di .env (ARUSIA_HTTP_VERIFY=false) HANYA untuk lokal bila muncul "cURL error 60" di Windows.
        'verify_ssl' => filter_var(env('ARUSIA_HTTP_VERIFY', true), FILTER_VALIDATE_BOOLEAN),
    ],

    'osm' => [
        'nominatim' => 'https://nominatim.openstreetmap.org/search',
        // Isi ARUSIA_KONTAK dengan email Anda (diminta kebijakan Nominatim)
        'kontak' => env('ARUSIA_KONTAK', 'isi-email-anda@example.com'),
        // Perkiraan kotak Samarinda: [barat, utara, timur, selatan]
        'viewbox' => [117.03, -0.30, 117.32, -0.72],
        'ttl' => 60 * 60 * 24 * 30,
    ],
];
