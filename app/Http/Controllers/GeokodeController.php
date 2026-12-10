<?php

namespace App\Http\Controllers;

use App\Services\GeokodeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GeokodeController extends Controller
{
    public function __invoke(Request $request, GeokodeService $geokode): JsonResponse
    {
        $data = $request->validate([
            'q' => ['required', 'string', 'min:2', 'max:80'],
            'kec' => ['nullable', 'string', 'max:60'],
        ]);

        $hasil = $geokode->cari($data['q'], $data['kec'] ?? null);

        return $hasil
            ? response()->json($hasil)->header('Cache-Control', 'public, max-age=86400')
            : response()->json(['error' => 'Lokasi tidak ditemukan di OpenStreetMap.'], 404)->header('Cache-Control', 'no-store');
    }
}
