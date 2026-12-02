<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\RevokeUserSessions;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\DeleteUsersRequest;
use App\Http\Requests\Api\V1\ListUsersRequest;
use App\Http\Requests\Api\V1\StoreUserRequest;
use App\Http\Requests\Api\V1\UpdateUserRequest;
use App\Http\Resources\UserAccountResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class UserController extends Controller
{
    /**
     * List the users with server-side pagination.
     */
    public function index(ListUsersRequest $request): JsonResponse
    {
        $paginator = User::query()
            ->orderByDesc('id')
            ->paginate($request->integer('per_page', 10));

        return response()->json([
            'users' => UserAccountResource::collection($paginator->items())->resolve($request),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
        ]);
    }

    /**
     * Create a user, generating the password when it is not provided.
     */
    public function store(StoreUserRequest $request): JsonResponse
    {
        /** @var array{name: string, email: string, password?: string|null} $data */
        $data = $request->validated();

        $generatedPassword = blank($data['password'] ?? null) ? Str::password(16) : null;

        $user = new User;
        $user->name = $data['name'];
        $user->email = $data['email'];
        $user->password = $data['password'] ?? $generatedPassword;
        $user->forceFill(['email_verified_at' => now()]);
        $user->save();

        return response()->json([
            'user' => new UserAccountResource($user),
            'generated_password' => $generatedPassword,
        ], 201);
    }

    /**
     * Update the given user partially.
     */
    public function update(UpdateUserRequest $request, User $user): JsonResponse
    {
        $data = $request->validated();
        $passwordChanged = array_key_exists('password', $data);

        $user->fill($data);

        if ($passwordChanged) {
            $user->setRememberToken(Str::random(60));
        }

        $user->save();

        if ($passwordChanged) {
            app(RevokeUserSessions::class)->handle(
                $user,
                $request->hasSession() ? $request->session()->getId() : null,
            );
        }

        return response()->json([
            'user' => new UserAccountResource($user),
        ]);
    }

    /**
     * Delete the selected users in a single transaction.
     */
    public function destroy(DeleteUsersRequest $request): JsonResponse
    {
        /** @var array<int, int> $ids */
        $ids = $request->validated('ids');

        DB::transaction(function () use ($ids): void {
            $found = User::query()
                ->whereIn('id', $ids)
                ->lockForUpdate()
                ->count();

            if ($found !== count($ids)) {
                throw ValidationException::withMessages([
                    'ids' => 'Uno de los usuarios ya no existe. Actualiza la lista.',
                ]);
            }

            User::query()->whereIn('id', $ids)->delete();
        });

        return response()->json(['deleted' => count($ids)]);
    }
}
