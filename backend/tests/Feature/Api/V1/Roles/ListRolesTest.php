<?php

namespace Tests\Feature\Api\V1\Roles;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class ListRolesTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_list_roles(): void
    {
        $this->getJson('/api/v1/roles')->assertUnauthorized();
    }

    public function test_it_lists_roles_from_oldest_to_newest(): void
    {
        $this->actingAs(User::factory()->create());

        $this->getJson('/api/v1/roles')
            ->assertOk()
            ->assertJsonPath('roles.0.id', Role::ADMINISTRATOR_ID)
            ->assertJsonPath('roles.0.name', 'Administrador')
            ->assertJsonPath('roles.1.id', Role::OPERATOR_ID)
            ->assertJsonPath('roles.1.name', 'Operario')
            ->assertJsonMissingPath('meta');
    }

    public function test_it_counts_active_users_per_role(): void
    {
        $operator = Role::query()->findOrFail(Role::OPERATOR_ID);

        User::factory()->withRole($operator)->create();
        User::factory()->withRole($operator)->create();
        User::factory()->withRole($operator)->create()->delete();

        $response = $this->actingAs(User::factory()->create())
            ->getJson('/api/v1/roles')
            ->assertOk();

        $this->assertSame(2, $response->json('roles.1.users_count'));
    }

    public function test_it_returns_dates_and_description_shape(): void
    {
        $this->actingAs(User::factory()->create());

        $response = $this->getJson('/api/v1/roles')->assertOk();

        $this->assertIsString($response->json('roles.0.created_at'));
        $this->assertNotNull(Carbon::parse($response->json('roles.0.created_at')));
        $this->assertNull($response->json('roles.0.description'));
        $this->assertArrayNotHasKey('password', $response->json('roles.0'));
    }
}
