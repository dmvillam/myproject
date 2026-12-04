<?php

namespace Tests\Feature\Api\V1\Permissions;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RolePermissionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_read_or_write_role_permissions(): void
    {
        $this->getJson('/api/v1/roles/'.Role::OPERATOR_ID.'/permissions')->assertUnauthorized();

        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID.'/permissions', [
            'permissions' => [],
        ])->assertUnauthorized();
    }

    public function test_it_returns_the_matrix_for_a_role(): void
    {
        $this->actingAsAdministrator();

        $this->getJson('/api/v1/roles/'.Role::OPERATOR_ID.'/permissions')
            ->assertOk()
            ->assertJsonPath('role.id', Role::OPERATOR_ID)
            ->assertJsonPath('role.name', 'Operario')
            ->assertJsonPath('permissions', ['system.users.visible'])
            ->assertJsonPath('disabled', [])
            ->assertJsonCount(3, 'modules')
            ->assertJsonCount(4, 'headers')
            ->assertJsonPath('headers.0.key', 'visible')
            ->assertJsonPath('headers.2.key', 'update');
    }

    public function test_it_replaces_the_role_permissions(): void
    {
        $this->actingAsAdministrator();

        $response = $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID.'/permissions', [
            'permissions' => [
                'system.users.visible',
                'system.users.create',
                'system.users.create',
            ],
        ])
            ->assertOk()
            ->assertJsonPath('permissions', [
                'system.users.visible',
                'system.users.create',
            ]);

        $ids = Permission::query()
            ->whereIn('label', ['system.users.visible', 'system.users.create'])
            ->pluck('id')
            ->all();

        $this->assertSame(2, count($response->json('permissions')));
        $this->assertSame(2, Role::query()->findOrFail(Role::OPERATOR_ID)->permissions()->count());

        foreach ($ids as $id) {
            $this->assertDatabaseHas('permission_role', [
                'role_id' => Role::OPERATOR_ID,
                'permission_id' => $id,
            ]);
        }
    }

    public function test_it_can_clear_all_role_permissions(): void
    {
        $this->actingAsAdministrator();

        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID.'/permissions', [
            'permissions' => [],
        ])
            ->assertOk()
            ->assertJsonPath('permissions', []);

        $this->assertSame(0, Role::query()->findOrFail(Role::OPERATOR_ID)->permissions()->count());
    }

    public function test_it_rejects_an_unknown_permission_label(): void
    {
        $this->actingAsAdministrator();

        $response = $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID.'/permissions', [
            'permissions' => ['system.users.unknown'],
        ])->assertUnprocessable();

        $errors = $response->json('errors');

        $this->assertSame('El permiso indicado no existe.', $errors['permissions.0'][0]);
    }

    public function test_it_rejects_a_disabled_permission_label(): void
    {
        Permission::query()
            ->where('label', 'system.users.create')
            ->update(['enable' => false]);

        $this->actingAsAdministrator();

        $response = $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID.'/permissions', [
            'permissions' => ['system.users.create'],
        ])->assertUnprocessable();

        $errors = $response->json('errors');

        $this->assertSame('El permiso indicado no está disponible.', $errors['permissions.0'][0]);
    }

    public function test_the_administrator_matrix_is_read_only(): void
    {
        $this->actingAsAdministrator();

        $this->getJson('/api/v1/roles/'.Role::ADMINISTRATOR_ID.'/permissions')
            ->assertOk()
            ->assertJsonCount(8, 'permissions');

        $this->putJson('/api/v1/roles/'.Role::ADMINISTRATOR_ID.'/permissions', [
            'permissions' => ['system.users.visible'],
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.role.0', 'El rol Administrador siempre tiene todos los permisos habilitados.');
    }

    public function test_an_operator_cannot_read_or_write_permissions(): void
    {
        $this->actingAsOperator();

        $this->getJson('/api/v1/roles/'.Role::OPERATOR_ID.'/permissions')
            ->assertForbidden()
            ->assertJsonPath('message', 'No tienes permiso para editar registros en esta sección.');

        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID.'/permissions', [
            'permissions' => [],
        ])->assertForbidden();
    }

    public function test_an_unknown_role_returns_not_found(): void
    {
        $this->actingAsAdministrator();

        $this->getJson('/api/v1/roles/999/permissions')
            ->assertNotFound()
            ->assertJsonPath('message', 'Rol no encontrado.');

        $this->putJson('/api/v1/roles/999/permissions', [
            'permissions' => [],
        ])->assertNotFound();
    }
}
