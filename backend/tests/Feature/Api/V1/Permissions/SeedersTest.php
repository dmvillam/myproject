<?php

namespace Tests\Feature\Api\V1\Permissions;

use App\Models\Module;
use App\Models\Permission;
use App\Models\PermissionHeader;
use App\Models\Role;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SeedersTest extends TestCase
{
    use RefreshDatabase;

    public function test_migrations_create_the_base_catalogue(): void
    {
        $this->assertSame(3, Module::query()->count());
        $this->assertSame(4, PermissionHeader::query()->count());
        $this->assertSame(8, Permission::query()->count());

        $this->assertSame('system.users', Module::query()->findOrFail(Module::USERS_ID)->path());
        $this->assertSame('system.roles', Module::query()->findOrFail(Module::ROLES_ID)->path());

        $this->assertDatabaseHas('permissions', [
            'label' => 'system.users.visible',
            'enable' => true,
        ]);
    }

    public function test_the_initial_roles_receive_the_expected_permissions(): void
    {
        $root = Role::query()->findOrFail(Role::ROOT_ID);
        $operator = Role::query()->findOrFail(Role::OPERATOR_ID);
        $administrator = Role::query()->findOrFail(Role::ADMINISTRATOR_ID);

        $this->assertSame(8, $root->permissions()->count());
        $this->assertSame(1, $operator->permissions()->count());
        $this->assertSame(8, $administrator->permissions()->count());
        $this->assertSame(
            'system.users.visible',
            $operator->permissions()->value('label'),
        );
    }

    public function test_seeding_twice_does_not_duplicate_the_catalogue(): void
    {
        $this->seed();
        $this->seed();

        $this->assertSame(3, Module::query()->count());
        $this->assertSame(4, PermissionHeader::query()->count());
        $this->assertSame(8, Permission::query()->count());
    }

    public function test_permission_seeder_recovers_a_new_module(): void
    {
        Module::factory()->create([
            'name' => 'Reportes',
            'parent_id' => Module::SYSTEM_ID,
            'order_id' => 3,
            'relative_href' => '/reports',
            'key' => 'reports',
        ]);

        $this->seed(PermissionSeeder::class);

        $this->assertSame(12, Permission::query()->count());
        $this->assertSame(4, Permission::query()
            ->where('label', 'like', 'system.reports.%')
            ->count());
    }

    public function test_new_permissions_do_not_reach_the_administrator_role_automatically(): void
    {
        Module::factory()->create([
            'name' => 'Reportes',
            'parent_id' => Module::SYSTEM_ID,
            'order_id' => 3,
            'relative_href' => '/reports',
            'key' => 'reports',
        ]);

        $this->seed(PermissionSeeder::class);
        $this->seed(RolePermissionSeeder::class);

        $administrator = Role::query()->findOrFail(Role::ADMINISTRATOR_ID);

        $this->assertSame(8, $administrator->permissions()->count());
        $this->assertSame(0, $administrator->permissions()
            ->where('label', 'like', 'system.reports.%')
            ->count());
    }
}
