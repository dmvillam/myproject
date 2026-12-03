# 006 · Sistema, roles y asignación de usuarios

> **Estado:** especificada y pendiente de aprobación e implementación. Este documento, [`plan.md`](./plan.md) y [`tasks.md`](./tasks.md) definen el alcance; no se ha modificado código de la aplicación.
>
> **Decisiones acordadas con el usuario:** se asigna rol a los usuarios en esta misma feature; borrar un rol con usuarios activos se bloquea con `422`; el rol tiene nombre y descripción.

## Problema

La barra lateral del shell (feature 002) expone una única entrada plana «Usuarios» y no existe ningún catálogo de roles. El menú del usuario muestra «Administrador» como texto fijo para todas las cuentas, y no hay forma de saber qué rol tiene cada usuario ni de crear roles nuevos.

Antes de implementar permisos o autorización por módulo hace falta una base mínima: dos roles iniciales, una pantalla para gestionarlos y la asignación de un rol a cada cuenta. Sin esa base, cualquier feature posterior que necesite distinguir perfiles tendría que inventar su propio modelo.

## Objetivo

Sustituir «Usuarios» por una entrada desplegable «Sistema» con dos secciones, «Usuarios» y «Roles»; crear una vista `/roles` con listado y CRUD completo contra `/api/v1/roles`; y asignar `Administrador` al usuario id 1 y `Operario` al resto de cuentas, incluidas las nuevas.

Los permisos quedan explícitamente fuera: los roles son etiquetas y asignaciones, no capacidades.

## Alcance

### Incluido

- Tabla `roles` con `name` y `description`; sin borrado lógico.
- Columna `users.role_id` nullable con clave foránea a `roles`.
- Backfill de usuarios existentes: id 1 → `Administrador`; cualquier otro → `Operario`.
- Roles iniciales `Administrador` (id 1) y `Operario` (id 2), creados de forma idempotente.
- Asignación automática de `Operario` a las cuentas nuevas.
- CRUD de roles en la API:
  - `GET /api/v1/roles`
  - `POST /api/v1/roles`
  - `GET /api/v1/roles/{id}`
  - `PUT /api/v1/roles/{id}`
  - `DELETE /api/v1/roles/{id}`
- Borrado individual, duro y sin restauración. Se bloquea si el rol tiene usuarios activos.
- Pantalla `/roles` dentro del shell autenticado:
  - Contador de roles y botón «Nuevo rol» alineado a la derecha de la cabecera.
  - Tabla sin paginación, ordenada del rol más antiguo al más reciente.
  - Botón de editar por fila que abre un formulario con los valores actuales.
  - Botón de eliminar por fila con confirmación; deshabilitado si el rol tiene usuarios.
  - Estados de carga, vacío, error y sesión expirada.
- Barra lateral con la entrada desplegable «Sistema» y las secciones «Usuarios» y «Roles».
- Seeders, factory y tests del backend; validación, accesibilidad, temas claro/oscuro y responsive.
- CORS del backend con `PUT` permitido, necesario para el preflight de la edición desde el frontend.
- Reutilización del toast y del diálogo de confirmación existentes, sin duplicar componentes.

### Fuera de alcance

- Permisos, capacidades, policies o autorización por rol. Cualquier usuario autenticado puede gestionar roles hasta que se defina la feature de permisos.
- Asignar o cambiar el rol de un usuario desde la interfaz de usuarios, el alta o el detalle.
- Mostrar el rol real en la barra superior o en `/api/v1/me`; el texto «Administrador» del menú sigue siendo provisional.
- Editar usuarios desde la pantalla de roles.
- Paginación, búsqueda, filtros u ordenación configurable de la tabla de roles.
- Borrado múltiple, papelera, restauración o borrado lógico de roles.
- Historial de cambios o auditoría de roles.
- Protección especial de los roles iniciales: no se añade; pueden renombrarse y, si no tienen usuarios activos, eliminarse.
- Multiempresa o aislamiento de datos por empresa.
- Permisos por módulo o matriz de acceso.

## Decisiones cerradas

- **D-1 · Navegación:** «Sistema» es una divulgación (`button` con `aria-expanded` y `aria-controls`), no una ruta. Contiene dos enlaces: «Usuarios» (`/users`) y «Roles» (`/roles`). La sección se abre automáticamente cuando la ruta activa es una de sus hijas.
- **D-2 · Modelo del rol:** `id`, `name` (obligatorio, máximo 100, único), `description` (opcional, máximo 255) y timestamps. No hay `slug`, permisos ni bandera de sistema.
- **D-3 · Asignación:** un usuario tiene como máximo un rol mediante `users.role_id` nullable. La asignación se hace en servidor; ningún endpoint de usuario acepta `role_id` desde el cliente.
- **D-4 · Roles iniciales:** `Administrador` (id 1) y `Operario` (id 2) son datos iniciales creados por migración y por un seeder idempotente. Pueden renombrarse. Si el rol id 2 se elimina cuando no tiene usuarios, las altas nuevas quedan con `role_id = null` hasta que se defina la asignación manual.
- **D-5 · Borrado:** físico, sin `SoftDeletes`. `DELETE` borra una sola fila. Si el rol tiene al menos un usuario activo, responde `422` y no borra nada. Los usuarios con borrado lógico no bloquean la operación: la clave foránea pone su `role_id` a `null`.
- **D-6 · Contrato:** envoltorios explícitos `{ "roles": [...] }`, `{ "role": {...} }` y `204` sin cuerpo al borrar. Coherente con el resto del panel, sin `data`/`links`/`meta` genéricos.
- **D-7 · Actualización:** `PUT /api/v1/roles/{id}` reemplaza el contenido editable. `name` es obligatorio; `description` ausente o `null` se guarda como `null`.
- **D-8 · Listado:** sin paginación. Orden `id` ascendente, del más antiguo al más reciente, como pide el prompt. No hay ordenación desde la interfaz.
- **D-9 · Contador de usuarios:** `users_count` es un dato derivado y de solo lectura. Cuenta únicamente usuarios activos; las cuentas con borrado lógico no aparecen.
- **D-10 · Rol por defecto:** `UserController@store` (feature 004) asigna el rol id 2 si existe. No se acepta un rol en el alta ni se expone un selector de rol.
- **D-11 · Frontend:** la página sigue siendo Server Component con metadatos y renderiza un contenedor cliente `RolesScreen`; el estado, las llamadas y los diálogos viven en cliente.
- **D-12 · Reutilización:** se reutilizan `ConfirmDialog` y el toast existentes. Si se extraen a `components/ui/`, se actualizan los imports de `UsersScreen` en la misma tarea; no se duplican.
- **D-13 · Autorización temporal:** todos los endpoints exigen `auth:sanctum`, pero cualquier usuario autenticado puede listar, crear, editar y borrar roles. Es una deuda explícita hasta la feature de permisos.
- **D-14 · Sin dependencias nuevas:** no se añaden librerías de formularios, tablas, iconos ni validación.
- **D-15 · Autorización futura por identificador:** los permisos futuros deben referirse al `id` del rol, no a su nombre, porque el nombre es editable.

## Contrato de API

Todas las rutas viven bajo `/api/v1`, usan el middleware `auth:sanctum` y comparten el manejo de sesión y CSRF del resto del panel. Las escrituras exigen `/sanctum/csrf-cookie` y `X-XSRF-TOKEN`.

`backend/config/cors.php` debe permitir `GET`, `POST`, `PUT`, `PATCH`, `DELETE` y `OPTIONS`; `PATCH` se conserva por los usuarios. Hoy no incluye `PUT`, así que el navegador bloquearía el preflight de la edición aunque la API respondiera bien por consola.

### `GET /api/v1/roles`

Sin parámetros. Devuelve todos los roles ordenados por `id` ascendente.

Respuesta `200`:

```json
{
  "roles": [
    {
      "id": 1,
      "name": "Administrador",
      "description": null,
      "users_count": 1,
      "created_at": "2026-12-03T09:00:00+00:00",
      "updated_at": "2026-12-03T09:00:00+00:00"
    },
    {
      "id": 2,
      "name": "Operario",
      "description": null,
      "users_count": 35,
      "created_at": "2026-12-03T09:00:00+00:00",
      "updated_at": "2026-12-03T09:00:00+00:00"
    }
  ]
}
```

- `users_count` cuenta solo usuarios activos (`deleted_at IS NULL`).
- Sin roles, `roles` es `[]`.
- No incluye usuarios ni permisos.

### `POST /api/v1/roles`

```json
{
  "name": "Supervisor",
  "description": "Revisa la operación diaria."
}
```

- `name` se normaliza con `trim`; es obligatorio, textual, de 1 a 100 caracteres y único sin distinguir mayúsculas, minúsculas ni espacios laterales.
- `description` es opcional, textual, máximo 255 caracteres; se normaliza con `trim` y una cadena vacía se guarda como `null`.
- `description` ausente se guarda como `null`.

Respuesta `201`:

```json
{
  "role": {
    "id": 3,
    "name": "Supervisor",
    "description": "Revisa la operación diaria.",
    "users_count": 0,
    "created_at": "2026-12-03T10:15:00+00:00",
    "updated_at": "2026-12-03T10:15:00+00:00"
  }
}
```

### `GET /api/v1/roles/{id}`

Respuesta `200` con la misma forma `{ "role": { ... } }` que el alta.

- Si el rol no existe, `404 {"message": "Rol no encontrado."}`.
- El `id` es el de la fila; no se admite otro identificador.

### `PUT /api/v1/roles/{id}`

```json
{
  "name": "Supervisor de operaciones",
  "description": null
}
```

- Reemplazo completo de los campos editables: `name` obligatorio y `description` opcional.
- Si `description` no llega o llega `null`, se guarda como `null`.
- Mismas reglas de normalización y unicidad que en el alta, ignorando el propio rol en la comprobación de nombre.
- Si el rol no existe, `404 {"message": "Rol no encontrado."}`.

Respuesta `200`:

```json
{
  "role": {
    "id": 3,
    "name": "Supervisor de operaciones",
    "description": null,
    "users_count": 0,
    "created_at": "2026-12-03T10:15:00+00:00",
    "updated_at": "2026-12-03T10:20:00+00:00"
  }
}
```

### `DELETE /api/v1/roles/{id}`

- Borrado físico de una sola fila.
- Si el rol tiene usuarios activos, responde `422` con `errors.role` y no borra nada.
- Si solo lo referencian cuentas con borrado lógico, el rol se borra y la clave foránea deja su `role_id` a `null`.
- Si el rol no existe, `404 {"message": "Rol no encontrado."}`.

Respuesta correcta: `204 No Content`, sin cuerpo.

### Matriz de errores

| Situación | Código | Clave | Mensaje |
| --- | --- | --- | --- |
| Sin sesión | `401` | — | `No autenticado.` |
| Rol inexistente en `GET`, `PUT` o `DELETE` | `404` | — | `Rol no encontrado.` |
| `name` ausente o vacío | `422` | `name` | `El nombre es obligatorio.` |
| `name` no textual | `422` | `name` | `El nombre debe ser texto.` |
| `name` > 100 caracteres | `422` | `name` | `El nombre no puede superar los 100 caracteres.` |
| `name` duplicado | `422` | `name` | `Ya existe un rol con ese nombre.` |
| `description` no textual | `422` | `description` | `La descripción debe ser texto.` |
| `description` > 255 caracteres | `422` | `description` | `La descripción no puede superar los 255 caracteres.` |
| Borrar un rol con usuarios activos | `422` | `role` | `No puedes borrar un rol con usuarios asignados. Reasigna antes a esos usuarios.` |

Forma estándar de error de validación:

```json
{
  "message": "Ya existe un rol con ese nombre.",
  "errors": {
    "name": ["Ya existe un rol con ese nombre."]
  }
}
```

Los mensajes se definen en los Form Requests con `messages()`, sin cambiar el locale global de la aplicación.

## Modelo de datos

### Migración `create_roles_table`

```text
roles
├── id             bigint unsigned, PK
├── name           string(100), unique, not null
├── description    string(255), nullable
├── created_at     timestamp, nullable
└── updated_at     timestamp, nullable
```

- Sin `deleted_at`: el borrado es físico.
- La migración inserta los roles iniciales con id 1 (`Administrador`) y id 2 (`Operario`) para que una instalación recién migrada ya los tenga.
- No se guardan permisos ni relaciones adicionales.

### Migración `add_role_id_to_users_table`

- Añade `role_id` nullable a `users`, indexado y con clave foránea a `roles.id` con `nullOnDelete()`.
- Backfill de las filas existentes:
  - `users.id = 1` → `roles.id = 1` (`Administrador`).
  - Resto de filas → `roles.id = 2` (`Operario`), incluidas las que tengan `deleted_at`.
- Si no hay usuarios, no hace nada.
- No se toca `password`, `email` ni el borrado lógico existente.

### Modelos

`App\Models\Role`:

- `HasFactory`.
- `fillable`: `name`, `description`.
- Relación `users(): HasMany<User>`.
- Sin `SoftDeletes`.

`App\Models\User`:

- Añade `role_id` a `#[Fillable]` para factory y seeders, y `role(): BelongsTo<Role, $this>`.
- `role_id` no se acepta desde los endpoints de usuarios: solo se asigna en servidor.
- El modelo conserva `SoftDeletes` y el resto de relaciones.

### Seeders y factory

- `RoleSeeder` idempotente: `insertOrIgnore` con ids explícitos 1 y 2. Se ejecuta en cualquier entorno y desde `DatabaseSeeder` antes de los seeders de usuarios.
- `AdminUserSeeder` asigna `role_id = 1` al administrador local.
- `DemoUsersSeeder` asigna `role_id = 2` a los 35 usuarios de demostración.
- `RoleFactory` genera roles de prueba con nombre único y `description` opcional.
- `UserFactory` mantiene `role_id = null` por defecto para no alterar los tests existentes y ofrece un estado `withRole(Role $role)` para los tests nuevos.
- `UserController@store` asigna `role_id = 2` si el rol existe; si no existe, deja `null` y no falla el alta.
- `CreateNewUser` de Fortify asigna `role_id = 2` si el rol existe, para que el registro del starter kit no deje cuentas sin rol.

## Requisitos funcionales

- **FR-1 · Barra lateral:** la entrada plana «Usuarios» desaparece. La navegación queda con «Dashboard» (`/`) y «Sistema», que es un botón desplegable, no un enlace.
- **FR-2 · Desplegable:** «Sistema» muestra un chevron y un submenú con «Usuarios» (`/users`) y «Roles» (`/roles`). Al pulsarlo se alterna entre abierto y cerrado sin navegar.
- **FR-3 · Estado activo:** si la ruta actual es `/users` o `/roles`, el submenú se muestra abierto al cargar y el enlace correspondiente lleva `aria-current="page"`. «Sistema» se marca visualmente como sección activa.
- **FR-4 · Navegación móvil:** elegir «Usuarios» o «Roles» cierra la barra lateral móvil mediante `onNavigate`. Pulsar «Sistema» no la cierra.
- **FR-5 · Teclado:** «Sistema» se activa con Enter o Espacio; el foco recorre el botón y después los dos enlaces. El foco visible se mantiene en ambos temas.
- **FR-6 · Ruta `/roles`:** pantalla protegida por sesión dentro del shell, con metadatos «Roles». No existe una ruta `/sistema`.
- **FR-7 · Carga:** al entrar se pide `GET /api/v1/roles` y se muestra un estado de carga accesible. No se usan datos simulados.
- **FR-8 · Cabecera:** `<h1>Roles</h1>`, subtítulo «Gestiona los roles del panel.», píldora con el total (`1 rol`, `2 roles`, `0 roles`) y botón «Nuevo rol» a la derecha.
- **FR-9 · Tabla:** columnas «Nombre», «Descripción», «Usuarios», «Alta» y «Acciones». Sin checkboxes, sin barra de selección y sin paginación.
- **FR-10 · Orden:** los roles se muestran del más antiguo al más reciente, en el orden que devuelve la API. La interfaz no reordena.
- **FR-11 · Descripción:** si `description` es `null` o vacía, la celda muestra «—». El texto largo hace salto de línea y no desborda la tabla.
- **FR-12 · Usuarios del rol:** la celda muestra `users_count`; el valor se actualiza al recargar la lista después de una mutación.
- **FR-13 · Alta:** «Nuevo rol» abre un `<dialog>` con nombre y descripción vacíos. `POST /api/v1/roles`; al guardar se cierra, se recarga la lista y se anuncia «Rol creado.».
- **FR-14 · Edición:** el botón de editar de cada fila abre el mismo diálogo con `name` y `description` precargados. `PUT /api/v1/roles/{id}`; al guardar se cierra, se recarga la lista y se anuncia «Rol actualizado.».
- **FR-15 · Validación del formulario:** nombre obligatorio y máximo 100; descripción máximo 255; los errores de la API se muestran junto a cada campo y el foco va al primero con error. Un error general se anuncia en una región `aria-live`.
- **FR-16 · Borrado:** el botón de eliminar abre una confirmación con el nombre del rol y el aviso de que la acción no se puede deshacer. Confirmar llama a `DELETE /api/v1/roles/{id}`.
- **FR-17 · Rol con usuarios:** si `users_count > 0`, el botón de eliminar se deshabilita con una etiqueta que explica el motivo. La API sigue respondiendo `422` si la condición cambia entre la carga y el borrado.
- **FR-18 · Resultado del borrado:** al recibir `204`, se recarga la lista, se anuncia «Rol eliminado.» y se muestra un toast. Si la API devuelve `422`, el diálogo sigue abierto y muestra el mensaje dentro.
- **FR-19 · Reconciliación:** si un `PUT` o `DELETE` devuelve `404`, se cierra el diálogo, se recarga la lista y se anuncia «Ese rol ya no existe.».
- **FR-20 · Estados de la tabla:** carga, vacío («No hay roles todavía.» + botón de alta), error de carga con «Reintentar» y sesión expirada con enlace a `/login?next=%2Froles`.
- **FR-21 · CSRF:** si una escritura devuelve `419`, se renueva el token y se reintenta una sola vez. Si vuelve a fallar, se pide recargar.
- **FR-22 · Operaciones pesimistas:** ninguna mutación se refleja en la interfaz antes de que la API confirme. Los controles implicados se deshabilitan mientras guardan.
- **FR-23 · Sin datos simulados:** los tipos y las llamadas viven en `frontend/lib/roles.ts`; no se reutilizan datos de `frontend/data/`.
- **FR-24 · Asignación inicial:** tras migrar y sembrar, el usuario id 1 tiene `Administrador` y el resto tiene `Operario`.
- **FR-25 · Usuarios nuevos:** las altas de la feature 004 asignan `Operario` si el rol existe. La respuesta de usuarios no cambia de forma.
- **FR-26 · Sin permisos:** ningún rol cambia lo que un usuario puede hacer. Esta feature solo modela y asigna.

## Requisitos de accesibilidad

- **ACC-1:** la barra lateral conserva `nav`, listas y enlaces semánticos. «Sistema» es un `button` con nombre accesible, `aria-expanded` y `aria-controls`; el submenú es una lista de enlaces, no un `role="menu"`.
- **ACC-2:** el enlace de la ruta activa lleva `aria-current="page"`. El icono del chevron es decorativo (`aria-hidden`) y el estado abierto no depende solo del color.
- **ACC-3:** el foco visible se mantiene en el botón y en los enlaces, con contraste suficiente en claro y oscuro.
- **ACC-4:** la tabla conserva `caption`, `thead`, `th scope`, contenedor `role="region"` enfocable y la adaptación apilada a 760 px.
- **ACC-5:** los diálogos son `<dialog>` nativos con `showModal()`, `aria-labelledby`, cierre con Escape y retorno del foco al disparador.
- **ACC-6:** los formularios usan `<label>` asociados, `aria-invalid` y `aria-describedby` para los errores; el primer campo con error recibe el foco.
- **ACC-7:** los resultados de cada mutación se anuncian en una región `aria-live="polite"` sin duplicar mensajes.
- **ACC-8:** los botones de editar y borrar tienen nombre accesible y un área de clic de al menos 44 × 44 px.
- **ACC-9:** el botón de borrar deshabilitado explica el motivo en su nombre accesible y con `title`.
- **ACC-10:** el diálogo de confirmación deja el foco inicial en «Cancelar» y usa un botón de peligro para confirmar.
- **ACC-11:** el toast no atrapa el foco, tiene «Cerrar aviso» y respeta `prefers-reduced-motion`.
- **ACC-12:** contraste mínimo 4.5:1 para texto y 3:1 para foco e indicadores.

## Requisitos visuales y responsive

- **VIS-1:** la UI nueva usa la paleta oficial de `/demo` a través de los tokens de `globals.css`. No se escriben hex en componentes.
- **VIS-2:** «Sistema» usa el mismo tratamiento que el resto de la navegación; el submenú se sangra con una guía vertical y el activo usa `--sidebar-active` y `--sidebar-ink-active`.
- **VIS-3:** el chevron rota 180° al abrir con una transición corta; con `prefers-reduced-motion` no hay animación.
- **VIS-4:** el botón «Nuevo rol» usa `.button-action` (`--brand-active`, texto blanco), igual que «Nuevo usuario». El botón de peligro usa `--negative-strong`.
- **VIS-5:** la cabecera, la tabla y los diálogos comparten la estructura visual de `/users`: mismo espaciado, radios, bordes y tipografías.
- **VIS-6:** en escritorio la cabecera queda en una línea; la tabla ocupa el ancho del contenido y no hay paginación.
- **VIS-7:** a 1024 px se mantiene la barra lateral deslizante de 002; el submenú no provoca scroll horizontal.
- **VIS-8:** a 760 px la cabecera se apila, la tabla usa el layout apilado con `data-label` y el submenú conserva la indentación.
- **VIS-9:** a 390 px el botón «Nuevo rol» ocupa el ancho disponible, los diálogos se ajustan al viewport y los campos no desbordan.
- **VIS-10:** los diálogos limitan su altura al viewport y su contenido hace scroll interno (`max-block-size`, `overscroll-behavior: contain`).
- **VIS-11:** tema claro y oscuro con la misma jerarquía y contraste.

## Criterios de aceptación

1. La barra lateral muestra «Dashboard» y «Sistema»; «Usuarios» ya no aparece como entrada plana.
2. Pulsar «Sistema» despliega «Usuarios» y «Roles» sin navegar; el submenú se abre automáticamente cuando la ruta activa es `/users` o `/roles`.
3. Los enlaces del submenú navegan a `/users` y `/roles`; el activo lleva `aria-current="page"` y en móvil cierra la barra lateral.
4. `/roles` carga desde `GET /api/v1/roles` y muestra los roles sembrados en orden ascendente, sin paginación.
5. La cabecera muestra el total de roles y el botón «Nuevo rol» alineado a la derecha.
6. Crear un rol con nombre y descripción devuelve `201`, aparece al final del listado y anuncia «Rol creado.».
7. Un nombre vacío, mayor de 100 caracteres o duplicado muestra el mensaje exacto del contrato junto al campo.
8. Editar un rol con `PUT` actualiza nombre y descripción, conserva el orden y anuncia «Rol actualizado.».
9. Un `PUT` sin `description` o con `description: null` deja la descripción vacía (`null`).
10. Eliminar un rol sin usuarios devuelve `204`, desaparece del listado y anuncia «Rol eliminado.».
11. El botón de eliminar de un rol con usuarios está deshabilitado con explicación; la API también responde `422` con `errors.role` si se fuerza la petición.
12. Un `GET`, `PUT` o `DELETE` sobre un id inexistente devuelve `404` con «Rol no encontrado.».
13. El rol no se puede borrar en cascada ni de forma múltiple; no existe borrado lógico ni restauración.
14. Después de migrar y sembrar, el usuario id 1 tiene `Administrador` y el resto `Operario`; comprobable en base de datos y en `users_count`.
15. Una cuenta nueva creada con `POST /api/v1/users` recibe `Operario` si el rol existe; la forma de la respuesta de usuarios no cambia.
16. `users_count` excluye las cuentas con borrado lógico.
17. Los tests de backend cubren cada fila de la matriz de errores y pasan con `php artisan test --compact`.
18. `composer run lint`, `composer run types:check` y los tests afectados pasan; `npm run lint`, `npm run typecheck` y `npm run build` pasan.
19. La pantalla se comprueba a 1440, 1024, 760 y 390 px, en tema claro y oscuro, con teclado y lector de pantalla.
20. No se añaden dependencias ni se hardcodean colores fuera de los tokens.
21. `php artisan route:list --path=api` muestra las cinco rutas de roles bajo `auth:sanctum`.
22. El preflight CORS de `PUT /api/v1/roles/{id}` responde con `PUT` en `Access-Control-Allow-Methods` y el navegador no bloquea la edición.

## Trazabilidad con `prompt.md`

| Solicitud de `prompt.md` | Cobertura |
| --- | --- |
| Sustituir «Usuarios» por «Sistema» desplegable | D-1; FR-1 a FR-5; ACC-1, ACC-2. |
| Subsecciones Usuarios y Roles | D-1; FR-2; rutas `/users` y `/roles`. |
| Vista de roles con tabla similar a usuarios | FR-6 a FR-12; «Modelo de datos». |
| Roles iniciales Administrador y Operario | D-4; migración `create_roles_table`; `RoleSeeder`. |
| Sin permisos por ahora | «Fuera de alcance»; D-13, D-15; FR-26. |
| Admin id 1 = Administrador; resto = Operario | D-3, D-4; backfill de `add_role_id_to_users_table`; FR-24. |
| CRUD con los cinco endpoints indicados | «Contrato de API»; D-6, D-7; FR-13 a FR-19. |
| Sin borrado suave | D-5; «Modelo de datos»; FR-16 a FR-19. |
| Sin borrado múltiple | «Fuera de alcance»; FR-9; FR-16. |
| Botón de editar con formulario precargado | FR-14; `RoleDialog` en modo edición. |
| Botón de eliminar | FR-16, FR-17; `ConfirmDialog`. |
| Botón de crear en la cabecera, a la derecha | FR-8; VIS-4, VIS-6. |
| Sin paginación | D-8; FR-9. |
| Orden del más antiguo al más reciente | D-8; FR-10. |

## Seguridad

- **SEC-1:** todos los endpoints exigen `auth:sanctum`; sin sesión, `401`.
- **SEC-2:** las escrituras están protegidas por CSRF de Sanctum; el frontend envía `X-XSRF-TOKEN`.
- **SEC-3:** validación y normalización en servidor; el cliente no puede saltarse las reglas del Form Request.
- **SEC-4:** `role_id` no se acepta desde los endpoints de usuarios ni desde el formulario de roles; la asignación es siempre del servidor.
- **SEC-5:** el nombre es único para evitar roles ambiguos; la comprobación se hace antes de la base de datos y el índice único protege duplicados exactos.
- **SEC-6:** el borrado es transaccional y comprueba el número de usuarios activos antes de eliminar. La clave foránea evita referencias huérfanas y pone a `null` las de cuentas borradas.
- **SEC-7:** los errores no exponen SQL, rutas ni clases del modelo; el `404` usa un mensaje propio.
- **SEC-8:** no se registran cuerpos de petición ni datos sensibles en logs; los roles no contienen secretos.
- **SEC-9:** no se añade un límite de peticiones específico: el panel es interno, la sesión y el CSRF filtran el acceso y no hay superficie de fuerza bruta.
- **SEC-10:** mientras no existan permisos, cualquier usuario autenticado puede gestionar roles. La limitación se documenta y se revisará en la feature de autorización.
- **SEC-11:** los permisos futuros deben usar `role_id`, nunca el nombre editable, para evitar que un renombrado cambie capacidades.
- **SEC-12:** CORS queda restringido al origen del frontend; se añade `PUT` solo porque la edición lo necesita. No se abre a cualquier origen ni se añaden métodos de más.

## Supuestos

Si alguno no encaja, se corrige antes de implementar:

- El usuario administrador es el id 1 en la base de datos existente, tal como indica el prompt.
- Los roles iniciales se insertan con id 1 y 2; el resto de roles recibe ids autoincrementales.
- `users.role_id` es nullable para no romper cuentas antiguas ni instalaciones sin roles; en el flujo normal todas las cuentas quedan asignadas.
- Si se borra el rol id 2 cuando no tiene usuarios, las altas nuevas quedan sin rol. La asignación manual de roles queda para una feature posterior.
- `users_count` solo cuenta cuentas activas; las cuentas con borrado lógico no se muestran ni bloquean el borrado.
- La feature no cambia la forma de `/api/v1/users` ni de `/api/v1/me`.
- No se necesita auditoría de cambios de roles.
- El nombre del rol se muestra tal cual se guarda; no se aplica un formato automático de mayúsculas.
