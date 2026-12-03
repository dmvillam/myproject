<?php

namespace Tests\Feature\Api\V1\Auth;

use App\Models\LoginAttempt;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class LoginAttemptTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost:3000';

    public function test_a_successful_login_is_recorded(): void
    {
        $user = User::factory()->create([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ]);

        $this->login(
            ['email' => 'admin@my.project', 'password' => '12345678', 'remember' => true],
            'MyProject Test Agent/1.0',
        )->assertOk();

        $this->assertDatabaseHas('login_attempts', [
            'user_id' => $user->id,
            'email' => 'admin@my.project',
            'ip_address' => '127.0.0.1',
            'user_agent' => 'MyProject Test Agent/1.0',
            'successful' => true,
            'remember' => true,
        ]);
    }

    public function test_a_failed_login_is_recorded_without_remembering(): void
    {
        $user = User::factory()->create([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ]);

        $this->login(
            ['email' => 'admin@my.project', 'password' => 'incorrect-password', 'remember' => true],
        )->assertUnauthorized();

        $this->assertDatabaseHas('login_attempts', [
            'user_id' => $user->id,
            'email' => 'admin@my.project',
            'successful' => false,
            'remember' => false,
        ]);
    }

    public function test_an_unknown_email_is_recorded_without_user(): void
    {
        $this->login([
            'email' => '  Missing@My.Project ',
            'password' => 'incorrect-password',
        ])->assertUnauthorized();

        $this->assertDatabaseHas('login_attempts', [
            'user_id' => null,
            'email' => 'missing@my.project',
            'successful' => false,
        ]);
    }

    public function test_validation_errors_are_not_recorded(): void
    {
        $this->login(['email' => 'not-an-email'])->assertUnprocessable();

        $this->assertDatabaseCount('login_attempts', 0);
    }

    public function test_rate_limited_attempts_are_not_recorded(): void
    {
        User::factory()->create([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ]);

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->login([
                'email' => 'admin@my.project',
                'password' => 'incorrect-password',
            ])->assertUnauthorized();
        }

        $this->login([
            'email' => 'admin@my.project',
            'password' => 'incorrect-password',
        ])->assertTooManyRequests();

        $this->assertDatabaseCount('login_attempts', 5);
    }

    public function test_the_table_does_not_store_sensitive_data(): void
    {
        foreach (['password', 'token', 'session_id', 'cookie'] as $column) {
            $this->assertFalse(Schema::hasColumn('login_attempts', $column));
        }
    }

    public function test_the_user_agent_is_truncated(): void
    {
        User::factory()->create([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ]);

        $this->login([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ], str_repeat('a', 600))->assertOk();

        $attempt = LoginAttempt::query()->sole();

        $this->assertNotNull($attempt->user_agent);
        $this->assertLessThanOrEqual(512, strlen($attempt->user_agent));
    }

    public function test_the_user_relation_lists_attempts_and_survives_soft_deletion(): void
    {
        $user = User::factory()->create();
        $attempt = LoginAttempt::factory()->for($user)->create();

        $this->assertTrue($user->loginAttempts()->whereKey($attempt->id)->exists());

        $user->delete();

        $this->assertSoftDeleted('users', ['id' => $user->id]);
        $this->assertSame($user->id, $attempt->fresh()?->user_id);
    }

    /**
     * Send a login request from the frontend origin.
     *
     * @param  array<string, mixed>  $payload
     */
    private function login(array $payload, string $userAgent = 'MyProject Test Agent/1.0'): TestResponse
    {
        return $this->withHeader('User-Agent', $userAgent)
            ->postJson('/api/v1/login', $payload, [
                'Origin' => self::ORIGIN,
            ]);
    }
}
