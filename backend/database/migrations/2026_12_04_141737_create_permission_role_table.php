<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('permission_role', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('role_id')->constrained('roles')->cascadeOnDelete();
            $table->foreignId('permission_id')->constrained('permissions')->cascadeOnDelete();
            $table->unique(['role_id', 'permission_id']);
        });

        $roles = DB::table('roles')->whereIn('id', [1, 2])->pluck('id')->all();

        if ($roles === []) {
            return;
        }

        $rows = [];

        if (in_array(1, $roles, true)) {
            $adminPermissions = DB::table('permissions')
                ->where('enable', true)
                ->pluck('id');

            foreach ($adminPermissions as $permissionId) {
                $rows[] = ['role_id' => 1, 'permission_id' => $permissionId];
            }
        }

        if (in_array(2, $roles, true)) {
            $operatorPermission = DB::table('permissions')
                ->where('label', 'system.users.visible')
                ->where('enable', true)
                ->value('id');

            if ($operatorPermission !== null) {
                $rows[] = ['role_id' => 2, 'permission_id' => $operatorPermission];
            }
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
        Schema::dropIfExists('permission_role');
    }
};
