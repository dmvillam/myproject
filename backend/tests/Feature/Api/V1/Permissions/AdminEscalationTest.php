<?php

namespace Tests\Feature\Api\V1\Permissions;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AdminEscalationTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_non_root_cannot_assign_the_root_role(): void
    {
        Notification::fake();

        $role = $this->roleWith('system.users.create');
        $this->actingAs(User::factory()->withRole($role)->create());

        $this->postJson('/api/v1/users', [
            'name' => 'Nueva cuenta',
            'email' => 'nueva@my.project',
            'role_id' => Role::ROOT_ID,
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Solo el rol root puede asignar el rol root.');
    }

    public function test_a_non_root_cannot_assign_the_administrator_role(): void
    {
        Notification::fake();

        $role = $this->roleWith('system.users.create');
        $this->actingAs(User::factory()->withRole($role)->create());

        $this->postJson('/api/v1/users', [
            'name' => 'Nueva cuenta',
            'email' => 'nueva@my.project',
            'role_id' => Role::ADMINISTRATOR_ID,
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Solo el rol root puede asignar el rol Administrador.');
    }

    public function test_a_non_root_cannot_change_a_root_account(): void
    {
        $role = $this->roleWith('system.users.update');
        $this->actingAs(User::factory()->withRole($role)->create());

        $target = User::factory()->root()->create();

        $this->patchJson("/api/v1/users/{$target->id}", [
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Solo el rol root puede cambiar el rol de una cuenta root.');
    }

    public function test_a_non_root_cannot_change_an_administrator_account(): void
    {
        $role = $this->roleWith('system.users.update');
        $this->actingAs(User::factory()->withRole($role)->create());

        $target = User::factory()->administrator()->create();

        $this->patchJson("/api/v1/users/{$target->id}", [
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Solo el rol root puede cambiar el rol de una cuenta administradora.');
    }

    public function test_a_non_root_cannot_delete_a_root_or_administrator_account(): void
    {
        $role = $this->roleWith('system.users.delete');
        $this->actingAs(User::factory()->withRole($role)->create());

        $root = User::factory()->root()->create();
        $administrator = User::factory()->administrator()->create();

        $this->deleteJson('/api/v1/users', ['ids' => [$root->id]])
            ->assertForbidden()
            ->assertJsonPath('message', 'Solo el rol root puede borrar a una cuenta root.');

        $this->deleteJson('/api/v1/users', ['ids' => [$administrator->id]])
            ->assertForbidden()
            ->assertJsonPath('message', 'Solo el rol root puede borrar a una cuenta administradora.');

        $this->assertDatabaseHas('users', ['id' => $root->id, 'deleted_at' => null]);
        $this->assertDatabaseHas('users', ['id' => $administrator->id, 'deleted_at' => null]);
    }

    public function test_root_can_assign_change_and_delete_root_and_administrator_accounts(): void
    {
        Notification::fake();

        $this->actingAsRoot();

        $rootTarget = $this->postJson('/api/v1/users', [
            'name' => 'Segundo root',
            'email' => 'root2@my.project',
            'role_id' => Role::ROOT_ID,
        ])->assertCreated();

        $administratorTarget = $this->postJson('/api/v1/users', [
            'name' => 'Administradora',
            'email' => 'admin@my.project',
            'role_id' => Role::ADMINISTRATOR_ID,
        ])->assertCreated();

        $rootTargetId = $rootTarget->json('user.id');
        $administratorTargetId = $administratorTarget->json('user.id');

        $this->patchJson("/api/v1/users/{$rootTargetId}", [
            'role_id' => Role::OPERATOR_ID,
        ])->assertOk()->assertJsonPath('user.role.id', Role::OPERATOR_ID);

        $this->patchJson("/api/v1/users/{$administratorTargetId}", [
            'role_id' => Role::OPERATOR_ID,
        ])->assertOk()->assertJsonPath('user.role.id', Role::OPERATOR_ID);

        $this->deleteJson('/api/v1/users', ['ids' => [$rootTargetId]])
            ->assertOk()
            ->assertJsonPath('deleted', 1);

        $this->deleteJson('/api/v1/users', ['ids' => [$administratorTargetId]])
            ->assertOk()
            ->assertJsonPath('deleted', 1);
    }

    public function test_the_root_role_cannot_be_deleted(): void
    {
        $this->actingAsRoot();

        $this->deleteJson('/api/v1/roles/'.Role::ROOT_ID)
            ->assertUnprocessable()
            ->assertJsonPath('errors.role.0', 'El rol root no se puede borrar.');

        $this->assertDatabaseHas('roles', ['id' => Role::ROOT_ID]);
    }

    public function test_the_root_role_can_be_renamed(): void
    {
        $this->actingAsRoot();

        $this->putJson('/api/v1/roles/'.Role::ROOT_ID, [
            'name' => 'Root',
            'description' => 'Acceso total.',
        ])
            ->assertOk()
            ->assertJsonPath('role.name', 'Root');

        $this->assertDatabaseHas('roles', ['id' => Role::ROOT_ID, 'name' => 'Root']);
    }

    public function test_a_non_root_cannot_rename_the_root_role(): void
    {
        $role = $this->roleWith('system.roles.update');
        $this->actingAs(User::factory()->withRole($role)->create());

        $this->putJson('/api/v1/roles/'.Role::ROOT_ID, [
            'name' => 'root falso',
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Solo el rol root puede gestionar el rol root.');
    }

    public function test_a_non_root_cannot_edit_or_delete_the_administrator_role(): void
    {
        $role = $this->roleWith(
            'system.roles.update',
            'system.roles.delete',
        );
        $this->actingAs(User::factory()->withRole($role)->create());

        $this->putJson('/api/v1/roles/'.Role::ADMINISTRATOR_ID, [
            'name' => 'Administrador limitado',
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Solo el rol root puede gestionar el rol Administrador.');

        $this->deleteJson('/api/v1/roles/'.Role::ADMINISTRATOR_ID)
            ->assertForbidden()
            ->assertJsonPath('message', 'Solo el rol root puede gestionar el rol Administrador.');
    }

    public function test_root_can_edit_and_delete_the_administrator_role(): void
    {
        $this->actingAsRoot();

        $this->putJson('/api/v1/roles/'.Role::ADMINISTRATOR_ID, [
            'name' => 'Administrador limitado',
        ])
            ->assertOk()
            ->assertJsonPath('role.name', 'Administrador limitado');

        $this->deleteJson('/api/v1/roles/'.Role::ADMINISTRATOR_ID)
            ->assertNoContent();

        $this->assertDatabaseMissing('roles', ['id' => Role::ADMINISTRATOR_ID]);
    }

    /**
     * @param  array<int, string>  ...$labels
     */
    private function roleWith(string ...$labels): Role
    {
        $role = Role::factory()->create();
        $ids = Permission::query()
            ->whereIn('label', $labels)
            ->pluck('id')
            ->all();

        $role->permissions()->sync($ids);

        return $role;
    }
}
