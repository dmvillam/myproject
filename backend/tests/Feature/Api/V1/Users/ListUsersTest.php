<?php

namespace Tests\Feature\Api\V1\Users;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class ListUsersTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_list_users(): void
    {
        $this->getJson('/api/v1/users')->assertUnauthorized();
    }

    public function test_it_lists_users_paginated_from_newest_to_oldest(): void
    {
        $this->actingAs(User::factory()->create());

        User::factory()->count(34)->create();

        $response = $this->getJson('/api/v1/users')
            ->assertOk()
            ->assertJsonCount(10, 'users')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 35)
            ->assertJsonPath('meta.last_page', 4)
            ->assertJsonPath('meta.from', 1)
            ->assertJsonPath('meta.to', 10);

        $ids = $response->json('users.*.id');
        $sorted = $ids;
        rsort($sorted);

        $this->assertSame($sorted, $ids);
    }

    public function test_it_returns_the_requested_page(): void
    {
        $this->actingAs(User::factory()->create());

        User::factory()->count(34)->create();

        $this->getJson('/api/v1/users?page=2')
            ->assertOk()
            ->assertJsonCount(10, 'users')
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.from', 11)
            ->assertJsonPath('meta.to', 20);

        $this->getJson('/api/v1/users?page=4')
            ->assertOk()
            ->assertJsonCount(5, 'users')
            ->assertJsonPath('meta.from', 31)
            ->assertJsonPath('meta.to', 35);
    }

    public function test_it_accepts_a_custom_page_size(): void
    {
        $this->actingAs(User::factory()->create());

        User::factory()->count(34)->create();

        $this->getJson('/api/v1/users?per_page=25')
            ->assertOk()
            ->assertJsonCount(25, 'users')
            ->assertJsonPath('meta.per_page', 25)
            ->assertJsonPath('meta.last_page', 2);
    }

    public function test_it_rejects_an_invalid_page_size(): void
    {
        $this->actingAs(User::factory()->create());

        $this->getJson('/api/v1/users?per_page=7')
            ->assertUnprocessable()
            ->assertJsonPath('errors.per_page.0', 'El tamaño de página debe ser 5, 10, 25, 50 o 100.');
    }

    public function test_it_rejects_an_invalid_page(): void
    {
        $this->actingAs(User::factory()->create());

        $this->getJson('/api/v1/users?page=0')
            ->assertUnprocessable()
            ->assertJsonPath('errors.page.0', 'La página debe ser 1 o mayor.');

        $this->getJson('/api/v1/users?page=abc')
            ->assertUnprocessable()
            ->assertJsonPath('errors.page.0', 'La página debe ser un número entero.');
    }

    public function test_an_out_of_range_page_returns_an_empty_list(): void
    {
        $this->actingAs(User::factory()->create());

        $this->getJson('/api/v1/users?page=99')
            ->assertOk()
            ->assertJsonCount(0, 'users')
            ->assertJsonPath('meta.current_page', 99)
            ->assertJsonPath('meta.total', 1);
    }

    public function test_it_excludes_soft_deleted_users(): void
    {
        $this->actingAs(User::factory()->create());
        $deleted = User::factory()->create();
        $deleted->delete();

        $this->getJson('/api/v1/users')
            ->assertOk()
            ->assertJsonCount(1, 'users')
            ->assertJsonPath('meta.total', 1)
            ->assertJsonMissing(['id' => $deleted->id]);
    }

    public function test_it_does_not_expose_sensitive_fields(): void
    {
        $this->actingAs(User::factory()->create());

        $this->getJson('/api/v1/users')
            ->assertOk()
            ->assertJsonMissingPath('users.0.password')
            ->assertJsonMissingPath('users.0.remember_token')
            ->assertJsonMissingPath('users.0.two_factor_secret')
            ->assertJsonStructure([
                'users' => [[
                    'id',
                    'name',
                    'email',
                    'email_verified',
                    'role',
                    'created_at',
                    'updated_at',
                ]],
                'meta' => [
                    'current_page',
                    'per_page',
                    'total',
                    'last_page',
                    'from',
                    'to',
                ],
            ]);
    }

    public function test_it_includes_the_user_role(): void
    {
        $this->actingAs(User::factory()->create());

        $operator = Role::query()->findOrFail(Role::OPERATOR_ID);

        User::factory()->withRole($operator)->create();

        $response = $this->getJson('/api/v1/users')->assertOk();

        $user = collect($response->json('users'))
            ->first(fn (array $row): bool => $row['role'] !== null);

        $this->assertNotNull($user);
        $this->assertSame(Role::OPERATOR_ID, $user['role']['id']);
        $this->assertSame('Operario', $user['role']['name']);
    }

    public function test_it_formats_dates_and_verification_as_expected(): void
    {
        $this->actingAs(User::factory()->create());

        $response = $this->getJson('/api/v1/users')->assertOk();

        $this->assertIsBool($response->json('users.0.email_verified'));
        $this->assertTrue($response->json('users.0.email_verified'));
        $this->assertNotNull(Carbon::parse($response->json('users.0.created_at')));
    }
}
