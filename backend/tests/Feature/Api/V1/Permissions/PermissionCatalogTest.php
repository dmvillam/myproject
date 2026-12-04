<?php

namespace Tests\Feature\Api\V1\Permissions;

use App\Models\Module;
use App\Models\Permission;
use App\Models\Role;
use App\Services\PermissionCatalog;
use App\Services\UserPermissions;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Tests\TestCase;

class PermissionCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_sync_is_idempotent(): void
    {
        $result = app(PermissionCatalog::class)->sync();

        $this->assertSame(0, $result->created);
        $this->assertSame(0, $result->updated);
        $this->assertSame(0, $result->deleted);
        $this->assertSame(0, $result->detached);
        $this->assertSame(8, Permission::query()->count());
    }

    public function test_it_creates_the_permissions_of_a_new_module(): void
    {
        Module::factory()->create([
            'name' => 'Reportes',
            'parent_id' => Module::SYSTEM_ID,
            'order_id' => 3,
            'relative_href' => '/reports',
            'key' => 'reports',
        ]);

        app(PermissionCatalog::class)->sync();

        $this->assertSame(4, Permission::query()
            ->where('label', 'like', 'system.reports.%')
            ->count());

        $this->assertDatabaseHas('permissions', [
            'label' => 'system.reports.visible',
            'enable' => true,
        ]);
    }

    public function test_it_disables_a_permission_and_removes_its_assignments(): void
    {
        Config::set('permissions.disabled', ['system.users.create']);

        app(PermissionCatalog::class)->sync();

        $permission = Permission::query()
            ->where('label', 'system.users.create')
            ->sole();

        $this->assertFalse($permission->enable);
        $this->assertDatabaseMissing('permission_role', [
            'permission_id' => $permission->id,
        ]);

        $root = Role::query()->findOrFail(Role::ROOT_ID);
        $keys = app(UserPermissions::class)->keysForRole($root);

        $this->assertNotContains('system.users.create', $keys);
        $this->assertDatabaseMissing('permission_role', [
            'role_id' => Role::ADMINISTRATOR_ID,
            'permission_id' => $permission->id,
        ]);
    }

    public function test_it_enables_a_permission_again_without_restoring_old_assignments(): void
    {
        Config::set('permissions.disabled', ['system.users.create']);
        app(PermissionCatalog::class)->sync();

        Config::set('permissions.disabled', []);
        app(PermissionCatalog::class)->sync();

        $permission = Permission::query()
            ->where('label', 'system.users.create')
            ->sole();

        $this->assertTrue($permission->enable);
        $this->assertDatabaseMissing('permission_role', [
            'role_id' => Role::OPERATOR_ID,
            'permission_id' => $permission->id,
        ]);
    }

    public function test_it_deletes_obsolete_labels(): void
    {
        Module::factory()->create([
            'name' => 'Temporal',
            'parent_id' => Module::SYSTEM_ID,
            'order_id' => 4,
            'relative_href' => '/temporal',
            'key' => 'temporal',
        ]);

        app(PermissionCatalog::class)->sync();
        $this->assertSame(4, Permission::query()->where('label', 'like', 'system.temporal.%')->count());

        Module::query()->where('key', 'temporal')->delete();
        app(PermissionCatalog::class)->sync();

        $this->assertSame(0, Permission::query()->where('label', 'like', 'system.temporal.%')->count());
        $this->assertSame(8, Permission::query()->count());
    }

    public function test_the_sync_command_runs(): void
    {
        $this->artisan('permissions:sync')
            ->expectsOutputToContain('Permisos sincronizados')
            ->assertSuccessful();
    }
}
