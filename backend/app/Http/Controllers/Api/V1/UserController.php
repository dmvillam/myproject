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
use App\Models\UserStatus;
use App\Notifications\UserInvitationNotification;
use App\Notifications\UserPasswordResetNotification;
use App\Services\RootGuard;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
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
            ->with(['role', 'status'])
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
     * Create a user and email an invitation to set their password.
     */
    public function store(StoreUserRequest $request): JsonResponse
    {
        /** @var array{name: string, email: string, role_id: int} $data */
        $data = $request->validated();

        /** @var User $actor */
        $actor = $request->user();
        app(RootGuard::class)->assertCanAssignRole($actor, $data['role_id']);

        $user = new User;
        $user->name = $data['name'];
        $user->email = $data['email'];
        $user->role_id = $data['role_id'];
        $user->status_id = UserStatus::PENDING_ID;
        $user->password = Str::password(64);
        $user->email_verified_at = null;
        $user->save();
        $user->load(['role', 'status']);

        $token = Password::broker()->createToken($user);
        $emailSent = true;

        try {
            $user->notify(new UserInvitationNotification($token));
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

        /** @var User $actor */
        $actor = $request->user();

        if ($passwordChanged) {
            app(RootGuard::class)->assertCanResetPassword($actor);
        }

        if (array_key_exists('role_id', $data)) {
            app(RootGuard::class)->assertCanAssignRole(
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
        $user->load(['role', 'status']);

        $emailSent = null;

        if ($passwordChanged) {
            app(RevokeUserSessions::class)->handle(
                $user,
                $request->hasSession() ? $request->session()->getId() : null,
            );

            DB::table('password_reset_tokens')
                ->where('email', $user->email)
                ->delete();

            $emailSent = true;

            try {
                $user->notify(new UserPasswordResetNotification((string) $data['password']));
            } catch (Throwable $exception) {
                report($exception);

                $emailSent = false;
            }
        }

        $payload = ['user' => new UserAccountResource($user)];

        if ($emailSent !== null) {
            $payload['email_sent'] = $emailSent;
        }

        return response()->json($payload);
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
                app(RootGuard::class)->assertCanDelete($actor, $target);
            }

            User::query()->whereIn('id', $ids)->delete();
        });

        return response()->json(['deleted' => count($ids)]);
    }
}
