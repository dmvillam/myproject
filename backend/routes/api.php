<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\ModuleController;
use App\Http\Controllers\Api\V1\PasswordResetController;
use App\Http\Controllers\Api\V1\PasswordSetController;
use App\Http\Controllers\Api\V1\RoleController;
use App\Http\Controllers\Api\V1\RolePermissionController;
use App\Http\Controllers\Api\V1\UserController;
use App\Http\Controllers\Api\V1\UserInvitationController;
use App\Http\Controllers\Api\V1\UserStatusController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::post('/login', [AuthController::class, 'store'])
        ->middleware('throttle:login');

    Route::post('/forgot-password', [PasswordResetController::class, 'sendLink'])
        ->middleware('throttle:password-forgot');

    Route::post('/reset-password', [PasswordResetController::class, 'reset'])
        ->middleware('throttle:password-reset');

    Route::post('/password-set', [PasswordSetController::class, 'update'])
        ->middleware('throttle:password-reset');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'destroy']);

        Route::get('/modules', [ModuleController::class, 'index']);

        Route::get('/roles/options', [RoleController::class, 'options'])
            ->middleware('permission:system.users.visible');

        Route::get('/users', [UserController::class, 'index'])
            ->middleware('permission:system.users.visible');
        Route::post('/users', [UserController::class, 'store'])
            ->middleware('permission:system.users.create');
        Route::patch('/users/{user}/status', [UserStatusController::class, 'update'])
            ->middleware('permission:system.users.update')
            ->missing(fn () => response()->json(['message' => 'Usuario no encontrado.'], 404));
        Route::post('/users/{user}/invitation', [UserInvitationController::class, 'store'])
            ->middleware('permission:system.users.update')
            ->missing(fn () => response()->json(['message' => 'Usuario no encontrado.'], 404));
        Route::patch('/users/{user}', [UserController::class, 'update'])
            ->middleware('permission:system.users.update')
            ->missing(fn () => response()->json(['message' => 'Usuario no encontrado.'], 404));
        Route::delete('/users', [UserController::class, 'destroy'])
            ->middleware('permission:system.users.delete');

        Route::get('/roles', [RoleController::class, 'index'])
            ->middleware('permission:system.roles.visible');
        Route::post('/roles', [RoleController::class, 'store'])
            ->middleware('permission:system.roles.create');

        Route::get('/roles/{role}', [RoleController::class, 'show'])
            ->middleware('permission:system.roles.visible')
            ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));

        Route::put('/roles/{role}', [RoleController::class, 'update'])
            ->middleware('permission:system.roles.update')
            ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));

        Route::delete('/roles/{role}', [RoleController::class, 'destroy'])
            ->middleware('permission:system.roles.delete')
            ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));

        Route::get('/roles/{role}/permissions', [RolePermissionController::class, 'show'])
            ->middleware('permission:system.roles.update')
            ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));

        Route::put('/roles/{role}/permissions', [RolePermissionController::class, 'update'])
            ->middleware('permission:system.roles.update')
            ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));
    });
});
