# Roadmap

Estado y orden previsto de las features. Cada feature completada apuntará a su carpeta en `features/`.

## Hecho ✅

1. **001 · Login por API** — autenticación Sanctum SPA con cookies de sesión, `remember`, guard de rutas en cliente, registro de intentos en `login_attempts` y purga diaria a los 90 días. Frontend y API comparten dominio en producción. Ver [`features/001-login/`](../features/001-login/). Pendiente: validación manual en navegador.

## Siguiente 🔜

1. **002 · Panel, navegación y usuarios** — shell nuevo basado en `/demo`, conservación de la vista actual en `/old` y listado de usuarios simulado en `/users`. Definida; pendiente de implementar. Ver [`features/002-panel-usuarios/`](../features/002-panel-usuarios/).
2. **003 · Cierre de sesión** — revocación explícita de la sesión y de la cookie `remember`. Requiere acordar su spec antes de implementar.

## Backlog / ideas 💡

Ideas iniciales, sin comprometer orden ni alcance:

- **Empresas y trabajadores** — alta, consulta y relación de trabajadores por empresa.
- **Inventario y activos** — control de existencias, ubicaciones y activos asignados.
- **Cotizaciones** — elaboración, seguimiento y estados de cotizaciones.
- **Servicios de entrega** — planificación y seguimiento de entregas.
- **Roles y permisos** — autorización por perfil y por módulo.
- **Resumen operativo** — vista consolidada del estado de los módulos.

> Estas ideas no son specs. No se crean carpetas en `features/` hasta que una de ellas se defina como primera feature.
