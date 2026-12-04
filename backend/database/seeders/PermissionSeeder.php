<?php

namespace Database\Seeders;

use App\Services\PermissionCatalog;
use Illuminate\Database\Seeder;

class PermissionSeeder extends Seeder
{
    /**
     * Rebuild the permission catalogue from modules and headers.
     */
    public function run(): void
    {
        app(PermissionCatalog::class)->sync();
    }
}
