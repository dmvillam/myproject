<?php

namespace Database\Factories;

use App\Models\LoginAttempt;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<LoginAttempt>
 */
class LoginAttemptFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'email' => fake()->unique()->safeEmail(),
            'ip_address' => fake()->ipv4(),
            'user_agent' => fake()->userAgent(),
            'successful' => true,
            'remember' => false,
        ];
    }

    /**
     * Indicate that the login attempt failed.
     */
    public function failed(): static
    {
        return $this->state(fn (array $attributes): array => [
            'user_id' => null,
            'successful' => false,
            'remember' => false,
        ]);
    }
}
