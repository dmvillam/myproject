<?php

namespace Database\Seeders;

use App\Models\Module;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ModuleSeeder extends Seeder
{
    /**
     * Seed the initial navigation modules.
     */
    public function run(): void
    {
        $now = now();

        DB::table('modules')->insertOrIgnore([
            [
                'id' => Module::SYSTEM_ID,
                'name' => 'Sistema',
                'description' => null,
                'parent_id' => null,
                'order_id' => 1,
                'relative_href' => null,
                'icon' => 'settings',
                'key' => Module::SYSTEM_KEY,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => Module::USERS_ID,
                'name' => 'Usuarios',
                'description' => 'Panel para manejo de usuarios',
                'parent_id' => Module::SYSTEM_ID,
                'order_id' => 1,
                'relative_href' => '/users',
                'icon' => 'users',
                'key' => Module::USERS_KEY,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => Module::ROLES_ID,
                'name' => 'Roles',
                'description' => 'Gestión de roles y permisos',
                'parent_id' => Module::SYSTEM_ID,
                'order_id' => 2,
                'relative_href' => '/roles',
                'icon' => 'lock',
                'key' => Module::ROLES_KEY,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);
    }
}
