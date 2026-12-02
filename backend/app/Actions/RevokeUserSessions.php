<?php

namespace App\Actions;

use App\Models\User;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

class RevokeUserSessions
{
    /**
     * Delete the persisted sessions of the user, keeping the current one when given.
     */
    public function handle(User $user, ?string $keepSessionId = null): void
    {
        if (config('session.driver') !== 'database') {
            return;
        }

        $connection = config('session.connection');
        $table = (string) config('session.table', 'sessions');

        DB::connection(is_string($connection) ? $connection : null)
            ->table($table)
            ->where('user_id', $user->id)
            ->when(
                $keepSessionId !== null,
                fn (Builder $query): Builder => $query->where('id', '!=', $keepSessionId),
            )
            ->delete();
    }
}
