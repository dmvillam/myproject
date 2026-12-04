# 004 · Gestión de usuarios

> **Modificada por 006:** `POST /api/v1/users` pasa a exigir `role_id`; `UserAccountResource` incluye `role`; el alta y el detalle de usuario incorporan selector de rol; la tabla muestra una columna «Rol»; `PATCH /api/v1/users/{id}` acepta `{field:"role_id", value:"<id>"}`. Ver [`../006-roles/spec.md`](../006-roles/spec.md).
>
> **Modificada por 007:** los endpoints de usuarios exigen permisos por módulo (`system.users.visible`, `system.users.create`, `system.users.update` y `system.users.delete`); la pantalla oculta alta, edición y borrado según permisos y el detalle pasa a solo lectura sin `system.users.update`. Los selectores usan `GET /api/v1/roles/options` y solo un Administrador puede asignar o retirar el rol Administrador. Ver [`../007-permisos/spec.md`](../007-permisos/spec.md).
>
> **Modificada por 009:** el alta ya no envía credenciales y envía una invitación a `/password-set`; root puede reenviar la invitación desde el detalle y ningún rol cambia contraseñas manualmente. Ver [`../009-establecimiento-contrasena/spec.md`](../009-establecimiento-contrasena/spec.md).
>
> **Modificada por 010:** cada usuario tiene un estado Activo/Pendiente/Inactivo; los nuevos nacen Pendiente, el listado muestra el estado y el detalle permite inhabilitar/reactivar. Ver [`../010-estados-usuario/spec.md`](../010-estados-usuario/spec.md).
>
> **Estado:** implementada y revisada en tres rondas. Backend, seeder, tests y frontend conectados. La segunda revisión de `prompt.md` añadió soft delete con correo reutilizable, envío de la contraseña generada por correo y aviso visual tras el borrado; la tercera añadió la transición suave de entrada y salida del toast. Verificada con PHPStan, Pint, la suite completa de PHPUnit, lint, typecheck y build. Queda pendiente la comprobación visual manual en navegador (1440, 1024, 760 y 390 px; claro y oscuro; teclado y lector de pantalla).

## Problema

`/users` (feature 002) es una pantalla de demostración: cuatro usuarios simulados en `frontend/data/users.ts`, edición en línea que solo cambia el estado del componente, checkboxes sin acción, borrado deshabilitado, sin alta y sin paginación. No existe ningún endpoint de usuarios: la única llamada al backend es `GET /api/v1/me`.

La operación diaria necesita una pantalla real: consultar muchos usuarios, crear cuentas, corregir datos, cambiar contraseñas y eliminar cuentas, todo persistido y validado en la API.

## Objetivo

Convertir `/users` en la primera pantalla operativa del panel: listado real paginado, alta con contraseña generada, edición de nombre, correo y contraseña, borrado individual y múltiple contra `POST/PATCH/DELETE` de `/api/v1/users`, con 35 usuarios de demostración y tests de todos los errores posibles.

## Alcance

### Incluido

- `GET /api/v1/users` con paginación en servidor (`page`, `per_page`) y total real.
- `POST /api/v1/users` para crear cuentas con `name` y `email`; la contraseña siempre la genera el backend.
- `PATCH /api/v1/users/{user}` para actualizar `name`, `email` y/o `password` de forma parcial.
- `DELETE /api/v1/users` para borrar uno o varios usuarios con `ids` mediante soft delete.
- Contraseña generada por el backend y enviada por correo al nuevo usuario; nunca se devuelve en la respuesta.
- Borrado lógico con `deleted_at`: los usuarios borrados dejan de aparecer, no pueden autenticarse y su correo queda disponible para una cuenta nueva.
- Aviso emergente (toast) accesible al terminar un borrado individual o múltiple.
- Rotación de `remember_token` y revocación de sesiones de base de datos al cambiar una contraseña.
- Bloqueo del borrado de la propia cuenta, tanto en la API como en la interfaz.
- Seeder `DemoUsersSeeder` con 35 usuarios de demostración, idempotente y limitado a `local`/`testing`.
- Frontend real en `/users`: contador junto al subtítulo, botón «Nuevo usuario» arriba a la derecha, tabla paginada de solo lectura, selector de tamaño de página, alta en modal, edición de nombre y correo en el modal de detalle, cambio de contraseña desde el detalle y borrado individual y múltiple con confirmación.
- Estados de carga, vacío, error con reintento y expiración de sesión.
- Tests de backend por cada código y mensaje de error del contrato.
- Tema claro/oscuro y responsive desde 390 px hasta 1440 px.

### Fuera de alcance

- Roles y permisos: todos los endpoints exigen sesión, pero cualquier usuario autenticado puede gestionar usuarios. Es una limitación temporal y explícita hasta la feature de roles.
- Auto-registro, verificación de correo y recuperación de contraseña por parte del usuario (la recuperación vive en 005).
- Búsqueda, ordenación por columnas y filtros de la tabla.
- Papelera, restauración y purga de usuarios borrados desde la interfaz.
- Edición masiva de campos.
- Historial de cambios o auditoría del CRUD (más allá de `login_attempts`).
- Avatar, foto o subida de archivos.
- Importación o exportación CSV.
- Suplantación de identidad (impersonación).
- Multiempresa o aislamiento de datos por empresa.
- Límite de peticiones propio en los endpoints de usuarios (ver «Seguridad»).

## Decisiones cerradas

- **D-1 · Contrato:** rutas en plural y actualización parcial estándar. `POST /api/v1/users`, `PATCH /api/v1/users/{user}` con `{name?, email?, password?}` y `DELETE /api/v1/users` con `{ids}`. En la revisión se añadió también la notación `{field, value}` para editar un único campo desde el modal de detalle: el backend la normaliza a `name` o `email` antes de validar, de modo que la unicidad, el `trim` y las reglas siguen siendo las mismas. Se mantiene el `PATCH` parcial para cambios de varios campos y contraseña.
- **D-2 · Contraseña al crear:** el alta solo acepta `name` y `email`. El backend genera siempre una contraseña con `Str::password(16)`, la guarda con el cast `hashed` y la envía por correo al usuario mediante `UserCredentialsNotification`. La API no devuelve la contraseña ni el administrador la ve o la copia. Un `password` no vacío en el `POST` responde `422`.
- **D-3 · Autorización:** `auth:sanctum` en todos los endpoints. Sin roles todavía; se documenta como deuda hasta la feature de roles y permisos.
- **D-4 · Cambio de contraseña:** un botón «Cambiar contraseña» dentro del modal de detalle abre un diálogo específico. No se añade un icono extra a la fila.
- **D-5 · Borrado:** lógico (`SoftDeletes`). `deleted_at` marca la baja y el registro permanece en base de datos; todas las consultas y la autenticación excluyen las filas borradas. Los intentos de login conservan su `user_id` porque la fila no se elimina. No hay restauración en la interfaz.
- **D-6 · Orden del listado:** `id` descendente (el más reciente primero) para que un usuario recién creado aparezca en la primera página. No hay ordenación configurable.
- **D-7 · Estado de verificación:** las cuentas creadas desde el panel se guardan con `email_verified_at = now()` porque las aprovisiona un administrador y todavía no existe flujo de verificación por correo. Si se prefiere lo contrario, se omite ese campo y la cuenta aparece como «Pendiente».
- **D-8 · Encabezado:** el contador de usuarios se mueve junto al subtítulo y ocupa el hueco libre de la derecha el botón «Nuevo usuario».
- **D-9 · Paginación:** 10 por defecto; opciones 5, 10, 25, 50 y 100. Cambiar el tamaño vuelve a la página 1.
- **D-10 · Autoprotección:** un usuario no puede eliminarse a sí mismo. La interfaz deshabilita el borrado de la fila propia y la API responde `422`.
- **D-11 · Revocación al cambiar contraseña:** se rota `remember_token` y, con el driver de sesión `database`, se borran las filas de `sessions` del usuario afectado excepto la sesión actual. Con otros drivers solo se rota el token; queda documentado.
- **D-12 · Operaciones pesimistas:** nada de actualizaciones optimistas. Cada mutación espera la respuesta de la API y, si falla, conserva el valor anterior y muestra el error.
- **D-13 · Selección:** se reinicia al cambiar de página, al cambiar el tamaño de página y después de cualquier mutación que altere el listado.
- **D-14 · Paleta:** la UI nueva de 004 usa la paleta oficial de `/demo` registrada en `AGENTS.md` y `spec/constitution/tech-stack.md`. El botón «Nuevo usuario» usa el azul de marca (`--brand`, `#4680ff`) con fondo accesible `--brand-active` (`#3866cc`) y texto blanco; no se reutilizan los verdes antiguos ni se escriben hex sueltos en los componentes.
- **D-15 · Correo reutilizable:** el índice único de `email` solo aplica a cuentas activas. En SQLite/PostgreSQL se usa un índice único parcial (`WHERE deleted_at IS NULL`); en MySQL, una columna generada `active_email` con índice único. La validación `Rule::unique(...)->whereNull('deleted_at')` replica la regla y devuelve `422` antes de la base de datos.
- **D-16 · Aviso de borrado:** el resultado de un borrado se muestra en un toast no modal que entra desde abajo con opacidad y desplazamiento suaves, se cierra solo a los 5 segundos con la misma transición y ofrece «Cerrar aviso» para hacerlo antes. El texto se anuncia en una región `aria-live="polite"` persistente. También se usa para el resto de avisos de la pantalla (alta, edición y contraseña).

## Contrato de API

Todas las rutas viven bajo `/api/v1` y usan el middleware `auth:sanctum`. Las peticiones de escritura exigen CSRF (`/sanctum/csrf-cookie` + `X-XSRF-TOKEN`), igual que el resto del panel.

### `GET /api/v1/users`

Query:

| Parámetro | Reglas | Por defecto |
| --- | --- | --- |
| `page` | Entero ≥ 1 | `1` |
| `per_page` | Uno de `5`, `10`, `25`, `50`, `100` | `10` |

Respuesta `200`:

```json
{
  "users": [
    {
      "id": 36,
      "name": "Ana Ruiz",
      "email": "ana.ruiz@my.project",
      "email_verified": true,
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

- `total` cuenta todos los usuarios, no solo los de la página.
- Si `page` supera `last_page`, responde `200` con `users: []` y el `meta` solicitado; el frontend corrige la página.
- Nunca incluye `password`, `remember_token` ni secretos 2FA.

### `POST /api/v1/users`

```json
{
  "name": "Ana Ruiz",
  "email": "ana.ruiz@my.project"
}
```

- `name` y `email` se normalizan con `trim`; el correo además a minúsculas.
- `password` no se acepta: si llega no vacío, responde `422` con `errors.password`. La contraseña siempre la genera el backend.
- El correo solo debe ser único entre cuentas activas; el de una cuenta borrada puede reutilizarse.

Respuesta `201`:

```json
{
  "user": {
    "id": 36,
    "name": "Ana Ruiz",
    "email": "ana.ruiz@my.project",
    "email_verified": true,
    "created_at": "2026-12-02T10:15:00+00:00",
    "updated_at": "2026-12-02T10:15:00+00:00"
  },
  "email_sent": true
}
```

- `email_sent` es `false` solo si el correo con las credenciales no se pudo enviar; la cuenta se crea igualmente y el frontend lo advierte.
- La contraseña generada nunca aparece en la respuesta, en logs ni en el DOM del panel.

### `PATCH /api/v1/users/{user}`

```json
{
  "name": "Ana Ruiz Gómez"
}
```

También acepta la notación de un solo campo usada por el modal de detalle:

```json
{
  "field": "email",
  "value": "ana.ruiz@my.project"
}
```

- Acepta cualquier subconjunto no vacío de `name`, `email`, `password`.
- `{field, value}` se normaliza a `name` o `email` antes de validar; `field` solo admite `name` o `email` y `value` debe ser texto.
- Si no llega ninguno, responde `422` con `errors.payload`.
- `password` en la actualización es explícita: una cadena vacía o menor de 8 caracteres es `422`; no se autogenera.
- El correo se valida como único entre cuentas activas, ignorando el propio usuario y las cuentas borradas.
- CORS debe permitir `GET`, `POST`, `PATCH`, `DELETE` y `OPTIONS`; faltaban `PATCH` y `DELETE` y el navegador bloqueaba el preflight del borrado y de la edición.

Respuesta `200` con la misma forma `{ "user": { ... } }` que el alta, sin contraseña ni `email_sent`.

### `DELETE /api/v1/users`

```json
{
  "ids": [12, 18, 27]
}
```

- Operación todo o nada en una transacción: si un id no existe o ya está borrado, no se borra ninguno.
- No admite el id del usuario autenticado.
- El borrado es lógico: actualiza `deleted_at` y el usuario desaparece del listado, pero la fila se conserva para auditoría.

Respuesta `200`:

```json
{
  "deleted": 3
}
```

### Matriz de errores

| Situación | Código | Clave | Mensaje |
| --- | --- | --- | --- |
| Sin sesión | `401` | — | `No autenticado.` |
| Usuario inexistente en `PATCH` | `404` | — | `Usuario no encontrado.` |
| `name` ausente | `422` | `name` | `El nombre es obligatorio.` |
| `name` no textual | `422` | `name` | `El nombre debe ser texto.` |
| `name` > 255 | `422` | `name` | `El nombre no puede superar los 255 caracteres.` |
| `email` ausente | `422` | `email` | `El correo es obligatorio.` |
| `email` inválido o > 255 | `422` | `email` | `El correo no tiene un formato válido.` |
| `email` duplicado en una cuenta activa | `422` | `email` | `Ese correo ya está registrado.` |
| `password` no permitida al crear | `422` | `password` | `La contraseña se genera automáticamente y se envía por correo.` |
| `password` vacía al actualizar | `422` | `password` | `La contraseña no puede estar vacía.` |
| `PATCH` sin campos | `422` | `payload` | `No hay cambios que guardar.` |
| `field` distinto de `name`/`email` | `422` | `field` | `El campo debe ser name o email.` |
| `field` sin `value` | `422` | `value` | `El valor es obligatorio.` |
| `value` no textual | `422` | `value` | `El valor debe ser texto.` |
| `page` no entero | `422` | `page` | `La página debe ser un número entero.` |
| `page` < 1 | `422` | `page` | `La página debe ser 1 o mayor.` |
| `per_page` fuera de la lista | `422` | `per_page` | `El tamaño de página debe ser 5, 10, 25, 50 o 100.` |
| `ids` ausente | `422` | `ids` | `Selecciona al menos un usuario.` |
| `ids` no es lista | `422` | `ids` | `Los identificadores deben enviarse como una lista.` |
| `ids` vacío | `422` | `ids` | `Selecciona al menos un usuario.` |
| `ids` con no enteros | `422` | `ids` | `Cada identificador debe ser un número entero.` |
| `ids` repetidos | `422` | `ids` | `Hay identificadores repetidos.` |
| `ids` con algún id inexistente | `422` | `ids` | `Uno de los usuarios ya no existe. Actualiza la lista.` |
| `ids` incluye al usuario de la sesión | `422` | `ids` | `No puedes eliminar tu propia cuenta.` |

Forma estándar de error de validación:

```json
{
  "message": "El correo ya está registrado.",
  "errors": {
    "email": ["Ese correo ya está registrado."]
  }
}
```

Los mensajes se definen en el propio Form Request (`messages()`), sin cambiar el locale global de la aplicación ni los mensajes del resto de módulos.

### Cambios globales mínimos

- `bootstrap/app.php`: renderizar `AuthenticationException` como `401 {"message": "No autenticado."}` solo para `api/*`. Hoy Laravel responde `Unauthenticated.` en inglés. No afecta al `401` del login, que lo devuelve el controlador.
- Cada ruta `PATCH` usa `->missing(...)` para responder `404 {"message": "Usuario no encontrado."}` sin exponer el nombre del modelo.

## Modelo de datos

Migración `2026_12_03_141046_add_soft_deletes_and_active_email_to_users_table`:

- Añade `deleted_at` y activa `SoftDeletes` en `App\Models\User`.
- Sustituye el índice único global de `email` por uno que solo considera cuentas activas: índice parcial en SQLite/PostgreSQL y columna generada `active_email` con índice único en MySQL.
- `active_email` queda oculta en el modelo y no se expone en las respuestas.

Reglas:

- `password` usa el cast `hashed` existente; nunca se guarda en claro.
- `email` es único solo entre cuentas activas. La validación devuelve `422` antes de llegar a la restricción.
- `email_verified_at` se rellena en el alta (D-7).
- El modelo ya oculta `password`, `remember_token`, `active_email` y los secretos 2FA.
- Las consultas de Eloquent excluyen las filas con `deleted_at`; el login, la recuperación de contraseña y el listado ignoran las cuentas borradas.
- `login_attempts.user_id` conserva la referencia al usuario borrado porque la fila no se elimina.

### Seeder de demostración

`database/seeders/DemoUsersSeeder.php`:

- Crea exactamente **35** usuarios además del administrador local.
- Correos `demo01@my.project` … `demo35@my.project`.
- Nombres y fechas de alta variados; los múltiplos de 5 quedan con `email_verified_at = null` para mostrar ambos estados.
- Contraseña de desarrollo `12345678`, hasheada por el cast.
- Idempotente: `firstOrCreate` por correo; ejecutarlo dos veces no duplica.
- Solo se ejecuta en `local` y `testing`; en cualquier otro entorno no hace nada.
- `DatabaseSeeder` lo invoca después de `AdminUserSeeder`.

## Requisitos funcionales

- **FR-1 · Encabezado:** el contador total se muestra como píldora junto al subtítulo («36 usuarios»), con singular/plural correcto («1 usuario», «0 usuarios»). A la derecha del encabezado está el botón «Nuevo usuario».
- **FR-2 · Carga inicial:** `/users` pide `GET /api/v1/users?page=1&per_page=10` al montar. Mientras carga, la tabla muestra filas esqueleto o un estado de carga accesible; nunca datos simulados.
- **FR-3 · Listado real:** la tabla muestra nombre, correo, estado, alta y acciones con los datos de la API. La fecha se formatea en `es-ES` al mostrar; el ISO se conserva en el estado.
- **FR-4 · Paginación:** debajo de la tabla se muestran «Mostrando X–Y de Z», los controles de página y el selector «Usuarios por página» (5/10/25/50/100, por defecto 10). Cambiar de página o de tamaño vuelve a pedir a la API. Cambiar el tamaño vuelve a la página 1.
- **FR-5 · Controles de página:** anterior, siguiente y páginas numeradas con ventana compacta (primera, última y vecinas de la actual, con elipsis). La página actual se marca con `aria-current="page"`; anterior y siguiente se deshabilitan en los extremos.
- **FR-6 · Alta:** el botón «Nuevo usuario» abre un `<dialog>` con nombre y correo. El formulario indica que la contraseña se enviará a ese correo.
- **FR-7 · Contraseña en el alta:** el formulario no permite escribir, generar ni copiar la contraseña. El backend la genera y la envía por correo; el administrador no la ve en ningún momento.
- **FR-8 · Validación del alta:** los errores de la API se muestran junto a cada campo (`errors.name`, `errors.email`, `errors.password`) y el foco va al primer campo con error. Un error general se anuncia en una región `aria-live`.
- **FR-9 · Éxito del alta:** al recibir `201`, el diálogo cambia a una confirmación con nombre y correo. Indica que la contraseña se envió por correo; si `email_sent` es `false`, advierte del fallo y sugiere usar «He olvidado mi contraseña». No muestra ni copia la contraseña. Al cerrar, se recarga la página 1 y se muestra el toast «Usuario creado».
- **FR-10 · Tabla de solo lectura:** nombre y correo del listado se muestran como texto; no son editables desde la tabla. La edición vive en el modal de detalle.
- **FR-10b · Edición en el detalle:** doble clic o Enter sobre el nombre o el correo del modal abre un campo con el valor anterior precargado. Enter o perder el foco guarda con `PATCH /api/v1/users/{id}` usando `{field, value}`; Escape cancela sin petición. El valor anterior se conserva hasta que la API confirma.
- **FR-11 · Errores de edición:** si el `PATCH` falla (correo duplicado, formato, red), el editor sigue abierto con el valor intentado, marca el campo como inválido y muestra el mensaje. No se pierde lo escrito.
- **FR-12 · Guardado visible:** mientras una edición, un alta o un borrado está en curso, los controles implicados se deshabilitan y se anuncia «Guardando…» sin bloquear el resto de la página.
- **FR-13 · Detalle:** el icono «ver» abre el modal con ID, estado, alta y última actualización en solo lectura; nombre y correo son editables con doble clic o Enter y una ayuda visible. Mantiene el botón «Cambiar contraseña».
- **FR-14 · Cambio de contraseña:** el botón abre un diálogo con un campo de contraseña, «Generar», «Mostrar/Ocultar» y «Copiar». Al guardar con `PATCH {password}` se cierra, se anuncia «Contraseña actualizada.» y se avisa de que se cerraron las sesiones persistentes del usuario.
- **FR-15 · Borrado individual:** el icono de papelera de una fila abre una confirmación con el nombre del usuario. Confirmar llama a `DELETE /api/v1/users` con `ids: [id]`.
- **FR-16 · Borrado múltiple:** al seleccionar filas aparece una barra con «N usuarios seleccionados», «Borrar seleccionados» y «Cancelar selección». Confirmar llama al mismo endpoint con todos los ids.
- **FR-17 · Confirmación de borrado:** el diálogo es explícito, indica cuántos usuarios se borrarán, usa un botón de peligro y deja el foco inicial en «Cancelar». Mientras borra, ambos botones se deshabilitan. Un fallo muestra el mensaje dentro del diálogo sin cerrarlo.
- **FR-18 · Reconciliación tras borrar:** se recarga la página actual; si queda vacía y no es la primera, se pasa a la última página con datos. La selección se limpia y el toast anuncia «N usuarios eliminados.» o «Usuario eliminado.».
- **FR-19 · Autoprotección:** la fila del usuario de la sesión tiene la papelera deshabilitada con una etiqueta que explica el motivo. La API también lo impide.
- **FR-20 · Estados de la tabla:** carga, vacío («No hay usuarios todavía.» + botón de alta), error de carga (mensaje + «Reintentar») y sesión expirada (mensaje + enlace a `/login?next=/users`).
- **FR-21 · Reintento CSRF:** si una escritura devuelve `419`, se renueva el token CSRF y se reintenta una sola vez. Si vuelve a fallar, se muestra un mensaje que pide recargar.
- **FR-22 · Desaparición concurrente:** si un `PATCH` devuelve `404`, se cierra el editor, se recarga la lista y se anuncia «Ese usuario ya no existe.».
- **FR-23 · Sin datos simulados:** `frontend/data/users.ts` se elimina; el tipo `DirectoryUser` pasa a `frontend/lib/users.ts` y todos los datos provienen de la API.
- **FR-24 · Contador fiable:** el contador usa `meta.total`, no la longitud de la página actual.
- **FR-25 · Toast de borrado:** al confirmar un borrado, además de recalcular la página, aparece un toast visible con el número de usuarios eliminados. Entra con una transición suave desde opacidad 0 y 10 px por debajo de su posición, se cierra solo a los 5 segundos con la transición inversa o antes con el botón «Cerrar aviso»; no bloquea el foco ni la interacción.
- **FR-26 · Soft delete visible desde fuera:** un usuario borrado no aparece en el listado, no cuenta en `meta.total`, no puede iniciar sesión ni recuperar su contraseña, y un `PATCH` sobre su id responde `404`.

## Requisitos de accesibilidad

- **ACC-1:** el encabezado mantiene un solo `<h1>`; el contador es texto, no un botón.
- **ACC-2:** la tabla conserva `caption`, `thead`, `th scope`, contenedor `role="region"` enfocable y la adaptación apilada a 760 px.
- **ACC-3:** los diálogos son `<dialog>` nativos con `showModal()`, `aria-labelledby`, cierre con Escape y botón visible; el foco vuelve al disparador.
- **ACC-4:** los formularios usan `<label>` asociados, `aria-invalid` y `aria-describedby` para los errores; el primer campo con error recibe el foco.
- **ACC-5:** los resultados de cada mutación se anuncian en una región `aria-live="polite"` sin duplicar mensajes.
- **ACC-6:** la paginación es un `<nav>` con nombre accesible, `aria-current="page"` y botones deshabilitados de verdad (`disabled`).
- **ACC-7:** el selector de tamaño de página tiene etiqueta visible y asociada.
- **ACC-8:** los botones de icono (ver, borrar, copiar, mostrar contraseña) tienen nombre accesible y área de clic de al menos 44 × 44 px.
- **ACC-9:** los checkboxes conservan etiqueta accesible, estado indeterminado por propiedad DOM y relación con la fila.
- **ACC-10:** la barra de selección se anuncia con `role="status"` y no roba el foco.
- **ACC-11:** contraste mínimo 4.5:1, foco visible y respeto a `prefers-reduced-motion`.
- **ACC-12:** el toast visible no atrapa el foco, tiene un botón «Cerrar aviso» con nombre accesible y respeta `prefers-reduced-motion`: con movimiento reducido aparece y desaparece sin animación. El mensaje se anuncia mediante una región `aria-live="polite"` persistente para no depender de que el lector anuncie un nodo recién insertado.

## Requisitos visuales y responsive

- **VIS-1:** el contador es una píldora como la actual (`users-count`), alineada con el subtítulo. El botón «Nuevo usuario» usa la paleta de `/demo`: fondo `--brand-active` (`#3866cc`), texto blanco, hover `--brand-active-hover` (`#3560bf`), radio 6 px, icono «plus» y 40 px de alto. En escritorio se alinea con la base del bloque de título y subtítulo, no con el borde superior.
- **VIS-2:** la barra de selección y la paginación usan los tokens de la paleta (`--brand-soft`, `--surface-2`, `--line`). El botón de borrado usa `--negative-strong` (`#b4472e`) con texto blanco.
- **VIS-3:** cualquier token nuevo se añade en `:root` y `[data-theme="dark"]`. No se hardcodean colores.
- **VIS-4:** tema claro y oscuro con la misma jerarquía y contraste.
- **VIS-5:** a 1440 px el encabezado queda en una línea; la tabla y la paginación ocupan el ancho del contenido.
- **VIS-6:** a 1024 px y menos la barra lateral ya es deslizante (002); el contenido no añade scroll horizontal.
- **VIS-7:** a 760 px el encabezado se apila, el botón puede ocupar el ancho, la paginación se reparte en varias líneas y la tabla usa el layout apilado existente.
- **VIS-8:** a 390 px el botón «Nuevo usuario» es de ancho completo, el selector y los controles de página caben sin desbordar y los diálogos ocupan el ancho disponible con margen.
- **VIS-9:** los diálogos limitan su altura al viewport y su contenido hace scroll interno (`max-block-size`, `overscroll-behavior: contain`).
- **VIS-10:** los componentes nuevos de 004 (botón de alta, diálogos, formularios, paginación y barra de selección) se alinean con la paleta de `/demo`; no se introducen hex fuera de los tokens ni se reutilizan los verdes antiguos. La tabla y las insignias existentes conservan sus tokens actuales hasta la tarea de alineación global.
- **VIS-11:** el toast se ancla abajo a la derecha con 24 px de margen, ancho máximo 420 px, fondo `--surface`, borde `--line`, icono de éxito con `--positive`/`--positive-soft` y sombra `--shadow`. Entra y sale en 0.22 s con opacidad y un desplazamiento vertical de 10 px. A 760 px ocupa el ancho disponible con 16 px a cada lado.

## Criterios de aceptación

1. `/users` carga 36 usuarios reales (administrador + 35 de demostración) desde la API y no importa `frontend/data/users.ts`.
2. El contador junto al subtítulo muestra `meta.total` y cambia tras crear o borrar.
3. «Nuevo usuario» abre el modal; la API genera siempre la contraseña y la envía por correo. El modal no la muestra ni permite copiarla, y el usuario puede iniciar sesión con la del correo.
4. Un alta con nombre vacío, correo inválido, correo duplicado o contraseña enviada muestra el mensaje exacto del contrato junto al campo.
5. La tabla pagina de 10 en 10, permite 5/25/50/100, muestra «Mostrando X–Y de Z» y navega entre páginas sin recargar la aplicación.
6. La tabla es de solo lectura. En el modal «ver», doble clic en nombre o correo abre el campo con el valor anterior, y al salir del campo se guarda con `PATCH /api/v1/users/{id}` y `{field, value}`; recargar la página conserva el cambio. Escape no envía nada.
7. Un correo duplicado en edición mantiene el editor abierto con el mensaje y sin perder el valor escrito.
8. «Cambiar contraseña» desde el detalle actualiza la contraseña, invalida el `remember_token` anterior y cierra las demás sesiones de base de datos del usuario.
9. La papelera de una fila pide confirmación y borra; el usuario desaparece de la API y de la tabla, y aparece un toast «Usuario eliminado.». El preflight CORS de `DELETE` responde con el método permitido y el navegador no bloquea la petición.
10. Seleccionar varias filas y borrar elimina todas, limpia la selección, ajusta la página si queda vacía y el toast indica cuántos usuarios se eliminaron.
11. La papelera de la propia cuenta está deshabilitada y la API rechaza el autoborrado con `422`.
12. Si se borra el último usuario de la última página, la interfaz vuelve a la página anterior con datos.
13. Un fallo de red al cargar muestra el estado de error con «Reintentar»; un `401` muestra el enlace a `/login?next=/users`.
14. Los tests de backend cubren cada fila de la matriz de errores y pasan con `php artisan test --compact`.
15. `composer run lint`, `composer run types:check` y los tests afectados pasan en backend; `npm run lint`, `npm run typecheck` y `npm run build` pasan en frontend.
16. La pantalla se comprueba a 1440, 1024, 760 y 390 px, en tema claro y oscuro, con teclado y lector de pantalla.
17. No se añaden dependencias de frontend ni de backend.
18. El botón «Nuevo usuario» y el resto de la UI nueva usan la paleta de `/demo`; en claro y oscuro, el botón cumple 4.5:1 con texto blanco y no aparece ningún color fuera de los tokens.
19. El botón «Nuevo usuario» queda alineado con la base del encabezado en escritorio y conserva su apilado a ancho completo en móvil.
20. `PATCH /api/v1/users/{user}` acepta `{name}`, `{email}`, `{password}` y `{field, value}`; la notación de un campo conserva la validación, el `trim` y la unicidad del correo.
21. El borrado individual y múltiple funcionan desde el navegador contra la API local; `config/cors.php` permite `PATCH` y `DELETE`.
22. Tras borrar, la fila sigue en la base de datos con `deleted_at` informado, no aparece en `GET /users`, no cuenta en `meta.total` y no puede iniciar sesión.
23. El correo de una cuenta borrada se puede usar en un alta nueva; el de una cuenta activa sigue devolviendo `422`.
24. El alta envía un correo con el correo de acceso y la contraseña generada; si el envío falla, la respuesta es `201` con `email_sent: false` y la interfaz lo advierte.

## Trazabilidad con `prompt.md`

| Solicitud de `prompt.md` | Cobertura |
| --- | --- |
| Mover el contador de usuarios | D-8; FR-1; VIS-1. |
| Botón para crear usuario con modal y campos nombre/correo | FR-6 a FR-9; contrato `POST`. |
| Generar contraseña aleatoria en el backend y enviarla por correo | D-2; FR-7; `UserCredentialsNotification`; `email_sent`. |
| Endpoint de alta con `name` y `email`; sin contraseña administrada | Contrato `POST /api/v1/users` (D-1). |
| Paginar la tabla y selector 5/10/25/50/100 con 10 por defecto | FR-4, FR-5; `per_page`. |
| Seeder con 35 usuarios de demostración | «Seeder de demostración». |
| Editar nombre y correo con doble clic | FR-10, FR-10b, FR-11: solo en el modal de detalle. |
| Botón para cambiar contraseña | D-4; FR-13, FR-14; `PATCH {password}`. |
| Endpoint de edición con `field`/`value` | Aceptado por `PATCH /api/v1/users/{user}` y normalizado a `name`/`email` (D-1). |
| Borrado individual y múltiple | FR-15 a FR-18; `DELETE /api/v1/users` con `ids`; CORS permite `DELETE`. |
| Soft delete con registro invisible pero conservado | D-5; FR-26; migración `add_soft_deletes_and_active_email_to_users_table`. |
| Poder reutilizar el correo de una cuenta borrada | D-15; índice único parcial / `active_email`; criterio 23. |
| Toast visual al borrar usuarios | D-16; FR-18, FR-25; ACC-12; VIS-11. |
| Alinear el botón de alta hacia abajo | VIS-1; `.users-head` con `align-items: flex-end`. |
| Tests para cada mensaje de error | «Matriz de errores»; criterio 14. |
| Estándares de seguridad | Sección «Seguridad»; D-11; D-10. |
| Paleta de `/demo` aplicada al alta | D-14; VIS-1, VIS-2, VIS-10; criterio 18. |

## Seguridad

- **SEC-1:** todos los endpoints exigen `auth:sanctum`; sin sesión, `401`.
- **SEC-2:** escrituras protegidas por CSRF de Sanctum; el frontend envía `X-XSRF-TOKEN`.
- **SEC-3:** contraseñas con el cast `hashed`; nunca se devuelven ni se registran.
- **SEC-4:** la contraseña generada solo viaja en el correo al usuario; la API no la devuelve, no se guarda en `localStorage` y el administrador no la ve.
- **SEC-5:** asignación masiva limitada: en el alta solo se asignan `name` y `email`; en la edición, los campos validados. `password`, `email_verified_at` y `remember_token` se manipulan explícitamente.
- **SEC-6:** correo normalizado y unicidad validada en servidor solo entre cuentas activas, además del índice único de base de datos.
- **SEC-7:** el borrado es transaccional y todo o nada; actualiza `deleted_at` sin eliminar la fila ni dejar borrados parciales.
- **SEC-8:** no se puede borrar la propia cuenta.
- **SEC-9:** al cambiar una contraseña se rota `remember_token` y se revocan las sesiones de base de datos del afectado salvo la actual (D-11).
- **SEC-10:** los errores no exponen rutas, SQL ni clases del modelo; el `404` usa un mensaje propio.
- **SEC-11:** no se registran contraseñas ni cuerpos de petición en logs.
- **SEC-12:** el listado revela correos y estados solo a usuarios autenticados; el `422` de correo duplicado confirma la existencia de una cuenta a un administrador autenticado, lo cual es aceptable en este contexto.
- **SEC-13:** no se añade límite de peticiones específico: no hay superficie de fuerza bruta, la sesión y el CSRF ya filtran el acceso y el panel es de uso interno. Se revisará si aparece automatización o abuso.
- **SEC-14:** el diálogo de alta no muestra ni copia contraseñas; el correo con credenciales se envía solo al buzón del nuevo usuario.
- **SEC-15:** CORS queda restringido al origen del frontend y a los métodos necesarios (`GET`, `POST`, `PATCH`, `DELETE`, `OPTIONS`); no se abre a cualquier origen.
- **SEC-16:** si el envío del correo de credenciales falla, se registra la excepción, no se expone el error al cliente y la respuesta indica `email_sent: false`.
- **SEC-17:** las cuentas con `deleted_at` no pueden autenticarse ni recuperar contraseña porque todas las consultas del modelo usan el ámbito de `SoftDeletes`.
- **SEC-18:** el índice único parcial impide dos cuentas activas con el mismo correo, pero permite reutilizarlo después de un borrado lógico sin sacrificar integridad.

## Supuestos

Si alguno no encaja, se corrige antes de implementar:

- El usuario de la sesión puede gestionar usuarios (D-3); los roles llegan en otra feature.
- Marcar como verificadas las cuentas creadas por el administrador es aceptable (D-7).
- 35 usuarios de demostración se suman al administrador; la pantalla mostrará 36.
- El orden más reciente primero es suficiente; no se pide ordenar por columnas.
- La contraseña generada se envía por correo configurado en `MAIL_*` (Mailpit en local); no se muestra al administrador.
- El driver de sesión en producción es `database` (valor por defecto del proyecto); con otro driver la revocación de sesiones activas queda limitada al `remember_token`.
- No se necesita auditoría de cambios para esta feature.
