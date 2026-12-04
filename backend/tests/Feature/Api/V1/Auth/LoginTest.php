<?php

namespace Tests\Feature\Api\V1\Auth;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class LoginTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost:3000';

    public function test_users_can_log_in_with_valid_credentials(): void
    {
        $user = User::factory()->withRole(Role::query()->findOrFail(Role::ROOT_ID))->create([
            'name' => 'root',
            'email' => 'admin@my.project',
            'password' => '12345678',
        ]);

        $response = $this->login([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ]);

        $response
            ->assertOk()
            ->assertJson([
                'user' => [
                    'id' => $user->id,
                    'name' => 'root',
                    'email' => 'admin@my.project',
                    'role' => [
                        'id' => Role::ROOT_ID,
                        'name' => 'root',
                    ],
                    'permissions' => [
                        'system.users.visible',
                        'system.users.create',
                        'system.users.update',
                        'system.users.delete',
                        'system.roles.visible',
                        'system.roles.create',
                        'system.roles.update',
                        'system.roles.delete',
                    ],
                ],
            ])
            ->assertJsonMissingPath('user.password')
            ->assertJsonMissingPath('user.remember_token');

        $this->assertAuthenticatedAs($user);
    }

    public function test_login_normalizes_the_email(): void
    {
        User::factory()->create([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ]);

        $this->login([
            'email' => '  ADMIN@My.Project ',
            'password' => '12345678',
        ])->assertOk();
    }

    public function test_pending_users_cannot_log_in(): void
    {
        User::factory()->pending()->create([
            'email' => 'pending@my.project',
            'password' => '12345678',
        ]);

        $this->login([
            'email' => 'pending@my.project',
            'password' => '12345678',
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Debes establecer tu contraseña desde el enlace que enviamos a tu correo.');

        $this->assertGuest();
    }

    public function test_inactive_users_cannot_log_in(): void
    {
        User::factory()->inactive()->create([
            'email' => 'inactive@my.project',
            'password' => '12345678',
        ]);

        $this->login([
            'email' => 'inactive@my.project',
            'password' => '12345678',
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Tu cuenta está inactiva. Contacta con un administrador.');

        $this->assertGuest();
    }

    public function test_users_cannot_log_in_with_an_invalid_password(): void
    {
        User::factory()->create([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ]);

        $this->login([
            'email' => 'admin@my.project',
            'password' => 'incorrect-password',
        ])
            ->assertUnauthorized()
            ->assertJson([
                'message' => 'Correo o contraseña incorrectos.',
            ]);

        $this->assertGuest();
    }

    public function test_unknown_email_returns_the_same_generic_error(): void
    {
        $this->login([
            'email' => 'missing@my.project',
            'password' => '12345678',
        ])
            ->assertUnauthorized()
            ->assertJson([
                'message' => 'Correo o contraseña incorrectos.',
            ]);
    }

    public function test_login_requires_email_and_password(): void
    {
        $this->login([])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_remember_flag_issues_the_persistent_cookie(): void
    {
        User::factory()->create([
            'email' => 'admin@my.project',
            'password' => '12345678',
        ]);

        $response = $this->login([
            'email' => 'admin@my.project',
            'password' => '12345678',
            'remember' => true,
        ])->assertOk();

        $response->assertCookie(Auth::guard()->getRecallerName());
    }

    public function test_login_is_rate_limited_after_five_attempts(): void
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
        ])
            ->assertTooManyRequests()
            ->assertHeader('Retry-After');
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
}
