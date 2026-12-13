<?php

namespace App\Http\Controllers;

use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    private const PESAN_SALAH = 'email atau password anda salah. silahkan masukan ulang';

    public function csrf()
    {
        return response()->json(['token' => csrf_token()]);
    }

    public function login(Request $request)
    {
        $email = trim((string) $request->input('email'));
        $password = (string) $request->input('password');

        if ($email === '' || $password === '') {
            return response()->json(['message' => self::PESAN_SALAH], 422);
        }

        try {
            $berhasil = Auth::attempt(['email' => $email, 'password' => $password]);
        } catch (\RuntimeException $e) {
            // Hash di kolom password bukan bcrypt (mis. data contoh). Perlakukan sebagai login gagal.
            Log::warning('Login gagal: hash password tidak valid', ['email' => $email]);
            return response()->json(['message' => self::PESAN_SALAH], 422);
        } catch (QueryException $e) {
            // Detail SQL hanya masuk log, tidak ditampilkan ke pengunjung.
            Log::error('Login gagal: masalah database', ['error' => $e->getMessage()]);
            return response()->json(['message' => 'Server sedang bermasalah. Silakan coba lagi nanti.'], 500);
        }

        if (! $berhasil) {
            return response()->json(['message' => self::PESAN_SALAH], 422);
        }

        $user = Auth::user();

        if (! $user->aktif()) {
            Auth::logout();
            return response()->json(['message' => 'Akun anda tidak aktif. Hubungi admin.'], 403);
        }

        $role = $user->dashboardRole();
        if (! $role) {
            Auth::logout();
            return response()->json(['message' => 'Role akun anda belum memiliki dashboard. Hubungi admin.'], 403);
        }

        $request->session()->regenerate();

        return response()->json(['role' => $role, 'redirect' => $role . '.html']);
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        return response()->json(['ok' => true]);
    }
}
