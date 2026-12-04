<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Notifications\UserInvitationNotification;
use App\Services\RootGuard;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Throwable;

class UserInvitationController extends Controller
{
    /**
     * Resend the invitation to set the password.
     */
    public function store(Request $request, User $user): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        app(RootGuard::class)->assertCanResendInvitation($actor);

        $token = Password::broker()->createToken($user);
        $emailSent = true;

        try {
            $user->notify(new UserInvitationNotification($token));
        } catch (Throwable $exception) {
            report($exception);

            $emailSent = false;
        }

        return response()->json([
            'message' => 'Solicitud reenviada.',
            'email_sent' => $emailSent,
        ]);
    }
}
