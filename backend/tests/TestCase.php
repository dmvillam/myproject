<?php

namespace Tests;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Laravel\Fortify\Features;

abstract class TestCase extends BaseTestCase
{
    protected function skipUnlessFortifyHas(string $feature, ?string $message = null): void
    {
        if (! Features::enabled($feature)) {
            $this->markTestSkipped($message ?? "Fortify feature [{$feature}] is not enabled.");
        }
    }

    protected function actingAsRoot(): User
    {
        $user = User::factory()->root()->create();

        $this->actingAs($user);

        return $user;
    }

    protected function actingAsAdministrator(): User
    {
        $user = User::factory()->administrator()->create();

        $this->actingAs($user);

        return $user;
    }

    protected function actingAsOperator(): User
    {
        $user = User::factory()->withRole(
            Role::query()->findOrFail(Role::OPERATOR_ID),
        )->create();

        $this->actingAs($user);

        return $user;
    }
}
