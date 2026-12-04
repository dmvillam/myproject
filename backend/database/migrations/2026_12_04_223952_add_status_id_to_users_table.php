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
            $table->foreignId('status_id')
                ->nullable()
                ->after('role_id')
                ->constrained('user_statuses')
                ->restrictOnDelete();
        });

        DB::table('users')->update(['status_id' => 1]);

        if (DB::connection()->getDriverName() === 'sqlite') {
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
            $table->dropConstrainedForeignId('status_id');
        });

        if (DB::connection()->getDriverName() === 'sqlite') {
            DB::statement('DROP INDEX IF EXISTS users_email_active_unique');
            DB::statement(
                'CREATE UNIQUE INDEX users_email_active_unique ON users (email) WHERE deleted_at IS NULL',
            );
        }
    }
};
