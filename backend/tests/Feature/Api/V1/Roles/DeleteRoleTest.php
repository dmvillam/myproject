<?php

namespace Tests\Feature\Api\V1\Roles;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class DeleteRoleTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_delete_roles(): void
    {
        $role = Role::factory()->create();

        $this->deleteJson("/api/v1/roles/{$role->id}")->assertUnauthorized();
    }

    public function test_it_deletes_an_unused_role(): void
    {
        $role = Role::factory()->create();

        $this->actingAs(User::factory()->create());

        $this->deleteJson("/api/v1/roles/{$role->id}")->assertNoContent();

        $this->assertDatabaseMissing('roles', ['id' => $role->id]);
    }

    public function test_it_returns_not_found_for_an_unknown_role(): void
    {
        $this->actingAs(User::factory()->create());

        $this->deleteJson('/api/v1/roles/999')
            ->assertNotFound()
            ->assertJsonPath('message', 'Rol no encontrado.');
    }

    public function test_it_blocks_a_role_with_active_users(): void
    {
        $role = Role::factory()->create();
        $user = User::factory()->withRole($role)->create();

        $this->actingAs(User::factory()->create());

        $this->deleteJson("/api/v1/roles/{$role->id}")
            ->assertUnprocessable()
            ->assertJsonPath('errors.role.0', 'No puedes borrar un rol con usuarios asignados. Reasigna antes a esos usuarios.');

        $this->assertDatabaseHas('roles', ['id' => $role->id]);
        $this->assertSame($role->id, $user->fresh()->role_id);
    }

    public function test_it_deletes_a_role_only_used_by_soft_deleted_users(): void
    {
        $role = Role::factory()->create();
        $user = User::factory()->withRole($role)->create();
        $user->delete();

        $this->actingAs(User::factory()->create());

        $this->deleteJson("/api/v1/roles/{$role->id}")->assertNoContent();

        $this->assertDatabaseMissing('roles', ['id' => $role->id]);
        $this->assertNull(User::withTrashed()->findOrFail($user->id)->role_id);
    }

    public function test_roles_do_not_use_soft_deletes(): void
    {
        $this->assertFalse(Schema::hasColumn('roles', 'deleted_at'));
    }

    public function test_deleting_twice_returns_not_found(): void
    {
        $role = Role::factory()->create();

        $this->actingAs(User::factory()->create());

        $this->deleteJson("/api/v1/roles/{$role->id}")->assertNoContent();
        $this->deleteJson("/api/v1/roles/{$role->id}")->assertNotFound();
    }
}
