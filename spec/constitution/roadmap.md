# Roadmap

Estado y orden previsto de las features. Cada feature completada apuntará a su carpeta en `features/`.

## Hecho ✅

1. **001 · Login por API** — autenticación Sanctum SPA con cookies de sesión, `remember`, guard de rutas en cliente, registro de intentos en `login_attempts` y purga diaria a los 90 días. Frontend y API comparten dominio en producción. Ver [`features/001-login/`](../features/001-login/). Pendiente: validación manual en navegador.
2. **002 · Panel, navegación y usuarios** — shell nuevo basado en `/demo`, vista anterior conservada en `/old` y listado de usuarios simulado en `/users` con modal, edición en línea, selección y marca por `.env`. Ver [`features/002-panel-usuarios/`](../features/002-panel-usuarios/). Pendiente: pasada con lector de pantalla real.
3. **003 · Cierre de sesión** — `POST /api/v1/logout` con `auth:sanctum`, invalidación de la sesión actual, expiración de la cookie `remember`, botón real en el menú del usuario, redirección a `/login` y errores accesibles. Ver [`features/003-logout/`](../features/003-logout/). Pendiente: verificación manual en navegador.

## Siguiente 🔜

1. **004 · Gestión de usuarios** — planificada, pendiente de ejecución. CRUD real de `/users`, paginación en servidor, alta con contraseña generada, edición, cambio de contraseña y borrado individual y múltiple. Ver [`features/004-gestion-usuarios/`](../features/004-gestion-usuarios/).
2. **005 · Recuperación de contraseña** — planificada, pendiente de ejecución y dependiente de 004. Enlace por correo, token caducable y de un solo uso, pantallas públicas `/forgot-password` y `/reset-password`, revocación de sesiones y pruebas con Mailpit. Ver [`features/005-recuperacion-contrasena/`](../features/005-recuperacion-contrasena/).

## Backlog / ideas 💡

Ideas iniciales, sin comprometer orden ni alcance:

- **Empresas y trabajadores** — alta, consulta y relación de trabajadores por empresa.
- **Inventario y activos** — control de existencias, ubicaciones y activos asignados.
- **Cotizaciones** — elaboración, seguimiento y estados de cotizaciones.
- **Servicios de entrega** — planificación y seguimiento de entregas.
- **Roles y permisos** — autorización por perfil y por módulo.
- **Resumen operativo** — vista consolidada del estado de los módulos.

> Estas ideas no son specs. No se crean carpetas en `features/` hasta que una de ellas se defina como feature.
