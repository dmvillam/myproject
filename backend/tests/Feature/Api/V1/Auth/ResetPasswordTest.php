<?php

namespace Tests\Feature\Api\V1\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class ResetPasswordTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost:3000';

    public function test_it_resets_the_password_with_a_valid_token(): void
    {
        $user = User::factory()->create([
            'email' => 'ana@my.project',
            'password' => 'OldSecret123',
            'remember_token' => 'old-token',
        ]);

        $token = Password::broker()->createToken($user);

        $this->postJson('/api/v1/reset-password', [
            'token' => $token,
            'email' => 'ana@my.project',
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertOk()
            ->assertJson([
                'message' => 'Contraseña actualizada. Inicia sesión con tu nueva contraseña.',
            ]);

        $user->refresh();

        $this->assertTrue(Hash::check('NewSecret123', $user->password));
        $this->assertFalse(Hash::check('OldSecret123', $user->password));
        $this->assertNotSame('old-token', $user->remember_token);
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => 'ana@my.project']);

        $this->assertTrue(Auth::guard('web')->attempt([
            'email' => 'ana@my.project',
            'password' => 'NewSecret123',
        ]));
    }

    public function test_it_revokes_the_user_sessions(): void
    {
        config(['session.driver' => 'database', 'session.table' => 'sessions']);

        $user = User::factory()->create(['email' => 'ana@my.project']);
        $token = Password::broker()->createToken($user);

        DB::table('sessions')->insert([
            ['id' => 'reset-session-1', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time()],
            ['id' => 'reset-session-2', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time()],
        ]);

        $this->postJson('/api/v1/reset-password', [
            'token' => $token,
            'email' => 'ana@my.project',
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ], [
            'Origin' => self::ORIGIN,
        ])->assertOk();

        $this->assertDatabaseMissing('sessions', ['id' => 'reset-session-1']);
        $this->assertDatabaseMissing('sessions', ['id' => 'reset-session-2']);
    }

    public function test_an_invalid_token_is_rejected(): void
    {
        $user = User::factory()->create(['email' => 'ana@my.project']);

        $this->postJson('/api/v1/reset-password', [
            'token' => 'invalid-token',
            'email' => 'ana@my.project',
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.token.0', 'El enlace no es válido o ha caducado. Solicita uno nuevo.');

        $this->assertTrue(Hash::check('password', $user->fresh()->password));
    }

    public function test_an_expired_token_is_rejected(): void
    {
        $user = User::factory()->create(['email' => 'ana@my.project']);
        $token = Password::broker()->createToken($user);

        $this->travel(61)->minutes();

        $this->postJson('/api/v1/reset-password', [
            'token' => $token,
            'email' => 'ana@my.project',
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.token.0', 'El enlace no es válido o ha caducado. Solicita uno nuevo.');
    }

    public function test_a_used_token_cannot_be_reused(): void
    {
        $user = User::factory()->create(['email' => 'ana@my.project']);
        $token = Password::broker()->createToken($user);

        $payload = [
            'token' => $token,
            'email' => 'ana@my.project',
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ];

        $this->postJson('/api/v1/reset-password', $payload, [
            'Origin' => self::ORIGIN,
        ])->assertOk();

        $this->postJson('/api/v1/reset-password', $payload, [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.token.0', 'El enlace no es válido o ha caducado. Solicita uno nuevo.');
    }

    public function test_an_unknown_email_is_rejected_with_the_generic_message(): void
    {
        $user = User::factory()->create(['email' => 'ana@my.project']);
        $token = Password::broker()->createToken($user);

        $this->postJson('/api/v1/reset-password', [
            'token' => $token,
            'email' => 'missing@my.project',
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.token.0', 'El enlace no es válido o ha caducado. Solicita uno nuevo.');
    }

    public function test_it_validates_the_token_and_the_email(): void
    {
        $this->postJson('/api/v1/reset-password', [], [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.token.0', 'El enlace no es válido. Solicita uno nuevo.')
            ->assertJsonPath('errors.email.0', 'El correo es obligatorio.');

        $this->postJson('/api/v1/reset-password', [
            'token' => 'token',
            'email' => 'not-an-email',
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El correo no tiene un formato válido.');
    }

    public function test_it_validates_the_password(): void
    {
        $user = User::factory()->create(['email' => 'ana@my.project']);
        $token = Password::broker()->createToken($user);

        $this->postJson('/api/v1/reset-password', [
            'token' => $token,
            'email' => 'ana@my.project',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.password.0', 'Escribe una contraseña nueva.');

        $this->postJson('/api/v1/reset-password', [
            'token' => $token,
            'email' => 'ana@my.project',
            'password' => 'short',
            'password_confirmation' => 'short',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.password.0', 'La contraseña debe tener al menos 8 caracteres.');

        $this->postJson('/api/v1/reset-password', [
            'token' => $token,
            'email' => 'ana@my.project',
            'password' => 'NewSecret123',
            'password_confirmation' => 'Different123',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.password.0', 'Las contraseñas no coinciden.');

        $this->postJson('/api/v1/reset-password', [
            'token' => $token,
            'email' => 'ana@my.project',
            'password' => str_repeat('a', 256),
            'password_confirmation' => str_repeat('a', 256),
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.password.0', 'La contraseña no puede superar los 255 caracteres.');
    }

    public function test_it_is_rate_limited(): void
    {
        $user = User::factory()->create(['email' => 'ana@my.project']);

        $payload = [
            'token' => 'invalid-token',
            'email' => 'ana@my.project',
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ];

        for ($attempt = 0; $attempt < 10; $attempt++) {
            $this->postJson('/api/v1/reset-password', $payload, [
                'Origin' => self::ORIGIN,
            ])->assertUnprocessable();
        }

        $this->postJson('/api/v1/reset-password', $payload, [
            'Origin' => self::ORIGIN,
        ])
            ->assertTooManyRequests()
            ->assertHeader('Retry-After');
    }

    public function test_the_response_does_not_expose_sensitive_data(): void
    {
        $user = User::factory()->create(['email' => 'ana@my.project']);
        $token = Password::broker()->createToken($user);

        $response = $this->postJson('/api/v1/reset-password', [
            'token' => $token,
            'email' => 'ana@my.project',
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ], [
            'Origin' => self::ORIGIN,
        ])->assertOk();

        $response
            ->assertJsonMissingPath('password')
            ->assertJsonMissingPath('token')
            ->assertJsonMissingPath('remember_token');

        $this->assertStringNotContainsString($token, $response->getContent());
        $this->assertStringNotContainsString('NewSecret123', $response->getContent());
    }
}
