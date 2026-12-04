# spec/ — Desarrollo dirigido por especificación

Este directorio documenta el proyecto con el flujo de trabajo **Spec Driven Development (SDD)**: primero se define la especificación, después el plan técnico, luego las tareas y solo entonces se escribe el código.

La `constitution/` contiene las reglas estables del proyecto y manda sobre cualquier feature. Cada feature vive en su propia carpeta dentro de `features/`.

## Estado actual

- `constitution/` está completo con la información disponible del proyecto.
- `features/001-login/` está implementada: autenticación Sanctum SPA, guard de rutas, auditoría de intentos con retención de 90 días y despliegue en un solo dominio. Queda pendiente la validación manual en navegador.
- `features/002-panel-usuarios/` está implementada: shell nuevo basado en `/demo`, vista anterior conservada en `/old`, listado de usuarios simulado en `/users` con modal, edición en línea, selección y marca configurable por `.env`. Queda pendiente una pasada con lector de pantalla real.
- `features/003-logout/` está implementada: cierre de sesión desde el menú del usuario con `POST /api/v1/logout`, revocación de la sesión actual y de la cookie `remember`, redirección a `/login` y errores accesibles. Queda pendiente la verificación manual en navegador.
- `features/004-gestion-usuarios/` está implementada y revisada dos veces: CRUD de usuarios contra `/api/v1/users`, paginación en servidor, alta con contraseña generada y enviada por correo, cambio de contraseña, borrado lógico con correo reutilizable, borrado individual y múltiple con toast, y 35 usuarios de demostración. La revisión anterior corrigió CORS (`PATCH`/`DELETE`), alineó el botón de alta y movió la edición de nombre/correo al modal de detalle. Queda pendiente la comprobación visual manual y con Mailpit.
- `features/005-recuperacion-contrasena/` está implementada: recuperación de contraseña por correo con enlace al frontend, token caducable y de un solo uso, revocación de sesiones, pantallas públicas y tests. Queda pendiente la verificación manual con Mailpit y la revisión visual.
- `features/006-roles/` está implementada: navegación «Sistema» con Usuarios y Roles, catálogo de roles con nombre y descripción, CRUD en `/api/v1/roles`, asignación de Administrador al usuario id 1 y Operario al resto, selector de rol obligatorio en el alta, selector de rol editable en el detalle, columna «Rol» en la tabla de usuarios, rol real en `/api/v1/me` y en la barra superior, y pantalla `/roles`. Queda pendiente la comprobación visual manual en navegador. Los permisos se abordan en 007.
- `features/007-permisos/` está implementada: permisos por módulo (`Visible`, `Crear`, `Editar`, `Borrar`) vinculados a roles, `key` en `modules` y `permission_headers` con claves compuestas como `system.users.visible`, catálogo `permissions` con `label`/`enable` regenerable con `permissions:sync`, navegación dinámica desde `modules`, matriz de permisos en `/roles`, aplicación en UI y API, y restricciones del rol maestro. Verificada con Pint, PHPStan, 238 tests, lint, typecheck y build. Queda pendiente la comprobación visual manual en navegador.
- `features/008-root-y-administrador/` está implementada: el rol maestro id 1 pasa a llamarse `root`; se añade el rol `Administrador` (id 3) con todos los permisos actuales, editable y asignable solo por root. El usuario id 1 queda como root y el resto sigue como Operario. Verificada con Pint, PHPStan, 238 tests, lint, typecheck y build.
- No se crean carpetas de features adicionales hasta acordar la siguiente; 007 ya está especificada.

## Estructura

```
spec/
├── README.md                ← este archivo
├── constitution/            ← reglas estables del proyecto
│   ├── mission.md           ← qué construimos, para quién y qué no es
│   ├── tech-stack.md        ← tecnologías, convenciones y límites
│   └── roadmap.md           ← estado y orden previsto de las features
└── features/                ← una carpeta por feature
    └── 001-login/
        ├── spec.md          ← qué hace + criterios de aceptación
        ├── plan.md          ← cómo se implementa
        └── tasks.md         ← checklist de tareas
```

## Flujo para una feature nueva

1. Acordar el alcance con el usuario antes de crear archivos.
2. Crear `features/NNN-nombre-feature/` con el siguiente número libre (`001`, `002`, …).
3. Escribir `spec.md`: problema, comportamiento esperado, contrato de API si aplica y criterios de aceptación medibles.
4. Escribir `plan.md`: enfoque técnico y decisiones, respetando `constitution/tech-stack.md`.
5. Desglosar `tasks.md` y marcar el progreso.
6. Implementar y validar con los comandos que define la constitución.
7. Actualizar `constitution/roadmap.md` al terminar.

## Reglas

- La constitución manda: si una feature choca con `mission.md` o `tech-stack.md`, se replantea la feature, no la constitución.
- No se implementa un módulo de negocio sin `spec.md` acordado.
- No se crean carpetas en `features/` para ideas del backlog; primero se define la feature.
- Los cambios de alcance se reflejan en la spec antes de tocar el código.

## Referencias

- `../AGENTS.md` — reglas de desarrollo y flujo de trabajo para agentes.
- `../spec_template/` — plantilla original de la que nace esta carpeta; solo lectura.
