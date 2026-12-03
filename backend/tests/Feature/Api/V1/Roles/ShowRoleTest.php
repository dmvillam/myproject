<?php

namespace Tests\Feature\Api\V1\Roles;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ShowRoleTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_show_roles(): void
    {
        $this->getJson('/api/v1/roles/'.Role::OPERATOR_ID)->assertUnauthorized();
    }

    public function test_it_shows_a_role(): void
    {
        $this->actingAs(User::factory()->create());

        $this->getJson('/api/v1/roles/'.Role::OPERATOR_ID)
            ->assertOk()
            ->assertJsonPath('role.id', Role::OPERATOR_ID)
            ->assertJsonPath('role.name', 'Operario')
            ->assertJsonPath('role.users_count', 0);
    }

    public function test_it_returns_not_found_for_an_unknown_role(): void
    {
        $this->actingAs(User::factory()->create());

        $this->getJson('/api/v1/roles/999')
            ->assertNotFound()
            ->assertJsonPath('message', 'Rol no encontrado.');
    }
}
