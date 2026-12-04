# Plan técnico · 010 Estados de usuario

> **Estado:** implementado. Base: [`spec.md`](./spec.md).

## Backend

- Migraciones:
  - `create_user_statuses_table` con `label` y `description`, sin timestamps, y los tres registros.
  - `add_status_id_to_users_table` con FK nullable, backfill de existentes a Activo y recreación del índice único parcial de correo en SQLite.
- Modelos:
  - `UserStatus` con constantes ACTIVE/PENDING/INACTIVE, `timestamps = false` y `users()`.
  - `User` con `status_id`, `status()` y valor por defecto Pendiente.
- `UserStatusSeeder` y `DatabaseSeeder`.
- `UserFactory` con estado Activo por defecto y estados `pending()`/`inactive()`.
- `AdminUserSeeder` y `DemoUsersSeeder` asignan Activo/Pendiente según verificación.
- `UserController@store`: `email_verified_at = null` y estado Pendiente.
- `SetUserPassword`: parámetro `activate`; `/password-set` pasa `true`, reset no.
- `AuthController`: bloquea Pendiente e Inactivo después de validar credenciales, cierra la sesión, registra el intento como fallido y responde `403` con mensaje específico.
- `RootGuard::assertCanChangeStatus` protege al usuario root.
- `UpdateUserStatusRequest` y `UserStatusController@update`:
  - activa/desactiva;
  - calcula Pendiente/Activo según `email_verified_at`;
  - revoca sesiones al desactivar.
- Ruta `PATCH /api/v1/users/{user}/status` con `system.users.update`.
- `UserAccountResource` incluye `status`.
- Tests: login pendiente/inactivo, toggle, root protegido, seeders, creación pendiente, activación por `/password-set`.

## Frontend

- `lib/users.ts`: `UserStatus`, `status` en `DirectoryUser`, IDs y `setUserStatus()`.
- `UserRow`: etiqueta del estado y descripción en `title`/`aria-label`.
- `UserDetailDialog`: switch `role="switch"`; Pendiente encendido; root bloqueado; errores.
- `UsersScreen`: actualiza fila/detalle y avisa del nuevo estado.
- Estilos de `is-inactive`, contenedor del estado y switch con tokens; foco visible y `prefers-reduced-motion`.

## Verificación

- Pint, PHPStan y `php artisan test --compact` (257 tests).
- `npm run lint`, `npm run typecheck`, `npm run build`.
- Manual: crear usuario pendiente, abrir invitación, comprobar activación; desactivar/reactivar; probar login pendiente/inactivo; comprobar root bloqueado y tooltip del listado.
