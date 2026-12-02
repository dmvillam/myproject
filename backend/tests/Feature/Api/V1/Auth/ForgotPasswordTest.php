<?php

namespace Tests\Feature\Api\V1\Auth;

use App\Models\User;
use App\Notifications\ResetPasswordNotification;
use Illuminate\Auth\Passwords\PasswordBroker;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Mockery;
use RuntimeException;
use Tests\TestCase;

class ForgotPasswordTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost:3000';

    protected function setUp(): void
    {
        parent::setUp();

        config(['app.frontend_url' => self::ORIGIN]);
    }

    public function test_it_sends_a_link_for_an_existing_user(): void
    {
        Notification::fake();

        $user = User::factory()->create(['email' => 'ana@my.project']);
        $plainToken = null;

        $this->postJson('/api/v1/forgot-password', [
            'email' => '  ANA@My.Project ',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertOk()
            ->assertJson([
                'message' => 'Si el correo está registrado, recibirás un enlace para restablecer la contraseña.',
            ]);

        Notification::assertSentTo(
            $user,
            ResetPasswordNotification::class,
            function (ResetPasswordNotification $notification) use ($user, &$plainToken): bool {
                $mail = $notification->toMail($user);
                $url = $mail->viewData['url'];
                $plainToken = $notification->token;

                $this->assertSame('Restablece tu contraseña', $mail->subject);
                $this->assertSame([
                    'html' => 'emails.reset-password',
                    'text' => 'emails.reset-password-text',
                ], $mail->view);
                $this->assertStringStartsWith(
                    self::ORIGIN.'/reset-password?',
                    $url,
                );
                $this->assertStringContainsString('token='.$notification->token, $url);
                $this->assertStringContainsString('email=ana%40my.project', $url);

                return true;
            },
        );

        $row = DB::table('password_reset_tokens')
            ->where('email', 'ana@my.project')
            ->sole();

        $this->assertIsString($plainToken);
        $this->assertNotSame($plainToken, $row->token);
        $this->assertTrue(Hash::check($plainToken, $row->token));
    }

    public function test_an_unknown_email_gets_the_same_response_without_a_notification(): void
    {
        Notification::fake();

        $this->postJson('/api/v1/forgot-password', [
            'email' => 'missing@my.project',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertOk()
            ->assertJson([
                'message' => 'Si el correo está registrado, recibirás un enlace para restablecer la contraseña.',
            ]);

        Notification::assertNothingSent();
        $this->assertDatabaseCount('password_reset_tokens', 0);
    }

    public function test_the_email_is_validated(): void
    {
        $this->postJson('/api/v1/forgot-password', [], [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El correo es obligatorio.');

        $this->postJson('/api/v1/forgot-password', ['email' => 'not-an-email'], [
            'Origin' => self::ORIGIN,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El correo no tiene un formato válido.');
    }

    public function test_it_is_rate_limited(): void
    {
        Notification::fake();

        User::factory()->create(['email' => 'ana@my.project']);

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/api/v1/forgot-password', [
                'email' => 'ana@my.project',
            ], [
                'Origin' => self::ORIGIN,
            ])->assertOk();
        }

        $this->postJson('/api/v1/forgot-password', [
            'email' => 'ana@my.project',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertTooManyRequests()
            ->assertHeader('Retry-After');
    }

    public function test_a_mail_transport_failure_keeps_the_generic_response(): void
    {
        $broker = Mockery::mock(PasswordBroker::class);
        $broker->shouldReceive('sendResetLink')
            ->once()
            ->andThrow(new RuntimeException('SMTP is down'));

        Password::shouldReceive('broker')->once()->andReturn($broker);

        $this->postJson('/api/v1/forgot-password', [
            'email' => 'ana@my.project',
        ], [
            'Origin' => self::ORIGIN,
        ])
            ->assertOk()
            ->assertJson([
                'message' => 'Si el correo está registrado, recibirás un enlace para restablecer la contraseña.',
            ]);
    }

    public function test_the_response_does_not_expose_user_data(): void
    {
        Notification::fake();

        $user = User::factory()->create([
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
        ]);

        $response = $this->postJson('/api/v1/forgot-password', [
            'email' => 'ana@my.project',
        ], [
            'Origin' => self::ORIGIN,
        ])->assertOk();

        $response
            ->assertJsonMissingPath('token')
            ->assertJsonMissingPath('user')
            ->assertJsonMissingPath('name');

        $this->assertStringNotContainsString($user->name, $response->getContent());
    }

    public function test_it_renders_the_branded_email_views(): void
    {
        $url = 'http://localhost:3000/reset-password?token=abc&email=ana%40my.project';

        $this->view('emails.reset-password', [
            'url' => $url,
            'name' => 'Ana',
            'expiresInMinutes' => 60,
        ])
            ->assertSee('Establecer nueva contraseña')
            ->assertSee('caduca en 60 minutos')
            ->assertSee($url);

        $this->view('emails.reset-password-text', [
            'url' => $url,
            'name' => 'Ana',
            'expiresInMinutes' => 60,
        ])
            ->assertSee('caduca en 60 minutos')
            ->assertSee($url);
    }
}
