<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\RevokeUserSessions;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ForgotPasswordRequest;
use App\Http\Requests\Api\V1\ResetPasswordRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class PasswordResetController extends Controller
{
    /**
     * Send the password reset link without revealing whether the email exists.
     */
    public function sendLink(ForgotPasswordRequest $request): JsonResponse
    {
        try {
            Password::broker()->sendResetLink($request->only('email'));
        } catch (Throwable $exception) {
            report($exception);
        }

        return response()->json([
            'message' => 'Si el correo está registrado, recibirás un enlace para restablecer la contraseña.',
        ]);
    }

    /**
     * Reset the password using a valid broker token.
     */
    public function reset(ResetPasswordRequest $request): JsonResponse
    {
        $status = Password::broker()->reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password): void {
                $user->forceFill([
                    'password' => $password,
                    'remember_token' => Str::random(60),
                ])->save();

                app(RevokeUserSessions::class)->handle($user);
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'token' => 'El enlace no es válido o ha caducado. Solicita uno nuevo.',
            ]);
        }

        return response()->json([
            'message' => 'Contraseña actualizada. Inicia sesión con tu nueva contraseña.',
        ]);
    }
}
