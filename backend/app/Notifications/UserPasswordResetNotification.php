<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class UserPasswordResetNotification extends Notification
{
    /**
     * Create a new notification instance.
     */
    public function __construct(public string $password) {}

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
        $loginUrl = rtrim((string) config('app.frontend_url'), '/').'/login';

        return (new MailMessage)
            ->subject('Tu contraseña ha sido actualizada')
            ->view('emails.user-password-reset', [
                'name' => $notifiable->name,
                'email' => $notifiable->email,
                'password' => $this->password,
                'loginUrl' => $loginUrl,
            ])
            ->text('emails.user-password-reset-text', [
                'name' => $notifiable->name,
                'email' => $notifiable->email,
                'password' => $this->password,
                'loginUrl' => $loginUrl,
            ]);
    }
}
