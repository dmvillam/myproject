<?php

use App\Models\LoginAttempt;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/*
 * Purga diaria de la auditoría de accesos según `login_attempts.retention_days`.
 * El schedule se ejecuta con `php artisan schedule:work` o el cron del servidor.
 */
Schedule::command('model:prune', ['--model' => [LoginAttempt::class]])
    ->dailyAt('03:00')
    ->withoutOverlapping();
