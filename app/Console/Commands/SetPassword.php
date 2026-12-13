<?php

namespace App\Console\Commands;

use App\Models\Pengguna;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

class SetPassword extends Command
{
    protected $signature = 'arusia:set-password {email} {password}';
    protected $description = 'Set kata sandi (bcrypt) untuk pengguna berdasarkan email';

    public function handle(): int
    {
        $user = Pengguna::where('email', $this->argument('email'))->first();
        if (! $user) {
            $this->error('Email tidak ditemukan.');
            return self::FAILURE;
        }
        $user->password = Hash::make($this->argument('password'));
        $user->save();
        $this->info('Kata sandi untuk ' . $user->email . ' (' . $user->role . ') diperbarui.');
        return self::SUCCESS;
    }
}
