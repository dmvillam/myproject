<?php

namespace Tests\Feature\Api\V1\Users;

use App\Models\Role;
use App\Models\User;
use App\Models\UserStatus;
use Database\Seeders\DemoUsersSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class DemoUsersSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_creates_thirty_five_demo_users(): void
    {
        $this->seed(DemoUsersSeeder::class);

        $this->assertSame(35, User::query()->where('email', 'like', 'demo%@my.project')->count());

        $first = User::query()->where('email', 'demo01@my.project')->sole();

        $this->assertSame('Ana Ruiz', $first->name);
        $this->assertSame(Role::OPERATOR_ID, $first->role_id);
        $this->assertSame(UserStatus::ACTIVE_ID, $first->status_id);
        $this->assertTrue(Hash::check('12345678', $first->password));
        $this->assertNotNull($first->email_verified_at);

        $pending = User::query()->where('email', 'demo05@my.project')->sole();

        $this->assertNull($pending->email_verified_at);
        $this->assertSame(UserStatus::PENDING_ID, $pending->status_id);
    }

    public function test_it_is_idempotent(): void
    {
        $this->seed(DemoUsersSeeder::class);
        $this->seed(DemoUsersSeeder::class);

        $this->assertSame(35, User::query()->where('email', 'like', 'demo%@my.project')->count());
    }

    public function test_it_does_not_touch_the_administrator(): void
    {
        $admin = User::factory()->create([
            'email' => 'admin@my.project',
            'name' => 'Administrador',
        ]);

        $this->seed(DemoUsersSeeder::class);

        $this->assertSame(1, User::query()->where('email', 'admin@my.project')->count());
        $this->assertSame('Administrador', $admin->fresh()->name);
    }

    public function test_it_does_nothing_outside_local_and_testing(): void
    {
        $this->app['env'] = 'production';

        (new DemoUsersSeeder)->run();

        $this->assertSame(0, User::query()->where('email', 'like', 'demo%@my.project')->count());
    }

    public function test_it_uses_unique_emails(): void
    {
        $this->seed(DemoUsersSeeder::class);

        $emails = User::query()->where('email', 'like', 'demo%@my.project')->pluck('email');

        $this->assertSame(35, $emails->count());
        $this->assertSame(35, $emails->unique()->count());
    }
}
