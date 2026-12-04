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

    public function test_a_non_administrator_cannot_assign_the_administrator_role(): void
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
            ->assertJsonPath('message', 'Solo un administrador puede asignar el rol Administrador.');
    }

    public function test_a_non_administrator_cannot_change_an_administrator_role(): void
    {
        $role = $this->roleWith('system.users.update');
        $this->actingAs(User::factory()->withRole($role)->create());

        $target = User::factory()->administrator()->create();

        $this->patchJson("/api/v1/users/{$target->id}", [
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Solo un administrador puede cambiar el rol de un administrador.');
    }

    public function test_a_non_administrator_cannot_delete_an_administrator(): void
    {
        $role = $this->roleWith('system.users.delete');
        $this->actingAs(User::factory()->withRole($role)->create());

        $target = User::factory()->administrator()->create();

        $this->deleteJson('/api/v1/users', ['ids' => [$target->id]])
            ->assertForbidden()
            ->assertJsonPath('message', 'Solo un administrador puede borrar a un administrador.');

        $this->assertDatabaseHas('users', ['id' => $target->id, 'deleted_at' => null]);
    }

    public function test_an_administrator_can_assign_change_and_delete_administrators(): void
    {
        Notification::fake();

        $this->actingAsAdministrator();

        $response = $this->postJson('/api/v1/users', [
            'name' => 'Segunda administradora',
            'email' => 'admin2@my.project',
            'role_id' => Role::ADMINISTRATOR_ID,
        ])->assertCreated();

        $targetId = $response->json('user.id');

        $this->patchJson("/api/v1/users/{$targetId}", [
            'role_id' => Role::OPERATOR_ID,
        ])
            ->assertOk()
            ->assertJsonPath('user.role.id', Role::OPERATOR_ID);

        $this->deleteJson('/api/v1/users', ['ids' => [$targetId]])
            ->assertOk()
            ->assertJsonPath('deleted', 1);
    }

    public function test_the_administrator_role_cannot_be_deleted(): void
    {
        $this->actingAsAdministrator();

        $this->deleteJson('/api/v1/roles/'.Role::ADMINISTRATOR_ID)
            ->assertUnprocessable()
            ->assertJsonPath('errors.role.0', 'El rol Administrador no se puede borrar.');

        $this->assertDatabaseHas('roles', ['id' => Role::ADMINISTRATOR_ID]);
    }

    public function test_the_administrator_role_can_be_renamed(): void
    {
        $this->actingAsAdministrator();

        $this->putJson('/api/v1/roles/'.Role::ADMINISTRATOR_ID, [
            'name' => 'Root',
            'description' => 'Acceso total.',
        ])
            ->assertOk()
            ->assertJsonPath('role.name', 'Root');

        $this->assertDatabaseHas('roles', ['id' => Role::ADMINISTRATOR_ID, 'name' => 'Root']);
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
