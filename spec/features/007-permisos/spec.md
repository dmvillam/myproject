# 007 · Permisos por rol y módulos dinámicos

> **Estado:** implementada y revisada por 008. Backend con migraciones, modelos, catálogo `permissions` (`label`/`enable`), `PermissionCatalog`, comando `permissions:sync`, seeders, middleware de permisos y tests; frontend con navegación dinámica, matriz de permisos, celdas deshabilitadas, detalle de rol y adaptación de usuarios. Verificada con Pint, PHPStan, 257 tests, lint, typecheck y build. Queda pendiente la comprobación visual manual en navegador (1440, 1024, 760 y 390 px; claro y oscuro; teclado y lector de pantalla).
>
> **Modificada por 008:** el rol maestro id 1 pasa de «Administrador» a `root`; se añade el rol `Administrador` (id 3) con todos los permisos actuales, editable solo por root; los usuarios siguen como operarios salvo el usuario id 1, que queda como root. Ver [`../008-root-y-administrador/spec.md`](../008-root-y-administrador/spec.md).
>
> **Decisiones acordadas con el usuario:** `permissions` + pivote `permission_role`; los permisos se aplican en UI y API; el detalle de rol ofrece «Ver» con edición dentro; el rol Administrador tiene todos los permisos habilitados y no se puede editar; los módulos se siembran y la barra lateral se genera desde la base de datos; se añade `icon` a `modules`; `/api/v1/me` y el login devuelven los permisos; sin Visible se muestra un panel de acceso denegado; solo un Administrador puede asignar o retirar el rol Administrador; `modules` y `permission_headers` guardan una columna `key`, y las claves de permiso concatenan la ruta del módulo con la clave de la cabecera (`system.users.visible`). La tabla `permissions` es un catálogo `label`/`enable` que se regenera desde módulos y cabeceras; un permiso con `enable = 0` no se asigna a ningún rol, tampoco al Administrador.

## Problema

La feature 006 convirtió los roles en etiquetas asignables, pero dejó la autorización explícitamente pendiente: cualquier usuario autenticado puede listar, crear, editar y borrar usuarios y roles. Un rol no cambia lo que una cuenta puede hacer, y la barra lateral sigue teniendo «Sistema», «Usuarios» y «Roles» hardcodeados en `AppSidebar.tsx`.

Sin una matriz de permisos por módulo y acción no se puede:

- Ocultar secciones del panel a quien no debe verlas.
- Distinguir entre consultar, crear, editar y borrar.
- Añadir módulos nuevos sin tocar el código de la navegación.
- Gestionar los permisos de cada rol desde la interfaz.

El prompt define la matriz, los módulos y la pantalla de permisos, pero deja abiertos detalles de modelo, aplicación y seguridad que esta spec cierra.

## Objetivo

Modelar módulos, cabeceras de permiso, permisos y la relación muchos a muchos con roles; sembrar los módulos `Sistema`, `Usuarios` y `Roles` y las cabeceras `Visible`, `Crear`, `Editar` y `Borrar`; asignar todos los permisos habilitados a `Administrador` y solo `Usuarios · Visible` a `Operario`; exponer la matriz en la API y en un modal de la pantalla de roles; aplicar los permisos en la interfaz y en los endpoints; y generar la barra lateral desde la tabla `modules`.

## Alcance

### Incluido

- Tablas nuevas:
  - `modules` con `name`, `description`, `parent_id`, `order_id`, `relative_href`, `icon` y `key`, sembrados con `Sistema` (`system`), `Usuarios` (`users`) y `Roles` (`roles`).
  - `permission_headers` con `name`, `description` y `key`, sembradas con `Visible` (`visible`), `Crear` (`create`), `Editar` (`update`) y `Borrar` (`delete`).
  - La clave efectiva de un permiso concatena con puntos las claves de los módulos ancestro, la del módulo y la de la cabecera: `system.users.visible`, `system.roles.update`, etc.
  - `permissions` como catálogo regenerable con `label` (la clave completa) y `enable` (si la casilla se puede marcar o no).
  - `permission_role` como pivote muchos a muchos entre roles y permisos, con `id` propio.
- Configuración `config/permissions.php` con la lista `disabled` de etiquetas; por defecto, vacía y todos los permisos habilitados.
- Servicio `PermissionCatalog::sync()` y comando `php artisan permissions:sync` para regenerar `permissions` desde `modules` y `permission_headers`.
- Modelos `Module`, `PermissionHeader` y `Permission`; relación `Role::permissions()` y utilidades en `User`.
- Seeders idempotentes de módulos, cabeceras, permisos y asignaciones iniciales.
- Datos base insertados también en las migraciones, para que `composer run setup` deje una instalación funcional sin depender de `db:seed` (mismo criterio que 006 con los roles).
- Endpoints nuevos:
  - `GET /api/v1/modules` para la navegación.
  - `GET /api/v1/roles/options` para los selectores de rol de usuarios.
  - `GET /api/v1/roles/{id}/permissions` para la matriz, con las etiquetas deshabilitadas.
  - `PUT /api/v1/roles/{id}/permissions` para guardar la matriz.
- Middleware de permisos por clave completa en todos los endpoints de usuarios y roles.
- `403` con mensaje por acción cuando falta permiso.
- Restricción de escalada: solo un Administrador puede asignar el rol Administrador, retirarlo de una cuenta o borrar una cuenta con ese rol.
- Rol Administrador fijo: todos los permisos habilitados, matriz en solo lectura y borrado bloqueado.
- `/api/v1/me` y el login devuelven `permissions` con las claves efectivas y habilitadas del usuario.
- Barra lateral dinámica:
  - Dashboard se mantiene fijo.
  - Los grupos y enlaces salen de `modules`, ordenados por `order_id`.
  - Solo se muestran los módulos con `Visible`.
  - Un grupo se oculta si no tiene ningún hijo visible.
- Pantalla `/roles`:
  - Botones por fila: «Ver» (ojo), «Permisos» (candado) y «Borrar» (papelera).
  - «Ver» abre un detalle de solo lectura; dentro aparece «Editar» si el rol tiene `Editar`.
  - «Permisos» abre un modal con la matriz módulo × cabecera.
  - «Borrar» deshabilitado con tooltip «Hay X usuarios con este rol» cuando no se puede borrar.
- Pantalla `/users` adaptada a permisos:
  - «Nuevo usuario» solo con `Crear`.
  - Edición en línea, cambio de rol y cambio de contraseña solo con `Editar`.
  - Selección y borrado solo con `Borrar`.
  - Sin `Editar`, el detalle es de solo lectura («ver detalles»).
- Panel de acceso denegado en `/users` y `/roles` cuando falta `Visible`, sin redirección.
- Actualización del contexto de sesión cuando el usuario cambia su propio rol o los permisos de su propio rol.
- Tests de backend para el catálogo, la sincronización, `enable`, la matriz, el middleware, la escalada y los seeders; actualización de los tests existentes de 004 y 006.
- Accesibilidad, temas claro/oscuro y responsive en la matriz, el detalle de rol, el tooltip y el panel de acceso denegado.

### Fuera de alcance

- CRUD de módulos o de cabeceras de permiso desde el panel; se gestionan por migración y seeder.
- Gestionar `permissions.enable` desde el panel; se decide en `config/permissions.php` y se aplica con la sincronización.
- Permisos por usuario individual: los permisos siempre cuelgan de un rol.
- Herencia de permisos, permisos condicionales o reglas por registro.
- Jerarquías de más de dos niveles en la barra lateral; esta feature soporta un grupo raíz con hijos.
- Auditoría, historial de cambios o notificaciones al modificar permisos.
- Refresco en tiempo real: un cambio de permisos se aplica a las demás sesiones al recargar o volver a pedir `/me`.
- Clonar roles, editar permisos de varios roles a la vez o comparar roles.
- Renombrar el rol `Operario` a «Operador»; el prompt usa «Operador», pero la base existente usa `Operario` (id 2).
- Cambiar el modelo de un rol por usuario; se mantiene `users.role_id`.
- Multiempresa o aislamiento de datos por empresa.
- Sustituir `/demo` o `/old`; quedan fuera del shell autenticado y de los permisos.

## Decisiones cerradas

- **D-1 · Tabla `modules`:** `id`, `name` (obligatorio, máximo 100), `description` (opcional, máximo 255), `parent_id` (nullable, clave foránea a `modules.id` con `nullOnDelete`), `order_id` (entero sin signo, por defecto 0), `relative_href` (opcional, máximo 100, único), `icon` (opcional, máximo 100) y `key` (obligatorio, máximo 100, en minúsculas), más timestamps. `key` es el identificador técnico estable del segmento del módulo; el `name` y el `description` pueden cambiar sin romper permisos. Índice único `(parent_id, key)`; la ruta completa debe ser única. `icon` se añade por acuerdo para que la navegación dinámica conserve los iconos actuales.
- **D-2 · Módulos iniciales:** `Sistema` (id 1, raíz, `order_id = 1`, sin `relative_href`, icono `settings`, `key = system`), `Usuarios` (id 2, padre 1, `order_id = 1`, `/users`, icono `users`, `key = users`) y `Roles` (id 3, padre 1, `order_id = 2`, `/roles`, icono `lock`, `key = roles`). No hay CRUD de módulos.
- **D-3 · Tabla `permission_headers`:** `id`, `name` (obligatorio, máximo 100, único), `description` (opcional, máximo 255) y `key` (obligatorio, máximo 100, único, en minúsculas), más timestamps. Se siembra con ids fijos: `Visible` (1, `visible`), `Crear` (2, `create`), `Editar` (3, `update`) y `Borrar` (4, `delete`). La `key` es la identidad técnica de la acción y la que se concatena en el permiso; el `name` es solo presentación.
- **D-4 · Tabla `permissions`:** `id`, `label` (obligatorio, máximo 150, único; contiene la clave completa, por ejemplo `system.users.visible`), `enable` (booleano, por defecto `true`) y timestamps. No guarda `module_id` ni `permission_header_id`: la etiqueta es la identidad del permiso y el catálogo se regenera desde `modules` y `permission_headers`.
- **D-5 · Pivote `permission_role`:** `id` (clave primaria), `role_id` y `permission_id`, ambas claves foráneas con `cascadeOnDelete`, índice único `(role_id, permission_id)`. Sin timestamps. Es la relación muchos a muchos pedida.
- **D-6 · Clave de permiso:** se compone concatenando con puntos la ruta de claves de los módulos ancestro, la clave del módulo y la clave de la cabecera, en inglés y en minúsculas: `system.users.visible`, `system.users.create`, `system.users.update`, `system.users.delete`, `system.roles.visible`, etc. La ruta del módulo se obtiene recorriendo `parent_id` (`Usuarios` → `system.users`); para un módulo raíz es su propia `key` (`system`). No se deriva del `relative_href` ni del `name`. Un módulo contenedor sin `relative_href` no genera permisos.
- **D-7 · Identificadores fijos:** `PermissionHeader::VISIBLE_ID = 1`, `CREATE_ID = 2`, `UPDATE_ID = 3` y `DELETE_ID = 4`; `Module::SYSTEM_ID = 1`, `USERS_ID = 2` y `ROLES_ID = 3`. Los seeders y tests usan estos ids y las claves `system`, `users`, `roles`, `visible`, `create`, `update` y `delete`. Los nombres visibles pueden cambiar sin alterar la clave; las claves no se editan desde el panel.
- **D-8 · Administrador fijo:** el rol id 1 tiene siempre todos los permisos con `enable = 1`, aunque falten filas en `permission_role`. Los permisos con `enable = 0` no se le conceden. `PUT /roles/1/permissions` responde `422`; `DELETE /roles/1` responde `422`. El rol se puede renombrar y editar su descripción, pero no perder permisos habilitados ni borrarse.
- **D-9 · Asignación inicial:** `Administrador` recibe todos los permisos habilitados (8 con la configuración por defecto); `Operario` recibe solo `system.users.visible`. Los roles nuevos no reciben permisos. Las asignaciones son idempotentes y se localizan por id de rol, no por nombre. Si en una instalación futura el catálogo deshabilita una etiqueta, la sincronización la retira de todos los roles y no se vuelve a asignar.
- **D-10 · Semilla y migración:** las migraciones insertan el catálogo base y las asignaciones con `insertOrIgnore` (con guardas de existencia); los seeders vuelven a asegurarlo de forma idempotente. `composer run setup` solo ejecuta migraciones, así que la migración no puede dejar la navegación vacía.
- **D-11 · Aplicación en UI y API:** la interfaz oculta o deshabilita lo que no corresponde, pero la API es la fuente de verdad. Un usuario autenticado sin permiso recibe `403` aunque fuerce la petición.
- **D-12 · Mensajes de `403`:** uno por acción: «No tienes permiso para ver esta sección.», «…crear registros en esta sección.», «…editar registros en esta sección.» y «…borrar registros en esta sección.».
- **D-13 · Matriz de endpoints:** cada ruta de usuarios y roles exige su clave completa de permiso (`system.users.visible`, `system.roles.update`, etc.; ver «Contrato de API»). El middleware recibe la clave completa. Las rutas de catálogo (`/modules`) y la matriz (`/roles/{id}/permissions`) se protegen con autenticación y, la matriz, con `system.roles.update`.
- **D-14 · Sin permiso `Visible`:** no se redirige. La pantalla muestra un panel «No tienes acceso a esta sección» con enlace al inicio; la API responde `403`. La barra lateral oculta el módulo.
- **D-15 · Navegación dinámica:** Dashboard queda fijo como enlace independiente. Los módulos raíz se pintan como grupos si tienen hijos y como enlaces si tienen `relative_href`. Los hijos se ordenan por `order_id` y luego por `id`. No se admiten más de dos niveles.
- **D-16 · Detalle de rol:** el botón «Ver» (ojo) sustituye al lápiz de la fila. Abre un diálogo de solo lectura con nombre, descripción, usuarios, alta y actualización. Si el rol tiene `system.roles.update`, el diálogo ofrece «Editar» y reutiliza el formulario actual. «Permisos» (candado) solo aparece con `system.roles.update`. «Borrar» (papelera) solo con `system.roles.delete`.
- **D-17 · Tooltip de borrado:** si el rol no se puede borrar, el botón usa `aria-disabled="true"` (no `disabled`) para seguir siendo enfocable, no ejecuta la acción y muestra «Hay X usuarios con este rol» en hover y en foco. El texto también está en `aria-describedby`. La API mantiene el `422` de 006.
- **D-18 · Modal de permisos:** tabla con una fila por módulo accionable (`relative_href` no nulo) y una columna por cabecera. Cada celda corresponde a la clave `<ruta del módulo>.<key de la cabecera>` (`system.users.visible`). Guardado explícito con `PUT`; no se guarda checkbox a checkbox. Para el rol Administrador, la matriz muestra marcadas las etiquetas habilitadas y vacías las de `enable = 0`, toda deshabilitada y con la nota «El rol Administrador siempre tiene todos los permisos habilitados.».
- **D-19 · Sesión:** `/api/v1/me` y el login añaden `permissions: string[]`. Si la cuenta no tiene rol, el array está vacío. Si el usuario cambia su propio rol, o los permisos de su propio rol, el frontend vuelve a pedir `/me` para refrescar rol y permisos.
- **D-20 · Escalada:** solo un Administrador puede asignar `role_id = 1`, retirar el rol 1 de una cuenta o borrar una cuenta con rol 1. El resto recibe `403`; los selectores de rol excluyen el rol Administrador para quien no lo es.
- **D-21 · Catálogo de roles para selectores:** `GET /api/v1/roles/options` devuelve solo `id` y `name`, excluye el rol 1 salvo para un Administrador y exige `system.users.visible`. Así el alta y el detalle de usuarios no dependen de `system.roles.visible`.
- **D-22 · Sin dependencias nuevas:** no se añaden librerías de tablas, formularios, tooltips, iconos ni permisos. Se reutilizan `Icon`, `ConfirmDialog`, `Toast`, los estilos de formulario y los tokens existentes.
- **D-23 · Iconos:** `eye`, `lock` y `trash` ya existen en `Icon.tsx`. El icono de un módulo se toma de `modules.icon`; si falta o no está en el mapa, se usa `layers` como respaldo.
- **D-24 · Aplicación diferida:** cambiar permisos no revoca sesiones ni expulsa a nadie. La API aplica el cambio en la siguiente petición; la interfaz de otra sesión lo refleja al recargar o al volver a pedir `/me`.
- **D-25 · Alcance de la gestión:** quien tenga `system.roles.update` puede modificar toda la matriz de cualquier rol no Administrador, incluidos permisos habilitados que él mismo no tiene, pero no las etiquetas con `enable = 0`. Es una capacidad sensible y se documenta en «Seguridad».
- **D-26 · Origen de `enable`:** `config/permissions.php` expone `disabled`, una lista de etiquetas que no aplican. Por defecto está vacía y todos los permisos quedan con `enable = 1`. La sincronización pone `enable = 0` solo a las etiquetas incluidas y vuelve a `1` a las que salgan de la lista.
- **D-27 · Regeneración:** `PermissionCatalog::sync()` recorre los módulos con `relative_href` en orden de `order_id` e `id` y las cabeceras por `id`, compone las etiquetas `<ruta>.<key>`, hace `upsert` en `permissions`, elimina las etiquetas que ya no existen y retira de `permission_role` las asignaciones a permisos con `enable = 0`. Es idempotente, se ejecuta en una transacción y se invoca desde el seeder y `php artisan permissions:sync`; la migración inserta las 8 filas base directamente para no depender de código de aplicación.
- **D-28 · Matriz con deshabilitados:** `GET /roles/{id}/permissions` añade `disabled: string[]` con las etiquetas que tienen `enable = 0`. El frontend pinta esos checkboxes desmarcados y deshabilitados; `PUT` rechaza cualquier etiqueta deshabilitada.

## Contrato de API

Todas las rutas viven bajo `/api/v1`, usan `auth:sanctum` y comparten sesión y CSRF. Las escrituras exigen `/sanctum/csrf-cookie` y `X-XSRF-TOKEN`. CORS ya permite `GET`, `POST`, `PUT`, `PATCH`, `DELETE` y `OPTIONS`; no se añaden métodos.

### `GET /api/v1/me` y login

`GET /me` mantiene `{ "user": {...} }` y añade `permissions` al usuario. `POST /api/v1/login` devuelve la misma forma.

```json
{
  "user": {
    "id": 1,
    "name": "Administrador",
    "email": "admin@my.project",
    "role": {
      "id": 1,
      "name": "Administrador"
    },
    "permissions": [
      "system.users.visible",
      "system.users.create",
      "system.users.update",
      "system.users.delete",
      "system.roles.visible",
      "system.roles.create",
      "system.roles.update",
      "system.roles.delete"
    ]
  }
}
```

- Administrador: siempre las claves con `enable = 1`, aunque falten filas en el pivote.
- Operario: `["system.users.visible"]` si esa etiqueta sigue habilitada; si se deshabilita, `[]`.
- Cuenta sin rol: `[]`.
- El orden es el de `permissions.id`, que coincide con el de los módulos por `order_id` y el de las cabeceras por `id` en la siembra.
- `UserAccountResource` (listado administrativo de usuarios) no incluye `permissions`.

### `GET /api/v1/modules`

Requiere sesión. Devuelve todos los módulos en una lista plana, ordenada por `order_id` y luego por `id`.

```json
{
  "modules": [
    {
      "id": 1,
      "name": "Sistema",
      "description": null,
      "parent_id": null,
      "order_id": 1,
      "relative_href": null,
      "icon": "settings",
      "key": "system",
      "path": "system"
    },
    {
      "id": 2,
      "name": "Usuarios",
      "description": "Panel para manejo de usuarios",
      "parent_id": 1,
      "order_id": 1,
      "relative_href": "/users",
      "icon": "users",
      "key": "users",
      "path": "system.users"
    },
    {
      "id": 3,
      "name": "Roles",
      "description": "Gestión de roles y permisos",
      "parent_id": 1,
      "order_id": 2,
      "relative_href": "/roles",
      "icon": "lock",
      "key": "roles",
      "path": "system.roles"
    }
  ]
}
```

- `key` es la clave propia del módulo guardada en la tabla (`system`, `users`, `roles`).
- `path` es derivada: concatena con puntos las claves de los ancestros y la propia (`system.users`). Es la base de la clave de permiso y se calcula en el servidor para que el frontend no reconstruya la jerarquía.
- El módulo contenedor `Sistema` tiene `path = system` y no genera permisos porque no tiene `relative_href`.
- No se filtra por permisos: la metadata de módulos no es sensible y el modal de permisos necesita el catálogo completo. El frontend filtra la navegación con `permissions`.
- Sin paginación.

### `GET /api/v1/roles/options`

Requiere `system.users.visible`. Devuelve los roles asignables por el usuario autenticado.

```json
{
  "roles": [
    { "id": 2, "name": "Operario" }
  ]
}
```

- Un Administrador recibe todos los roles, incluido el 1.
- Un usuario que no es Administrador no recibe el rol 1.
- Un `403` aplica si falta `system.users.visible`.

### `GET /api/v1/roles/{id}/permissions`

Requiere `system.roles.update`. Devuelve la matriz completa y los permisos actuales del rol.

```json
{
  "role": {
    "id": 2,
    "name": "Operario"
  },
  "modules": [
    {
      "id": 1,
      "name": "Sistema",
      "description": null,
      "parent_id": null,
      "order_id": 1,
      "relative_href": null,
      "icon": "settings",
      "key": "system",
      "path": "system"
    },
    {
      "id": 2,
      "name": "Usuarios",
      "description": "Panel para manejo de usuarios",
      "parent_id": 1,
      "order_id": 1,
      "relative_href": "/users",
      "icon": "users",
      "key": "users",
      "path": "system.users"
    }
  ],
  "headers": [
    {
      "id": 1,
      "name": "Visible",
      "description": "Puede acceder a la sección y verla en el panel lateral.",
      "key": "visible"
    },
    {
      "id": 2,
      "name": "Crear",
      "description": "Puede crear nuevos registros en la sección.",
      "key": "create"
    }
  ],
  "permissions": ["system.users.visible"],
  "disabled": []
}
```

- `modules` incluye todos los módulos; el frontend usa los que tienen `relative_href` como filas y construye cada celda con `module.path` y `header.key`.
- `headers` va ordenado por `id`; su `key` sale de la columna `permission_headers.key`.
- `permissions` son las claves efectivas del rol. Para el rol 1 son todas las habilitadas.
- `disabled` contiene las etiquetas con `enable = 0`; esas celdas se muestran desmarcadas y deshabilitadas. Si la configuración deshabilita `system.users.create`, aparece en este array.
- Los ejemplos de `modules` y `headers` están abreviados; el contrato devuelve el catálogo completo.
- `404` con «Rol no encontrado.» si el id no existe.
- `403` sin `system.roles.update`.

### `PUT /api/v1/roles/{id}/permissions`

Requiere `system.roles.update`. Reemplaza la matriz del rol.

```json
{
  "permissions": ["system.users.visible", "system.users.create"]
}
```

- `permissions` es obligatorio y debe ser un array de strings.
- Cada string debe coincidir con una etiqueta del catálogo: `<ruta del módulo>.<key de la cabecera>` (`system.users.visible`, `system.roles.delete`, etc.), con un módulo accionable existente y una cabecera existente.
- Solo se aceptan etiquetas con `enable = 1`.
- Se eliminan duplicados; el orden no importa.
- La operación es transaccional y bloquea la fila del rol.
- Rol 1: `422` con `errors.role.0` = «El rol Administrador siempre tiene todos los permisos habilitados.».
- Permiso desconocido o mal formado: `422` con `errors.permissions.<índice>.0` = «El permiso indicado no existe.».
- Permiso deshabilitado: `422` con `errors.permissions.<índice>.0` = «El permiso indicado no está disponible.».
- Respuesta correcta: el mismo cuerpo que `GET /roles/{id}/permissions`, con la matriz ya sincronizada.
- `404` si el rol no existe; `403` sin `system.roles.update`; `401` sin sesión.

### Matriz de aplicación

| Endpoint | Permiso |
| --- | --- |
| `GET /api/v1/users` | `system.users.visible` |
| `POST /api/v1/users` | `system.users.create` |
| `PATCH /api/v1/users/{id}` | `system.users.update` |
| `DELETE /api/v1/users` | `system.users.delete` |
| `GET /api/v1/roles` | `system.roles.visible` |
| `GET /api/v1/roles/options` | `system.users.visible` |
| `POST /api/v1/roles` | `system.roles.create` |
| `GET /api/v1/roles/{id}` | `system.roles.visible` |
| `PUT /api/v1/roles/{id}` | `system.roles.update` |
| `DELETE /api/v1/roles/{id}` | `system.roles.delete` |
| `GET /api/v1/roles/{id}/permissions` | `system.roles.update` |
| `PUT /api/v1/roles/{id}/permissions` | `system.roles.update` |
| `GET /api/v1/modules` | Solo sesión |
| `POST /api/v1/login`, `GET /api/v1/me`, `POST /api/v1/logout` | Sin cambio |

Forma del `403`:

```json
{
  "message": "No tienes permiso para editar registros en esta sección."
}
```

### Restricciones del rol Administrador

- `POST /api/v1/users` con `role_id = 1` y actor no Administrador → `403` con «Solo un administrador puede asignar el rol Administrador.».
- `PATCH /api/v1/users/{id}` que asigne `role_id = 1` o cambie el rol de una cuenta que ya tiene el rol 1, con actor no Administrador → `403` con «Solo un administrador puede cambiar el rol de un administrador.».
- `DELETE /api/v1/users` que incluya una cuenta con rol 1 y actor no Administrador → `403` con «Solo un administrador puede borrar a un administrador.».
- Un Administrador puede realizar las tres operaciones.
- El resto de campos de una cuenta Administrador (nombre, correo, contraseña) se puede editar con `system.users.update`, sin cambiar su rol.
- `DELETE /api/v1/roles/1` → `422` con `errors.role.0` = «El rol Administrador no se puede borrar.».
- `PUT /api/v1/roles/1/permissions` → `422` con `errors.role.0` = «El rol Administrador siempre tiene todos los permisos habilitados.».
- El rol 1 se puede renombrar y cambiar de descripción con `system.roles.update`; su id y sus permisos no cambian.
- En la matriz del rol 1, las celdas habilitadas salen marcadas y deshabilitadas; las etiquetas con `enable = 0` salen desmarcadas y deshabilitadas.

### Matriz de errores

| Caso | Respuesta |
| --- | --- |
| Sin sesión | `401` |
| Sin la clave de permiso requerida | `403` con el mensaje de la acción |
| Rol inexistente en `GET/PUT/DELETE` | `404` con «Rol no encontrado.» |
| Permiso mal formado o desconocido en `PUT` | `422` con `errors.permissions.<índice>` |
| Permiso con `enable = 0` en `PUT` | `422` con `errors.permissions.<índice>` = «El permiso indicado no está disponible.» |
| Matriz del rol Administrador | `422` con `errors.role` |
| Borrado del rol Administrador | `422` con `errors.role` |
| Rol con usuarios activos al borrar | `422` con `errors.role` (006) |
| Escalada a Administrador sin serlo | `403` con el mensaje correspondiente |
| CSRF caducado | `419`; el frontend renueva y reintenta una vez |

## Modelo de datos

### Migración `create_modules_table`

```text
modules
├── id             bigint unsigned, PK
├── name           string(100), not null
├── description    string(255), nullable
├── parent_id      bigint unsigned, nullable, FK modules.id nullOnDelete
├── order_id       unsigned integer, default 0
├── relative_href  string(100), nullable, unique
├── icon           string(100), nullable
├── key            string(100), not null
├── created_at     timestamp, nullable
└── updated_at     timestamp, nullable
```

- Índice `(parent_id, order_id)` para ordenar hijos.
- Índice único `(parent_id, key)`; la ruta completa (`system.users`) se valida en tests y seeders. `key` nunca es nula ni se edita desde el panel.
- `relative_href` único cuando no es nulo; varios `NULL` están permitidos.
- La migración inserta los tres módulos iniciales con ids 1, 2 y 3 y sus claves.
- No hay soft deletes.

### Migración `create_permission_headers_table`

```text
permission_headers
├── id             bigint unsigned, PK
├── name           string(100), unique, not null
├── description    string(255), nullable
├── key            string(100), unique, not null
├── created_at     timestamp, nullable
└── updated_at     timestamp, nullable
```

- Inserta con ids fijos: 1 `Visible` (`visible`), 2 `Crear` (`create`), 3 `Editar` (`update`), 4 `Borrar` (`delete`).
- `key` es única y estable; el `name` y la `description` pueden cambiar sin alterar los permisos.
- Descripciones iniciales:
  - Visible: «Puede acceder a la sección y verla en el panel lateral.»
  - Crear: «Puede crear nuevos registros en la sección.»
  - Editar: «Puede editar registros existentes; sin este permiso solo puede ver detalles.»
  - Borrar: «Puede eliminar registros de la sección.»

### Migración `create_permissions_table`

```text
permissions
├── id            bigint unsigned, PK
├── label         string(150), unique, not null
├── enable        boolean, default true
├── created_at    timestamp, nullable
├── updated_at    timestamp, nullable
```

- Inserta las 8 etiquetas de los módulos accionables (`Usuarios` y `Roles`) con las 4 cabeceras, con `enable = 1`.
- `Sistema` no genera permisos porque no tiene `relative_href`.
- No hay claves foráneas a `modules` ni a `permission_headers`: la etiqueta es la identidad y el catálogo se reconstruye con `PermissionCatalog::sync()`.
- El `id` se conserva estable mientras la etiqueta exista; un `upsert` por `label` no renumera.

### Migración `create_permission_role_table`

```text
permission_role
├── id             bigint unsigned, PK
├── role_id        bigint unsigned, FK roles.id cascadeOnDelete
├── permission_id  bigint unsigned, FK permissions.id cascadeOnDelete
└── unique (role_id, permission_id)
```

- Inserta los 8 permisos habilitados para el rol 1 y `system.users.visible` para el rol 2, solo si ambos roles existen y el permiso está habilitado.
- Sin timestamps.

### Modelos

`App\Models\Module`:

- `HasFactory`.
- `fillable`: `name`, `description`, `parent_id`, `order_id`, `relative_href`, `icon`, `key`.
- `parent(): BelongsTo<Module, $this>` y `children(): HasMany<Module, $this>`.
- `path(): string` recorre `parent` y concatena las claves con puntos (`system.users`); el atributo `key` es la clave propia del segmento.
- Constantes `SYSTEM_ID = 1`, `USERS_ID = 2`, `ROLES_ID = 3`, y claves iniciales `SYSTEM_KEY = 'system'`, `USERS_KEY = 'users'`, `ROLES_KEY = 'roles'`.

`App\Models\PermissionHeader`:

- `HasFactory`.
- `fillable`: `name`, `description`, `key`.
- Constantes `VISIBLE_ID = 1`, `CREATE_ID = 2`, `UPDATE_ID = 3`, `DELETE_ID = 4`.
- La acción se lee de `key`; no se deriva del id.

`App\Models\Permission`:

- `HasFactory`.
- `fillable`: `label`, `enable`.
- Cast `enable` a booleano.
- `roles(): BelongsToMany<Role, $this>`.
- `label` es la clave completa (`system.users.visible`); no hay relaciones `module()` ni `header()`.

`App\Models\Role`:

- Añade `permissions(): BelongsToMany<Permission, $this>` con la tabla `permission_role`.

`App\Models\User`:

- `effectivePermissions(): array<int, string>` delega en `UserPermissions`.
- `hasPermission(string $permission): bool` usa el mismo servicio.

No se crea la enumeración `PermissionAction`: la acción (`visible`, `create`, `update`, `delete`) vive en `permission_headers.key` y se valida contra el catálogo. Los ids 1 a 4 se conservan solo para que las migraciones y seeders sean deterministas.

### Servicio de permisos

`App\Services\UserPermissions`:

- `keysFor(User $user): array<int, string>`.
- Si `role_id === Role::ADMINISTRATOR_ID`, devuelve todas las etiquetas con `enable = 1` (`Permission::query()->where('enable', true)->orderBy('id')`), aunque el pivote esté vacío.
- Si no, devuelve las etiquetas de `$user->role?->permissions()` filtradas por `enable = 1` y ordenadas por `id`, o `[]`.
- `allows(User $user, string $permission): bool` comprueba la pertenencia.
- Cachea el resultado por usuario dentro de la misma petición.
- `/me`, el login y el middleware usan el mismo servicio para que la UI y la API coincidan.

`App\Services\PermissionCatalog`:

- `sync(): PermissionSyncResult` regenera el catálogo a partir de `modules` y `permission_headers`.
- Compone las etiquetas de los módulos con `relative_href` en orden de `order_id` e `id`, y las cabeceras por `id`.
- Hace `upsert` por `label`; `enable` sale de `config('permissions.disabled', [])`.
- Elimina las etiquetas que ya no corresponden a ningún módulo accionable o cabecera.
- Elimina de `permission_role` las asignaciones a permisos con `enable = 0`.
- Devuelve o registra un resumen: creados, actualizados, eliminados y asignaciones retiradas.
- Es idempotente y se puede ejecutar varias veces.
- Se expone con `php artisan permissions:sync`.
- La migración de datos y `PermissionSeeder` lo reutilizan después de sembrar módulos y cabeceras.

### Seeders y factories

- `ModuleSeeder`: `insertOrIgnore` con ids 1, 2 y 3 y las claves `system`, `users` y `roles`. No pisa nombres, descripciones ni claves editadas.
- `PermissionHeaderSeeder`: `insertOrIgnore` con ids 1 a 4 y las claves `visible`, `create`, `update` y `delete`. No pisa nombres, descripciones ni claves editadas.
- `PermissionSeeder`: llama a `PermissionCatalog::sync()`; así una instalación con módulos nuevos recupera sus permisos al sembrar y respeta `config/permissions.php`.
- `RolePermissionSeeder`: usa `syncWithoutDetaching` o `insertOrIgnore` para dar todos los permisos habilitados al rol 1 y `system.users.visible` al rol 2, si existen y están habilitados.
- `DatabaseSeeder`: `RoleSeeder` → `ModuleSeeder` → `PermissionHeaderSeeder` → `PermissionSeeder` → `RolePermissionSeeder` → `AdminUserSeeder` → `DemoUsersSeeder`.
- `ModuleFactory` y `PermissionFactory` para tests; las cabeceras son fijas y usan los ids sembrados.
- `UserFactory` conserva `role_id = null` por defecto y ofrece estados `withRole(Role)` y `administrator()`.
- Los seeders son idempotentes: ejecutarlos dos veces no duplica, no borra permisos añadidos manualmente y no revierte renombrados. La sincronización sí elimina etiquetas obsoletas y asignaciones a permisos deshabilitados, porque forman parte del catálogo.

## Requisitos funcionales

- **FR-1 · Catálogo de módulos:** `modules` contiene `Sistema`, `Usuarios` y `Roles` con los valores de D-2, incluidas las claves `system`, `users` y `roles`. La navegación no tiene módulos hardcodeados.
- **FR-2 · Catálogo de cabeceras:** `permission_headers` contiene `Visible`, `Crear`, `Editar` y `Borrar` con ids 1 a 4, claves `visible`, `create`, `update` y `delete`, y sus descripciones.
- **FR-3 · Permisos:** existen 8 filas en `permissions` con `id`, `label` y `enable`, una por módulo accionable y cabecera. Cada `label` es la clave completa (`system.users.visible`, `system.roles.delete`, etc.) y es única.
- **FR-4 · Asignación inicial:** el rol Administrador tiene todos los permisos habilitados (8 por defecto); Operario solo `system.users.visible`; los roles nuevos no tienen ninguno.
- **FR-5 · Administrador fijo:** el rol 1 siempre tiene todos los permisos con `enable = 1`, aunque se altere el pivote; su matriz es de solo lectura y no se puede borrar.
- **FR-6 · Permisos de sesión:** `/me` y el login devuelven `permissions`; el contexto de sesión los expone a toda la interfaz.
- **FR-7 · Aplicación en API:** cada endpoint de usuarios y roles exige su clave completa de la matriz (`system.users.visible`, `system.roles.create`, etc.); sin ella responde `403` con el mensaje de la acción.
- **FR-8 · Aplicación en UI:** la barra lateral, la cabecera, los botones de fila, la selección, el detalle y los formularios respetan los permisos.
- **FR-9 · Barra lateral dinámica:** Dashboard se mantiene; los grupos y enlaces se generan desde `modules`, ordenados por `order_id`; solo aparecen los módulos con `Visible`; un grupo sin hijos visibles se oculta.
- **FR-10 · Estado activo:** el enlace de la ruta actual lleva `aria-current="page"`; el grupo que la contiene se abre automáticamente; el usuario puede plegarlo y desplegarlo.
- **FR-11 · Error de navegación:** si `GET /modules` falla, la barra lateral muestra «No se pudo cargar la navegación.» y un botón «Reintentar»; Dashboard sigue disponible; no se cae a una lista hardcodeada.
- **FR-12 · Iconos:** cada enlace usa `modules.icon`; si falta o no existe en `IconName`, se usa `layers`.
- **FR-13 · Acceso directo sin Visible:** `/users` y `/roles` muestran un panel «No tienes acceso a esta sección» con enlace a `/`, sin redirección y sin hacer la petición principal.
- **FR-14 · `403` en pantalla:** si una petición devuelve `403`, la pantalla muestra el mismo panel de acceso denegado en lugar de un error genérico.
- **FR-15 · Acciones de roles:** la fila muestra «Ver» con `system.roles.visible`, «Permisos» con `system.roles.update` y «Borrar» con `system.roles.delete`. «Nuevo rol» solo con `system.roles.create`.
- **FR-16 · Detalle de rol:** «Ver» abre un diálogo de solo lectura con nombre, descripción, `users_count`, alta y actualización. Si el rol tiene `system.roles.update`, incluye «Editar», que abre el formulario existente con los valores actuales. Al guardar se actualiza el detalle y la fila.
- **FR-17 · Matriz de permisos:** «Permisos» abre un diálogo con una fila por módulo accionable y una columna por cabecera. Cada celda es un checkbox con etiqueta accesible «<Cabecera> en <Módulo>» y descripción de la cabecera. Las etiquetas de `disabled` se muestran desmarcadas y deshabilitadas, con la ayuda «No aplica».
- **FR-18 · Guardado de la matriz:** el diálogo carga con `GET /roles/{id}/permissions`, muestra carga/error/reintento y guarda con `PUT` al pulsar «Guardar». Mientras guarda, los controles se deshabilitan. Al confirmar, anuncia «Permisos actualizados.» y cierra. Los checkboxes deshabilitados no se envían.
- **FR-19 · Matriz del Administrador:** para el rol 1, los checkboxes habilitados aparecen marcados y deshabilitados, los deshabilitados aparecen desmarcados y deshabilitados, y se muestra la nota «El rol Administrador siempre tiene todos los permisos habilitados.». No hay botón de guardar.
- **FR-20 · Errores de la matriz:** un `422` se muestra en el diálogo con el mensaje del contrato y sin cerrar; un `403` muestra el panel o el mensaje de permiso; un `404` cierra y avisa «Ese rol ya no existe.».
- **FR-21 · Tooltip de borrado:** si el rol tiene usuarios, el botón de borrar no ejecuta la acción y muestra «Hay X usuarios con este rol» en hover y foco, con el texto en `aria-describedby`. Si el rol es el 1, muestra «El rol Administrador no se puede borrar.».
- **FR-22 · Borrado de rol:** sin usuarios, abre la confirmación existente y llama a `DELETE`. Con usuarios, la API sigue devolviendo `422`. El rol 1 devuelve `422` siempre.
- **FR-23 · Alta y edición de roles:** se mantienen el formulario, las validaciones y los mensajes de 006. Un rol nuevo empieza sin permisos.
- **FR-24 · Pantalla de usuarios:** «Nuevo usuario» solo con `system.users.create`; la edición en línea, el cambio de rol y el cambio de contraseña solo con `system.users.update`; la selección y el borrado solo con `system.users.delete`.
- **FR-25 · Detalle de usuario sin Editar:** se abre en modo solo lectura, sin edición en línea, sin selector de rol editable y sin botón de contraseña. Se mantiene la información y el estado.
- **FR-26 · Selector de rol:** se carga con `GET /roles/options` cuando el usuario puede crear o editar. Para un actor no Administrador, el rol Administrador no aparece. Si el catálogo falla, la tabla sigue funcionando y el selector permite reintentar.
- **FR-27 · Escalada:** las reglas de D-20 se aplican en la API y en la UI. Un actor no Administrador no ve el rol 1 en los selectores y no puede asignarlo, retirarlo ni borrar una cuenta con ese rol. En el detalle de una cuenta Administrador, el rol se muestra en solo lectura con una ayuda que explica la restricción, aunque el actor tenga `system.users.update`.
- **FR-28 · Cambio del propio rol:** si el usuario cambia su propio rol, el frontend vuelve a pedir `/me` y actualiza rol y permisos. Si deja de tener `Visible`, la pantalla muestra el panel de acceso denegado.
- **FR-29 · Cambio de permisos propios:** si el usuario guarda permisos de su propio rol, el frontend vuelve a pedir `/me`; la navegación y los botones se recalculan.
- **FR-30 · Sesiones ajenas:** un cambio de permisos no revoca sesiones. Otra sesión sigue viendo la UI anterior hasta recargar, pero la API ya aplica el cambio.
- **FR-31 · Catálogo en el modal:** `GET /roles/{id}/permissions` devuelve módulos, cabeceras, permisos efectivos y `disabled`; el modal no depende de la carga de la barra lateral.
- **FR-32 · Tests existentes:** los tests de 004 y 006 se actualizan para actuar como Administrador (o con un rol que tenga el permiso necesario); no se deja ningún test usando una cuenta sin rol para endpoints protegidos.
- **FR-33 · Sin datos simulados:** los tipos y llamadas viven en `frontend/lib/`; no se reutilizan datos de `frontend/data/`.
- **FR-34 · Sin cambios en `/demo` ni `/old`:** quedan fuera del shell autenticado y no usan permisos.
- **FR-35 · Idempotencia:** ejecutar los seeders dos veces no duplica ni revierte cambios manuales de nombres, descripciones o claves.
- **FR-36 · Instalación limpia:** tras `composer run setup`, la navegación y los permisos base existen; no hace falta ejecutar seeders para que el panel sea usable.
- **FR-37 · Configuración de `enable`:** `config/permissions.php` define `disabled` con una lista de etiquetas; por defecto está vacía. La sincronización aplica `enable = 1` a todo lo que no esté en la lista.
- **FR-38 · Regeneración:** `PermissionCatalog::sync()` y `php artisan permissions:sync` reconstruyen `permissions` desde módulos y cabeceras, eliminan etiquetas obsoletas y son idempotentes.
- **FR-39 · Permisos deshabilitados:** un permiso con `enable = 0` no se muestra marcado, no se puede enviar en `PUT` y no se concede a ningún rol, incluido Administrador. La sincronización retira sus asignaciones existentes.
- **FR-40 · Resumen de sincronización:** el comando informa de cuántos permisos se crearon, actualizaron y eliminaron, y cuántas asignaciones se retiraron.

## Requisitos de accesibilidad

- **ACC-1:** la barra lateral conserva `nav`, listas y enlaces; los grupos son `button` con `aria-expanded` y `aria-controls`; los enlaces activos llevan `aria-current="page"`.
- **ACC-2:** el foco visible se mantiene en grupos, enlaces y botones, con contraste suficiente en claro y oscuro.
- **ACC-3:** el modal de permisos usa `<dialog>` con `aria-labelledby`, cierre con Escape y retorno del foco al botón que lo abrió.
- **ACC-4:** la matriz es una tabla real con `<caption>` (visualmente oculta), `<th scope="col">` para cabeceras y `<th scope="row">` para módulos.
- **ACC-5:** cada checkbox tiene nombre accesible que combina cabecera y módulo; la descripción de la cabecera se asocia con `aria-describedby` o texto visible.
- **ACC-6:** la matriz del Administrador deshabilitada explica el motivo en una nota asociada y no depende solo del color. Las celdas con `enable = 0` tienen una ayuda visible o asociada («No aplica») y no se comunican solo por color.
- **ACC-7:** el tooltip del borrado aparece en hover y en foco, no solo con ratón; el botón usa `aria-disabled`, sigue siendo enfocable y tiene el texto en `aria-describedby`.
- **ACC-8:** el panel de acceso denegado es una sección con `aria-labelledby`, no un `alert` que interrumpa; incluye un enlace de vuelta al inicio.
- **ACC-9:** los resultados de guardar permisos, crear, editar y borrar se anuncian en una región `aria-live="polite"` sin duplicar mensajes.
- **ACC-10:** los diálogos limitan su altura al viewport, hacen scroll interno y no atrapan el foco fuera de sitio.
- **ACC-11:** los checkboxes y botones tienen áreas de clic de al menos 44 × 44 px en la medida de lo posible; los controles de fila no se solapan.
- **ACC-12:** se respeta `prefers-reduced-motion` en chevrons, tooltips y transiciones.
- **ACC-13:** contraste mínimo 4.5:1 para texto y 3:1 para foco e indicadores; los estados no se comunican solo por color.
- **ACC-14:** el detalle de rol y el de usuario mantienen jerarquía de encabezados y `<dl>` para los pares clave/valor.

## Requisitos visuales y responsive

- **VIS-1:** toda la UI usa los tokens de `frontend/app/globals.css` y la paleta de `/demo`; no se escriben hex en componentes.
- **VIS-2:** la barra lateral conserva el tratamiento actual de grupos, subenlaces, hover y activo; los grupos nuevos reutilizan `app-nav-toggle`, `app-nav-sub` y `app-nav-sublink`.
- **VIS-3:** el ojo, el candado y la papelera usan `icon-button` con tamaño coherente y 44 × 44 px; el borrado deshabilitado se ve atenuado sin perder legibilidad.
- **VIS-4:** el tooltip usa `--surface`, `--line`, `--ink` y `--shadow`; aparece pegado al botón, no tapa la fila y no provoca scroll horizontal.
- **VIS-5:** el detalle de rol reutiliza `user-dialog`, `user-detail-grid` y el estilo de insignias; la descripción larga hace salto de línea.
- **VIS-6:** la matriz de permisos usa una tabla con cabecera fija y filas alternas; en escritorio cabe sin scroll horizontal a 1024 px.
- **VIS-7:** a 760 px la matriz se convierte en tarjetas por módulo con los cuatro checkboxes en una cuadrícula; se conserva la relación cabecera/módulo en las etiquetas.
- **VIS-8:** a 390 px los checkboxes se apilan o envuelven sin desbordar; los botones del diálogo ocupan el ancho disponible y el contenido hace scroll interno.
- **VIS-9:** el panel de acceso denegado usa una tarjeta centrada, texto legible y un botón de vuelta al inicio; funciona en claro y oscuro.
- **VIS-10:** los botones de la fila de roles no se amontonan a 1024 ni 760 px; si hace falta, la celda de acciones usa `flex-wrap`.
- **VIS-11:** tema claro y oscuro con la misma jerarquía y contraste.
- **VIS-12:** no se usan colores de serie ni semánticos para los permisos; el estado marcado usa `--brand`/`--brand-active` y el deshabilitado `--ink-muted`.
- **VIS-13:** las celdas con `enable = 0` se ven atenuadas, con el checkbox desmarcado y la ayuda «No aplica»; no se confunden con la matriz bloqueada del Administrador.

## Criterios de aceptación

1. Existen las tablas `modules`, `permission_headers`, `permissions` y `permission_role` con las columnas, claves e índices descritos.
2. Tras migrar, `modules` tiene `Sistema`, `Usuarios` y `Roles` con los `order_id`, `relative_href`, `icon` y `key` de D-2.
3. Tras migrar y sembrar, `permission_headers` tiene las cuatro cabeceras con ids 1 a 4, sus claves y `permissions` tiene 8 filas con `id`, `label` y `enable = 1`.
4. El rol Administrador tiene todos los permisos habilitados (8 por defecto) y Operario solo `system.users.visible`; un rol nuevo no tiene ninguno.
5. `GET /api/v1/me` y el login devuelven `permissions` con claves completas y solo habilitadas; con la configuración por defecto, Administrador recibe 8, Operario 1 y una cuenta sin rol `[]`.
6. `GET /api/v1/modules` devuelve los tres módulos ordenados, con `key` propia y `path` completa (`system.users`).
7. La barra lateral de un Administrador muestra Dashboard y Sistema con Usuarios y Roles; la de Operario muestra Dashboard y Sistema con Usuarios, sin Roles.
8. Un usuario sin `Visible` que entra a `/users` o `/roles` ve el panel de acceso denegado y la API responde `403`.
9. Un Operario puede `GET /users` y recibe `403` en `POST`, `PATCH` y `DELETE` de usuarios.
10. Un Operario recibe `403` en `GET /roles`, `POST /roles`, `PUT /roles/{id}` y `DELETE /roles/{id}`.
11. Un Administrador puede crear, editar y borrar roles y usuarios.
12. La tabla de roles muestra «Ver», «Permisos» y «Borrar» según los permisos, y «Nuevo rol» solo con `system.roles.create`.
13. «Ver» abre un detalle de solo lectura; con `system.roles.update` aparece «Editar» y el formulario precargado.
14. «Permisos» abre la matriz con módulos y cabeceras; cada celda usa la clave completa (`system.users.visible`); las etiquetas de `disabled` salen desmarcadas y deshabilitadas; guardar con `PUT` persiste y anuncia «Permisos actualizados.».
15. La matriz del rol Administrador muestra marcadas y deshabilitadas las celdas habilitadas, y desmarcadas y deshabilitadas las de `enable = 0`; no tiene guardar y `PUT` sobre el rol 1 devuelve `422`.
16. `DELETE /api/v1/roles/1` devuelve `422` con el mensaje de contrato.
17. El botón de borrar de un rol con usuarios no ejecuta la acción y muestra «Hay X usuarios con este rol» en hover y foco.
18. La API mantiene el `422` al borrar un rol con usuarios activos.
19. En usuarios, «Nuevo usuario» aparece solo con `system.users.create`; la selección y el borrado solo con `system.users.delete`.
20. Sin `system.users.update`, el detalle de usuario es de solo lectura y no permite editar ni cambiar el rol.
21. `GET /api/v1/roles/options` excluye el rol Administrador para un actor no Administrador.
22. Un actor no Administrador no puede asignar el rol 1, retirarlo ni borrar una cuenta con rol 1; la API responde `403`.
23. Cambiar el propio rol o los permisos del propio rol refresca `/me` y la interfaz sin recargar.
24. Los tests de 004 y 006 actualizados pasan; los nuevos tests cubren catálogo, matriz, middleware, escalada, seeders, `enable` y sincronización.
25. `php artisan route:list --path=api` muestra las rutas nuevas con `auth:sanctum` y los permisos correspondientes.
26. `vendor/bin/pint --dirty --format agent`, `composer run types:check`, `composer run test`, `npm run lint`, `npm run typecheck` y `npm run build` pasan.
27. La interfaz se comprueba a 1440, 1024, 760 y 390 px, en claro y oscuro, con teclado y lector de pantalla.
28. No se añaden dependencias, no se hardcodean colores y no se tocan `frontend/samples/`, `spec_template/` ni `/demo`.
29. Los seeders son idempotentes y no revierten renombrados ni cambios manuales de claves; la sincronización es idempotente y elimina etiquetas obsoletas.
30. `composer run setup` deja una instalación con catálogo y permisos base sin ejecutar `db:seed`.
31. `config/permissions.php` con una etiqueta en `disabled` hace que `permissions:sync` ponga `enable = 0`, retire esa asignación de todos los roles y la excluya de `/me` y de la matriz.
32. Un `PUT` con una etiqueta deshabilitada devuelve `422` con «El permiso indicado no está disponible.».
33. El Administrador no recibe permisos con `enable = 0`.

## Trazabilidad con `prompt.md`

| Solicitud de `prompt.md` | Cobertura |
| --- | --- |
| Permisos vinculados a roles, muchos a muchos | D-4, D-5; tablas `permissions` y `permission_role`. |
| `permissions` y `permission_headers` | D-3, D-4; «Modelo de datos». |
| `permission_headers` con nombre, descripción y `key` | D-3; migración `create_permission_headers_table`; claves `visible`, `create`, `update` y `delete`. |
| Semilla Visible, Crear, Editar, Borrar | D-3, D-7; `PermissionHeaderSeeder`; FR-2. |
| Columna `key` en `modules` | D-1, D-2; migración `create_modules_table`; claves `system`, `users` y `roles`. |
| Claves concatenadas con punto | D-6; `Module::path()` y composición de `permissions.label`; ejemplo `system.users.visible`. |
| `permissions` con `id`, `label` y `enable` | D-4; migración `create_permissions_table`; FR-3. |
| `permission_role` con `id` | D-5; migración `create_permission_role_table`. |
| `enable` y configuración de deshabilitados | D-26; `config/permissions.php`; FR-37, FR-39. |
| Regeneración del catálogo | D-27; `PermissionCatalog::sync()`; comando `permissions:sync`; FR-38. |
| Administrador con todos los permisos habilitados | D-8, D-9; FR-4, FR-5; criterio 4. |
| Operario solo Usuarios · Visible | D-9; `RolePermissionSeeder`; criterio 4. |
| Botones «ver», «permisos» y «borrar» en roles | D-16; FR-15, FR-16; criterio 12. |
| Tooltip «hay X usuarios con este rol» | D-17; FR-21; criterio 17. |
| Módulos en base de datos, no hardcodeados | D-1, D-2, D-15; FR-1, FR-9; migración y `ModuleSeeder`. |
| Módulos Sistema, Usuarios y Roles con orden y href | D-2; «Modelo de datos». |
| Modal de permisos con la tabla módulo × permiso | D-18; FR-17 a FR-20; `RolePermissionsDialog`. |
| `parent_id`, `order_id` y `relative_href` | D-1; migración `create_modules_table`. |
| Iconos del panel | D-23; `modules.icon`; FR-12. |
| Preguntas y decisiones previas | «Decisiones cerradas»; `tasks.md` sección 1. |

## Seguridad

- **SEC-1:** todos los endpoints exigen `auth:sanctum`; sin sesión, `401`.
- **SEC-2:** las escrituras están protegidas por CSRF de Sanctum; el frontend envía `X-XSRF-TOKEN`.
- **SEC-3:** los permisos se validan siempre en servidor; ocultar botones en la UI no es una medida de seguridad.
- **SEC-4:** el middleware falla cerrado: si la clave completa no existe en el catálogo de permisos, la petición se deniega.
- **SEC-5:** el rol Administrador no se puede borrar ni perder permisos habilitados; evita el bloqueo total del panel. Un permiso deshabilitado no se le concede a nadie, tampoco a él.
- **SEC-6:** solo un Administrador puede asignar o retirar el rol Administrador y borrar cuentas con ese rol; se comprueba en el servidor además de ocultar la opción.
- **SEC-7:** un actor con `system.users.update` puede editar nombre, correo o contraseña de una cuenta Administrador, pero no su rol. Se documenta como riesgo aceptado.
- **SEC-8:** `system.roles.update` permite modificar toda la matriz de un rol no Administrador, incluidos permisos habilitados que el actor no tiene, pero no las etiquetas con `enable = 0`. Es una capacidad sensible y queda reservada, por defecto, al rol Administrador.
- **SEC-9:** las etiquetas de permiso se validan contra el catálogo y deben tener `enable = 1`; no se aceptan cadenas arbitrarias ni SQL.
- **SEC-10:** los cambios de permisos no revocan sesiones; la API los aplica en la siguiente petición y la UI al recargar. No hay ventana de privilegios en servidor.
- **SEC-11:** los recursos y el middleware usan `role_id`, no el nombre editable, para identificar al Administrador.
- **SEC-12:** las respuestas `403` no exponen SQL, rutas internas ni clases; usan mensajes propios.
- **SEC-13:** no se registran cuerpos de petición ni datos sensibles en logs; los permisos no contienen secretos.
- **SEC-14:** el catálogo de módulos es metadata no sensible; no incluye usuarios, correos ni permisos de terceros.
- **SEC-15:** no se añade un límite de peticiones específico; el panel es interno y ya usa sesión y CSRF.
- **SEC-16:** un usuario no Administrador con `system.roles.update` podría quitarse a sí mismo `system.roles.visible` o `system.users.visible`; el rol Administrador fijo permite recuperar el sistema. Se documenta como riesgo operativo.
- **SEC-17:** no se permite borrado masivo de permisos ni asignación de permisos a usuarios individuales.
- **SEC-18:** la etiqueta de permiso no se acepta desde el cliente al crear el catálogo; se genera en servidor y el comando de sincronización es la única vía de regeneración.
- **SEC-19:** la sincronización elimina asignaciones a permisos deshabilitados para que `enable = 0` no quede como un permiso residual en roles antiguos.
- **SEC-20:** deshabilitar `system.roles.visible` o `system.roles.update` deja el panel sin gestión de permisos, también para el Administrador. La recuperación exige editar `config/permissions.php` y ejecutar `permissions:sync`; se documenta como riesgo operativo y no se bloquea desde la UI.

## Supuestos

- «Operador» en `prompt.md` se refiere al rol existente `Operario` (id 2); no se renombra en esta feature.
- `Sistema` es un módulo contenedor sin `relative_href` y sin permisos propios; solo `Usuarios` y `Roles` son accionables.
- La matriz solo admite dos niveles de navegación (un grupo raíz con hijos).
- Las cabeceras de permiso son fijas y no se editan desde el panel; sus ids 1 a 4 y sus claves son estables.
- Las claves de módulos (`system`, `users`, `roles`) son estables y no se editan desde el panel; renombrar un módulo no cambia su clave.
- El rol Administrador es el id 1 y no se puede borrar ni modificar su matriz; solo recibe permisos habilitados.
- `permissions` no tiene claves foráneas a módulos ni cabeceras: la etiqueta es la identidad y el catálogo se reconstruye con `PermissionCatalog::sync()`.
- `config/permissions.php` empieza con `disabled => []`; deshabilitar una etiqueta es una decisión de configuración, no de la UI.
- La sincronización se ejecuta al sembrar y con `php artisan permissions:sync`; no hay regeneración automática al guardar la matriz.
- Volver a habilitar una etiqueta no la reasigna a los roles que la perdieron; solo el Administrador la recupera por su atajo virtual. Los roles no Administrador deben marcarla de nuevo desde la matriz.
- La matriz no permite deshabilitar permisos; `enable` se decide solo en configuración.
- Los permisos son globales; no hay multiempresa ni aislamiento por empresa.
- Las cuentas sin rol siguen existiendo (por ejemplo, tras borrar un rol con `nullOnDelete`) y no tienen permisos.
- Los cambios de permisos se aplican a la siguiente petición; no hay websockets ni refresco automático entre sesiones.
- `composer run setup` no ejecuta seeders, por eso las migraciones insertan el catálogo base.
- El frontend sigue siendo un export estático; toda la carga de datos es cliente contra la API.
- No se añaden dependencias ni se modifican `frontend/samples/`, `spec_template/`, `/demo` o `/old`.
