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
use App\Notifications\UserCredentialsNotification;
use App\Services\AdministratorGuard;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class UserController extends Controller
{
    /**
     * List the users with server-side pagination.
     */
    public function index(ListUsersRequest $request): JsonResponse
    {
        $paginator = User::query()
            ->with('role')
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
     * Create a user with a generated password and email the credentials.
     */
    public function store(StoreUserRequest $request): JsonResponse
    {
        /** @var array{name: string, email: string, role_id: int} $data */
        $data = $request->validated();

        /** @var User $actor */
        $actor = $request->user();
        app(AdministratorGuard::class)->assertCanAssignRole($actor, $data['role_id']);

        $password = Str::password(16);

        $user = new User;
        $user->name = $data['name'];
        $user->email = $data['email'];
        $user->role_id = $data['role_id'];
        $user->password = $password;
        $user->forceFill(['email_verified_at' => now()]);
        $user->save();
        $user->load('role');

        $emailSent = true;

        try {
            $user->notify(new UserCredentialsNotification($password));
        } catch (Throwable $exception) {
            report($exception);

            $emailSent = false;
        }

        return response()->json([
            'user' => new UserAccountResource($user),
            'email_sent' => $emailSent,
        ], 201);
    }

    /**
     * Update the given user partially.
     */
    public function update(UpdateUserRequest $request, User $user): JsonResponse
    {
        $data = $request->validated();
        $passwordChanged = array_key_exists('password', $data);

        if (array_key_exists('role_id', $data)) {
            /** @var User $actor */
            $actor = $request->user();
            app(AdministratorGuard::class)->assertCanAssignRole(
                $actor,
                (int) $data['role_id'],
                $user,
            );
        }

        $user->fill($data);

        if ($passwordChanged) {
            $user->setRememberToken(Str::random(60));
        }

        $user->save();
        $user->load('role');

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
     * Soft delete the selected users in a single transaction.
     */
    public function destroy(DeleteUsersRequest $request): JsonResponse
    {
        /** @var array<int, int> $ids */
        $ids = $request->validated('ids');

        /** @var User $actor */
        $actor = $request->user();

        DB::transaction(function () use ($ids, $actor): void {
            $targets = User::query()
                ->whereIn('id', $ids)
                ->lockForUpdate()
                ->get();

            if ($targets->count() !== count($ids)) {
                throw ValidationException::withMessages([
                    'ids' => 'Uno de los usuarios ya no existe. Actualiza la lista.',
                ]);
            }

            foreach ($targets as $target) {
                app(AdministratorGuard::class)->assertCanDelete($actor, $target);
            }

            User::query()->whereIn('id', $ids)->delete();
        });

        return response()->json(['deleted' => count($ids)]);
    }
}
