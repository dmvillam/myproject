<?php

namespace Database\Factories;

use App\Models\Module;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Module>
 */
class ModuleFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $key = fake()->unique()->slug(2);

        return [
            'name' => Str::title(str_replace('-', ' ', $key)),
            'description' => fake()->optional()->sentence(),
            'parent_id' => null,
            'order_id' => fake()->numberBetween(1, 20),
            'relative_href' => '/'.$key,
            'icon' => fake()->optional()->randomElement(['layers', 'users', 'lock']),
            'key' => $key,
        ];
    }
}
