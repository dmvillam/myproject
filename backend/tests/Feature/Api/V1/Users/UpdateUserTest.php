<?php

namespace Tests\Feature\Api\V1\Users;

use App\Actions\RevokeUserSessions;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Notifications\UserPasswordResetNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class UpdateUserTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_update_users(): void
    {
        $user = User::factory()->create();

        $this->patchJson("/api/v1/users/{$user->id}", ['name' => 'Nuevo'])
            ->assertUnauthorized();
    }

    public function test_it_returns_not_found_for_an_unknown_user(): void
    {
        $this->actingAsRoot();

        $this->patchJson('/api/v1/users/999', ['name' => 'Nuevo'])
            ->assertNotFound()
            ->assertJsonPath('message', 'Usuario no encontrado.');
    }

    public function test_it_updates_the_name(): void
    {
        $user = User::factory()->create(['name' => 'Ana']);
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", ['name' => '  Ana Ruiz  '])
            ->assertOk()
            ->assertJsonPath('user.name', 'Ana Ruiz');

        $this->assertSame('Ana Ruiz', $user->fresh()->name);
    }

    public function test_it_updates_and_normalizes_the_email(): void
    {
        $user = User::factory()->create(['email' => 'ana@my.project']);
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", ['email' => '  ANA.RUIZ@My.Project '])
            ->assertOk()
            ->assertJsonPath('user.email', 'ana.ruiz@my.project');

        $this->assertSame('ana.ruiz@my.project', $user->fresh()->email);
    }

    public function test_it_updates_the_name_using_the_field_and_value_notation(): void
    {
        $user = User::factory()->create(['name' => 'Ana']);
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", [
            'field' => 'name',
            'value' => '  Ana Ruiz  ',
        ])
            ->assertOk()
            ->assertJsonPath('user.name', 'Ana Ruiz');

        $this->assertSame('Ana Ruiz', $user->fresh()->name);
    }

    public function test_it_updates_the_email_using_the_field_and_value_notation(): void
    {
        $user = User::factory()->create(['email' => 'ana@my.project']);
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", [
            'field' => 'email',
            'value' => '  ANA.RUIZ@My.Project ',
        ])
            ->assertOk()
            ->assertJsonPath('user.email', 'ana.ruiz@my.project');

        $this->assertSame('ana.ruiz@my.project', $user->fresh()->email);
    }

    public function test_it_rejects_an_unknown_field(): void
    {
        $user = User::factory()->create();
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", [
            'field' => 'password',
            'value' => 'NewSecret123',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.field.0', 'El campo debe ser name, email o role_id.');
    }

    public function test_it_requires_a_value_when_the_field_is_present(): void
    {
        $user = User::factory()->create();
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", ['field' => 'name'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.value.0', 'El valor es obligatorio.');
    }

    public function test_the_value_must_be_text(): void
    {
        $user = User::factory()->create();
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", [
            'field' => 'name',
            'value' => ['Ana'],
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.value.0', 'El valor debe ser texto.');
    }

    public function test_it_updates_the_role_using_the_field_and_value_notation(): void
    {
        $user = User::factory()->withRole(Role::query()->findOrFail(Role::OPERATOR_ID))->create([
            'name' => 'Ana',
        ]);
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", [
            'field' => 'role_id',
            'value' => (string) Role::ADMINISTRATOR_ID,
        ])
            ->assertOk()
            ->assertJsonPath('user.role.id', Role::ADMINISTRATOR_ID)
            ->assertJsonPath('user.role.name', 'Administrador');

        $this->assertSame(Role::ADMINISTRATOR_ID, $user->fresh()->role_id);
    }

    public function test_it_updates_the_role_directly(): void
    {
        $user = User::factory()->withRole(Role::query()->findOrFail(Role::OPERATOR_ID))->create();
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", [
            'role_id' => Role::ADMINISTRATOR_ID,
        ])
            ->assertOk()
            ->assertJsonPath('user.role.id', Role::ADMINISTRATOR_ID);

        $this->assertSame(Role::ADMINISTRATOR_ID, $user->fresh()->role_id);
    }

    public function test_it_rejects_an_unknown_role(): void
    {
        $user = User::factory()->withRole(Role::query()->findOrFail(Role::OPERATOR_ID))->create();
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", [
            'field' => 'role_id',
            'value' => '999',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.role_id.0', 'El rol seleccionado no existe.');

        $this->assertSame(Role::OPERATOR_ID, $user->fresh()->role_id);
    }

    public function test_it_rejects_a_non_numeric_role_value(): void
    {
        $user = User::factory()->create();
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", [
            'field' => 'role_id',
            'value' => 'Operario',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.value.0', 'El rol debe ser un número entero.');
    }

    public function test_it_rejects_a_null_role(): void
    {
        $user = User::factory()->create();
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", ['role_id' => null])
            ->assertUnprocessable()
            ->assertJsonPath('errors.role_id.0', 'El rol es obligatorio.');
    }

    public function test_it_allows_keeping_the_same_role(): void
    {
        $user = User::factory()->withRole(Role::query()->findOrFail(Role::OPERATOR_ID))->create();
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", [
            'role_id' => Role::OPERATOR_ID,
        ])->assertOk();
    }

    public function test_changing_the_role_does_not_rotate_the_remember_token(): void
    {
        $user = User::factory()->create([
            'role_id' => Role::OPERATOR_ID,
            'remember_token' => 'old-token',
        ]);
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", [
            'role_id' => Role::ADMINISTRATOR_ID,
        ])->assertOk();

        $this->assertSame('old-token', $user->fresh()->remember_token);
    }

    public function test_it_allows_keeping_the_same_email(): void
    {
        $user = User::factory()->create(['email' => 'ana@my.project']);
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", ['email' => 'ana@my.project'])
            ->assertOk();
    }

    public function test_it_rejects_an_email_used_by_another_user(): void
    {
        User::factory()->create(['email' => 'other@my.project']);
        $user = User::factory()->create(['email' => 'ana@my.project']);
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", ['email' => 'other@my.project'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'Ese correo ya está registrado.');
    }

    public function test_it_accepts_the_email_of_a_soft_deleted_user(): void
    {
        $deleted = User::factory()->create(['email' => 'other@my.project']);
        $deleted->delete();

        $user = User::factory()->create(['email' => 'ana@my.project']);
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", ['email' => 'other@my.project'])
            ->assertOk()
            ->assertJsonPath('user.email', 'other@my.project');

        $this->assertSame('other@my.project', $user->fresh()->email);
    }

    public function test_it_returns_not_found_for_a_soft_deleted_user(): void
    {
        $deleted = User::factory()->create();
        $deleted->delete();

        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$deleted->id}", ['name' => 'Nuevo'])
            ->assertNotFound()
            ->assertJsonPath('message', 'Usuario no encontrado.');
    }

    public function test_it_validates_the_email_and_name(): void
    {
        $user = User::factory()->create();
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", ['email' => 'bad'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El correo no tiene un formato válido.');

        $this->patchJson("/api/v1/users/{$user->id}", ['name' => ''])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'El nombre es obligatorio.');

        $this->patchJson("/api/v1/users/{$user->id}", ['name' => str_repeat('a', 256)])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'El nombre no puede superar los 255 caracteres.');
    }

    public function test_it_requires_at_least_one_field(): void
    {
        $user = User::factory()->create();
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", [])
            ->assertUnprocessable()
            ->assertJsonPath('errors.payload.0', 'No hay cambios que guardar.');
    }

    public function test_only_root_can_reset_passwords(): void
    {
        $role = Role::factory()->create();
        $role->permissions()->sync(
            Permission::query()
                ->where('label', 'system.users.update')
                ->pluck('id')
                ->all(),
        );

        $this->actingAs(User::factory()->withRole($role)->create());

        $target = User::factory()->create();

        $this->patchJson("/api/v1/users/{$target->id}", ['password' => 'NewSecret123'])
            ->assertForbidden()
            ->assertJsonPath('message', 'Solo el rol root puede restablecer contraseñas.');

        $this->assertTrue(Hash::check('password', $target->fresh()->password));
    }

    public function test_it_validates_the_password(): void
    {
        $user = User::factory()->create();
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", ['password' => 'short'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.password.0', 'La contraseña debe tener al menos 8 caracteres.');

        $this->patchJson("/api/v1/users/{$user->id}", ['password' => ''])
            ->assertUnprocessable()
            ->assertJsonPath('errors.password.0', 'La contraseña no puede estar vacía.');

        $this->patchJson("/api/v1/users/{$user->id}", ['password' => str_repeat('a', 256)])
            ->assertUnprocessable()
            ->assertJsonPath('errors.password.0', 'La contraseña no puede superar los 255 caracteres.');
    }

    public function test_it_updates_the_password_and_rotates_the_remember_token(): void
    {
        Notification::fake();

        $user = User::factory()->create([
            'password' => 'OldSecret123',
            'remember_token' => 'old-token',
        ]);
        DB::table('password_reset_tokens')->insert([
            'email' => $user->email,
            'token' => 'old-token-hash',
            'created_at' => now(),
        ]);
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", ['password' => 'NewSecret123'])
            ->assertOk()
            ->assertJsonPath('email_sent', true)
            ->assertJsonMissingPath('user.password');

        $user->refresh();

        $this->assertTrue(Hash::check('NewSecret123', $user->password));
        $this->assertNotSame('old-token', $user->remember_token);
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => $user->email]);

        Notification::assertSentTo(
            $user,
            UserPasswordResetNotification::class,
            fn (UserPasswordResetNotification $notification): bool => $notification->password === 'NewSecret123',
        );
    }

    public function test_updating_the_name_does_not_rotate_the_remember_token(): void
    {
        $user = User::factory()->create(['remember_token' => 'old-token']);
        $this->actingAsRoot();

        $this->patchJson("/api/v1/users/{$user->id}", ['name' => 'Nuevo nombre'])
            ->assertOk();

        $this->assertSame('old-token', $user->fresh()->remember_token);
    }

    public function test_a_password_change_revokes_the_user_sessions(): void
    {
        config(['session.driver' => 'database', 'session.table' => 'sessions']);

        $target = User::factory()->create();
        $this->actingAsRoot();

        DB::table('sessions')->insert([
            ['id' => 'target-session-1', 'user_id' => $target->id, 'payload' => '', 'last_activity' => time()],
            ['id' => 'target-session-2', 'user_id' => $target->id, 'payload' => '', 'last_activity' => time()],
        ]);

        $this->patchJson("/api/v1/users/{$target->id}", ['password' => 'NewSecret123'])
            ->assertOk();

        $this->assertDatabaseMissing('sessions', ['id' => 'target-session-1']);
        $this->assertDatabaseMissing('sessions', ['id' => 'target-session-2']);
    }

    public function test_revoke_user_sessions_keeps_the_current_session(): void
    {
        config(['session.driver' => 'database', 'session.table' => 'sessions']);

        $user = User::factory()->create();

        DB::table('sessions')->insert([
            ['id' => 'keep-session', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time()],
            ['id' => 'drop-session', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time()],
        ]);

        app(RevokeUserSessions::class)->handle($user, 'keep-session');

        $this->assertDatabaseHas('sessions', ['id' => 'keep-session']);
        $this->assertDatabaseMissing('sessions', ['id' => 'drop-session']);
    }
}
