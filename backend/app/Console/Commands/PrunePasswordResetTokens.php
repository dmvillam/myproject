<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class PrunePasswordResetTokens extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'password-reset:prune {--hours=24}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Elimina los tokens de recuperación de contraseña antiguos';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $hours = max(1, (int) $this->option('hours'));

        $deleted = DB::table('password_reset_tokens')
            ->where('created_at', '<', now()->subHours($hours))
            ->delete();

        $this->info("Tokens eliminados: {$deleted}");

        return self::SUCCESS;
    }
}
