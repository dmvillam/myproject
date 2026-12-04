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
        Schema::create('modules', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 100);
            $table->string('description', 255)->nullable();
            $table->foreignId('parent_id')
                ->nullable()
                ->constrained('modules')
                ->nullOnDelete();
            $table->unsignedInteger('order_id')->default(0);
            $table->string('relative_href', 100)->nullable()->unique();
            $table->string('icon', 100)->nullable();
            $table->string('key', 100);
            $table->timestamps();

            $table->index(['parent_id', 'order_id']);
            $table->unique(['parent_id', 'key']);
        });

        DB::table('modules')->insertOrIgnore([
            [
                'id' => 1,
                'name' => 'Sistema',
                'description' => null,
                'parent_id' => null,
                'order_id' => 1,
                'relative_href' => null,
                'icon' => 'settings',
                'key' => 'system',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'id' => 2,
                'name' => 'Usuarios',
                'description' => 'Panel para manejo de usuarios',
                'parent_id' => 1,
                'order_id' => 1,
                'relative_href' => '/users',
                'icon' => 'users',
                'key' => 'users',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'id' => 3,
                'name' => 'Roles',
                'description' => 'Gestión de roles y permisos',
                'parent_id' => 1,
                'order_id' => 2,
                'relative_href' => '/roles',
                'icon' => 'lock',
                'key' => 'roles',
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
        Schema::dropIfExists('modules');
    }
};
