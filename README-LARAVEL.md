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

## Login & database (tahap 2)
1. Buat database `arusia` di MySQL, lalu impor `arusia.sql`.
2. Di `.env`: `DB_DATABASE=arusia`, isi `DB_USERNAME` / `DB_PASSWORD`, `SESSION_DRIVER=file`.
3. Kata sandi di dump masih contoh (bukan bcrypt asli). Set sandi asli:
   `php artisan arusia:set-password rizky.pratama@example.id sandiAnda`
4. Role dibaca dari kolom `pengguna.role`, peta ke dashboard ada di `config/arusia.php` (`roles`).
   Tidak perlu `php artisan migrate` untuk tabel `pengguna`.

## Menu "Akun Pengguna" (khusus Admin)
Menu di dashboard Admin kini tersambung ke tabel `pengguna`: tambah, ubah, hapus akun. Sandi otomatis di-hash bcrypt (min. 8 karakter).
Akun Admin pertama tetap dibuat lewat `php artisan arusia:set-password` atau langsung di database.
Akun yang sudah punya riwayat pemeriksaan tidak bisa dihapus (nonaktifkan saja).

## Catatan upgrade
Hapus `public/admin.html` dan `public/petugas.html` jika masih ada. Dashboard kini disajikan Laravel dari `resources/dashboard/` (harus login).

## Menu "Peringatan Dini" (khusus Admin)
Tersimpan di tabel `peringatan_banjir`; lokasi terdampak diambil dari tabel `lokasi_pantau`. CRUD lewat `/api/peringatan`.
Kolom `id_pengguna` otomatis diisi admin yang membuat peringatan.

## Role
Hanya ada dua role: `Admin` dan `Petugas Lapangan`. Jika database lama masih punya akun `Operator`, jalankan:
`UPDATE pengguna SET role = 'Petugas Lapangan' WHERE role = 'Operator';`

## Beranda terhubung ke Peringatan Dini
Bagian "Peringatan Dini Banjir" di `index.html` membaca `GET /api/peringatan-publik` (tanpa login): hanya peringatan berstatus `Aktif` dengan level Siaga 1/2 atau Waspada, maksimal 5, diurutkan dari yang paling berat. Halaman menyegarkan diri tiap 60 detik.
Untuk menarik peringatan dari beranda, ubah statusnya menjadi `Selesai` atau levelnya menjadi `Aman`.
