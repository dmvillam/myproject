# 006 · Sistema, roles y asignación de usuarios

> **Estado:** implementada. Backend con migraciones, seeders, CRUD de roles, asignación en usuarios, rol en `/api/v1/me` y tests; frontend con navegación «Sistema», pantalla `/roles`, selectores de rol y rol real en la barra superior. Verificada con Pint, PHPStan, 192 tests de PHPUnit, lint, typecheck y build. Queda pendiente la comprobación visual manual en navegador (1440, 1024, 760 y 390 px; claro y oscuro; teclado y lector de pantalla).
>
> **Decisiones acordadas con el usuario:** se asigna rol a los usuarios en esta misma feature; borrar un rol con usuarios activos se bloquea con `422`; el rol tiene nombre y descripción; el alta de usuario incluye un selector de rol obligatorio y el detalle de usuario permite cambiar el rol; `/api/v1/me` y la barra superior muestran el rol real.
>
> **Modificada por 007:** los roles dejan de ser solo etiquetas. Se añaden permisos por módulo, la tabla de roles cambia a «Ver», «Permisos» y «Borrar», el rol Administrador queda fijo y los endpoints de roles exigen permisos. La deuda de autorización de D-13 y SEC-10 queda resuelta. Ver [`../007-permisos/spec.md`](../007-permisos/spec.md).

## Problema

La barra lateral del shell (feature 002) exponía una única entrada plana «Usuarios» y no existía ningún catálogo de roles. El menú del usuario mostraba «Administrador» como texto fijo para todas las cuentas, y no había forma de saber qué rol tenía cada usuario ni de crear roles nuevos.

Además, el alta de usuarios (feature 004) solo pedía nombre y correo, y el modal de detalle no mostraba ni permitía cambiar el rol. Sin esa conexión, el catálogo de roles quedaría aislado de las cuentas, y la barra superior seguiría mostrando un rol que no corresponde al usuario autenticado.

Antes de implementar permisos o autorización por módulo hace falta una base mínima: dos roles iniciales, una pantalla para gestionarlos, la asignación de un rol a cada cuenta y selectores de rol en el alta y el detalle de usuario. Sin esa base, cualquier feature posterior que necesite distinguir perfiles tendría que inventar su propio modelo.

## Objetivo

Sustituir «Usuarios» por una entrada desplegable «Sistema» con dos secciones, «Usuarios» y «Roles»; crear una vista `/roles` con listado y CRUD completo contra `/api/v1/roles`; asignar `Administrador` al usuario id 1 y `Operario` al resto de cuentas; conectar el catálogo con la gestión de usuarios mediante un selector obligatorio en el alta y un selector de cambio de rol en el modal de detalle; y devolver el rol real en `/api/v1/me` y en el inicio de sesión para mostrarlo en la barra superior.

Los permisos quedan explícitamente fuera: los roles son etiquetas y asignaciones, no capacidades.

## Alcance

### Incluido

- Tabla `roles` con `name` y `description`; sin borrado lógico.
- Columna `users.role_id` nullable con clave foránea a `roles`.
- Backfill de usuarios existentes: id 1 → `Administrador`; cualquier otro → `Operario`.
- Roles iniciales `Administrador` (id 1) y `Operario` (id 2), creados de forma idempotente.
- Selector de rol obligatorio en el alta de usuarios y `role_id` obligatorio en `POST /api/v1/users`.
- Selector de rol en el modal de detalle de usuario; al cambiarlo se envía `PATCH /api/v1/users/{id}` con `{ field: "role_id", value: "<id>" }`.
- `UserAccountResource` incluye el rol (`id` y `name`) en los listados y respuestas de usuario.
- Columna «Rol» en la tabla de usuarios, con el nombre del rol o «Sin rol».
- `UserResource` de `/api/v1/me` y del login incluye el rol real del usuario autenticado.
- La barra superior muestra el nombre del rol real y se actualiza si el usuario cambia su propio rol.
- Carga del catálogo de roles en `/users` para alimentar ambos selectores, con estado de carga, error y reintento.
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

- Permisos, capacidades, policies o autorización por rol. Cualquier usuario autenticado puede gestionar roles y asignar cualquier rol existente hasta que se defina la feature de permisos.
- Cambiar el rol de varios usuarios a la vez.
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
- **D-3 · Asignación:** un usuario tiene como máximo un rol mediante `users.role_id` nullable. Los endpoints de usuario aceptan `role_id` únicamente como campo validado del alta o de la edición; no se permite asignación masiva ni un rol que no exista.
- **D-4 · Roles iniciales:** `Administrador` (id 1) y `Operario` (id 2) son datos iniciales creados por migración y por un seeder idempotente. Pueden renombrarse. Si el rol id 2 se elimina cuando no tiene usuarios, el alta del panel no lo preselecciona y el administrador debe elegir otro rol; `CreateNewUser` de Fortify queda con `role_id = null` hasta que se defina una asignación por defecto.
- **D-5 · Borrado:** físico, sin `SoftDeletes`. `DELETE` borra una sola fila. Si el rol tiene al menos un usuario activo, responde `422` y no borra nada. Los usuarios con borrado lógico no bloquean la operación: la clave foránea pone su `role_id` a `null`.
- **D-6 · Contrato:** envoltorios explícitos `{ "roles": [...] }`, `{ "role": {...} }` y `204` sin cuerpo al borrar. Coherente con el resto del panel, sin `data`/`links`/`meta` genéricos.
- **D-7 · Actualización:** `PUT /api/v1/roles/{id}` reemplaza el contenido editable. `name` es obligatorio; `description` ausente o `null` se guarda como `null`.
- **D-8 · Listado:** sin paginación. Orden `id` ascendente, del más antiguo al más reciente, como pide el prompt. No hay ordenación desde la interfaz.
- **D-9 · Contador de usuarios:** `users_count` es un dato derivado y de solo lectura. Cuenta únicamente usuarios activos; las cuentas con borrado lógico no aparecen.
- **D-10 · Rol por defecto:** el backfill, `AdminUserSeeder`, `DemoUsersSeeder` y `CreateNewUser` de Fortify usan los roles id 1 o 2. El alta del panel no asigna un rol por defecto en el servidor: exige `role_id`; el formulario preselecciona `Operario` si existe para conservar el flujo habitual, pero el administrador puede cambiarlo.
- **D-11 · Frontend:** la página sigue siendo Server Component con metadatos y renderiza un contenedor cliente `RolesScreen`; el estado, las llamadas y los diálogos viven en cliente.
- **D-12 · Reutilización:** se reutilizan `ConfirmDialog` y el toast existentes. Si se extraen a `components/ui/`, se actualizan los imports de `UsersScreen` en la misma tarea; no se duplican.
- **D-13 · Autorización temporal:** todos los endpoints exigen `auth:sanctum`, pero cualquier usuario autenticado puede listar, crear, editar y borrar roles. Es una deuda explícita hasta la feature de permisos.
- **D-14 · Sin dependencias nuevas:** no se añaden librerías de formularios, tablas, iconos ni validación.
- **D-15 · Autorización futura por identificador:** los permisos futuros deben referirse al `id` del rol, no a su nombre, porque el nombre es editable.
- **D-16 · Alta de usuario con rol:** `POST /api/v1/users` exige `role_id`, entero y existente en `roles`. El formulario incluye un `<select>` obligatorio con los roles cargados desde la API; si `Operario` existe, se preselecciona.
- **D-17 · Detalle de usuario con rol:** el modal de detalle muestra un `<select>` con el rol actual y el catálogo completo. Cambiarlo llama a `PATCH /api/v1/users/{id}` con `{ field: "role_id", value: "<id>" }`; no hay botón de guardar para este campo.
- **D-18 · Respuesta de usuario:** `UserAccountResource` añade `role: { id, name } | null` para que la lista y el detalle conozcan el rol actual sin una petición adicional.
- **D-19 · Catálogo de roles en usuarios:** `UsersScreen` carga `GET /api/v1/roles` al montar, en paralelo con los usuarios. Un fallo del catálogo no bloquea la tabla; el alta y el detalle muestran el error y permiten reintentar.
- **D-20 · Columna de rol en la tabla:** la tabla de usuarios muestra una columna «Rol» con el nombre del rol o «Sin rol». La edición sigue viviendo en el modal de detalle.
- **D-21 · Rol de la sesión:** `/api/v1/me` y el login devuelven `role` con el rol real. La barra superior muestra `role.name` y, si el usuario cambia su propio rol desde el detalle, el contexto de sesión se actualiza sin recargar.

## Contrato de API

Todas las rutas viven bajo `/api/v1`, usan el middleware `auth:sanctum` y comparten el manejo de sesión y CSRF del resto del panel. Las escrituras exigen `/sanctum/csrf-cookie` y `X-XSRF-TOKEN`.

`backend/config/cors.php` debe permitir `GET`, `POST`, `PUT`, `PATCH`, `DELETE` y `OPTIONS`; `PATCH` se conserva por los usuarios. Hoy no incluye `PUT`, así que el navegador bloquearía el preflight de la edición aunque la API respondiera bien por consola.

### Cambios en `/api/v1/users`

La feature 006 amplía el contrato de usuarios de 004. Se mantienen la autenticación, el CSRF, la paginación y el resto de campos.

**Listado.** Cada usuario incluye el rol actual, o `null` si no tiene:

```json
{
  "users": [
    {
      "id": 36,
      "name": "Ana Ruiz",
      "email": "ana.ruiz@my.project",
      "email_verified": true,
      "role": {
        "id": 2,
        "name": "Operario"
      },
      "created_at": "2026-12-02T10:15:00+00:00",
      "updated_at": "2026-12-02T10:15:00+00:00"
    }
  ],
  "meta": {
    "current_page": 1,
    "per_page": 10,
    "total": 36,
    "last_page": 4,
    "from": 1,
    "to": 10
  }
}
```

- El listado carga la relación `role` para evitar consultas N+1.
- `role` es `null` solo si la cuenta no tiene rol asignado.
- Nunca se expone la lista completa de roles dentro de cada usuario.

**Alta.** `POST /api/v1/users` exige el rol:

```json
{
  "name": "Ana Ruiz",
  "email": "ana.ruiz@my.project",
  "role_id": 2
}
```

- `role_id` es obligatorio, entero y debe existir en `roles`.
- La respuesta `201` mantiene `{ user, email_sent }` e incluye `role` dentro de `user`.
- `password` sigue sin aceptarse: se genera en el backend y se envía por correo.
- El formulario del frontend no inventa un valor: si no hay roles cargados, no permite enviar.

**Edición del rol.** El modal de detalle usa la notación de un campo:

```json
{
  "field": "role_id",
  "value": "3"
}
```

- `value` puede ser un entero o una cadena numérica; el backend lo normaliza a entero.
- El campo `role_id` debe existir en `roles`; si no existe, la petición falla con `422`.
- La respuesta `200` mantiene `{ user }` e incluye el nuevo `role`.
- El cambio de rol no rota `remember_token` ni revoca sesiones; solo cambia la asignación.
- `PATCH` sigue aceptando los campos `name`, `email` y `password` de 004. Para el rol se usa `{ field, value }` en el modal; por coherencia con el alta, también se admite `{ role_id }` directo.

### `GET /api/v1/me` y login

`GET /api/v1/me` mantiene `{ "user": {...} }` y añade `role`:

```json
{
  "user": {
    "id": 1,
    "name": "Administrador",
    "email": "admin@my.project",
    "role": {
      "id": 1,
      "name": "Administrador"
    }
  }
}
```

- `POST /api/v1/login` devuelve la misma forma.
- `role` es `null` si la cuenta no tiene rol.
- No se añaden permisos ni capacidades al rol; solo su identificador y nombre.
- El frontend usa este `role` para la barra superior y lo actualiza si el usuario cambia su propio rol.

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
| Edición con `field` distinto de `name`, `email` o `role_id` | `422` | `field` | `El campo debe ser name, email o role_id.` |
| Alta de usuario sin `role_id` | `422` | `role_id` | `El rol es obligatorio.` |
| Alta de usuario con `role_id` no entero | `422` | `role_id` | `El rol debe ser un número entero.` |
| Alta de usuario con `role_id` inexistente | `422` | `role_id` | `El rol seleccionado no existe.` |
| Edición con `field: "role_id"` sin `value` | `422` | `value` | `El valor es obligatorio.` |
| Edición con `value` de rol no numérico | `422` | `value` | `El rol debe ser un número entero.` |
| Edición con `role_id` directo no entero | `422` | `role_id` | `El rol debe ser un número entero.` |
| Edición con `role_id` inexistente (directo o normalizado) | `422` | `role_id` | `El rol seleccionado no existe.` |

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
- `role_id` se acepta en el alta y en la edición como campo validado; no se permite asignación masiva.
- El modelo conserva `SoftDeletes` y el resto de relaciones.

### Seeders y factory

- `RoleSeeder` idempotente: `insertOrIgnore` con ids explícitos 1 y 2. Se ejecuta en cualquier entorno y desde `DatabaseSeeder` antes de los seeders de usuarios.
- `AdminUserSeeder` asigna `role_id = 1` al administrador local.
- `DemoUsersSeeder` asigna `role_id = 2` a los 35 usuarios de demostración.
- `RoleFactory` genera roles de prueba con nombre único y `description` opcional.
- `UserFactory` mantiene `role_id = null` por defecto para no alterar los tests existentes y ofrece un estado `withRole(Role $role)` para los tests nuevos.
- `UserController@store` exige `role_id` validado y lo asigna a la cuenta; no aplica un rol por defecto en servidor.
- `CreateNewUser` de Fortify asigna `role_id = 2` si el rol existe, para que el registro del starter kit no deje cuentas sin rol.
- `UserAccountResource` añade `role` (`id` y `name`) y el listado carga la relación con `with('role')`.
- `UserResource` de `/me` y login añade `role` (`id` y `name`) y `AuthController` carga la relación.
- `UserController@update` acepta el cambio de rol mediante `{ field: "role_id", value: "<id>" }`; no rota `remember_token` ni revoca sesiones.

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
- **FR-25 · Usuarios nuevos:** el alta exige `role_id`; el formulario preselecciona `Operario` si existe, pero permite elegir cualquier rol del catálogo. La respuesta de usuarios incluye el rol.
- **FR-26 · Sin permisos:** ningún rol cambia lo que un usuario puede hacer. Esta feature solo modela y asigna.
- **FR-27 · Catálogo en `/users`:** al montar la pantalla se pide `GET /api/v1/roles` en paralelo con los usuarios. Un fallo del catálogo no bloquea la tabla; los selectores muestran el error y un botón para reintentar.
- **FR-28 · Alta con rol:** el diálogo de alta incluye un `<select>` obligatorio «Rol» con los roles disponibles, preselecciona `Operario` si existe y envía `role_id` en el `POST`. Sin rol seleccionado no se envía y se muestra el error.
- **FR-29 · Rol en el detalle:** el modal de detalle muestra el rol actual en un `<select>` con el catálogo completo. Si el usuario no tiene rol, se muestra la opción vacía «Sin rol»; si ya tiene uno, no se ofrece la opción vacía porque el cambio exige un rol válido.
- **FR-30 · Cambio de rol:** al cambiar el selector se envía `PATCH /api/v1/users/{id}` con `{ field: "role_id", value: "<id>" }`. Mientras guarda, el selector se deshabilita; si la API confirma, se actualiza la fila y el modal y se anuncia «Rol actualizado.».
- **FR-31 · Error al cambiar rol:** si el `PATCH` falla, el selector vuelve al valor anterior, se muestra el mensaje bajo el campo y no se pierde el resto del detalle. Un `422` de rol inexistente, un `401` de sesión y un `404` de usuario se tratan como en el resto de la pantalla.
- **FR-32 · Respuesta de usuario:** todas las respuestas de usuario incluyen `role` (`id`, `name`) o `null`; el frontend lo usa para pintar el selector y la fila sin una petición adicional.
- **FR-33 · Integración con 004:** el cambio de contrato obliga a actualizar los tests y el frontend existentes de alta y edición de usuarios; no se deja una vía antigua del panel que cree cuentas sin rol. El registro de Fortify conserva Operario cuando existe.
- **FR-34 · Rol en `/me`:** `GET /api/v1/me` y el login devuelven `role` con `id` y `name`, o `null`. El frontend lo guarda en el contexto de sesión.
- **FR-35 · Rol en la barra superior:** el menú del usuario muestra el nombre real del rol en lugar de «Administrador». Si no hay rol, muestra «Sin rol».
- **FR-36 · Rol propio:** si el usuario cambia su propio rol desde el modal de detalle, la barra superior se actualiza al recibir la respuesta, sin recargar la página.
- **FR-37 · Columna Rol en usuarios:** la tabla muestra una columna «Rol» entre «Correo» y «Estado». Cada fila muestra el nombre del rol del usuario o «Sin rol»; el valor se actualiza al cambiar el rol desde el detalle.

## Requisitos de accesibilidad

- **ACC-1:** la barra lateral conserva `nav`, listas y enlaces semánticos. «Sistema» es un `button` con nombre accesible, `aria-expanded` y `aria-controls`; el submenú es una lista de enlaces, no un `role="menu"`.
- **ACC-2:** el enlace de la ruta activa lleva `aria-current="page"`. El icono del chevron es decorativo (`aria-hidden`) y el estado abierto no depende solo del color.
- **ACC-3:** el foco visible se mantiene en el botón y en los enlaces, con contraste suficiente en claro y oscuro.
- **ACC-4:** la tabla conserva `caption`, `thead`, `th scope`, contenedor `role="region"` enfocable y la adaptación apilada a 760 px.
- **ACC-5:** los diálogos son `<dialog>` nativos con `showModal()`, `aria-labelledby`, cierre con Escape y retorno del foco al disparador.
- **ACC-6:** los formularios usan `<label>` asociados, `aria-invalid` y `aria-describedby` para los errores; el primer campo con error recibe el foco.
- **ACC-6b:** los selectores de rol del alta y del detalle tienen etiqueta visible y asociada, `aria-invalid` cuando fallan y el error junto al campo. El selector del detalle anuncia el cambio con `aria-live` y el estado «Guardando…».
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
- **VIS-4b:** los selectores de rol del alta y del detalle usan los mismos estilos de formulario que nombre y correo (`form-input`/`form-field`), con ancho completo y sin desbordar a 390 px.
- **VIS-5:** la cabecera, la tabla y los diálogos comparten la estructura visual de `/users`: mismo espaciado, radios, bordes y tipografías.
- **VIS-6:** en escritorio la cabecera queda en una línea; la tabla ocupa el ancho del contenido y no hay paginación.
- **VIS-7:** a 1024 px se mantiene la barra lateral deslizante de 002; el submenú no provoca scroll horizontal.
- **VIS-8:** a 760 px la cabecera se apila, la tabla usa el layout apilado con `data-label` y el submenú conserva la indentación.
- **VIS-9:** a 390 px el botón «Nuevo rol» ocupa el ancho disponible, los diálogos se ajustan al viewport y los campos no desbordan.
- **VIS-10:** los diálogos limitan su altura al viewport y su contenido hace scroll interno (`max-block-size`, `overscroll-behavior: contain`).
- **VIS-11:** tema claro y oscuro con la misma jerarquía y contraste.
- **VIS-12:** la columna «Rol» usa una insignia neutra (`--surface-2`, `--line`, `--ink-soft`), no los colores de estado; «Sin rol» usa borde discontinuo y el mismo texto legible. No se usan colores de serie ni semánticos para el rol.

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
15. El alta de usuario incluye un selector de rol obligatorio y envía `role_id`; sin rol responde `422` con `errors.role_id`.
16. `users_count` excluye las cuentas con borrado lógico.
17. Los tests de backend cubren cada fila de la matriz de errores y pasan con `php artisan test --compact`.
18. `composer run lint`, `composer run types:check` y los tests afectados pasan; `npm run lint`, `npm run typecheck` y `npm run build` pasan.
19. La pantalla se comprueba a 1440, 1024, 760 y 390 px, en tema claro y oscuro, con teclado y lector de pantalla.
20. No se añaden dependencias ni se hardcodean colores fuera de los tokens.
21. `php artisan route:list --path=api` muestra las cinco rutas de roles bajo `auth:sanctum`.
22. El preflight CORS de `PUT /api/v1/roles/{id}` responde con `PUT` en `Access-Control-Allow-Methods` y el navegador no bloquea la edición.
23. `GET /api/v1/users` devuelve `role` (`id` y `name`) o `null` en cada usuario; el modal de detalle lo usa para preseleccionar el rol.
24. El selector de rol del detalle muestra el rol actual y, al cambiarlo, envía `PATCH /api/v1/users/{id}` con `{field:"role_id", value:"<id>"}`.
25. El cambio de rol correcto actualiza la fila y el modal, anuncia «Rol actualizado.» y no rota `remember_token` ni revoca sesiones.
26. Un rol inexistente en el alta o en la edición devuelve `422` con el mensaje del contrato; el detalle vuelve al valor anterior y muestra el error.
27. Si `GET /api/v1/roles` falla en `/users`, la tabla de usuarios sigue funcionando y los selectores permiten reintentar la carga.
28. Los tests existentes de 004 se actualizan para enviar `role_id` en el alta y para cubrir `{field:"role_id", value}` en la edición.
29. `GET /api/v1/me` y `POST /api/v1/login` devuelven `role` con `id` y `name` (o `null`) y el test lo comprueba.
30. La barra superior muestra el nombre real del rol del usuario autenticado, no el texto fijo «Administrador».
31. Al cambiar el propio rol desde el detalle, la barra superior refleja el nuevo nombre sin recargar.
32. La tabla de usuarios muestra una columna «Rol» con el rol de cada cuenta o «Sin rol», y el valor cambia tras editar el rol en el detalle.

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
| Selector de rol obligatorio en el alta | D-16; contrato `POST /api/v1/users`; FR-25, FR-28. |
| `role_id` obligatorio en el endpoint de alta | D-16; matriz de errores; FR-25. |
| Selector de rol en el modal de detalle | D-17; contrato `PATCH /api/v1/users/{id}`; FR-29 a FR-31. |
| Cambio con `field: "role_id"` y `value` | D-17; contrato de edición; FR-30. |
| Rol visible en la API de usuarios | D-18; `UserAccountResource`; FR-32. |
| Actualizar alta y detalle existentes | D-19; FR-27 a FR-33. |
| Rol real en `/api/v1/me` | D-21; contrato de `/me`; FR-34. |
| Rol real en la barra superior | D-21; FR-35. |
| Actualizar la barra superior al cambiar el propio rol | D-21; FR-36. |
| Columna Rol visible en la tabla de usuarios | D-20; FR-37; VIS-12. |

## Seguridad

- **SEC-1:** todos los endpoints exigen `auth:sanctum`; sin sesión, `401`.
- **SEC-2:** las escrituras están protegidas por CSRF de Sanctum; el frontend envía `X-XSRF-TOKEN`.
- **SEC-3:** validación y normalización en servidor; el cliente no puede saltarse las reglas del Form Request.
- **SEC-4:** `role_id` solo se acepta en el alta y la edición de usuarios como campo validado; debe existir en `roles`. No se permite asignación masiva, el formulario de roles no asigna usuarios y un rol inexistente devuelve `422`.
- **SEC-5:** el nombre es único para evitar roles ambiguos; la comprobación se hace antes de la base de datos y el índice único protege duplicados exactos.
- **SEC-6:** el borrado es transaccional y comprueba el número de usuarios activos antes de eliminar. La clave foránea evita referencias huérfanas y pone a `null` las de cuentas borradas.
- **SEC-7:** los errores no exponen SQL, rutas ni clases del modelo; el `404` usa un mensaje propio.
- **SEC-8:** no se registran cuerpos de petición ni datos sensibles en logs; los roles no contienen secretos.
- **SEC-9:** no se añade un límite de peticiones específico: el panel es interno, la sesión y el CSRF filtran el acceso y no hay superficie de fuerza bruta.
- **SEC-10:** mientras no existan permisos, cualquier usuario autenticado puede gestionar roles. La limitación se documenta y se revisará en la feature de autorización.
- **SEC-11:** los permisos futuros deben usar `role_id`, nunca el nombre editable, para evitar que un renombrado cambie capacidades.
- **SEC-12:** CORS queda restringido al origen del frontend; se añade `PUT` solo porque la edición lo necesita. No se abre a cualquier origen ni se añaden métodos de más.
- **SEC-13:** cualquier usuario autenticado puede cambiar el rol de cualquier cuenta, incluida la propia, porque todavía no hay permisos. Es una deuda explícita de esta feature.
- **SEC-14:** el cambio de rol no concede permisos en esta feature; el rol es una etiqueta y la autorización real se definirá después.
- **SEC-15:** el catálogo de roles se expone solo a usuarios autenticados y no incluye permisos ni datos sensibles.
- **SEC-16:** `/api/v1/me` y el login solo exponen el rol del propio usuario autenticado; no permiten consultar el rol de terceros ni asignar permisos.

## Supuestos

Si alguno no encaja, se corrige antes de implementar:

- El usuario administrador es el id 1 en la base de datos existente, tal como indica el prompt.
- Los roles iniciales se insertan con id 1 y 2; el resto de roles recibe ids autoincrementales.
- `users.role_id` es nullable para no romper cuentas antiguas ni instalaciones sin roles; en el flujo normal todas las cuentas quedan asignadas.
- Si se borra el rol id 2 cuando no tiene usuarios, el alta del panel no puede preseleccionar Operario y el administrador debe elegir otro rol; `CreateNewUser` de Fortify queda con `role_id = null` hasta que se defina una asignación por defecto.
- `users_count` solo cuenta cuentas activas; las cuentas con borrado lógico no se muestran ni bloquean el borrado.
- La feature cambia la forma de `/api/v1/users` (añade `role` y exige `role_id` en el alta) y de `/api/v1/me` y el login (añaden `role`).
- El alta preselecciona `Operario` si existe, pero no impide elegir otro rol.
- No se necesita auditoría de cambios de roles.
- El nombre del rol se muestra tal cual se guarda; no se aplica un formato automático de mayúsculas.
