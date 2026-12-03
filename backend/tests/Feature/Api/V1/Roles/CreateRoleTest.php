<?php

namespace Tests\Feature\Api\V1\Roles;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CreateRoleTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_create_roles(): void
    {
        $this->postJson('/api/v1/roles', ['name' => 'Supervisor'])->assertUnauthorized();
    }

    public function test_it_creates_a_role(): void
    {
        $this->actingAs(User::factory()->create());

        $response = $this->postJson('/api/v1/roles', [
            'name' => '  Supervisor  ',
            'description' => '  Revisa la operación diaria.  ',
        ])
            ->assertCreated()
            ->assertJsonPath('role.name', 'Supervisor')
            ->assertJsonPath('role.description', 'Revisa la operación diaria.')
            ->assertJsonPath('role.users_count', 0);

        $this->assertDatabaseHas('roles', ['name' => 'Supervisor']);

        $this->assertNotNull($response->json('role.created_at'));
    }

    public function test_description_is_optional_and_empty_becomes_null(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/roles', ['name' => 'Supervisor'])
            ->assertCreated()
            ->assertJsonPath('role.description', null);

        $this->postJson('/api/v1/roles', ['name' => 'Auditor', 'description' => '   '])
            ->assertCreated()
            ->assertJsonPath('role.description', null);
    }

    public function test_name_is_required(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/roles', ['description' => 'Sin nombre'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'El nombre es obligatorio.');
    }

    public function test_name_must_be_text_and_at_most_100_characters(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/roles', ['name' => ['Supervisor']])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'El nombre debe ser texto.');

        $this->postJson('/api/v1/roles', ['name' => str_repeat('a', 101)])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'El nombre no puede superar los 100 caracteres.');
    }

    public function test_name_must_be_unique_case_insensitively(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/roles', ['name' => 'operario'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'Ya existe un rol con ese nombre.');

        $this->postJson('/api/v1/roles', ['name' => '  ADMINISTRADOR  '])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'Ya existe un rol con ese nombre.');
    }

    public function test_description_must_be_text_and_at_most_255_characters(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/roles', [
            'name' => 'Supervisor',
            'description' => ['texto'],
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.description.0', 'La descripción debe ser texto.');

        $this->postJson('/api/v1/roles', [
            'name' => 'Auditor',
            'description' => str_repeat('a', 256),
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.description.0', 'La descripción no puede superar los 255 caracteres.');
    }
}
