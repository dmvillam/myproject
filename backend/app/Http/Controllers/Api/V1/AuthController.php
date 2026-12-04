<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\LoginRequest;
use App\Http\Resources\UserResource;
use App\Models\LoginAttempt;
use App\Models\User;
use App\Models\UserStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    /**
     * Authenticate the user and start a stateful session.
     */
    public function store(LoginRequest $request): JsonResponse
    {
        /** @var array{email: string, password: string} $credentials */
        $credentials = $request->safe()->only(['email', 'password']);
        $remember = $request->boolean('remember');

        $authenticated = Auth::attempt($credentials, $remember);
        $user = $request->user();
        $blockedMessage = null;

        if ($authenticated
            && $user instanceof User
            && $user->status_id !== UserStatus::ACTIVE_ID) {
            $blockedMessage = $user->status_id === UserStatus::INACTIVE_ID
                ? 'Tu cuenta está inactiva. Contacta con un administrador.'
                : 'Debes establecer tu contraseña desde el enlace que enviamos a tu correo.';

            Auth::guard('web')->logout();

            if ($request->hasSession()) {
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }

            $authenticated = false;
        }

        $userId = $authenticated
            ? $user?->id
            : User::query()->where('email', $credentials['email'])->value('id');

        $userAgent = $request->userAgent();

        LoginAttempt::create([
            'user_id' => $userId,
            'email' => $credentials['email'],
            'ip_address' => $request->ip(),
            'user_agent' => $userAgent === null ? null : Str::limit($userAgent, 512, ''),
            'successful' => $authenticated,
            'remember' => $authenticated && $remember,
        ]);

        if (! $authenticated || $user === null) {
            return response()->json([
                'message' => $blockedMessage ?? 'Correo o contraseña incorrectos.',
            ], $blockedMessage === null ? 401 : 403);
        }

        $request->session()->regenerate();
        $user->loadMissing('role');

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }

    /**
     * Return the currently authenticated user.
     */
    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $user->loadMissing('role');

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }

    /**
     * End the current stateful session.
     */
    public function destroy(Request $request): Response
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
