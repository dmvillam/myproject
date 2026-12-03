<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\PasswordResetController;
use App\Http\Controllers\Api\V1\RoleController;
use App\Http\Controllers\Api\V1\UserController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::post('/login', [AuthController::class, 'store'])
        ->middleware('throttle:login');

    Route::post('/forgot-password', [PasswordResetController::class, 'sendLink'])
        ->middleware('throttle:password-forgot');

    Route::post('/reset-password', [PasswordResetController::class, 'reset'])
        ->middleware('throttle:password-reset');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'destroy']);

        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users', [UserController::class, 'store']);
        Route::patch('/users/{user}', [UserController::class, 'update'])
            ->missing(fn () => response()->json(['message' => 'Usuario no encontrado.'], 404));
        Route::delete('/users', [UserController::class, 'destroy']);

        Route::get('/roles', [RoleController::class, 'index']);
        Route::post('/roles', [RoleController::class, 'store']);

        Route::get('/roles/{role}', [RoleController::class, 'show'])
            ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));

        Route::put('/roles/{role}', [RoleController::class, 'update'])
            ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));

        Route::delete('/roles/{role}', [RoleController::class, 'destroy'])
            ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));
    });
});
