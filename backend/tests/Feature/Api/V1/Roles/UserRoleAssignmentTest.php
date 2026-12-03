<?php

namespace Tests\Feature\Api\V1\Roles;

use App\Models\Role;
use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\DemoUsersSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserRoleAssignmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeders_assign_the_initial_roles(): void
    {
        $this->seed(AdminUserSeeder::class);
        $this->seed(DemoUsersSeeder::class);

        $admin = User::query()->where('email', 'admin@my.project')->sole();
        $demo = User::query()->where('email', 'demo01@my.project')->sole();

        $this->assertSame(Role::ADMINISTRATOR_ID, $admin->role_id);
        $this->assertSame(Role::OPERATOR_ID, $demo->role_id);
    }

    public function test_creating_a_user_requires_and_assigns_a_role(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
            'role_id' => Role::ADMINISTRATOR_ID,
        ])
            ->assertCreated()
            ->assertJsonPath('user.role.id', Role::ADMINISTRATOR_ID)
            ->assertJsonPath('user.role.name', 'Administrador');

        $user = User::query()->where('email', 'ana@my.project')->sole();

        $this->assertSame(Role::ADMINISTRATOR_ID, $user->role_id);
    }

    public function test_creating_a_user_without_role_is_rejected(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.role_id.0', 'El rol es obligatorio.');
    }

    public function test_creating_a_user_with_an_unknown_role_is_rejected(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
            'role_id' => 999,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.role_id.0', 'El rol seleccionado no existe.');
    }

    public function test_user_factory_can_assign_a_role(): void
    {
        $role = Role::factory()->create();
        $user = User::factory()->withRole($role)->create();

        $this->assertSame($role->id, $user->role_id);
    }
}
