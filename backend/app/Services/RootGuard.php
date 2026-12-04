<?php

namespace App\Services;

use App\Models\Role;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;

final class RootGuard
{
    public function assertCanAssignRole(
        User $actor,
        ?int $roleId,
        ?User $target = null,
    ): void {
        if ($actor->role_id === Role::ROOT_ID) {
            return;
        }

        if ($roleId === Role::ROOT_ID) {
            throw new AuthorizationException('Solo el rol root puede asignar el rol root.');
        }

        if ($roleId === Role::ADMINISTRATOR_ID) {
            throw new AuthorizationException('Solo el rol root puede asignar el rol Administrador.');
        }

        if ($target?->role_id === Role::ROOT_ID) {
            throw new AuthorizationException('Solo el rol root puede cambiar el rol de una cuenta root.');
        }

        if ($target?->role_id === Role::ADMINISTRATOR_ID) {
            throw new AuthorizationException('Solo el rol root puede cambiar el rol de una cuenta administradora.');
        }
    }

    public function assertCanDelete(User $actor, User $target): void
    {
        if ($actor->role_id === Role::ROOT_ID) {
            return;
        }

        if ($target->role_id === Role::ROOT_ID) {
            throw new AuthorizationException('Solo el rol root puede borrar a una cuenta root.');
        }

        if ($target->role_id === Role::ADMINISTRATOR_ID) {
            throw new AuthorizationException('Solo el rol root puede borrar a una cuenta administradora.');
        }
    }

    public function assertCanManageAdministratorRole(User $actor, Role $role): void
    {
        if ($role->id === Role::ADMINISTRATOR_ID
            && $actor->role_id !== Role::ROOT_ID) {
            throw new AuthorizationException('Solo el rol root puede gestionar el rol Administrador.');
        }
    }

    public function assertCanManageRootRole(User $actor, Role $role): void
    {
        if ($role->id === Role::ROOT_ID
            && $actor->role_id !== Role::ROOT_ID) {
            throw new AuthorizationException('Solo el rol root puede gestionar el rol root.');
        }
    }

    public function assertCanResendInvitation(User $actor): void
    {
        if ($actor->role_id !== Role::ROOT_ID) {
            throw new AuthorizationException('Solo el rol root puede reenviar invitaciones.');
        }
    }

    public function assertCanChangeStatus(User $target): void
    {
        if ($target->role_id === Role::ROOT_ID) {
            throw new AuthorizationException('El usuario root no se puede inhabilitar.');
        }
    }
}
