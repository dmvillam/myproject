<?php

namespace Database\Seeders;

use App\Models\Role;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RoleSeeder extends Seeder
{
    /**
     * Seed the initial roles.
     */
    public function run(): void
    {
        DB::table('roles')->insertOrIgnore([
            [
                'id' => Role::ROOT_ID,
                'name' => 'root',
                'description' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'id' => Role::OPERATOR_ID,
                'name' => 'Operario',
                'description' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'id' => Role::ADMINISTRATOR_ID,
                'name' => 'Administrador',
                'description' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }
}
