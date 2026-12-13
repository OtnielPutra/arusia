<?php

use App\Http\Controllers\AkunController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\PeringatanController;
use App\Http\Controllers\CuacaController;
use App\Http\Controllers\GeokodeController;
use App\Http\Controllers\TugasController;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;

// Halaman utama ARUSIA (file statis di public/index.html)
Route::get('/', fn () => response()->file(public_path('index.html')));

// API cuaca terkini Samarinda
Route::get('/api/cuaca', CuacaController::class);

// API pencarian koordinat (OpenStreetMap)
Route::get('/api/geokode', GeokodeController::class);

// Peringatan dini untuk beranda (publik, hanya baca)
Route::get('/api/peringatan-publik', [PeringatanController::class, 'publik']);

// ---- Autentikasi ----
Route::get('/login', fn () => redirect('/login.html'))->name('login');
Route::get('/csrf-token', [AuthController::class, 'csrf']);
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::post('/logout', [AuthController::class, 'logout']);

// ---- Dashboard (file ada di resources/dashboard, tidak bisa dibuka langsung) ----
$dashboard = function (string $role) {
    return function () use ($role) {
        $user = Auth::user();
        $sesi = json_encode(
            ['role' => $role, 'email' => $user->email, 'nama' => $user->Nama_lengkap],
            JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
        );
        $html = file_get_contents(resource_path("dashboard/{$role}.html"));
        // Sisipkan sesi dari server supaya app.js tidak mengembalikan ke halaman login.
        $html = str_replace('<script src="bubbles.js', "<script>try{sessionStorage.setItem('arusia_session', {$sesi});}catch(e){}</script>\n<script src=\"bubbles.js", $html);
        return response($html)->header('Cache-Control', 'no-store');
    };
};
Route::get('/petugas.html', $dashboard('petugas'))->middleware(['auth', 'role:petugas']);
Route::get('/admin.html', $dashboard('admin'))->middleware(['auth', 'role:admin']);

// ---- Kelola akun (khusus Admin) ----
Route::middleware(['auth', 'role:admin'])->prefix('api/akun')->group(function () {
    Route::get('/', [AkunController::class, 'index']);
    Route::post('/', [AkunController::class, 'store']);
    Route::put('/{id}', [AkunController::class, 'update'])->whereNumber('id');
    Route::delete('/{id}', [AkunController::class, 'destroy'])->whereNumber('id');
});

// Info akun yang sedang login (dipakai dashboard untuk memulihkan sesi di browser)
Route::get('/api/me', function () {
    $u = Auth::user();
    return response()->json(['role' => $u->dashboardRole(), 'email' => $u->email, 'nama' => $u->Nama_lengkap]);
})->middleware('auth');

// ---- Peringatan dini (khusus Admin) ----
Route::middleware(['auth', 'role:admin'])->prefix('api')->group(function () {
    Route::get('/lokasi', [PeringatanController::class, 'lokasi']);
    Route::get('/peringatan', [PeringatanController::class, 'index']);
    Route::post('/peringatan', [PeringatanController::class, 'store']);
    Route::put('/peringatan/{id}', [PeringatanController::class, 'update'])->whereNumber('id');
    Route::delete('/peringatan/{id}', [PeringatanController::class, 'destroy'])->whereNumber('id');
});

// ---- Tugas petugas ----
Route::middleware(['auth', 'role:admin'])->prefix('api/tugas')->group(function () {
    Route::get('/', [TugasController::class, 'index']);
    Route::post('/', [TugasController::class, 'store']);
    Route::put('/{id}', [TugasController::class, 'update'])->whereNumber('id');
    Route::delete('/{id}', [TugasController::class, 'destroy'])->whereNumber('id');
});
Route::get('/api/drainase', [TugasController::class, 'titik'])->middleware(['auth', 'role:admin']);
Route::get('/api/tugas-saya', [TugasController::class, 'saya'])->middleware(['auth', 'role:petugas']);

// ---- Hasil pemeriksaan (khusus Petugas) ----
Route::middleware(['auth', 'role:petugas'])->prefix('api/hasil')->group(function () {
    Route::get('/', [\App\Http\Controllers\HasilController::class, 'index']);
    Route::get('/titik', [\App\Http\Controllers\HasilController::class, 'titik']);
    Route::post('/', [\App\Http\Controllers\HasilController::class, 'store']);
    Route::put('/{id}', [\App\Http\Controllers\HasilController::class, 'update'])->whereNumber('id');
    Route::get('/{id}/foto', [\App\Http\Controllers\HasilController::class, 'fotoDaftar'])->whereNumber('id');
    Route::post('/{id}/foto', [\App\Http\Controllers\HasilController::class, 'fotoUnggah'])->whereNumber('id');
});
