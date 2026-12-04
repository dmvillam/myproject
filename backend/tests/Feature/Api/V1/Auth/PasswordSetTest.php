<?php

namespace Tests\Feature\Api\V1\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class PasswordSetTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost:3000';

    public function test_it_sets_the_password_with_a_valid_invitation_token(): void
    {
        $user = User::factory()->pending()->create([
            'email' => 'ana@my.project',
            'password' => 'internal-secret',
            'remember_token' => 'old-token',
        ]);

        $token = Password::broker()->createToken($user);

        $this->postJson('/api/v1/password-set', [
            'token' => $token,
            'email' => 'ana@my.project',
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertOk()
            ->assertJson([
                'message' => 'Contraseña establecida. Inicia sesión con tu nueva contraseña.',
            ]);

        $user->refresh();

        $this->assertTrue(Hash::check('NewSecret123', $user->password));
        $this->assertFalse(Hash::check('internal-secret', $user->password));
        $this->assertNotSame('old-token', $user->remember_token);
        $this->assertNotNull($user->email_verified_at);
        $this->assertSame(1, $user->status_id);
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
            ['id' => 'set-session-1', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time()],
            ['id' => 'set-session-2', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time()],
        ]);

        $this->postJson('/api/v1/password-set', [
            'token' => $token,
            'email' => 'ana@my.project',
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ], [
            'Origin' => self::ORIGIN,
        ])->assertOk();

        $this->assertDatabaseMissing('sessions', ['id' => 'set-session-1']);
        $this->assertDatabaseMissing('sessions', ['id' => 'set-session-2']);
    }

    public function test_an_invalid_or_expired_token_is_rejected(): void
    {
        $user = User::factory()->create(['email' => 'ana@my.project']);

        $this->postJson('/api/v1/password-set', [
            'token' => 'invalid-token',
            'email' => 'ana@my.project',
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.token.0', 'El enlace no es válido o ha caducado. Solicita uno nuevo.');

        $token = Password::broker()->createToken($user);
        $this->travel(61)->minutes();

        $this->postJson('/api/v1/password-set', [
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

        $this->postJson('/api/v1/password-set', $payload, [
            'Origin' => self::ORIGIN,
        ])->assertOk();

        $this->postJson('/api/v1/password-set', $payload, [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.token.0', 'El enlace no es válido o ha caducado. Solicita uno nuevo.');
    }

    public function test_it_validates_the_token_email_and_password(): void
    {
        $this->postJson('/api/v1/password-set', [], [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.token.0', 'El enlace no es válido. Solicita uno nuevo.')
            ->assertJsonPath('errors.email.0', 'El correo es obligatorio.')
            ->assertJsonPath('errors.password.0', 'Escribe una contraseña nueva.');

        $this->postJson('/api/v1/password-set', [
            'token' => 'token',
            'email' => 'not-an-email',
            'password' => 'short',
            'password_confirmation' => 'different',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El correo no tiene un formato válido.')
            ->assertJsonPath('errors.password.0', 'La contraseña debe tener al menos 8 caracteres.');
    }

    public function test_it_is_rate_limited(): void
    {
        $payload = [
            'token' => 'invalid-token',
            'email' => 'ana@my.project',
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ];

        for ($attempt = 0; $attempt < 10; $attempt++) {
            $this->postJson('/api/v1/password-set', $payload, [
                'Origin' => self::ORIGIN,
            ])->assertUnprocessable();
        }

        $this->postJson('/api/v1/password-set', $payload, [
            'Origin' => self::ORIGIN,
        ])
            ->assertTooManyRequests()
            ->assertHeader('Retry-After');
    }

    public function test_the_response_does_not_expose_sensitive_data(): void
    {
        $user = User::factory()->create(['email' => 'ana@my.project']);
        $token = Password::broker()->createToken($user);

        $response = $this->postJson('/api/v1/password-set', [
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
