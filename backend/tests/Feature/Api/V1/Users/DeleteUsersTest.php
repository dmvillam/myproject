<?php

namespace Tests\Feature\Api\V1\Users;

use App\Models\LoginAttempt;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DeleteUsersTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_delete_users(): void
    {
        $user = User::factory()->create();

        $this->deleteJson('/api/v1/users', ['ids' => [$user->id]])
            ->assertUnauthorized();
    }

    public function test_it_deletes_a_single_user(): void
    {
        $this->actingAs(User::factory()->create());
        $target = User::factory()->create();

        $this->deleteJson('/api/v1/users', ['ids' => [$target->id]])
            ->assertOk()
            ->assertJsonPath('deleted', 1);

        $this->assertSoftDeleted('users', ['id' => $target->id]);
    }

    public function test_it_deletes_multiple_users(): void
    {
        $this->actingAs(User::factory()->create());
        $targets = User::factory()->count(3)->create();

        $this->deleteJson('/api/v1/users', ['ids' => $targets->pluck('id')->all()])
            ->assertOk()
            ->assertJsonPath('deleted', 3);

        foreach ($targets as $target) {
            $this->assertSoftDeleted('users', ['id' => $target->id]);
        }
    }

    public function test_ids_are_required(): void
    {
        $this->actingAs(User::factory()->create());

        $this->deleteJson('/api/v1/users', [])
            ->assertUnprocessable()
            ->assertJsonPath('errors.ids.0', 'Selecciona al menos un usuario.');

        $this->deleteJson('/api/v1/users', ['ids' => []])
            ->assertUnprocessable()
            ->assertJsonPath('errors.ids.0', 'Selecciona al menos un usuario.');
    }

    public function test_ids_must_be_a_list(): void
    {
        $this->actingAs(User::factory()->create());

        $this->deleteJson('/api/v1/users', ['ids' => 1])
            ->assertUnprocessable()
            ->assertJsonPath('errors.ids.0', 'Los identificadores deben enviarse como una lista.');
    }

    public function test_ids_must_be_integers(): void
    {
        $this->actingAs(User::factory()->create());

        $this->deleteJson('/api/v1/users', ['ids' => ['1']])
            ->assertUnprocessable()
            ->assertJsonPath('errors.ids.0', 'Cada identificador debe ser un número entero.');
    }

    public function test_ids_must_be_unique(): void
    {
        $this->actingAs(User::factory()->create());
        $target = User::factory()->create();

        $this->deleteJson('/api/v1/users', ['ids' => [$target->id, $target->id]])
            ->assertUnprocessable()
            ->assertJsonPath('errors.ids.0', 'Hay identificadores repetidos.');
    }

    public function test_an_unknown_id_deletes_nothing(): void
    {
        $this->actingAs(User::factory()->create());
        $target = User::factory()->create();

        $this->deleteJson('/api/v1/users', ['ids' => [$target->id, 999999]])
            ->assertUnprocessable()
            ->assertJsonPath('errors.ids.0', 'Uno de los usuarios ya no existe. Actualiza la lista.');

        $this->assertDatabaseHas('users', ['id' => $target->id]);
    }

    public function test_it_cannot_delete_the_authenticated_user(): void
    {
        $admin = User::factory()->create();
        $this->actingAs($admin);

        $this->deleteJson('/api/v1/users', ['ids' => [$admin->id]])
            ->assertUnprocessable()
            ->assertJsonPath('errors.ids.0', 'No puedes eliminar tu propia cuenta.');

        $this->assertDatabaseHas('users', ['id' => $admin->id]);
    }

    public function test_a_soft_deleted_user_cannot_log_in(): void
    {
        $target = User::factory()->create([
            'email' => 'ana@my.project',
            'password' => 'password',
        ]);

        $target->delete();

        $this->postJson('/api/v1/login', [
            'email' => 'ana@my.project',
            'password' => 'password',
        ], [
            'Origin' => 'http://localhost:3000',
        ])
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Correo o contraseña incorrectos.');

        $this->assertGuest();
    }

    public function test_cors_preflight_allows_patch_and_delete(): void
    {
        $response = $this->call('OPTIONS', '/api/v1/users', server: [
            'HTTP_ORIGIN' => 'http://localhost:3000',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'DELETE',
        ]);

        $response->assertNoContent();

        $allowed = (string) $response->headers->get('Access-Control-Allow-Methods');

        $this->assertStringContainsString('PATCH', $allowed);
        $this->assertStringContainsString('DELETE', $allowed);
    }

    public function test_it_keeps_the_login_attempts_linked_to_the_soft_deleted_user(): void
    {
        $this->actingAs(User::factory()->create());
        $target = User::factory()->create();

        $attempt = LoginAttempt::factory()->create([
            'user_id' => $target->id,
            'email' => $target->email,
        ]);

        $this->deleteJson('/api/v1/users', ['ids' => [$target->id]])->assertOk();

        $this->assertDatabaseHas('login_attempts', [
            'id' => $attempt->id,
            'user_id' => $target->id,
        ]);
    }
}
