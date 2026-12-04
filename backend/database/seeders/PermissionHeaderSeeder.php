<?php

namespace Database\Seeders;

use App\Models\PermissionHeader;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PermissionHeaderSeeder extends Seeder
{
    /**
     * Seed the permission headers.
     */
    public function run(): void
    {
        $now = now();

        DB::table('permission_headers')->insertOrIgnore([
            [
                'id' => PermissionHeader::VISIBLE_ID,
                'name' => 'Visible',
                'description' => 'Puede acceder a la sección y verla en el panel lateral.',
                'key' => 'visible',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => PermissionHeader::CREATE_ID,
                'name' => 'Crear',
                'description' => 'Puede crear nuevos registros en la sección.',
                'key' => 'create',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => PermissionHeader::UPDATE_ID,
                'name' => 'Editar',
                'description' => 'Puede editar registros existentes; sin este permiso solo puede ver detalles.',
                'key' => 'update',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'id' => PermissionHeader::DELETE_ID,
                'name' => 'Borrar',
                'description' => 'Puede eliminar registros de la sección.',
                'key' => 'delete',
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);
    }
}
