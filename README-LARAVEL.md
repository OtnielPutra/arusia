# ARUSIA — backend Laravel (tahap 1: cuaca Samarinda)

Butuh: PHP 8.2+, Composer, ekstensi PHP `curl`, `mbstring`, `openssl`, `pdo`.

## Pasang
```bash
composer create-project laravel/laravel arusia
cd arusia
```
Lalu **salin semua isi folder ini ke dalam folder `arusia`** (timpa jika ditanya).
`routes/web.php` bawaan Laravel akan tertimpa — memang itu yang diinginkan.

Buka `.env` dan pastikan baris ini ada, supaya cache memakai file (tanpa perlu database dulu):
```
CACHE_STORE=file
```
(Laravel 10 ke bawah: `CACHE_DRIVER=file`.)

Opsional di `.env` (ada nilai bawaan):
```
ARUSIA_LAT=-0.5022
ARUSIA_LON=117.1537
ARUSIA_CUACA_TTL=600
```

## Jalankan
```bash
php artisan serve
```
Buka http://localhost:8000 — bagian "Informasi Cuaca Terkini" terisi otomatis.
Cek langsung API-nya: http://localhost:8000/api/cuaca

## Tes otomatis
```bash
php artisan test --filter=CuacaTest
```
Tes memakai data tiruan (tidak memanggil internet).

## Isi paket
| Berkas | Fungsi |
|---|---|
| `app/Services/CuacaService.php` | Ambil data Open-Meteo, olah, cache 10 menit, fallback data lama |
| `app/Http/Controllers/CuacaController.php` | Endpoint `GET /api/cuaca` |
| `config/arusia.php` | Lokasi, URL sumber, lama cache |
| `routes/web.php` | Rute `/` dan `/api/cuaca` |
| `public/*` | Halaman ARUSIA (HTML/CSS/JS yang sudah ada) |
| `tests/Feature/CuacaTest.php` | 4 tes otomatis |
