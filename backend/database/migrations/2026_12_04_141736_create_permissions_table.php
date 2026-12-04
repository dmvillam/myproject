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
        Schema::create('permissions', function (Blueprint $table): void {
            $table->id();
            $table->string('label', 150)->unique();
            $table->boolean('enable')->default(true);
            $table->timestamps();
        });

        $now = now();
        $labels = [
            'system.users.visible',
            'system.users.create',
            'system.users.update',
            'system.users.delete',
            'system.roles.visible',
            'system.roles.create',
            'system.roles.update',
            'system.roles.delete',
        ];

        DB::table('permissions')->insertOrIgnore(
            array_map(fn (string $label): array => [
                'label' => $label,
                'enable' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ], $labels),
        );
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('permissions');
    }
};
