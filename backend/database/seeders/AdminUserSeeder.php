<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class AdminUserSeeder extends Seeder
{
    /**
     * Seed the local development administrator.
     */
    public function run(): void
    {
        if (! app()->environment(['local', 'testing'])) {
            return;
        }

        User::updateOrCreate(
            ['email' => 'admin@my.project'],
            [
                'name' => 'Administrador',
                'password' => '12345678',
                'email_verified_at' => now(),
            ],
        );
    }
}
