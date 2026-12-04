<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $now = now();

        DB::table('roles')
            ->where('id', 1)
            ->update([
                'name' => 'root',
                'updated_at' => $now,
            ]);

        if (! DB::table('roles')->where('id', 3)->exists()) {
            DB::table('roles')->insert([
                'id' => 3,
                'name' => 'Administrador',
                'description' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        $permissionIds = DB::table('permissions')
            ->where('enable', true)
            ->pluck('id');

        $rows = [];

        foreach ($permissionIds as $permissionId) {
            $rows[] = [
                'role_id' => 3,
                'permission_id' => $permissionId,
            ];
        }

        if ($rows !== []) {
            DB::table('permission_role')->insertOrIgnore($rows);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('permission_role')->where('role_id', 3)->delete();
        DB::table('roles')->where('id', 3)->delete();

        DB::table('roles')
            ->where('id', 1)
            ->update([
                'name' => 'Administrador',
                'updated_at' => now(),
            ]);
    }
};
