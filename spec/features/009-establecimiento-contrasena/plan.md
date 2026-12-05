# Plan técnico · 009 Establecimiento de contraseña por invitación

> **Estado:** implementado. Base: [`spec.md`](./spec.md). Verificado con Pint, PHPStan, 257 tests, lint, typecheck y build.

## Enfoque

1. Reutilizar el broker de contraseñas de Laravel para invitar sin crear tablas nuevas.
2. Cambiar el alta para crear la cuenta con una contraseña interna aleatoria y enviar `UserInvitationNotification`.
3. Añadir `POST /password-set` y la pantalla `/password-set` reutilizando la estructura visual de 005.
4. Prohibir `password` en `PATCH /users/{id}` y añadir `POST /users/{id}/invitation` para que root reenvíe la invitación.
5. Sustituir el botón de contraseña por «Reenviar solicitud» solo para root.
6. Actualizar tests y verificar que el flujo antiguo de credenciales desaparece.

## Backend

### Archivos

```text
backend/app/
├── Actions/
│   └── SetUserPassword.php                  ← nuevo: consumir token y fijar contraseña
├── Http/
│   ├── Controllers/Api/V1/
│   │   ├── PasswordSetController.php        ← nuevo
│   │   ├── UserController.php               ← alta con invitación
│   │   └── UserInvitationController.php     ← nuevo: reenvío desde root
│   └── Requests/Api/V1/
│       └── SetPasswordRequest.php           ← nuevo
├── Notifications/
│   └── UserInvitationNotification.php       ← nuevo
└── Services/
    └── RootGuard.php                        ← assertCanResendInvitation
resources/views/emails/
├── user-invitation.blade.php                ← nuevo
├── user-invitation-text.blade.php           ← nuevo
├── user-password-reset.blade.php            ← nuevo
└── user-password-reset-text.blade.php       ← nuevo
routes/api.php                               ← POST /password-set
```

- `UserCredentialsNotification` y sus vistas se retiran si no quedan referencias; ya no se usan en el alta.
- No hay migraciones ni tablas nuevas.

### Alta de usuario

`UserController@store`:

1. Valida `name`, `email` y `role_id` como ahora.
2. Genera una contraseña interna con `Str::password(64)` y no la expone.
3. Guarda `email_verified_at = now()`.
4. Crea el token con `Password::broker()->createToken($user)`.
5. Envía `UserInvitationNotification($token)` dentro de `try/catch`.
6. Devuelve `{ user, email_sent }`; no envía contraseña.

- Si el correo falla, la cuenta y el token permanecen; se registra la excepción sin token ni contraseña.
- El frontend puede sugerir `/forgot-password` o un reset de root.

### `POST /api/v1/password-set`

`PasswordSetController@update`:

```php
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
```

- Comparte la lógica de reset con 005; extraer `SetUserPassword` si evita duplicar el callback y los mensajes.
- Respuesta `200` con «Contraseña establecida. Inicia sesión con tu nueva contraseña.».
- Token inválido o correo inexistente: `422` con el mismo mensaje genérico de 005.
- Ruta pública con `throttle:password-reset` y CSRF.

`SetPasswordRequest`:

- Mismas reglas y mensajes que `ResetPasswordRequest`.
- Normaliza el correo con `trim` y minúsculas.
- No permite contraseñas de menos de 8 ni más de 255; exige confirmación.

### Reenvío de invitación

`RootGuard` añade:

```php
public function assertCanResendInvitation(User $actor): void
{
    if ($actor->role_id !== Role::ROOT_ID) {
        throw new AuthorizationException('Solo el rol root puede reenviar invitaciones.');
    }
}
```

`UserController@update`:

- `password` se declara `prohibited`; responde `422` con «La contraseña se gestiona desde la invitación del usuario.».
- El resto de campos sigue el contrato actual.

`UserInvitationController@store`:

- Exige `system.users.update` y `assertCanResendInvitation`.
- Regenera el token con el broker.
- Envía `UserInvitationNotification`.
- No modifica estado ni verificación.
- Responde `{ message, email_sent }`; si el correo falla, `email_sent: false`.

### Correos

`UserInvitationNotification`:

- Enlace: `{FRONTEND_URL}/password-set?token=...&email=...`.
- Asunto: «Establece tu contraseña».
- Vista HTML y texto, con la paleta de 005 y el botón «Establecer contraseña».
- Caducidad de 60 minutos y aviso de un solo uso.
- Sin contraseña.
- Se reutiliza tanto en el alta como en «Reenviar solicitud».

### Tests backend

- `tests/Feature/Api/V1/Users/CreateUserTest.php`:
  - no se envía contraseña;
  - se envía `UserInvitationNotification`;
  - la respuesta no contiene contraseña;
  - el token permite establecer contraseña;
  - fallo de correo devuelve `email_sent: false`.
- `tests/Feature/Api/V1/Users/UpdateUserTest.php`:
  - `password` en `PATCH` responde `422` para root y para el resto;
  - la contraseña existente no cambia.
- `tests/Feature/Api/V1/Users/ResendInvitationTest.php` nuevo:
  - guest `401`;
  - root reenvía, genera token y no cambia estado/verificación;
  - no root recibe `403`;
  - usuario inexistente `404`.
- `tests/Feature/Api/V1/Auth/PasswordSetTest.php` nuevo:
  - invitado puede acceder con CSRF;
  - token válido establece contraseña y permite login;
  - token inválido, caducado o usado devuelve `422`;
  - contraseña corta, larga o confirmación distinta;
  - rate limit;
  - sesiones revocadas.
- Tests de mail para asunto y enlace de invitación.

## Frontend

### Archivos

```text
frontend/
├── app/(auth)/password-set/
│   ├── page.tsx
│   └── SetPasswordForm.tsx
├── lib/
│   ├── password-set.ts
│   └── users.ts                     ← resendInvitation / tipos
└── components/users/
    ├── UserCreateDialog.tsx         ← copia de invitación
    ├── UserDetailDialog.tsx         ← botón «Reenviar solicitud» solo root
    └── UsersScreen.tsx              ← handler de reenvío
```

### `/password-set`

- Página pública dentro del grupo `(auth)`, con `Suspense` para `useSearchParams`.
- Mismo layout y estilos que `/reset-password`; título «Establece tu contraseña».
- Campos: correo de solo lectura, contraseña nueva, confirmación, mostrar/ocultar.
- Envío con `setPassword`; `422` de token/correo → estado de enlace inválido con enlace a `/forgot-password`; `422` de contraseña → error de campo; `429` → espera; red → reintento.
- Éxito: mensaje y enlace a `/login`; limpiar token de la URL con `history.replaceState`.
- `noindex` y `no-referrer`.

### Alta y detalle

- `UserCreateDialog`:
  - cambio de copia: «Enviaremos un correo para que establezca su contraseña».
  - confirmación: «Invitación enviada» y aviso si `email_sent` es `false`.
  - sin referencias a credenciales ni contraseña generada.
- `UsersScreen`:
  - `isRoot = session.role?.id === ROOT_ROLE_ID`;
  - pasa `canResendInvitation={isRoot}` al detalle.
- `UserDetailDialog`:
  - el botón «Reenviar solicitud» solo se renderiza para root;
  - mientras envía muestra «Enviando…» y deshabilita el botón;
  - un error de correo se muestra en el diálogo;
  - el resto sigue viendo solo nombre, correo, rol, estado y fechas.
- `lib/users.ts` expone `resendInvitation(id)` y devuelve `{ message, emailSent }`.
- `Toast` se muestra como popover manual (`showPopover`), de modo que entra en la top layer y queda por encima del backdrop de `<dialog>`.
- No se añaden dependencias ni tokens de color.

## Verificación

- `vendor/bin/pint --dirty --format agent`
- `composer run types:check`
- `php artisan test --compact tests/Feature/Api/V1/Auth`
- `php artisan test --compact tests/Feature/Api/V1/Users`
- `composer run test`
- `npm run lint`, `npm run typecheck`, `npm run build`
- Mailpit: alta, invitación, `/password-set`, reenvío y login.
- Responsive 1440/1024/760/390 y teclado/lector de pantalla.
