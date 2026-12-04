<?php

namespace Tests\Feature\Api\V1\Modules;

use App\Models\Module;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ListModulesTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_list_modules(): void
    {
        $this->getJson('/api/v1/modules')->assertUnauthorized();
    }

    public function test_it_lists_the_seeded_modules_with_their_paths(): void
    {
        $this->actingAsAdministrator();

        $response = $this->getJson('/api/v1/modules')
            ->assertOk()
            ->assertJsonCount(3, 'modules')
            ->assertJsonPath('modules.0.id', Module::SYSTEM_ID)
            ->assertJsonPath('modules.0.key', 'system')
            ->assertJsonPath('modules.0.path', 'system')
            ->assertJsonPath('modules.0.icon', 'settings')
            ->assertJsonPath('modules.1.id', Module::USERS_ID)
            ->assertJsonPath('modules.1.key', 'users')
            ->assertJsonPath('modules.1.path', 'system.users')
            ->assertJsonPath('modules.1.relative_href', '/users')
            ->assertJsonPath('modules.2.id', Module::ROLES_ID)
            ->assertJsonPath('modules.2.key', 'roles')
            ->assertJsonPath('modules.2.path', 'system.roles')
            ->assertJsonPath('modules.2.relative_href', '/roles');

        $this->assertIsString($response->json('modules.0.name'));
        $this->assertArrayNotHasKey('password', $response->json('modules.0'));
    }

    public function test_a_session_without_role_can_read_the_module_catalogue(): void
    {
        $this->actingAs(User::factory()->create());

        $this->getJson('/api/v1/modules')
            ->assertOk()
            ->assertJsonCount(3, 'modules');
    }
}
