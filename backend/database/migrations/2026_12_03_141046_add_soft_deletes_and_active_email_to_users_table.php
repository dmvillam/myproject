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
        Schema::table('users', function (Blueprint $table): void {
            $table->softDeletes();
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropUnique('users_email_unique');
        });

        match (DB::connection()->getDriverName()) {
            'sqlite' => $this->createPartialEmailIndex(),
            'pgsql' => $this->createPartialEmailIndex(),
            'mysql' => $this->createGeneratedEmailIndex(),
            default => throw new RuntimeException('El motor de base de datos no está soportado por esta migración.'),
        };
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        match (DB::connection()->getDriverName()) {
            'sqlite', 'pgsql' => DB::statement('DROP INDEX IF EXISTS users_email_active_unique'),
            'mysql' => $this->dropGeneratedEmailIndex(),
            default => throw new RuntimeException('El motor de base de datos no está soportado por esta migración.'),
        };

        Schema::table('users', function (Blueprint $table): void {
            $table->unique('email');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropSoftDeletes();
        });
    }

    /**
     * Unique index that only considers active users.
     */
    private function createPartialEmailIndex(): void
    {
        DB::statement(
            'CREATE UNIQUE INDEX users_email_active_unique ON users (email) WHERE deleted_at IS NULL',
        );
    }

    /**
     * MySQL has no partial indexes; a generated column emulates them.
     */
    private function createGeneratedEmailIndex(): void
    {
        DB::statement(
            'ALTER TABLE users ADD COLUMN active_email VARCHAR(255) GENERATED ALWAYS AS (CASE WHEN deleted_at IS NULL THEN email ELSE NULL END) STORED',
        );

        DB::statement('CREATE UNIQUE INDEX users_email_active_unique ON users (active_email)');
    }

    /**
     * Drop the generated column used by MySQL.
     */
    private function dropGeneratedEmailIndex(): void
    {
        DB::statement('DROP INDEX users_email_active_unique ON users');
        DB::statement('ALTER TABLE users DROP COLUMN active_email');
    }
};
