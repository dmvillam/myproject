<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RolePermissionSeeder extends Seeder
{
    /**
     * Assign the initial permissions to the seeded roles.
     */
    public function run(): void
    {
        $roles = DB::table('roles')
            ->whereIn('id', [
                Role::ROOT_ID,
                Role::OPERATOR_ID,
                Role::ADMINISTRATOR_ID,
            ])
            ->pluck('id')
            ->all();

        if ($roles === []) {
            return;
        }

        $enabledPermissions = Permission::query()
            ->where('enable', true)
            ->pluck('id');

        $rows = [];

        if (in_array(Role::ROOT_ID, $roles, true)) {
            foreach ($enabledPermissions as $permissionId) {
                $rows[] = [
                    'role_id' => Role::ROOT_ID,
                    'permission_id' => $permissionId,
                ];
            }
        }

        $administratorHasPermissions = DB::table('permission_role')
            ->where('role_id', Role::ADMINISTRATOR_ID)
            ->exists();

        if (in_array(Role::ADMINISTRATOR_ID, $roles, true)
            && ! $administratorHasPermissions) {
            foreach ($enabledPermissions as $permissionId) {
                $rows[] = [
                    'role_id' => Role::ADMINISTRATOR_ID,
                    'permission_id' => $permissionId,
                ];
            }
        }

        if (in_array(Role::OPERATOR_ID, $roles, true)) {
            $operatorPermission = Permission::query()
                ->where('label', 'system.users.visible')
                ->where('enable', true)
                ->value('id');

            if ($operatorPermission !== null) {
                $rows[] = [
                    'role_id' => Role::OPERATOR_ID,
                    'permission_id' => $operatorPermission,
                ];
            }
        }

        if ($rows !== []) {
            DB::table('permission_role')->insertOrIgnore($rows);
        }
    }
}
