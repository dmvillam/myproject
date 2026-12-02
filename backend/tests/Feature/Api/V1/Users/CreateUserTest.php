<?php

namespace Tests\Feature\Api\V1\Users;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class CreateUserTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_create_users(): void
    {
        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
        ])->assertUnauthorized();
    }

    public function test_it_creates_a_user_with_a_provided_password(): void
    {
        $this->actingAs(User::factory()->create());

        $response = $this->postJson('/api/v1/users', [
            'name' => '  Ana Ruiz  ',
            'email' => '  ANA@My.Project ',
            'password' => 'Secret123',
        ])
            ->assertCreated()
            ->assertJsonPath('user.name', 'Ana Ruiz')
            ->assertJsonPath('user.email', 'ana@my.project')
            ->assertJsonPath('user.email_verified', true)
            ->assertJsonPath('generated_password', null)
            ->assertJsonMissingPath('user.password')
            ->assertJsonMissingPath('user.remember_token');

        $user = User::query()->where('email', 'ana@my.project')->sole();

        $this->assertTrue(Hash::check('Secret123', $user->password));
        $this->assertNotNull($user->email_verified_at);
        $this->assertSame($response->json('user.id'), $user->id);
    }

    public function test_it_generates_a_password_when_it_is_missing(): void
    {
        $this->actingAs(User::factory()->create());

        $response = $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
        ])->assertCreated();

        $generated = $response->json('generated_password');

        $this->assertIsString($generated);
        $this->assertSame(16, strlen($generated));

        $user = User::query()->where('email', 'ana@my.project')->sole();

        $this->assertTrue(Hash::check($generated, $user->password));
    }

    public function test_an_empty_password_is_treated_as_missing(): void
    {
        $this->actingAs(User::factory()->create());

        $response = $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
            'password' => '',
        ])->assertCreated();

        $this->assertNotNull($response->json('generated_password'));
    }

    public function test_name_is_required(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', ['email' => 'ana@my.project'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'El nombre es obligatorio.');
    }

    public function test_name_cannot_exceed_255_characters(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', [
            'name' => str_repeat('a', 256),
            'email' => 'ana@my.project',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'El nombre no puede superar los 255 caracteres.');
    }

    public function test_email_is_required(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', ['name' => 'Ana Ruiz'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El correo es obligatorio.');
    }

    public function test_email_must_be_valid(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'not-an-email',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El correo no tiene un formato válido.');
    }

    public function test_an_overlong_email_is_rejected(): void
    {
        $this->actingAs(User::factory()->create());

        $longEmail = str_repeat('a', 64).'@'.implode('.', array_fill(0, 4, str_repeat('b', 60))).'.com';

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => $longEmail,
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'El correo no tiene un formato válido.');
    }

    public function test_email_must_be_unique(): void
    {
        User::factory()->create(['email' => 'ana@my.project']);

        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ANA@my.project',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'Ese correo ya está registrado.');
    }

    public function test_password_must_have_at_least_eight_characters(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
            'password' => 'short',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.password.0', 'La contraseña debe tener al menos 8 caracteres.');
    }

    public function test_password_cannot_exceed_255_characters(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
            'password' => str_repeat('a', 256),
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.password.0', 'La contraseña no puede superar los 255 caracteres.');
    }

    public function test_the_created_user_can_log_in(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson('/api/v1/users', [
            'name' => 'Ana Ruiz',
            'email' => 'ana@my.project',
            'password' => 'Secret123',
        ])->assertCreated();

        $this->app['auth']->forgetGuards();
        $this->app['auth']->shouldUse('web');

        $this->postJson('/api/v1/login', [
            'email' => 'ana@my.project',
            'password' => 'Secret123',
        ], [
            'Origin' => 'http://localhost:3000',
        ])->assertOk();
    }
}
