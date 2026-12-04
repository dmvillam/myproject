<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use App\Models\UserStatus;
use Illuminate\Database\Seeder;

class DemoUsersSeeder extends Seeder
{
    /**
     * Names used by the local demonstration users.
     *
     * @var array<int, string>
     */
    private const NAMES = [
        'Ana Ruiz',
        'Lucía Ferrer',
        'Marcos Peña',
        'Sofía Aranda',
        'Diego Salas',
        'Elena Vidal',
        'Javier Ortega',
        'Marta Ríos',
        'Pablo Navarro',
        'Carmen Luna',
        'Álvaro Méndez',
        'Nuria Campos',
        'Sergio Gil',
        'Paula Herrera',
        'Iván Castro',
        'Rocío Vega',
        'Adrián Romero',
        'Clara Bosch',
        'Hugo Serrano',
        'Irene Molina',
        'Rubén Delgado',
        'Alba Marín',
        'Óscar Iglesias',
        'Sara Peinado',
        'Mario Cortés',
        'Natalia Rey',
        'Andrés Pardo',
        'Julia Sanz',
        'Raúl Cano',
        'Beatriz Lozano',
        'Tomás Aguilar',
        'Eva Domínguez',
        'Manuel Prats',
        'Laura Benítez',
        'Víctor Salinas',
    ];

    /**
     * Seed the local demonstration users.
     */
    public function run(): void
    {
        if (! app()->environment(['local', 'testing'])) {
            return;
        }

        foreach (self::NAMES as $index => $name) {
            $number = str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT);
            $createdAt = now()->subDays(35 - $index);
            $verifiedAt = ($index + 1) % 5 === 0 ? null : $createdAt;

            User::query()->firstOrCreate(
                ['email' => "demo{$number}@my.project"],
                [
                    'name' => $name,
                    'password' => '12345678',
                    'role_id' => Role::OPERATOR_ID,
                    'status_id' => $verifiedAt === null
                        ? UserStatus::PENDING_ID
                        : UserStatus::ACTIVE_ID,
                    'email_verified_at' => $verifiedAt,
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ],
            );
        }
    }
}
