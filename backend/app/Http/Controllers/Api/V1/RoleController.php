<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\StoreRoleRequest;
use App\Http\Requests\Api\V1\UpdateRoleRequest;
use App\Http\Resources\RoleResource;
use App\Models\Role;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RoleController extends Controller
{
    /**
     * List every role from oldest to newest.
     */
    public function index(): JsonResponse
    {
        $roles = Role::query()
            ->orderBy('id')
            ->withCount('users')
            ->get();

        return response()->json([
            'roles' => RoleResource::collection($roles)->resolve(),
        ]);
    }

    /**
     * Create a role.
     */
    public function store(StoreRoleRequest $request): JsonResponse
    {
        $role = Role::query()->create($request->validated());
        $role->loadCount('users');

        return response()->json([
            'role' => new RoleResource($role),
        ], 201);
    }

    /**
     * Show a role.
     */
    public function show(Role $role): JsonResponse
    {
        $role->loadCount('users');

        return response()->json([
            'role' => new RoleResource($role),
        ]);
    }

    /**
     * Replace the editable role data.
     */
    public function update(UpdateRoleRequest $request, Role $role): JsonResponse
    {
        $data = $request->validated();
        $data['description'] = $request->input('description');

        $role->fill($data);
        $role->save();
        $role->loadCount('users');

        return response()->json([
            'role' => new RoleResource($role),
        ]);
    }

    /**
     * Delete a role that has no active users.
     */
    public function destroy(Role $role): Response
    {
        DB::transaction(function () use ($role): void {
            $locked = Role::query()
                ->whereKey($role->id)
                ->lockForUpdate()
                ->first();

            if ($locked === null) {
                abort(404, 'Rol no encontrado.');
            }

            if ($locked->users()->count() > 0) {
                throw ValidationException::withMessages([
                    'role' => 'No puedes borrar un rol con usuarios asignados. Reasigna antes a esos usuarios.',
                ]);
            }

            $locked->delete();
        });

        return response()->noContent();
    }
}
