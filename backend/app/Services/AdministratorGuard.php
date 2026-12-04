<?php

namespace App\Services;

use App\Models\Role;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;

final class AdministratorGuard
{
    public function assertCanAssignRole(
        User $actor,
        ?int $roleId,
        ?User $target = null,
    ): void {
        if ($actor->role_id === Role::ADMINISTRATOR_ID) {
            return;
        }

        if ($roleId === Role::ADMINISTRATOR_ID) {
            throw new AuthorizationException('Solo un administrador puede asignar el rol Administrador.');
        }

        if ($target?->role_id === Role::ADMINISTRATOR_ID) {
            throw new AuthorizationException('Solo un administrador puede cambiar el rol de un administrador.');
        }
    }

    public function assertCanDelete(User $actor, User $target): void
    {
        if ($actor->role_id !== Role::ADMINISTRATOR_ID
            && $target->role_id === Role::ADMINISTRATOR_ID) {
            throw new AuthorizationException('Solo un administrador puede borrar a un administrador.');
        }
    }
}
