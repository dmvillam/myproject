# Roadmap

Estado y orden previsto de las features. Cada feature completada apuntará a su carpeta en `features/`.

## Hecho ✅

1. **001 · Login por API** — autenticación Sanctum SPA con cookies de sesión, `remember`, guard de rutas en cliente, registro de intentos en `login_attempts` y purga diaria a los 90 días. Frontend y API comparten dominio en producción. Ver [`features/001-login/`](../features/001-login/). Pendiente: validación manual en navegador.
2. **002 · Panel, navegación y usuarios** — shell nuevo basado en `/demo`, vista anterior conservada en `/old` y listado de usuarios simulado en `/users` con modal, edición en línea, selección y marca por `.env`. Ver [`features/002-panel-usuarios/`](../features/002-panel-usuarios/). Pendiente: pasada con lector de pantalla real.
3. **003 · Cierre de sesión** — `POST /api/v1/logout` con `auth:sanctum`, invalidación de la sesión actual, expiración de la cookie `remember`, botón real en el menú del usuario, redirección a `/login` y errores accesibles. Ver [`features/003-logout/`](../features/003-logout/). Pendiente: verificación manual en navegador.
4. **004 · Gestión de usuarios** — CRUD real de `/users` contra `/api/v1/users`, paginación en servidor, alta con contraseña generada y enviada por correo, cambio de contraseña, borrado lógico con correo reutilizable, borrado individual y múltiple con toast, y 35 usuarios de demostración. La revisión anterior corrigió CORS para `PATCH`/`DELETE`, alineó el botón de alta y movió la edición de nombre/correo al modal de detalle. Ver [`features/004-gestion-usuarios/`](../features/004-gestion-usuarios/). Pendiente: comprobación visual en navegador y con Mailpit.
5. **005 · Recuperación de contraseña** — enlace por correo, token caducable y de un solo uso, pantallas públicas `/forgot-password` y `/reset-password`, revocación de sesiones y notificación con la paleta. Ver [`features/005-recuperacion-contrasena/`](../features/005-recuperacion-contrasena/). Pendiente: verificación manual con Mailpit y revisión visual.
6. **006 · Sistema, roles y asignación** — navegación «Sistema» con Usuarios y Roles, CRUD de roles con nombre y descripción, asignación de Administrador al usuario id 1 y Operario al resto, selector de rol en el alta y en el detalle, columna «Rol» en la tabla de usuarios, rol real en `/api/v1/me` y en la barra superior, y pantalla `/roles`. Verificada con Pint, PHPStan, 192 tests, lint, typecheck y build. Ver [`features/006-roles/`](../features/006-roles/). Pendiente: comprobación visual en navegador y lector de pantalla. Los permisos se abordan en 007.
7. **007 · Permisos por rol y módulos dinámicos** — permisos muchos a muchos por módulo (`Visible`, `Crear`, `Editar`, `Borrar`), `key` en módulos y cabeceras, catálogo `permissions` con `label`/`enable` y regeneración por `permissions:sync`, claves compuestas como `system.users.visible`, navegación dinámica desde `modules`, matriz de permisos en `/roles`, aplicación en UI y API y restricciones del rol maestro. Verificada con Pint, PHPStan, tests, lint, typecheck y build. Ver [`features/007-permisos/`](../features/007-permisos/). Pendiente: comprobación visual en navegador y lector de pantalla.
8. **008 · Root y rol Administrador** — el rol maestro id 1 pasa a `root`; se añade `Administrador` (id 3) con todos los permisos actuales, editable y asignable solo por root. El usuario id 1 queda como root y el resto sigue como Operario. Verificada con Pint, PHPStan, 256 tests, lint, typecheck y build. Ver [`features/008-root-y-administrador/`](../features/008-root-y-administrador/). Pendiente: comprobación visual en navegador y lector de pantalla.
9. **009 · Establecimiento de contraseña por invitación** — el alta envía una invitación a `/password-set`; el usuario define su contraseña y el cambio de contraseña desde el detalle queda reservado a `root`, que puede escribir una nueva y notificarla por correo. Reutiliza `password_reset_tokens` y el broker de 005. Verificada con Pint, PHPStan, 256 tests, lint, typecheck y build. Ver [`features/009-establecimiento-contrasena/`](../features/009-establecimiento-contrasena/). Pendiente: prueba manual con Mailpit y navegador.
10. **010 · Estados de usuario** — Activo/Pendiente/Inactivo, alta pendiente, activación solo con `/password-set`, login bloqueado para pendientes e inactivos, tooltip de estado y switch de inhabilitación en el detalle. Root no se puede inhabilitar. Verificada con Pint, PHPStan, 256 tests, lint, typecheck y build. Ver [`features/010-estados-usuario/`](../features/010-estados-usuario/). Pendiente: comprobación visual en navegador.

## Siguiente 🔜

1. Pendiente de acordar la siguiente feature tras 010.

## Backlog / ideas 💡

Ideas iniciales, sin comprometer orden ni alcance:

- **Empresas y trabajadores** — alta, consulta y relación de trabajadores por empresa.
- **Inventario y activos** — control de existencias, ubicaciones y activos asignados.
- **Cotizaciones** — elaboración, seguimiento y estados de cotizaciones.
- **Servicios de entrega** — planificación y seguimiento de entregas.
- **Resumen operativo** — vista consolidada del estado de los módulos.

> Estas ideas no son specs. No se crean carpetas en `features/` hasta que una de ellas se defina como feature.
