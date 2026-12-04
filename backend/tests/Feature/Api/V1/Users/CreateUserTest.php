<?php

namespace Tests\Feature\Api\V1\Users;

use App\Models\Role;
use App\Models\User;
use App\Notifications\UserInvitationNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class CreateUserTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_create_users(): void
    {
        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
            'role_id' => Role::OPERATOR_ID,
        ])->assertUnauthorized();
    }

    public function test_it_creates_a_user_and_emails_an_invitation(): void
    {
        Notification::fake();

        $this->actingAsRoot();

        $response = $this->postJson('/api/v1/users', [
            'name' => '  Ana Ruiz  ',
            'email' => '  ANA@My.Project ',
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertCreated()
            ->assertJsonPath('user.name', 'Ana Ruiz')
            ->assertJsonPath('user.email', 'ana@my.project')
            ->assertJsonPath('user.email_verified', false)
            ->assertJsonPath('user.status.id', 2)
            ->assertJsonPath('user.status.label', 'Pendiente')
            ->assertJsonPath('user.role.id', Role::OPERATOR_ID)
            ->assertJsonPath('user.role.name', 'Operario')
            ->assertJsonPath('email_sent', true)
            ->assertJsonMissingPath('generated_password')
            ->assertJsonMissingPath('user.password')
            ->assertJsonMissingPath('user.remember_token');

        $user = User::query()->where('email', 'ana@my.project')->sole();

        $this->assertNull($user->email_verified_at);
        $this->assertSame(2, $user->status_id);
        $this->assertSame($response->json('user.id'), $user->id);
        $this->assertDatabaseHas('password_reset_tokens', ['email' => 'ana@my.project']);

        Notification::assertSentTo(
            $user,
            UserInvitationNotification::class,
            function (UserInvitationNotification $notification): bool {
                return $notification->token !== '';
            },
        );
    }

    public function test_a_provided_password_is_rejected(): void
    {
        Notification::fake();

        $this->actingAsRoot();

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
            'role_id' => Role::OPERATOR_ID,
            'password' => 'Secret123',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.password.0', 'La contraseña la establece el usuario desde el correo de invitación.');

        $this->assertDatabaseMissing('users', ['email' => 'ana@my.project']);
    }

    public function test_name_is_required(): void
    {
        $this->actingAsRoot();

        $this->postJson('/api/v1/users', [
            'email' => 'ana@my.project',
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'El nombre es obligatorio.');
    }

    public function test_name_cannot_exceed_255_characters(): void
    {
        $this->actingAsRoot();

        $this->postJson('/api/v1/users', [
            'name' => str_repeat('a', 256),
            'email' => 'ana@my.project',
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'El nombre no puede superar los 255 caracteres.');
    }

    public function test_email_is_required(): void
    {
        $this->actingAsRoot();

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El correo es obligatorio.');
    }

    public function test_email_must_be_valid(): void
    {
        $this->actingAsRoot();

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'not-an-email',
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El correo no tiene un formato válido.');
    }

    public function test_an_overlong_email_is_rejected(): void
    {
        $this->actingAsRoot();

        $longEmail = str_repeat('a', 64).'@'.implode('.', array_fill(0, 4, str_repeat('b', 60))).'.com';

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => $longEmail,
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El correo no tiene un formato válido.');
    }

    public function test_email_must_be_unique(): void
    {
        User::factory()->create(['email' => 'ana@my.project']);

        $this->actingAsRoot();

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ANA@my.project',
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'Ese correo ya está registrado.');
    }

    public function test_the_email_of_a_soft_deleted_user_can_be_reused(): void
    {
        Notification::fake();

        $deleted = User::factory()->create(['email' => 'ana@my.project']);
        $deleted->delete();

        $this->assertSoftDeleted('users', ['id' => $deleted->id]);

        $this->actingAsRoot();

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
            'role_id' => Role::OPERATOR_ID,
        ])->assertCreated();

        $this->assertSame(2, User::withTrashed()->where('email', 'ana@my.project')->count());
    }

    public function test_the_created_user_can_set_a_password_from_the_invitation_and_log_in(): void
    {
        Notification::fake();

        $this->actingAsRoot();

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
            'role_id' => Role::OPERATOR_ID,
        ])->assertCreated();

        $user = User::query()->where('email', 'ana@my.project')->sole();
        $token = null;

        Notification::assertSentTo(
            $user,
            UserInvitationNotification::class,
            function (UserInvitationNotification $notification) use (&$token): bool {
                $token = $notification->token;

                return true;
            },
        );

        $this->assertIsString($token);

        $this->postJson('/api/v1/password-set', [
            'token' => $token,
            'email' => 'ana@my.project',
            'password' => 'NuevaClave123',
            'password_confirmation' => 'NuevaClave123',
        ], [
            'Origin' => 'http://localhost:3000',
        ])->assertOk();

        $user->refresh();

        $this->assertNotNull($user->email_verified_at);
        $this->assertSame(1, $user->status_id);

        $this->app['auth']->forgetGuards();
        $this->app['auth']->shouldUse('web');

        $this->postJson('/api/v1/login', [
            'email' => 'ana@my.project',
            'password' => 'NuevaClave123',
        ], [
            'Origin' => 'http://localhost:3000',
        ])->assertOk();
    }
}
