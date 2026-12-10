<?php

return [
    'cuaca' => [
        // Sumber data: Open-Meteo (gratis, tanpa API key)
        'url' => env('ARUSIA_WEATHER_URL', 'https://api.open-meteo.com/v1/forecast'),
        // Titik pantau: Samarinda
        'lat' => env('ARUSIA_LAT', '-0.5022'),
        'lon' => env('ARUSIA_LON', '117.1537'),
        'timezone' => 'Asia/Makassar', // WITA
        // Lama data disimpan di cache (detik) supaya hemat panggilan ke Open-Meteo
        'ttl' => (int) env('ARUSIA_CUACA_TTL', 600),
    ],
];
