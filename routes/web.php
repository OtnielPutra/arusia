<?php

use App\Http\Controllers\CuacaController;
use App\Http\Controllers\GeokodeController;
use Illuminate\Support\Facades\Route;

// Halaman utama ARUSIA (file statis di public/index.html)
Route::get('/', fn () => response()->file(public_path('index.html')));

// API cuaca terkini Samarinda
Route::get('/api/cuaca', CuacaController::class);

// API pencarian koordinat (OpenStreetMap)
Route::get('/api/geokode', GeokodeController::class);
