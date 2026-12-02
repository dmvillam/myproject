<?php

namespace Tests\Feature\Api\V1\Auth;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PrunePasswordResetTokensTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_prunes_tokens_older_than_twenty_four_hours(): void
    {
        DB::table('password_reset_tokens')->insert([
            ['email' => 'old@my.project', 'token' => 'old', 'created_at' => now()->subHours(25)],
            ['email' => 'new@my.project', 'token' => 'new', 'created_at' => now()->subHour()],
        ]);

        $this->artisan('password-reset:prune')
            ->expectsOutput('Tokens eliminados: 1')
            ->assertSuccessful();

        $this->assertDatabaseMissing('password_reset_tokens', ['email' => 'old@my.project']);
        $this->assertDatabaseHas('password_reset_tokens', ['email' => 'new@my.project']);
    }

    public function test_it_respects_the_hours_option(): void
    {
        DB::table('password_reset_tokens')->insert([
            ['email' => 'old@my.project', 'token' => 'old', 'created_at' => now()->subHours(3)],
            ['email' => 'new@my.project', 'token' => 'new', 'created_at' => now()->subMinutes(30)],
        ]);

        $this->artisan('password-reset:prune', ['--hours' => 2])
            ->assertSuccessful();

        $this->assertDatabaseMissing('password_reset_tokens', ['email' => 'old@my.project']);
        $this->assertDatabaseHas('password_reset_tokens', ['email' => 'new@my.project']);
    }

    public function test_it_never_uses_less_than_one_hour(): void
    {
        DB::table('password_reset_tokens')->insert([
            ['email' => 'old@my.project', 'token' => 'old', 'created_at' => now()->subHours(2)],
        ]);

        $this->artisan('password-reset:prune', ['--hours' => 0])
            ->assertSuccessful();

        $this->assertDatabaseMissing('password_reset_tokens', ['email' => 'old@my.project']);
    }
}
