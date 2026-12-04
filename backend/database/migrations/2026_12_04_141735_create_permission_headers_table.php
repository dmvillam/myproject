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
        Schema::create('permission_headers', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 100)->unique();
            $table->string('description', 255)->nullable();
            $table->string('key', 100)->unique();
            $table->timestamps();
        });

        DB::table('permission_headers')->insertOrIgnore([
            [
                'id' => 1,
                'name' => 'Visible',
                'description' => 'Puede acceder a la sección y verla en el panel lateral.',
                'key' => 'visible',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'id' => 2,
                'name' => 'Crear',
                'description' => 'Puede crear nuevos registros en la sección.',
                'key' => 'create',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'id' => 3,
                'name' => 'Editar',
                'description' => 'Puede editar registros existentes; sin este permiso solo puede ver detalles.',
                'key' => 'update',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'id' => 4,
                'name' => 'Borrar',
                'description' => 'Puede eliminar registros de la sección.',
                'key' => 'delete',
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('permission_headers');
    }
};
