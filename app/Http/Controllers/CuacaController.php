<?php

namespace App\Http\Controllers;

use App\Services\CuacaService;
use Illuminate\Http\JsonResponse;
use Throwable;

class CuacaController extends Controller
{
    public function __invoke(CuacaService $cuaca): JsonResponse
    {
        try {
            return response()
                ->json($cuaca->ambil())
                ->header('Cache-Control', 'public, max-age=60');
        } catch (Throwable $e) {
            report($e);

            return response()
                ->json(['error' => 'Data cuaca belum bisa diambil, coba lagi sebentar.', 'penyebab' => $e->getMessage()], 502)
                ->header('Cache-Control', 'no-store');
        }
    }
}
