<?php

namespace Database\Seeders;

use App\Models\UserStatus;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class UserStatusSeeder extends Seeder
{
    /**
     * Seed the user statuses.
     */
    public function run(): void
    {
        DB::table('user_statuses')->insertOrIgnore([
            [
                'id' => UserStatus::ACTIVE_ID,
                'label' => 'Activo',
                'description' => 'Permite al usuario ingresar al sistema',
            ],
            [
                'id' => UserStatus::PENDING_ID,
                'label' => 'Pendiente',
                'description' => 'El usuario debe comprobar su correo y establecer su contraseña.',
            ],
            [
                'id' => UserStatus::INACTIVE_ID,
                'label' => 'Inactivo',
                'description' => 'El usuario ha sido inhabilitado por un administrador',
            ],
        ]);
    }
}
