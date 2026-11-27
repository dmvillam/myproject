<?php

namespace Tests\Feature\Api\V1\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class LogoutTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost:3000';

    public function test_logout_requires_an_authenticated_session(): void
    {
        $this->logout()->assertUnauthorized();
    }

    public function test_logout_invalidates_the_current_session(): void
    {
        User::factory()->create([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ]);

        $this->login([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ])->assertOk();

        $this->logout()->assertNoContent();

        $this->assertFalse(Auth::guard('web')->check());

        // Los guards resueltos se cachean entre peticiones dentro del mismo test.
        Auth::forgetGuards();

        $this->getJson('/api/v1/me', [
            'Origin' => self::ORIGIN,
        ])->assertUnauthorized();
    }

    public function test_logout_expires_the_remember_cookie(): void
    {
        User::factory()->create([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ]);

        $login = $this->login([
            'email' => 'admin@my.project',
            'password' => '12345678',
            'remember' => true,
        ])->assertOk();

        $recallerName = Auth::guard('web')->getRecallerName();
        $recaller = $login->getCookie($recallerName);

        $this->assertNotNull($recaller);

        $this->withCredentials()
            ->withCookie($recallerName, $recaller->getValue())
            ->postJson('/api/v1/logout', [], [
                'Origin' => self::ORIGIN,
            ])
            ->assertNoContent()
            ->assertCookieExpired($recallerName);
    }

    public function test_logout_rotates_the_remember_token(): void
    {
        $user = User::factory()->create([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ]);

        $this->login([
            'email' => 'admin@my.project',
            'password' => '12345678',
            'remember' => true,
        ])->assertOk();

        $tokenBeforeLogout = $user->fresh()?->remember_token;

        $this->logout()->assertNoContent();

        $this->assertNotSame($tokenBeforeLogout, $user->fresh()?->remember_token);
    }

    public function test_logout_does_not_record_a_login_attempt(): void
    {
        User::factory()->create([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ]);

        $this->login([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ])->assertOk();

        $this->assertDatabaseCount('login_attempts', 1);

        $this->logout()->assertNoContent();

        $this->assertDatabaseCount('login_attempts', 1);
    }

    /**
     * Send a login request from the frontend origin.
     *
     * @param  array<string, mixed>  $payload
     */
    private function login(array $payload): TestResponse
    {
        return $this->postJson('/api/v1/login', $payload, [
            'Origin' => self::ORIGIN,
        ]);
    }

    /**
     * Send a logout request from the frontend origin.
     */
    private function logout(): TestResponse
    {
        return $this->postJson('/api/v1/logout', [], [
            'Origin' => self::ORIGIN,
        ]);
    }
}
