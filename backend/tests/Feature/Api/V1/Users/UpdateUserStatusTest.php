<?php

namespace Tests\Feature\Api\V1\Users;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Models\UserStatus;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class UpdateUserStatusTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_change_statuses(): void
    {
        $user = User::factory()->create();

        $this->patchJson("/api/v1/users/{$user->id}/status", ['active' => false])
            ->assertUnauthorized();
    }

    public function test_it_deactivates_and_activates_a_verified_user(): void
    {
        $this->actingAsRoot();

        $user = User::factory()->create();

        $this->patchJson("/api/v1/users/{$user->id}/status", ['active' => false])
            ->assertOk()
            ->assertJsonPath('user.status.id', UserStatus::INACTIVE_ID)
            ->assertJsonPath('user.status.label', 'Inactivo');

        $this->assertSame(UserStatus::INACTIVE_ID, $user->fresh()->status_id);

        $this->patchJson("/api/v1/users/{$user->id}/status", ['active' => true])
            ->assertOk()
            ->assertJsonPath('user.status.id', UserStatus::ACTIVE_ID)
            ->assertJsonPath('user.status.label', 'Activo');

        $this->assertSame(UserStatus::ACTIVE_ID, $user->fresh()->status_id);
    }

    public function test_activating_an_unverified_inactive_user_returns_it_to_pending(): void
    {
        $this->actingAsRoot();

        $user = User::factory()->inactive()->create([
            'email_verified_at' => null,
        ]);

        $this->patchJson("/api/v1/users/{$user->id}/status", ['active' => true])
            ->assertOk()
            ->assertJsonPath('user.status.id', UserStatus::PENDING_ID)
            ->assertJsonPath('user.status.label', 'Pendiente');

        $this->assertSame(UserStatus::PENDING_ID, $user->fresh()->status_id);
    }

    public function test_the_root_user_cannot_be_deactivated(): void
    {
        $this->actingAsRoot();

        $root = User::factory()->root()->create();

        $this->patchJson("/api/v1/users/{$root->id}/status", ['active' => false])
            ->assertForbidden()
            ->assertJsonPath('message', 'El usuario root no se puede inhabilitar.');

        $this->assertSame(UserStatus::ACTIVE_ID, $root->fresh()->status_id);
    }

    public function test_a_user_without_users_update_cannot_change_statuses(): void
    {
        $this->actingAs(User::factory()->withRole(
            Role::query()->findOrFail(Role::OPERATOR_ID),
        )->create());

        $target = User::factory()->create();

        $this->patchJson("/api/v1/users/{$target->id}/status", ['active' => false])
            ->assertForbidden();
    }

    public function test_a_non_root_with_update_can_deactivate_an_administrator(): void
    {
        $role = Role::factory()->create();
        $role->permissions()->sync(
            Permission::query()
                ->where('label', 'system.users.update')
                ->pluck('id')
                ->all(),
        );

        $this->actingAs(User::factory()->withRole($role)->create());

        $target = User::factory()->administrator()->create();

        $this->patchJson("/api/v1/users/{$target->id}/status", ['active' => false])
            ->assertOk()
            ->assertJsonPath('user.status.id', UserStatus::INACTIVE_ID);
    }

    public function test_deactivation_revokes_the_user_sessions(): void
    {
        config(['session.driver' => 'database', 'session.table' => 'sessions']);

        $this->actingAsRoot();

        $target = User::factory()->create();

        DB::table('sessions')->insert([
            ['id' => 'status-session-1', 'user_id' => $target->id, 'payload' => '', 'last_activity' => time()],
            ['id' => 'status-session-2', 'user_id' => $target->id, 'payload' => '', 'last_activity' => time()],
        ]);

        $this->patchJson("/api/v1/users/{$target->id}/status", ['active' => false])
            ->assertOk();

        $this->assertDatabaseMissing('sessions', ['id' => 'status-session-1']);
        $this->assertDatabaseMissing('sessions', ['id' => 'status-session-2']);
    }

    public function test_the_active_flag_is_required_and_boolean(): void
    {
        $this->actingAsRoot();
        $user = User::factory()->create();

        $this->patchJson("/api/v1/users/{$user->id}/status", [])
            ->assertUnprocessable()
            ->assertJsonPath('errors.active.0', 'El estado es obligatorio.');

        $this->patchJson("/api/v1/users/{$user->id}/status", ['active' => 'no'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.active.0', 'El estado debe ser verdadero o falso.');
    }
}
