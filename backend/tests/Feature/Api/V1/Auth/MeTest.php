<?php

namespace Tests\Feature\Api\V1\Auth;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MeTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost:3000';

    public function test_me_requires_an_authenticated_session(): void
    {
        $this->getJson('/api/v1/me', [
            'Origin' => self::ORIGIN,
        ])->assertUnauthorized();
    }

    public function test_me_returns_the_authenticated_user(): void
    {
        $user = User::factory()->withRole(Role::query()->findOrFail(Role::ADMINISTRATOR_ID))->create([
            'name' => 'Administrador',
            'email' => 'admin@my.project',
        ]);

        $this->postJson('/api/v1/login', [
            'email' => 'admin@my.project',
            'password' => 'password',
        ], [
            'Origin' => self::ORIGIN,
        ])->assertOk();

        $this->getJson('/api/v1/me', [
            'Origin' => self::ORIGIN,
        ])
            ->assertOk()
            ->assertJson([
                'user' => [
                    'id' => $user->id,
                    'name' => 'Administrador',
                    'email' => 'admin@my.project',
                    'role' => [
                        'id' => Role::ADMINISTRATOR_ID,
                        'name' => 'Administrador',
                    ],
                ],
            ])
            ->assertJsonMissingPath('user.password')
            ->assertJsonMissingPath('user.remember_token');
    }
}
