# Plan técnico · 005 Recuperación de contraseña

> Solo planificación. Nada se ejecuta hasta la confirmación explícita.
>
> Base: `spec/features/005-recuperacion-contrasena/spec.md`. Respeta la constitución: API REST versionada, Form Requests, notificaciones, tests con factories, sin dependencias nuevas.
>
> Dependencia: 004 aporta `App\Actions\RevokeUserSessions`, `apiWrite` y `getValidationErrors`. Si 005 se ejecuta antes, se crean aquí con el mismo contrato.

## Enfoque

1. Exponer dos endpoints públicos en `/api/v1` que usen el broker de contraseñas de Laravel (`Password::broker()`).
2. Sustituir la notificación por defecto por una propia en español con enlace absoluto al frontend.
3. Enviar un correo HTML y de texto con la paleta de `/demo` en estilos inline.
4. Revocar sesiones y rotar `remember_token` al completar el reset.
5. Añadir purga diaria de tokens residuales.
6. Crear `/forgot-password` y `/reset-password` reutilizando el shell de `/login`, y enlazar el flujo desde el login.
7. Cubrir todos los errores con tests y verificar el flujo completo con Mailpit.

## Decisiones

| Tema | Decisión | Motivo |
| --- | --- | --- |
| Broker | `Password::broker()` de Laravel; no se reimplementa el token. | Hash, caducidad, throttle y un solo uso ya resueltos. |
| Respuesta forgot | `200` genérico para todos los estados del broker. | Evita enumeración; el rate limit de ruta controla el abuso. |
| Enlace | `config('app.frontend_url')` + `/reset-password` + `http_build_query`. | El correo debe abrir el panel, no Inertia. |
| Notificación | `App\Notifications\ResetPasswordNotification` con vistas Blade propias. | Control de idioma, marca y URL; testeable con `Notification::fake()`. |
| Envío | Síncrono, sin `ShouldQueue`. | Mailpit local sin worker; el proveedor de producción será rápido. |
| Reset | `Password::broker()->reset()` y callback que guarda, rota token y revoca sesiones. | Una sola transacción lógica y códigos de estado claros. |
| Token inválido | `ValidationException` con clave `token` y mensaje genérico. | El frontend distingue «enlace inválido» de «contraseña inválida». |
| Contraseña | `min:8`, `max:255`, `confirmed` con mensajes propios. | Coherente con 004; sin traducción global. |
| CSRF | `ensureCsrfCookie()` + `X-XSRF-TOKEN`; reintento único en `419`. | Igual que login y logout. |
| Rate limit | `password-forgot` 5/min por correo + IP; `password-reset` 10/min por IP. | Evita spam y fuerza bruta sin bloquear el uso normal. |
| Purga | Comando `password-reset:prune` programado a diario. | No dejar tokens residuales indefinidamente. |
| Frontend | Grupo `(auth)` con layout y CSS compartidos. | Evita duplicar la tarjeta y centraliza el flujo. |
| Reset page | `useSearchParams` dentro de `<Suspense>`. | Requisito del export estático de Next 16. |
| Privacidad | `referrer: "no-referrer"` y limpieza de la URL al terminar. | El token no viaja a la imagen remota ni queda visible. |
| Tema | Superficie de autenticación clara en ambos temas. | Coincide con `/login`; excepción documentada (D-10). |
| Paleta | `--brand-active` / `--brand-active-hover` / `--on-action`; hex inline solo en el correo. | Cumple la paleta de `/demo` y el contraste. |

### Alternativas descartadas

- **Reutilizar las rutas de Fortify:** devuelven redirecciones/Inertia y el enlace apunta a Laravel, no al panel.
- **Token propio en una tabla nueva:** duplica lo que el broker ya resuelve y añade superficie de error.
- **Devolver `422` cuando el correo no existe en forgot:** permite enumerar usuarios.
- **Auto-login tras el reset:** complica la sesión y no aporta; se vuelve a `/login`.
- **Enviar la contraseña por correo:** nunca; el usuario la define con el enlace.
- **Cola para el correo:** requiere worker en local y no aporta en este volumen; queda como mejora.
- **Pre-validar el token con un `GET`:** una petición más y otro contrato; el `422` del reset es suficiente.
- **Traducir toda la app:** solo se traducen los mensajes de este flujo en los Form Requests.

## Backend

### Archivos

```
backend/
├── app/
│   ├── Actions/
│   │   └── RevokeUserSessions.php              ← reutilizado de 004 (o creado aquí)
│   ├── Console/Commands/
│   │   └── PrunePasswordResetTokens.php        ← nuevo
│   ├── Http/
│   │   ├── Controllers/Api/V1/
│   │   │   └── PasswordResetController.php     ← nuevo
│   │   └── Requests/Api/V1/
│   │       ├── ForgotPasswordRequest.php       ← nuevo
│   │       └── ResetPasswordRequest.php        ← nuevo
│   ├── Models/User.php                         ← override del envío de la notificación
│   ├── Notifications/
│   │   └── ResetPasswordNotification.php       ← nuevo
│   └── Providers/AppServiceProvider.php        ← limitadores nuevos
├── config/app.php                              ← frontend_url
├── resources/views/emails/
│   ├── reset-password.blade.php                ← nuevo
│   └── reset-password-text.blade.php           ← nuevo
├── routes/
│   ├── api.php                                 ← dos rutas públicas
│   └── console.php                             ← programación de la purga
└── tests/Feature/Api/V1/Auth/
    ├── ForgotPasswordTest.php                  ← nuevo
    ├── ResetPasswordTest.php                   ← nuevo
    └── PrunePasswordResetTokensTest.php        ← nuevo
```

### Configuración

`config/app.php`:

```php
'frontend_url' => env('FRONTEND_URL', 'http://localhost:3000'),
```

- `config/cors.php` sigue usando `FRONTEND_URL`; no se toca.
- `config/auth.php` ya define `expire => 60` y `throttle => 60` para el broker `users`.
- `.env.example` mantiene `MAIL_MAILER=log`; Mailpit se documenta en el README y se configura en `.env` local.
- Verificar que `FRONTEND_URL` coincide con el origen real del frontend (`http://my.project` en el entorno actual).

### Limitadores

En `AppServiceProvider::configureRateLimiting()`:

```php
RateLimiter::for('password-forgot', function (Request $request): Limit {
    $email = Str::lower(trim((string) $request->input('email')));

    return Limit::perMinute(5)->by($email.'|'.$request->ip());
});

RateLimiter::for('password-reset', function (Request $request): Limit {
    return Limit::perMinute(10)->by($request->ip());
});
```

### Rutas

`routes/api.php`, fuera del grupo `auth:sanctum`:

```php
Route::post('/forgot-password', [PasswordResetController::class, 'sendLink'])
    ->middleware('throttle:password-forgot');

Route::post('/reset-password', [PasswordResetController::class, 'reset'])
    ->middleware('throttle:password-reset');
```

- `statefulApi()` ya aplica CSRF al origen del frontend.
- No se añade `guest` ni ningún guard.

### Form Requests

`ForgotPasswordRequest`:

```php
'email' => ['required', 'string', 'email', 'max:255'],
```

- `prepareForValidation()`: `trim` y `Str::lower`.
- Mensajes: obligatorio, formato y máximo.

`ResetPasswordRequest`:

```php
'token' => ['required', 'string'],
'email' => ['required', 'string', 'email', 'max:255'],
'password' => ['required', 'string', 'min:8', 'max:255', 'confirmed'],
```

- `prepareForValidation()`: normaliza el correo.
- Mensajes: los de la matriz de errores de la spec (incluido «Las contraseñas no coinciden.»).
- No se valida el token aquí; lo resuelve el broker para no duplicar la lógica.

### Controlador

`PasswordResetController`:

```php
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
```

- Ignora el estado del broker a propósito: `INVALID_USER`, `RESET_LINK_SENT` y `RESET_THROTTLED` devuelven el mismo `200`.
- No registra el correo ni el token en logs.

```php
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
```

- El cast `hashed` del modelo hashea la contraseña.
- El broker borra el token tras el callback.
- `RevokeUserSessions::handle($user)` sin sesión que conservar: el usuario no está autenticado en este flujo.
- Con `session.driver` distinto de `database`, solo se rota `remember_token` (comportamiento de la acción de 004).

### Notificación

`ResetPasswordNotification`:

```php
final class ResetPasswordNotification extends Notification
{
    public function __construct(public string $token) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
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
```

`User`:

```php
public function sendPasswordResetNotification($token): void
{
    $this->notify(new ResetPasswordNotification($token));
}
```

- Sustituye la notificación de Laravel solo para este flujo.
- El asunto y el cuerpo se prueban con `Notification::fake()` y con `$this->view(...)`.

### Vistas de correo

`resources/views/emails/reset-password.blade.php`:

- Tabla HTML con ancho máximo de 560 px.
- Fondo `#f4f7fa`, tarjeta blanca, borde `#f1f1f1`, texto `#1d2630`, secundario `#5b6b79`.
- Botón `#3866cc` con texto blanco y radio 6 px.
- Saludo, explicación, caducidad, aviso de ignorar y URL de respaldo.
- Sin imágenes externas ni CSS variables.

`reset-password-text.blade.php`: mismo contenido en texto plano.

### Purga

`PrunePasswordResetTokens`:

```php
protected $signature = 'password-reset:prune {--hours=24}';

public function handle(): int
{
    $hours = max(1, (int) $this->option('hours'));

    $deleted = DB::table('password_reset_tokens')
        ->where('created_at', '<', now()->subHours($hours))
        ->delete();

    $this->info("Tokens eliminados: {$deleted}");

    return self::SUCCESS;
}
```

`routes/console.php`:

```php
Schedule::command('password-reset:prune')
    ->dailyAt('03:15')
    ->withoutOverlapping();
```

### Tests

Convenciones: `RefreshDatabase`, `Tests\TestCase`, peticiones con `Origin` cuando se pruebe el flujo stateful y `Notification::fake()` para el correo.

| Archivo | Casos |
| --- | --- |
| `ForgotPasswordTest` | `200` genérico con usuario existente y notificación enviada; `200` genérico con correo inexistente y sin notificación; `200` si el transporte lanza una excepción; correo normalizado; `422` por ausente/inválido/máximo; `429` al sexto intento; respuesta sin token, id ni nombre; token guardado con hash; enlace con `FRONTEND_URL`; asunto y textos en español; el throttle del broker no cambia la respuesta. |
| `ResetPasswordTest` | `200` con token válido; contraseña hasheada; token borrado; `remember_token` rotado; sesiones de `sessions` borradas; contraseña anterior rechazada; nueva aceptada en login; `422` por token ausente/inválido/caducado/usado/correo inexistente; `422` por contraseña vacía/corta/larga/sin confirmar; `429` al undécimo intento; la respuesta no filtra datos. |
| `PrunePasswordResetTokensTest` | Borra filas de más de 24 horas; conserva las recientes; respeta `--hours`; salida del comando. |

Detalles:

- Para el reset, crear el token con `Password::broker()->createToken($user)` y usar el token en claro devuelto.
- Caducidad: `$this->travel(61)->minutes()` después de crear el token.
- Reutilización: primer reset correcto y segundo con el mismo token → `422`.
- Sesiones: configurar `session.driver = database` y `session.table = sessions`, insertar filas del usuario y comprobar el borrado.
- El test de la notificación comprueba `$mail->view`, `$mail->subject`, `$mail->viewData['url']` y que la URL contiene `token` y `email` codificados.
- No se testea el transporte real; eso es la verificación manual con Mailpit.

Cerrar con:

```bash
vendor/bin/pint --dirty --format agent
composer run types:check
php artisan test --compact tests/Feature/Api/V1/Auth
composer run test
```

## Frontend

### Refactor del shell de autenticación

1. Mover `frontend/app/login/` a `frontend/app/(auth)/login/`.
2. Mover `login.module.css` a `frontend/app/(auth)/auth.module.css` y actualizar imports.
3. Crear `app/(auth)/layout.tsx` con `<main className={styles.sky}>`, la marca desde `env.brand` y `<div className={styles.card}>{children}</div>`.
4. `login/page.tsx` conserva el icono superior, el título, el subtítulo y `LoginForm`; el shell ya no vive en la página.
5. Verificar que `/login` se ve igual y sigue siendo público.

Riesgo controlado: es un movimiento mecánico de archivos; cualquier diferencia visual se corrige antes de continuar.

### Archivos nuevos

```
frontend/
├── app/(auth)/
│   ├── layout.tsx
│   ├── auth.module.css
│   ├── forgot-password/
│   │   ├── page.tsx
│   │   └── ForgotPasswordForm.tsx
│   └── reset-password/
│       ├── page.tsx
│       └── ResetPasswordForm.tsx
└── lib/password-reset.ts
```

### `lib/password-reset.ts`

```ts
type MessageResponse = { message: string };

export async function requestPasswordReset(email: string): Promise<string> {
  await ensureCsrfCookie();
  const data = await apiFetch<MessageResponse>("/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
  return data.message;
}

export async function resetPassword(input: ResetPasswordInput): Promise<string> {
  await ensureCsrfCookie();
  const data = await apiFetch<MessageResponse>("/reset-password", {
    method: "POST",
    body: JSON.stringify({
      token: input.token,
      email: input.email,
      password: input.password,
      password_confirmation: input.passwordConfirmation,
    }),
  });
  return data.message;
}
```

- Envolver ambas en el helper `apiWrite` de 004 para el reintento único en `419`.
- Propagar `ApiError` para que los formularios decidan el estado.

### `/forgot-password`

`page.tsx` (Server Component):

- Metadatos: título «Recuperar contraseña», `robots: noindex`.
- Icono superior, `<h1>` «Recupera tu contraseña», subtítulo y `<ForgotPasswordForm />`.

`ForgotPasswordForm`:

- Estado: `email`, `submitting`, `sent`, `fieldError`, `formError`.
- Validación local: obligatorio, formato, máximo 255 con los mismos mensajes que la API.
- Éxito: reemplaza el formulario por el mensaje genérico y los enlaces «Volver a iniciar sesión» y «Probar con otro correo».
- `422`: error de campo y foco en el correo.
- `429`: mensaje de espera en `role="alert"`.
- `419`: un reintento; si falla, pide recargar.
- `noValidate`, `aria-busy`, `autoComplete="email"`, `inputMode="email"`.

### `/reset-password`

`page.tsx`:

- Metadatos: título «Restablecer contraseña», `robots: noindex`, `referrer: "no-referrer"`.
- `<Suspense fallback={...}>` alrededor de `<ResetPasswordForm />`.

`ResetPasswordForm`:

- `const params = useSearchParams();` → `token` y `email`.
- Si falta alguno: estado de enlace inválido con enlace a `/forgot-password`.
- Estado: `password`, `confirmation`, `visible`, `submitting`, `fieldErrors`, `formError`, `status: "form" | "invalid" | "success"`.
- Campos: correo en solo lectura, contraseña y confirmación con `autoComplete="new-password"`, mostrar/ocultar.
- Validación local: mínimo 8, máximo 255, coincidencia; mensajes iguales a la API.
- `422` con `errors.token` o `errors.email`: estado inválido.
- `422` con `errors.password`: error de campo y foco en la contraseña.
- `429`: mensaje de espera.
- Éxito: estado success, enlace a `/login` y `window.history.replaceState({}, "", "/reset-password")` para limpiar el token de la URL.
- El token se mantiene en estado de React hasta el envío; nunca en almacenamiento del navegador.

### `/login`

- En `LoginForm`, dentro de `.options`:

```tsx
<Link className={styles.forgotLink} href="/forgot-password">
  ¿Olvidaste tu contraseña?
</Link>
```

- Importar `Link` de `next/link`.
- Añadir `.forgotLink` a `auth.module.css`: color `var(--brand-active)`, subrayado al hover, foco visible, `min-height: 24px`.
- `.options` pasa a `flex-wrap: wrap; gap: 8px` para 390 px.

### Estilos

Añadir a `app/(auth)/auth.module.css`:

- `.submitAction`: botón de la paleta (`--brand-active`, `--brand-active-hover`, `--on-action`, radio 6 px, 40 px de alto). Si los tokens no existen, se añaden en `:root` y `[data-theme="dark"]`.
- `.forgotLink`, `.authLink`, `.success`, `.successTitle`, `.hint`, `.invalidLink`.
- `.options { flex-wrap: wrap; gap: 8px; }`.
- Reutilizar `.sky`, `.brand`, `.brandMark`, `.card`, `.topIcon`, `.heading`, `.title`, `.subtitle`, `.field`, `.control`, `.input`, `.inputWithAction`, `.inputError`, `.fieldError`, `.error`, `.reveal`.
- La superficie de autenticación es clara en ambos temas (D-10); no se añaden overrides de `[data-theme="dark"]`.
- El correo usa hex inline de la paleta porque es HTML de email.

### Accesibilidad y responsive

- Foco al primer error; en el estado inválido, foco en el enlace «Solicitar otro enlace».
- `role="status"` para el éxito y `role="alert"` para errores generales.
- `aria-invalid`/`aria-describedby` en los campos.
- 390 px: tarjeta a ancho completo, botones de 44 px, sin scroll horizontal.
- 1440 px: tarjeta centrada con el ancho actual del login.
- Teclado completo y `prefers-reduced-motion`.

## Verificación

Backend:

```bash
vendor/bin/pint --dirty --format agent
composer run types:check
php artisan test --compact tests/Feature/Api/V1/Auth
composer run test
php artisan route:list --path=api
```

Frontend:

```bash
npm run lint
npm run typecheck
npm run build
```

Manual con Mailpit:

1. `php artisan config:clear` y confirmar `MAIL_MAILER=smtp`, `MAIL_HOST=127.0.0.1`, `MAIL_PORT=1025` (o el puerto de Mailpit).
2. Abrir `/forgot-password`, solicitar el enlace para `admin@my.project`.
3. Ver el correo en `http://localhost:8025`, comprobar asunto, nombre, botón, URL y textos.
4. Abrir el enlace, definir una contraseña nueva y comprobar el mensaje de éxito.
5. Iniciar sesión con la contraseña nueva; la anterior debe fallar.
6. Repetir con un correo inexistente y confirmar que la respuesta es idéntica y no llega correo.
7. Reutilizar el enlace, esperar 61 minutos o viajar en el tiempo, y comprobar el estado inválido.
8. Superar los límites de peticiones y comprobar el `429`.
9. Probar 1440 y 390 px, teclado y lector de pantalla.
10. Revisar que el token no aparece en logs ni en `localStorage`.

Al cerrar: actualizar `README.md` (Mailpit y `FRONTEND_URL`), `spec/README.md` y `spec/constitution/roadmap.md`; marcar `tasks.md`.

## Orden de implementación

1. `config/app.php` con `frontend_url`; verificar `FRONTEND_URL`.
2. Notificación, vistas HTML y texto, override en `User`.
3. `ForgotPasswordRequest`, `PasswordResetController::sendLink`, ruta y limitador; tests.
4. `ResetPasswordRequest`, `PasswordResetController::reset`, reutilizar `RevokeUserSessions`; tests.
5. Comando de purga, programación y test.
6. Refactor del grupo `(auth)` y verificación visual de `/login`.
7. Enlace «¿Olvidaste tu contraseña?» en el login.
8. `lib/password-reset.ts` y `/forgot-password`.
9. `/reset-password` con `Suspense`, estados y limpieza de URL.
10. Paleta, accesibilidad, responsive y `noindex`/`no-referrer`.
11. Tests completos y verificación manual con Mailpit.
12. Documentación y roadmap.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| Enumeración de usuarios en forgot | `200` genérico para todos los estados del broker. |
| Enumeración en reset | Mismo `422` de token para correo inexistente, inválido o caducado. |
| Token en logs o historial | No se registra; `no-referrer`; limpieza de la URL al terminar. |
| Token filtrado a la imagen externa del login | `referrer: "no-referrer"` en la pantalla de reset. |
| Enlace roto por `FRONTEND_URL` mal configurado | Validar la variable y documentarla; usar `config('app.frontend_url')`. |
| Correo en spam en producción | Proveedor con SPF/DKIM/DMARC; Mailpit solo local. |
| Regresión visual al mover `/login` | Movimiento mecánico y comprobación en 1440/390 antes de seguir. |
| `useSearchParams` rompe el build estático | `<Suspense>` alrededor del formulario; consultar la guía de Next 16. |
| El token anterior sigue válido tras pedir otro | El broker reemplaza el token al crear uno nuevo; test. |
| Contraseña débil | Mínimo 8, máximo 255 y confirmación; política global en tarea aparte. |
| Sesiones persistentes tras el reset | Rotación de `remember_token` + `RevokeUserSessions`. |
| Correo síncrono lento | Aceptable en este volumen; pasar a cola si el proveedor lo requiere. |
