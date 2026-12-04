<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class UserInvitationNotification extends Notification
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
        $url = $this->invitationUrl($notifiable);
        $minutes = (int) config('auth.passwords.users.expire', 60);

        return (new MailMessage)
            ->subject('Establece tu contraseña')
            ->view('emails.user-invitation', [
                'url' => $url,
                'name' => $notifiable->name,
                'expiresInMinutes' => $minutes,
            ])
            ->text('emails.user-invitation-text', [
                'url' => $url,
                'name' => $notifiable->name,
                'expiresInMinutes' => $minutes,
            ]);
    }

    /**
     * Build the absolute invitation URL pointing to the frontend.
     */
    private function invitationUrl(User $notifiable): string
    {
        $frontend = rtrim((string) config('app.frontend_url'), '/');

        return $frontend.'/password-set?'.http_build_query([
            'token' => $this->token,
            'email' => $notifiable->getEmailForPasswordReset(),
        ]);
    }
}
