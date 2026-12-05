# Tareas · 009 Establecimiento de contraseña por invitación

> **Estado:** implementada. Backend y frontend completados; Pint, PHPStan, 257 tests, lint, typecheck y build en verde. Queda la comprobación manual con Mailpit y navegador.
>
> Referencias: [`spec.md`](./spec.md) y [`plan.md`](./plan.md).

## 1. Decisiones y alcance

- [x] Decidir que es una feature nueva 009 y no una corrección de 004/005.
- [x] Reutilizar `password_reset_tokens` y el broker de Laravel.
- [x] Confirmar que el alta envía invitación y no credenciales.
- [x] Confirmar que solo root puede reenviar la invitación desde el detalle.
- [x] Confirmar que un enlace caducado se cubre con reenvío o `/forgot-password`.
- [x] Aprobar el contrato de API y los textos de correo.

## 2. Backend · alta e invitación

- [x] Cambiar `UserController@store` para generar contraseña interna no revelada.
- [x] Crear token con `Password::broker()->createToken($user)`.
- [x] Crear `UserInvitationNotification` con enlace a `/password-set`.
- [x] Crear vistas HTML y texto de la invitación.
- [x] Mantener `email_sent` con semántica de invitación.
- [x] Retirar `UserCredentialsNotification` y sus vistas si quedan sin uso.
- [x] Cubrir el fallo de correo sin deshacer el alta.

## 3. Backend · `/password-set`

- [x] Crear `SetPasswordRequest` con reglas y mensajes de 005.
- [x] Crear `PasswordSetController@update`.
- [x] Extraer o reutilizar la lógica de `SetUserPassword` si evita duplicación.
- [x] Registrar `POST /api/v1/password-set` público con `throttle:password-reset`.
- [x] Rotar `remember_token` y revocar sesiones al completar.
- [x] Devolver `422` genérico para token/correo inválido.
- [x] Añadir tests de éxito, validación, token usado/caducado y rate limit.

## 4. Backend · reenvío desde root

- [x] Añadir `RootGuard::assertCanResendInvitation`.
- [x] Prohibir `password` en `PATCH /users/{id}` con `422`.
- [x] Crear `POST /users/{id}/invitation` con `system.users.update`.
- [x] Regenerar token y reenviar `UserInvitationNotification` sin cambiar estado ni verificación.
- [x] Devolver `{ message, email_sent }`.
- [x] Añadir tests de root, no root, tokens y `404`.

## 5. Frontend · `/password-set`

- [x] Crear `app/(auth)/password-set/page.tsx` con `noindex` y `no-referrer`.
- [x] Crear `SetPasswordForm` reutilizando la estructura de reset.
- [x] Añadir `lib/password-set.ts`.
- [x] Tratar enlace inválido, errores de contraseña, `429`, red y CSRF.
- [x] Limpiar el token de la URL al completar.
- [x] Reutilizar `auth.module.css` sin introducir estilos nuevos.

## 6. Frontend · alta y detalle

- [x] Actualizar la copia de `UserCreateDialog`.
- [x] Mostrar confirmación de invitación y aviso de `email_sent: false`.
- [x] Pasar `isRoot` desde `UsersScreen` al detalle.
- [x] Mostrar «Reenviar solicitud» solo a root.
- [x] Implementar `resendInvitation` y el estado de envío en el detalle.
- [x] Eliminar `UserPasswordDialog` y `resetUserPassword`.
- [x] Mostrar el toast en top layer con popover para que quede sobre el backdrop del modal.
- [x] Reforzar la sombra del toast con `--shadow-toast`.
- [x] Mostrar «Reenviar solicitud» solo a cuentas Pendientes, además de exigir root.
- [x] Mantener el detalle de solo lectura para el resto.

## 7. Verificación

- [x] `vendor/bin/pint --dirty --format agent`.
- [x] `composer run types:check`.
- [x] Tests de Auth, Users y Permissions.
- [x] `composer run test`.
- [x] `npm run lint`.
- [x] `npm run typecheck`.
- [x] `npm run build`.
- [ ] Mailpit: invitación, establecimiento, login, caducidad y reenvío desde root.
- [ ] 1440/1024/760/390 px, claro/oscuro, teclado y lector de pantalla.
- [x] Actualizar roadmap, README y notas de 004/005/008 al implementar.
