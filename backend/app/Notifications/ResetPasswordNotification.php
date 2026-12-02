<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ResetPasswordNotification extends Notification
{
    /**
     * Create a new notification instance.
     */
    public function __construct(public string $token) {}

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * Build the mail representation of the notification.
     *
     * @param  User  $notifiable
     */
    public function toMail(object $notifiable): MailMessage
    {
        $url = $this->resetUrl($notifiable);
        $minutes = (int) config('auth.passwords.users.expire', 60);

        return (new MailMessage)
            ->subject('Restablece tu contraseña')
            ->view('emails.reset-password', [
                'url' => $url,
                'name' => $notifiable->name,
                'expiresInMinutes' => $minutes,
            ])
            ->text('emails.reset-password-text', [
                'url' => $url,
                'name' => $notifiable->name,
                'expiresInMinutes' => $minutes,
            ]);
    }

    /**
     * Build the absolute reset URL pointing to the frontend.
     *
     * @param  User  $notifiable
     */
    private function resetUrl(object $notifiable): string
    {
        $frontend = rtrim((string) config('app.frontend_url'), '/');

        return $frontend.'/reset-password?'.http_build_query([
            'token' => $this->token,
            'email' => $notifiable->getEmailForPasswordReset(),
        ]);
    }
}
