<?php

namespace Tests\Feature\Api\V1\Roles;

use App\Models\Role;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RoleSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_creates_the_two_initial_roles(): void
    {
        $this->seed(RoleSeeder::class);

        $this->assertSame(3, Role::query()->count());
        $this->assertDatabaseHas('roles', ['id' => Role::ROOT_ID, 'name' => 'root']);
        $this->assertDatabaseHas('roles', ['id' => Role::OPERATOR_ID, 'name' => 'Operario']);
        $this->assertDatabaseHas('roles', ['id' => Role::ADMINISTRATOR_ID, 'name' => 'Administrador']);
    }

    public function test_it_is_idempotent_and_does_not_overwrite_renamed_roles(): void
    {
        Role::query()->whereKey(Role::OPERATOR_ID)->update(['name' => 'Operario de planta']);

        $this->seed(RoleSeeder::class);
        $this->seed(RoleSeeder::class);

        $this->assertSame(3, Role::query()->count());
        $this->assertSame('Operario de planta', Role::query()->findOrFail(Role::OPERATOR_ID)->name);
    }
}
