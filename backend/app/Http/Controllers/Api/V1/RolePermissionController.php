<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\UpdateRolePermissionsRequest;
use App\Http\Resources\ModuleResource;
use App\Http\Resources\PermissionHeaderResource;
use App\Models\Module;
use App\Models\Permission;
use App\Models\PermissionHeader;
use App\Models\Role;
use App\Models\User;
use App\Services\RootGuard;
use App\Services\UserPermissions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RolePermissionController extends Controller
{
    /**
     * Show the permission matrix for a role.
     */
    public function show(Request $request, Role $role): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        app(RootGuard::class)->assertCanManageAdministratorRole($actor, $role);

        return $this->matrix($role);
    }

    /**
     * Replace the permissions assigned to a role.
     */
    public function update(UpdateRolePermissionsRequest $request, Role $role): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        app(RootGuard::class)->assertCanManageAdministratorRole($actor, $role);

        if ($role->id === Role::ROOT_ID) {
            throw ValidationException::withMessages([
                'role' => 'El rol root siempre tiene todos los permisos habilitados.',
            ]);
        }

        /** @var array<int, string> $labels */
        $labels = $request->validated('permissions');

        DB::transaction(function () use ($role, $labels): void {
            $locked = Role::query()
                ->whereKey($role->id)
                ->lockForUpdate()
                ->first();

            if ($locked === null) {
                abort(404, 'Rol no encontrado.');
            }

            $ids = Permission::query()
                ->whereIn('label', $labels)
                ->pluck('id')
                ->all();

            $locked->permissions()->sync($ids);
        });

        app(UserPermissions::class)->flush();
        $role->refresh();

        return $this->matrix($role);
    }

    private function matrix(Role $role): JsonResponse
    {
        $modules = Module::query()
            ->orderBy('order_id')
            ->orderBy('id')
            ->get();

        $headers = PermissionHeader::query()
            ->orderBy('id')
            ->get();

        $disabled = Permission::query()
            ->where('enable', false)
            ->orderBy('id')
            ->pluck('label')
            ->all();

        return response()->json([
            'role' => [
                'id' => $role->id,
                'name' => $role->name,
            ],
            'modules' => ModuleResource::collection($modules)->resolve(),
            'headers' => PermissionHeaderResource::collection($headers)->resolve(),
            'permissions' => app(UserPermissions::class)->keysForRole($role),
            'disabled' => $disabled,
        ]);
    }
}
