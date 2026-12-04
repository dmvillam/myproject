<?php

namespace Tests\Feature\Api\V1\Auth;

use App\Models\Role;
use App\Models\User;
use App\Models\UserStatus;
use Database\Seeders\AdminUserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminUserSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_creates_the_local_administrator(): void
    {
        $this->seed(AdminUserSeeder::class);

        $user = User::query()->where('email', 'admin@my.project')->sole();

        $this->assertSame('Administrador', $user->name);
        $this->assertSame(Role::ROOT_ID, $user->role_id);
        $this->assertSame(UserStatus::ACTIVE_ID, $user->status_id);
        $this->assertNotNull($user->email_verified_at);
        $this->assertTrue(Hash::check('12345678', $user->password));
    }

    public function test_it_is_idempotent(): void
    {
        $this->seed(AdminUserSeeder::class);
        $this->seed(AdminUserSeeder::class);

        $this->assertSame(1, User::query()->where('email', 'admin@my.project')->count());
    }
}
