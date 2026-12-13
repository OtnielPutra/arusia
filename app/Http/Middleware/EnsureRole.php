<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/** Pakai: ->middleware('role:admin') atau 'role:petugas' */
class EnsureRole
{
    public function handle(Request $request, Closure $next, string $role)
    {
        $user = $request->user();
        $punya = $user ? $user->dashboardRole() : null;

        if ($punya !== $role) {
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Tidak punya akses.'], 403);
            }
            // Login benar, tapi salah dashboard: arahkan ke dashboard miliknya.
            return $punya ? redirect('/' . $punya . '.html') : redirect('/login.html');
        }
        return $next($request);
    }
}
