<?php

namespace Tests\Feature\Api\V1\Auth;

use App\Models\LoginAttempt;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\PendingCommand;
use Tests\TestCase;

class LoginAttemptRetentionTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_prunes_attempts_older_than_the_retention_period(): void
    {
        config(['login_attempts.retention_days' => 90]);

        $expired = $this->attemptRecordedDaysAgo(91);
        $recent = $this->attemptRecordedDaysAgo(89);

        $this->prune()->assertSuccessful();

        $this->assertModelMissing($expired);
        $this->assertModelExists($recent);
        $this->assertDatabaseHas('users', ['id' => $recent->user_id]);
    }

    public function test_it_honours_a_custom_retention_period(): void
    {
        config(['login_attempts.retention_days' => 30]);

        $expired = $this->attemptRecordedDaysAgo(31);
        $recent = $this->attemptRecordedDaysAgo(29);

        $this->prune()->assertSuccessful();

        $this->assertModelMissing($expired);
        $this->assertModelExists($recent);
    }

    public function test_it_falls_back_to_the_default_when_the_period_is_invalid(): void
    {
        config(['login_attempts.retention_days' => 0]);

        $expired = $this->attemptRecordedDaysAgo(91);
        $recent = $this->attemptRecordedDaysAgo(89);

        $this->prune()->assertSuccessful();

        $this->assertModelMissing($expired);
        $this->assertModelExists($recent);
    }

    /**
     * Run the framework pruning command for login attempts.
     */
    private function prune(): PendingCommand
    {
        return $this->artisan('model:prune', ['--model' => [LoginAttempt::class]]);
    }

    /**
     * Create a login attempt recorded the given number of days ago.
     */
    private function attemptRecordedDaysAgo(int $days): LoginAttempt
    {
        $attempt = LoginAttempt::factory()->create();
        $attempt->forceFill(['created_at' => now()->subDays($days)])->save();

        return $attempt->refresh();
    }
}
