<?php

namespace Tests\Feature\Api\V1\Permissions;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ModulePermissionTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_read_or_write_the_api(): void
    {
        $this->getJson('/api/v1/modules')->assertUnauthorized();
        $this->getJson('/api/v1/users')->assertUnauthorized();
        $this->getJson('/api/v1/roles')->assertUnauthorized();
    }

    public function test_an_operator_can_list_users_but_not_manage_them(): void
    {
        $this->actingAsOperator();
        $target = User::factory()->create();

        $this->getJson('/api/v1/users')
            ->assertOk()
            ->assertJsonPath('meta.total', 2);

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'No tienes permiso para crear registros en esta sección.');

        $this->patchJson("/api/v1/users/{$target->id}", ['name' => 'Nuevo'])
            ->assertForbidden()
            ->assertJsonPath('message', 'No tienes permiso para editar registros en esta sección.');

        $this->deleteJson('/api/v1/users', ['ids' => [$target->id]])
            ->assertForbidden()
            ->assertJsonPath('message', 'No tienes permiso para borrar registros en esta sección.');
    }

    public function test_an_operator_cannot_access_or_manage_roles(): void
    {
        $this->actingAsOperator();

        $this->getJson('/api/v1/roles')->assertForbidden();
        $this->postJson('/api/v1/roles', ['name' => 'Supervisor'])->assertForbidden();
        $this->getJson('/api/v1/roles/'.Role::OPERATOR_ID)->assertForbidden();
        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID, ['name' => 'Operario'])->assertForbidden();
        $this->deleteJson('/api/v1/roles/'.Role::OPERATOR_ID)->assertForbidden();
    }

    public function test_the_role_options_endpoint_only_returns_assignable_roles(): void
    {
        $this->actingAsOperator();

        $this->getJson('/api/v1/roles/options')
            ->assertOk()
            ->assertJsonCount(1, 'roles')
            ->assertJsonPath('roles.0.id', Role::OPERATOR_ID);
    }

    public function test_root_can_see_every_role_in_the_options(): void
    {
        $this->actingAsRoot();

        $this->getJson('/api/v1/roles/options')
            ->assertOk()
            ->assertJsonCount(3, 'roles')
            ->assertJsonPath('roles.0.id', Role::ROOT_ID)
            ->assertJsonPath('roles.1.id', Role::OPERATOR_ID)
            ->assertJsonPath('roles.2.id', Role::ADMINISTRATOR_ID);
    }

    public function test_a_user_without_role_cannot_access_business_endpoints_but_can_read_modules(): void
    {
        $this->actingAs(User::factory()->create());

        $this->getJson('/api/v1/modules')->assertOk();
        $this->getJson('/api/v1/users')->assertForbidden();
        $this->getJson('/api/v1/roles')->assertForbidden();
        $this->getJson('/api/v1/roles/options')->assertForbidden();
    }

    public function test_a_role_with_only_roles_visible_can_list_roles_but_not_manage_them(): void
    {
        $role = $this->roleWith('system.roles.visible');
        $this->actingAs(User::factory()->withRole($role)->create());

        $this->getJson('/api/v1/roles')->assertOk();
        $this->postJson('/api/v1/roles', ['name' => 'Supervisor'])->assertForbidden();
        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID, ['name' => 'Operario'])->assertForbidden();
        $this->deleteJson('/api/v1/roles/'.Role::OPERATOR_ID)->assertForbidden();
        $this->getJson('/api/v1/users')->assertForbidden();
    }

    public function test_a_role_with_only_roles_create_can_create_roles_but_not_list_them(): void
    {
        $role = $this->roleWith('system.roles.create');
        $this->actingAs(User::factory()->withRole($role)->create());

        $this->postJson('/api/v1/roles', ['name' => 'Supervisor'])->assertCreated();
        $this->getJson('/api/v1/roles')->assertForbidden();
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
