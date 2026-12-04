<?php

namespace App\Http\Controllers\Api\V1;

use App\Actions\SetUserPassword;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\SetPasswordRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;

class PasswordSetController extends Controller
{
    /**
     * Set the first password using a valid invitation token.
     */
    public function update(SetPasswordRequest $request): JsonResponse
    {
        /** @var array{email: string, password: string, password_confirmation: string, token: string} $credentials */
        $credentials = $request->only('email', 'password', 'password_confirmation', 'token');
        $status = app(SetUserPassword::class)->handle($credentials, activate: true);

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'token' => 'El enlace no es válido o ha caducado. Solicita uno nuevo.',
            ]);
        }

        return response()->json([
            'message' => 'Contraseña establecida. Inicia sesión con tu nueva contraseña.',
        ]);
    }
}
