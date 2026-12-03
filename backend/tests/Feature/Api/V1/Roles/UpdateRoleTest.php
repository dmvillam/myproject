<?php

namespace Tests\Feature\Api\V1\Roles;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UpdateRoleTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_update_roles(): void
    {
        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID, ['name' => 'Nuevo'])
            ->assertUnauthorized();
    }

    public function test_it_returns_not_found_for_an_unknown_role(): void
    {
        $this->actingAs(User::factory()->create());

        $this->putJson('/api/v1/roles/999', ['name' => 'Nuevo'])
            ->assertNotFound()
            ->assertJsonPath('message', 'Rol no encontrado.');
    }

    public function test_it_updates_name_and_description(): void
    {
        $this->actingAs(User::factory()->create());

        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID, [
            'name' => '  Operario de planta  ',
            'description' => '  Trabaja en planta.  ',
        ])
            ->assertOk()
            ->assertJsonPath('role.name', 'Operario de planta')
            ->assertJsonPath('role.description', 'Trabaja en planta.');

        $this->assertDatabaseHas('roles', [
            'id' => Role::OPERATOR_ID,
            'name' => 'Operario de planta',
            'description' => 'Trabaja en planta.',
        ]);
    }

    public function test_description_can_be_cleared(): void
    {
        $role = Role::factory()->create(['description' => 'Texto']);

        $this->actingAs(User::factory()->create());

        $this->putJson("/api/v1/roles/{$role->id}", [
            'name' => $role->name,
            'description' => null,
        ])
            ->assertOk()
            ->assertJsonPath('role.description', null);

        $this->putJson("/api/v1/roles/{$role->id}", [
            'name' => $role->name,
        ])
            ->assertOk()
            ->assertJsonPath('role.description', null);
    }

    public function test_name_is_required_and_validated(): void
    {
        $this->actingAs(User::factory()->create());

        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID, [])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'El nombre es obligatorio.');

        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID, ['name' => ['Operario']])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'El nombre debe ser texto.');

        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID, ['name' => str_repeat('a', 101)])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'El nombre no puede superar los 100 caracteres.');
    }

    public function test_name_must_be_unique_but_accepts_its_own_name(): void
    {
        $this->actingAs(User::factory()->create());

        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID, ['name' => 'administrador'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'Ya existe un rol con ese nombre.');

        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID, ['name' => 'Operario'])
            ->assertOk()
            ->assertJsonPath('role.name', 'Operario');
    }

    public function test_description_must_be_text_and_at_most_255_characters(): void
    {
        $this->actingAs(User::factory()->create());

        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID, [
            'name' => 'Operario',
            'description' => ['texto'],
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.description.0', 'La descripción debe ser texto.');

        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID, [
            'name' => 'Operario',
            'description' => str_repeat('a', 256),
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.description.0', 'La descripción no puede superar los 255 caracteres.');
    }

    public function test_it_does_not_change_the_id(): void
    {
        $this->actingAs(User::factory()->create());

        $this->putJson('/api/v1/roles/'.Role::OPERATOR_ID, [
            'id' => 99,
            'name' => 'Operario',
        ])->assertOk();

        $this->assertDatabaseHas('roles', ['id' => Role::OPERATOR_ID, 'name' => 'Operario']);
        $this->assertDatabaseMissing('roles', ['id' => 99]);
    }

    public function test_cors_preflight_allows_put(): void
    {
        $response = $this->call('OPTIONS', '/api/v1/roles/'.Role::OPERATOR_ID, [], [], [], [
            'HTTP_ORIGIN' => 'http://localhost:3000',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'PUT',
        ]);

        $response->assertSuccessful();
        $this->assertStringContainsString('PUT', (string) $response->headers->get('Access-Control-Allow-Methods'));
    }
}
