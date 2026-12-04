<?php

namespace App\Services;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;

final class UserPermissions
{
    /**
     * @var array<int, array<int, string>>
     */
    private array $cache = [];

    /**
     * @return array<int, string>
     */
    public function keysFor(User $user): array
    {
        return $this->keysForRole($user->role);
    }

    /**
     * @return array<int, string>
     */
    public function keysForRole(?Role $role): array
    {
        $cacheKey = $role === null ? 0 : $role->id;

        if (array_key_exists($cacheKey, $this->cache)) {
            return $this->cache[$cacheKey];
        }

        if ($role === null) {
            return $this->cache[$cacheKey] = [];
        }

        $labels = $role->id === Role::ADMINISTRATOR_ID
            ? Permission::query()
                ->where('enable', true)
                ->orderBy('id')
                ->pluck('label')
                ->all()
            : $role->permissions()
                ->where('permissions.enable', true)
                ->orderBy('permissions.id')
                ->pluck('permissions.label')
                ->all();

        return $this->cache[$cacheKey] = $labels;
    }

    public function allows(User $user, string $permission): bool
    {
        return in_array($permission, $this->keysFor($user), true);
    }

    public function flush(): void
    {
        $this->cache = [];
    }
}
