<?php

namespace App\Console\Commands;

use App\Services\PermissionCatalog;
use Illuminate\Console\Command;

class SyncPermissions extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'permissions:sync';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Regenera el catálogo de permisos desde los módulos y las cabeceras';

    /**
     * Execute the console command.
     */
    public function handle(PermissionCatalog $catalog): int
    {
        $result = $catalog->sync();

        $this->info(sprintf(
            'Permisos sincronizados: %d creados, %d actualizados, %d eliminados, %d asignaciones retiradas.',
            $result->created,
            $result->updated,
            $result->deleted,
            $result->detached,
        ));

        return self::SUCCESS;
    }
}
