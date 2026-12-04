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
        $user = User::factory()->withRole(Role::query()->findOrFail(Role::ADMINISTRATOR_ID))->create([
            'name' => 'Administrador',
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
                    'name' => 'Administrador',
                    'email' => 'admin@my.project',
                    'role' => [
                        'id' => Role::ADMINISTRATOR_ID,
                        'name' => 'Administrador',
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
