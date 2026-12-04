<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use App\Models\UserStatus;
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
                'role_id' => Role::ROOT_ID,
                'status_id' => UserStatus::ACTIVE_ID,
                'email_verified_at' => now(),
            ],
        );
    }
}
