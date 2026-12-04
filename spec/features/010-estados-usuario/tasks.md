# Tareas · 010 Estados de usuario

> **Estado:** implementada. Backend y frontend completados; Pint, PHPStan, 257 tests, lint, typecheck y build en verde. Pendiente comprobación visual manual.

## 1. Datos

- [x] Crear `user_statuses` con los tres estados y textos indicados.
- [x] Añadir `users.status_id` y backfill de existentes a Activo.
- [x] Recrear el índice único parcial de correo en SQLite.
- [x] Crear `UserStatus` y la relación `User::status()`.
- [x] Crear `UserStatusSeeder` y añadirlo a `DatabaseSeeder`.
- [x] Actualizar factories y seeders de usuarios.

## 2. Activación y login

- [x] Crear usuarios nuevos como Pendiente y sin `email_verified_at`.
- [x] Activar y verificar solo en `POST /password-set`.
- [x] Mantener reset y root reset sin activar.
- [x] Bloquear login Pendiente e Inactivo con mensajes específicos.
- [x] Registrar el intento bloqueado como fallido.
- [x] Tests de login pendiente/inactivo y activación.

## 3. Estado desde el panel

- [x] Crear `PATCH /users/{user}/status`.
- [x] Validar `active` booleano.
- [x] Calcular Activo/Pendiente al reactivar.
- [x] Revocar sesiones al inhabilitar.
- [x] Proteger root con `403`.
- [x] Exigir `system.users.update`.
- [x] Incluir `status` en `UserAccountResource`.
- [x] Tests de toggle, root y permisos.

## 4. Frontend

- [x] Añadir tipos y `setUserStatus`.
- [x] Mostrar etiqueta y descripción del estado en la tabla.
- [x] Añadir switch en el detalle.
- [x] Mostrar Pendiente encendido e Inactivo apagado.
- [x] Bloquear el switch de root y de usuarios sin permiso.
- [x] Actualizar fila/detalle y avisos.
- [x] Estilos de estados y switch accesible.

## 5. Verificación

- [x] Pint.
- [x] PHPStan.
- [x] `php artisan test --compact` (257 tests).
- [x] `npm run lint`.
- [x] `npm run typecheck`.
- [x] `npm run build`.
- [ ] Comprobación visual manual en navegador.
