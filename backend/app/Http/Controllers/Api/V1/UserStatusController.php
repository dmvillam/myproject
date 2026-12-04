<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\RevokeUserSessions;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\UpdateUserStatusRequest;
use App\Http\Resources\UserAccountResource;
use App\Models\User;
use App\Models\UserStatus;
use App\Services\RootGuard;
use Illuminate\Http\JsonResponse;

class UserStatusController extends Controller
{
    /**
     * Activate or deactivate a user.
     */
    public function update(UpdateUserStatusRequest $request, User $user): JsonResponse
    {
        app(RootGuard::class)->assertCanChangeStatus($user);

        $active = $request->boolean('active');

        if ($active) {
            $user->status_id = $user->email_verified_at !== null
                ? UserStatus::ACTIVE_ID
                : UserStatus::PENDING_ID;
        } else {
            $user->status_id = UserStatus::INACTIVE_ID;
        }

        $user->save();

        if (! $active) {
            app(RevokeUserSessions::class)->handle($user);
        }

        $user->load(['role', 'status']);

        return response()->json([
            'user' => new UserAccountResource($user),
        ]);
    }
}
