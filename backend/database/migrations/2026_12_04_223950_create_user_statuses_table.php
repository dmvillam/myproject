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
        Schema::create('user_statuses', function (Blueprint $table): void {
            $table->id();
            $table->string('label', 50)->unique();
            $table->string('description', 255)->nullable();
        });

        DB::table('user_statuses')->insertOrIgnore([
            [
                'id' => 1,
                'label' => 'Activo',
                'description' => 'Permite al usuario ingresar al sistema',
            ],
            [
                'id' => 2,
                'label' => 'Pendiente',
                'description' => 'El usuario debe comprobar su correo y establecer su contraseña.',
            ],
            [
                'id' => 3,
                'label' => 'Inactivo',
                'description' => 'El usuario ha sido inhabilitado por un administrador',
            ],
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_statuses');
    }
};
