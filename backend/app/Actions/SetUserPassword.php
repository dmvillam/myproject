<?php

namespace App\Actions;

use App\Models\User;
use App\Models\UserStatus;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

final class SetUserPassword
{
    /**
     * Consume a password broker token and set the new password.
     *
     * @param  array{email: string, password: string, password_confirmation: string, token: string}  $credentials
     */
    public function handle(array $credentials, bool $activate = false): string
    {
        return Password::broker()->reset(
            $credentials,
            function (User $user, string $password) use ($activate): void {
                $attributes = [
                    'password' => $password,
                    'remember_token' => Str::random(60),
                ];

                if ($activate) {
                    $attributes['email_verified_at'] = $user->email_verified_at ?? now();

                    if ($user->status_id !== UserStatus::INACTIVE_ID) {
                        $attributes['status_id'] = UserStatus::ACTIVE_ID;
                    }
                }

                $user->forceFill($attributes)->save();

                app(RevokeUserSessions::class)->handle($user);
            },
        );
    }
}
