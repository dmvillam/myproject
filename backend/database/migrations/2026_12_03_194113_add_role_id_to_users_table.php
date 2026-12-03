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
            $table->foreignId('role_id')
                ->nullable()
                ->after('id')
                ->constrained('roles')
                ->nullOnDelete();
        });

        DB::table('users')->where('id', 1)->update(['role_id' => 1]);
        DB::table('users')->where('id', '!=', 1)->update(['role_id' => 2]);

        if (DB::connection()->getDriverName() === 'sqlite') {
            // SQLite reconstruye la tabla al añadir la FK y pierde el WHERE del
            // índice parcial de correo, por lo que hay que recrearlo.
            DB::statement('DROP INDEX IF EXISTS users_email_active_unique');
            DB::statement(
                'CREATE UNIQUE INDEX users_email_active_unique ON users (email) WHERE deleted_at IS NULL',
            );
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('role_id');
        });

        if (DB::connection()->getDriverName() === 'sqlite') {
            DB::statement('DROP INDEX IF EXISTS users_email_active_unique');
            DB::statement(
                'CREATE UNIQUE INDEX users_email_active_unique ON users (email) WHERE deleted_at IS NULL',
            );
        }
    }
};
