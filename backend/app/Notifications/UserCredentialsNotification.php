<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class UserCredentialsNotification extends Notification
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
            ->subject('Tu cuenta está lista')
            ->view('emails.user-credentials', [
                'name' => $notifiable->name,
                'email' => $notifiable->email,
                'password' => $this->password,
                'loginUrl' => $loginUrl,
            ])
            ->text('emails.user-credentials-text', [
                'name' => $notifiable->name,
                'email' => $notifiable->email,
                'password' => $this->password,
                'loginUrl' => $loginUrl,
            ]);
    }
}
