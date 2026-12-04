<?php

namespace Tests\Feature\Api\V1\Users;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Models\UserStatus;
use App\Notifications\UserInvitationNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class ResendInvitationTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_resend_invitations(): void
    {
        $user = User::factory()->pending()->create();

        $this->postJson("/api/v1/users/{$user->id}/invitation")
            ->assertUnauthorized();
    }

    public function test_root_resends_the_invitation_without_activating_the_user(): void
    {
        Notification::fake();

        $this->actingAsRoot();

        $user = User::factory()->pending()->create([
            'email' => 'ana@my.project',
        ]);

        $this->postJson("/api/v1/users/{$user->id}/invitation")
            ->assertOk()
            ->assertJsonPath('message', 'Solicitud reenviada.')
            ->assertJsonPath('email_sent', true);

        $this->assertDatabaseHas('password_reset_tokens', [
            'email' => 'ana@my.project',
        ]);

        $this->assertSame(UserStatus::PENDING_ID, $user->fresh()->status_id);
        $this->assertNull($user->fresh()->email_verified_at);

        Notification::assertSentTo(
            $user,
            UserInvitationNotification::class,
            fn (UserInvitationNotification $notification): bool => $notification->token !== '',
        );
    }

    public function test_a_non_root_cannot_resend_invitations(): void
    {
        Notification::fake();

        $role = Role::factory()->create();
        $role->permissions()->sync(
            Permission::query()
                ->where('label', 'system.users.update')
                ->pluck('id')
                ->all(),
        );

        $this->actingAs(User::factory()->withRole($role)->create());

        $target = User::factory()->pending()->create();

        $this->postJson("/api/v1/users/{$target->id}/invitation")
            ->assertForbidden()
            ->assertJsonPath('message', 'Solo el rol root puede reenviar invitaciones.');

        Notification::assertNothingSent();
    }

    public function test_an_unknown_user_returns_not_found(): void
    {
        $this->actingAsRoot();

        $this->postJson('/api/v1/users/999/invitation')
            ->assertNotFound()
            ->assertJsonPath('message', 'Usuario no encontrado.');
    }
}
