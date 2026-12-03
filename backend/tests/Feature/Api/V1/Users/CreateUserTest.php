<?php

namespace Tests\Feature\Api\V1\Users;

use App\Models\Role;
use App\Models\User;
use App\Notifications\UserCredentialsNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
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

    public function test_it_creates_a_user_and_emails_the_generated_password(): void
    {
        Notification::fake();

        $this->actingAs(User::factory()->create());

        $response = $this->postJson('/api/v1/users', [
            'name' => '  Ana Ruiz  ',
            'email' => '  ANA@My.Project ',
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertCreated()
            ->assertJsonPath('user.name', 'Ana Ruiz')
            ->assertJsonPath('user.email', 'ana@my.project')
            ->assertJsonPath('user.email_verified', true)
            ->assertJsonPath('user.role.id', Role::OPERATOR_ID)
            ->assertJsonPath('user.role.name', 'Operario')
            ->assertJsonPath('email_sent', true)
            ->assertJsonMissingPath('generated_password')
            ->assertJsonMissingPath('user.password')
            ->assertJsonMissingPath('user.remember_token');

        $user = User::query()->where('email', 'ana@my.project')->sole();

        $this->assertNotNull($user->email_verified_at);
        $this->assertSame($response->json('user.id'), $user->id);

        Notification::assertSentTo(
            $user,
            UserCredentialsNotification::class,
            function (UserCredentialsNotification $notification) use ($user): bool {
                return Hash::check($notification->password, $user->password);
            },
        );
    }

    public function test_a_provided_password_is_rejected(): void
    {
        Notification::fake();

        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
            'role_id' => Role::OPERATOR_ID,
            'password' => 'Secret123',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.password.0', 'La contraseña se genera automáticamente y se envía por correo.');

        $this->assertDatabaseMissing('users', ['email' => 'ana@my.project']);
    }

    public function test_name_is_required(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', [
            'email' => 'ana@my.project',
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'El nombre es obligatorio.');
    }

    public function test_name_cannot_exceed_255_characters(): void
    {
        $this->actingAs(User::factory()->create());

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
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El correo es obligatorio.');
    }

    public function test_email_must_be_valid(): void
    {
        $this->actingAs(User::factory()->create());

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
        $this->actingAs(User::factory()->create());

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

        $this->actingAs(User::factory()->create());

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

        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
            'role_id' => Role::OPERATOR_ID,
        ])->assertCreated();

        $this->assertSame(2, User::withTrashed()->where('email', 'ana@my.project')->count());
    }

    public function test_the_created_user_can_log_in_with_the_emailed_password(): void
    {
        Notification::fake();

        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
            'role_id' => Role::OPERATOR_ID,
        ])->assertCreated();

        $user = User::query()->where('email', 'ana@my.project')->sole();
        $password = null;

        Notification::assertSentTo(
            $user,
            UserCredentialsNotification::class,
            function (UserCredentialsNotification $notification) use (&$password): bool {
                $password = $notification->password;

                return true;
            },
        );

        $this->assertIsString($password);

        $this->app['auth']->forgetGuards();
        $this->app['auth']->shouldUse('web');

        $this->postJson('/api/v1/login', [
            'email' => 'ana@my.project',
            'password' => $password,
        ], [
            'Origin' => 'http://localhost:3000',
        ])->assertOk();
    }
}
