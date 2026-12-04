<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Services\UserPermissions;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureModulePermission
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string $permission): Response
    {
        $user = $request->user();

        if (! $user instanceof User
            || ! app(UserPermissions::class)->allows($user, $permission)) {
            abort(403, $this->message($permission));
        }

        return $next($request);
    }

    private function message(string $permission): string
    {
        $action = str_contains($permission, '.')
            ? substr($permission, (int) strrpos($permission, '.') + 1)
            : $permission;

        return match ($action) {
            'visible' => 'No tienes permiso para ver esta sección.',
            'create' => 'No tienes permiso para crear registros en esta sección.',
            'update' => 'No tienes permiso para editar registros en esta sección.',
            'delete' => 'No tienes permiso para borrar registros en esta sección.',
            default => 'No tienes permiso para realizar esta acción.',
        };
    }
}
