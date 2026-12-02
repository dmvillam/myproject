# 004 · Gestión de usuarios

> **Estado:** implementada. Backend, seeder, tests y frontend conectados. Verificada con PHPStan, Pint, la suite completa de PHPUnit, lint, typecheck y build. Queda pendiente la comprobación visual manual en navegador (1440, 1024, 760 y 390 px; claro y oscuro; teclado y lector de pantalla).

## Problema

`/users` (feature 002) es una pantalla de demostración: cuatro usuarios simulados en `frontend/data/users.ts`, edición en línea que solo cambia el estado del componente, checkboxes sin acción, borrado deshabilitado, sin alta y sin paginación. No existe ningún endpoint de usuarios: la única llamada al backend es `GET /api/v1/me`.

La operación diaria necesita una pantalla real: consultar muchos usuarios, crear cuentas, corregir datos, cambiar contraseñas y eliminar cuentas, todo persistido y validado en la API.

## Objetivo

Convertir `/users` en la primera pantalla operativa del panel: listado real paginado, alta con contraseña generada, edición de nombre, correo y contraseña, borrado individual y múltiple contra `POST/PATCH/DELETE` de `/api/v1/users`, con 35 usuarios de demostración y tests de todos los errores posibles.

## Alcance

### Incluido

- `GET /api/v1/users` con paginación en servidor (`page`, `per_page`) y total real.
- `POST /api/v1/users` para crear cuentas con `name`, `email` y `password` opcional.
- `PATCH /api/v1/users/{user}` para actualizar `name`, `email` y/o `password` de forma parcial.
- `DELETE /api/v1/users` para borrar uno o varios usuarios con `ids`.
- Contraseña generada por el backend cuando el campo llega vacío; se devuelve una sola vez en el `201`.
- Rotación de `remember_token` y revocación de sesiones de base de datos al cambiar una contraseña.
- Bloqueo del borrado de la propia cuenta, tanto en la API como en la interfaz.
- Seeder `DemoUsersSeeder` con 35 usuarios de demostración, idempotente y limitado a `local`/`testing`.
- Frontend real en `/users`: contador junto al subtítulo, botón «Nuevo usuario» arriba a la derecha, tabla paginada, selector de tamaño de página, alta en modal, edición en línea persistida, cambio de contraseña desde el detalle y borrado individual y múltiple con confirmación.
- Estados de carga, vacío, error con reintento y expiración de sesión.
- Tests de backend por cada código y mensaje de error del contrato.
- Tema claro/oscuro y responsive desde 390 px hasta 1440 px.

### Fuera de alcance

- Roles y permisos: todos los endpoints exigen sesión, pero cualquier usuario autenticado puede gestionar usuarios. Es una limitación temporal y explícita hasta la feature de roles.
- Auto-registro, envío de correos, verificación de correo y recuperación de contraseña por parte del usuario.
- Búsqueda, ordenación por columnas y filtros de la tabla.
- Borrado lógico, papelera o restauración.
- Edición masiva de campos.
- Historial de cambios o auditoría del CRUD (más allá de `login_attempts`).
- Avatar, foto o subida de archivos.
- Importación o exportación CSV.
- Suplantación de identidad (impersonación).
- Multiempresa o aislamiento de datos por empresa.
- Límite de peticiones propio en los endpoints de usuarios (ver «Seguridad»).

## Decisiones cerradas

- **D-1 · Contrato:** rutas en plural y actualización parcial estándar. `POST /api/v1/users`, `PATCH /api/v1/users/{user}` con `{name?, email?, password?}` y `DELETE /api/v1/users` con `{ids}`. Se descarta el `PUT` con `{field, value}` del prompt porque impide validar varios campos a la vez y complica la unicidad del correo.
- **D-2 · Contraseña al crear:** el campo es opcional. Si llega vacío o ausente, el backend genera una con `Str::password(16)` y la devuelve **una sola vez** en el `201` como `generated_password`. El frontend ofrece «Generar» y «Copiar» y muestra las credenciales una vez al terminar.
- **D-3 · Autorización:** `auth:sanctum` en todos los endpoints. Sin roles todavía; se documenta como deuda hasta la feature de roles y permisos.
- **D-4 · Cambio de contraseña:** un botón «Cambiar contraseña» dentro del modal de detalle abre un diálogo específico. No se añade un icono extra a la fila.
- **D-5 · Borrado:** físico. `login_attempts.user_id` pasa a `null` por la FK `nullOnDelete` ya existente.
- **D-6 · Orden del listado:** `id` descendente (el más reciente primero) para que un usuario recién creado aparezca en la primera página. No hay ordenación configurable.
- **D-7 · Estado de verificación:** las cuentas creadas desde el panel se guardan con `email_verified_at = now()` porque las aprovisiona un administrador y todavía no existe flujo de verificación por correo. Si se prefiere lo contrario, se omite ese campo y la cuenta aparece como «Pendiente».
- **D-8 · Encabezado:** el contador de usuarios se mueve junto al subtítulo y ocupa el hueco libre de la derecha el botón «Nuevo usuario».
- **D-9 · Paginación:** 10 por defecto; opciones 5, 10, 25, 50 y 100. Cambiar el tamaño vuelve a la página 1.
- **D-10 · Autoprotección:** un usuario no puede eliminarse a sí mismo. La interfaz deshabilita el borrado de la fila propia y la API responde `422`.
- **D-11 · Revocación al cambiar contraseña:** se rota `remember_token` y, con el driver de sesión `database`, se borran las filas de `sessions` del usuario afectado excepto la sesión actual. Con otros drivers solo se rota el token; queda documentado.
- **D-12 · Operaciones pesimistas:** nada de actualizaciones optimistas. Cada mutación espera la respuesta de la API y, si falla, conserva el valor anterior y muestra el error.
- **D-13 · Selección:** se reinicia al cambiar de página, al cambiar el tamaño de página y después de cualquier mutación que altere el listado.
- **D-14 · Paleta:** la UI nueva de 004 usa la paleta oficial de `/demo` registrada en `AGENTS.md` y `spec/constitution/tech-stack.md`. El botón «Nuevo usuario» usa el azul de marca (`--brand`, `#4680ff`) con fondo accesible `--brand-active` (`#3866cc`) y texto blanco; no se reutilizan los verdes antiguos ni se escriben hex sueltos en los componentes.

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
  "email": "ana.ruiz@my.project",
  "password": "Opcional123!"
}
```

- `password` es opcional; si falta, llega `null` o cadena vacía, el backend genera una.
- `name` y `email` se normalizan con `trim`; el correo además a minúsculas.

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
  "generated_password": "k7#Rq2!mZx9@Lp4v"
}
```

- `generated_password` es `null` cuando el cliente envió la contraseña.
- Es el único momento en que la contraseña generada se devuelve.

### `PATCH /api/v1/users/{user}`

```json
{
  "name": "Ana Ruiz Gómez"
}
```

- Acepta cualquier subconjunto no vacío de `name`, `email`, `password`.
- Si no llega ninguno, responde `422` con `errors.payload`.
- `password` en la actualización es explícita: una cadena vacía o menor de 8 caracteres es `422`; no se autogenera.
- El correo se valida como único ignorando el propio usuario.

Respuesta `200` con la misma forma `{ "user": { ... } }` que el alta, sin contraseña y sin `generated_password`.

### `DELETE /api/v1/users`

```json
{
  "ids": [12, 18, 27]
}
```

- Operación todo o nada en una transacción: si un id no existe, no se borra ninguno.
- No admite el id del usuario autenticado.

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
| `email` duplicado | `422` | `email` | `Ese correo ya está registrado.` |
| `password` < 8 al crear | `422` | `password` | `La contraseña debe tener al menos 8 caracteres.` |
| `password` > 255 | `422` | `password` | `La contraseña no puede superar los 255 caracteres.` |
| `password` vacía al actualizar | `422` | `password` | `La contraseña no puede estar vacía.` |
| `PATCH` sin campos | `422` | `payload` | `No hay cambios que guardar.` |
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

No hay migraciones nuevas: `users` ya tiene `name`, `email`, `password`, `email_verified_at`, `remember_token`, `created_at` y `updated_at`.

Reglas:

- `password` usa el cast `hashed` existente; nunca se guarda en claro.
- `email` es único en base de datos (`users_email_unique`). La validación devuelve `422` antes de llegar a la restricción.
- `email_verified_at` se rellena en el alta (D-7).
- El modelo ya oculta `password`, `remember_token` y los secretos 2FA.
- `login_attempts.user_id` usa `nullOnDelete`: borrar un usuario conserva la auditoría de intentos con `user_id = null`.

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
- **FR-6 · Alta:** el botón «Nuevo usuario» abre un `<dialog>` con nombre, correo y contraseña opcional. El formulario explica que, si la contraseña queda vacía, se generará una.
- **FR-7 · Contraseña en el alta:** botones «Generar» (rellena el campo con una contraseña aleatoria fuerte), «Mostrar/Ocultar» y «Copiar». El campo admite 255 caracteres como máximo y exige mínimo 8 si se rellena.
- **FR-8 · Validación del alta:** los errores de la API se muestran junto a cada campo (`errors.name`, `errors.email`, `errors.password`) y el foco va al primer campo con error. Un error general se anuncia en una región `aria-live`.
- **FR-9 · Éxito del alta:** al recibir `201`, el diálogo cambia a una vista de credenciales con nombre, correo y contraseña. Si `generated_password` no es `null`, muestra esa; si el administrador escribió la contraseña, muestra la que escribió. Advierte de que no se volverá a mostrar y ofrece «Copiar contraseña» y «Copiar correo y contraseña». Al cerrar, se recarga la página 1 y se anuncia «Usuario creado.».
- **FR-10 · Edición en línea:** doble clic o Enter sobre el nombre o el correo abre el campo. Enter o perder el foco guarda con `PATCH`; Escape cancela sin petición. El valor anterior se conserva hasta que la API confirma.
- **FR-11 · Errores de edición:** si el `PATCH` falla (correo duplicado, formato, red), el editor sigue abierto con el valor intentado, marca el campo como inválido y muestra el mensaje. No se pierde lo escrito.
- **FR-12 · Guardado visible:** mientras una edición, un alta o un borrado está en curso, los controles implicados se deshabilitan y se anuncia «Guardando…» sin bloquear el resto de la página.
- **FR-13 · Detalle:** el icono «ver» mantiene el modal de solo lectura con ID, nombre, correo, estado, alta y última actualización, y añade el botón «Cambiar contraseña».
- **FR-14 · Cambio de contraseña:** el botón abre un diálogo con un campo de contraseña, «Generar», «Mostrar/Ocultar» y «Copiar». Al guardar con `PATCH {password}` se cierra, se anuncia «Contraseña actualizada.» y se avisa de que se cerraron las sesiones persistentes del usuario.
- **FR-15 · Borrado individual:** el icono de papelera de una fila abre una confirmación con el nombre del usuario. Confirmar llama a `DELETE /api/v1/users` con `ids: [id]`.
- **FR-16 · Borrado múltiple:** al seleccionar filas aparece una barra con «N usuarios seleccionados», «Borrar seleccionados» y «Cancelar selección». Confirmar llama al mismo endpoint con todos los ids.
- **FR-17 · Confirmación de borrado:** el diálogo es explícito, indica cuántos usuarios se borrarán, usa un botón de peligro y deja el foco inicial en «Cancelar». Mientras borra, ambos botones se deshabilitan. Un fallo muestra el mensaje dentro del diálogo sin cerrarlo.
- **FR-18 · Reconciliación tras borrar:** se recarga la página actual; si queda vacía y no es la primera, se pasa a la última página con datos. La selección se limpia y se anuncia «N usuarios eliminados.» o «Usuario eliminado.».
- **FR-19 · Autoprotección:** la fila del usuario de la sesión tiene la papelera deshabilitada con una etiqueta que explica el motivo. La API también lo impide.
- **FR-20 · Estados de la tabla:** carga, vacío («No hay usuarios todavía.» + botón de alta), error de carga (mensaje + «Reintentar») y sesión expirada (mensaje + enlace a `/login?next=/users`).
- **FR-21 · Reintento CSRF:** si una escritura devuelve `419`, se renueva el token CSRF y se reintenta una sola vez. Si vuelve a fallar, se muestra un mensaje que pide recargar.
- **FR-22 · Desaparición concurrente:** si un `PATCH` devuelve `404`, se cierra el editor, se recarga la lista y se anuncia «Ese usuario ya no existe.».
- **FR-23 · Sin datos simulados:** `frontend/data/users.ts` se elimina; el tipo `DirectoryUser` pasa a `frontend/lib/users.ts` y todos los datos provienen de la API.
- **FR-24 · Contador fiable:** el contador usa `meta.total`, no la longitud de la página actual.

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

## Requisitos visuales y responsive

- **VIS-1:** el contador es una píldora como la actual (`users-count`), alineada con el subtítulo. El botón «Nuevo usuario» usa la paleta de `/demo`: fondo `--brand-active` (`#3866cc`), texto blanco, hover `--brand-active-hover` (`#3560bf`), radio 6 px, icono «plus» y 40 px de alto.
- **VIS-2:** la barra de selección y la paginación usan los tokens de la paleta (`--brand-soft`, `--surface-2`, `--line`). El botón de borrado usa `--negative-strong` (`#b4472e`) con texto blanco.
- **VIS-3:** cualquier token nuevo se añade en `:root` y `[data-theme="dark"]`. No se hardcodean colores.
- **VIS-4:** tema claro y oscuro con la misma jerarquía y contraste.
- **VIS-5:** a 1440 px el encabezado queda en una línea; la tabla y la paginación ocupan el ancho del contenido.
- **VIS-6:** a 1024 px y menos la barra lateral ya es deslizante (002); el contenido no añade scroll horizontal.
- **VIS-7:** a 760 px el encabezado se apila, el botón puede ocupar el ancho, la paginación se reparte en varias líneas y la tabla usa el layout apilado existente.
- **VIS-8:** a 390 px el botón «Nuevo usuario» es de ancho completo, el selector y los controles de página caben sin desbordar y los diálogos ocupan el ancho disponible con margen.
- **VIS-9:** los diálogos limitan su altura al viewport y su contenido hace scroll interno (`max-block-size`, `overscroll-behavior: contain`).
- **VIS-10:** los componentes nuevos de 004 (botón de alta, diálogos, formularios, paginación y barra de selección) se alinean con la paleta de `/demo`; no se introducen hex fuera de los tokens ni se reutilizan los verdes antiguos. La tabla y las insignias existentes conservan sus tokens actuales hasta la tarea de alineación global.

## Criterios de aceptación

1. `/users` carga 36 usuarios reales (administrador + 35 de demostración) desde la API y no importa `frontend/data/users.ts`.
2. El contador junto al subtítulo muestra `meta.total` y cambia tras crear o borrar.
3. «Nuevo usuario» abre el modal; sin contraseña, la API genera una y el modal la muestra una vez; con contraseña, se guarda y se puede iniciar sesión con ella.
4. Un alta con nombre vacío, correo inválido, correo duplicado o contraseña corta muestra el mensaje exacto del contrato junto al campo.
5. La tabla pagina de 10 en 10, permite 5/25/50/100, muestra «Mostrando X–Y de Z» y navega entre páginas sin recargar la aplicación.
6. Doble clic en nombre o correo guarda con `PATCH`; recargar la página conserva el cambio. Escape no envía nada.
7. Un correo duplicado en edición mantiene el editor abierto con el mensaje y sin perder el valor escrito.
8. «Cambiar contraseña» desde el detalle actualiza la contraseña, invalida el `remember_token` anterior y cierra las demás sesiones de base de datos del usuario.
9. La papelera de una fila pide confirmación y borra; el usuario desaparece de la API y de la tabla.
10. Seleccionar varias filas y borrar elimina todas, limpia la selección y ajusta la página si queda vacía.
11. La papelera de la propia cuenta está deshabilitada y la API rechaza el autoborrado con `422`.
12. Si se borra el último usuario de la última página, la interfaz vuelve a la página anterior con datos.
13. Un fallo de red al cargar muestra el estado de error con «Reintentar»; un `401` muestra el enlace a `/login?next=/users`.
14. Los tests de backend cubren cada fila de la matriz de errores y pasan con `php artisan test --compact`.
15. `composer run lint`, `composer run types:check` y los tests afectados pasan en backend; `npm run lint`, `npm run typecheck` y `npm run build` pasan en frontend.
16. La pantalla se comprueba a 1440, 1024, 760 y 390 px, en tema claro y oscuro, con teclado y lector de pantalla.
17. No se añaden dependencias de frontend ni de backend.
18. El botón «Nuevo usuario» y el resto de la UI nueva usan la paleta de `/demo`; en claro y oscuro, el botón cumple 4.5:1 con texto blanco y no aparece ningún color fuera de los tokens.

## Trazabilidad con `prompt.md`

| Solicitud de `prompt.md` | Cobertura |
| --- | --- |
| Mover el contador de usuarios | D-8; FR-1; VIS-1. |
| Botón para crear usuario con modal y campos nombre/correo/contraseña | FR-6 a FR-9; contrato `POST`. |
| Generar contraseña aleatoria o generarla en el backend si queda vacía | D-2; FR-7; `generated_password`. |
| Endpoint de alta con `name`, `email`, `password` | Contrato `POST /api/v1/users` (D-1). |
| Paginar la tabla y selector 5/10/25/50/100 con 10 por defecto | FR-4, FR-5; `per_page`. |
| Seeder con 35 usuarios de demostración | «Seeder de demostración». |
| Editar nombre y correo con doble clic | FR-10, FR-11. |
| Botón para cambiar contraseña | D-4; FR-13, FR-14; `PATCH {password}`. |
| Endpoint de edición con `field`/`value` | Sustituido por `PATCH` parcial (D-1), que cubre los mismos campos con mejor validación. |
| Borrado individual y múltiple | FR-15 a FR-18; `DELETE /api/v1/users` con `ids`. |
| Tests para cada mensaje de error | «Matriz de errores»; criterio 14. |
| Estándares de seguridad | Sección «Seguridad»; D-11; D-10. |
| Paleta de `/demo` aplicada al alta | D-14; VIS-1, VIS-2, VIS-10; criterio 18. |

## Seguridad

- **SEC-1:** todos los endpoints exigen `auth:sanctum`; sin sesión, `401`.
- **SEC-2:** escrituras protegidas por CSRF de Sanctum; el frontend envía `X-XSRF-TOKEN`.
- **SEC-3:** contraseñas con el cast `hashed`; nunca se devuelven ni se registran.
- **SEC-4:** la contraseña generada sale una sola vez en el `201`; no se guarda en `localStorage` ni se vuelve a pedir.
- **SEC-5:** asignación masiva limitada: solo se asignan los campos validados (`name`, `email`, `password`); `email_verified_at` y `remember_token` se manipulan explícitamente.
- **SEC-6:** correo normalizado y unicidad validada en servidor además de la restricción de base de datos.
- **SEC-7:** el borrado es transaccional y todo o nada; nunca deja borrados parciales.
- **SEC-8:** no se puede borrar la propia cuenta.
- **SEC-9:** al cambiar una contraseña se rota `remember_token` y se revocan las sesiones de base de datos del afectado salvo la actual (D-11).
- **SEC-10:** los errores no exponen rutas, SQL ni clases del modelo; el `404` usa un mensaje propio.
- **SEC-11:** no se registran contraseñas ni cuerpos de petición en logs.
- **SEC-12:** el listado revela correos y estados solo a usuarios autenticados; el `422` de correo duplicado confirma la existencia de una cuenta a un administrador autenticado, lo cual es aceptable en este contexto.
- **SEC-13:** no se añade límite de peticiones específico: no hay superficie de fuerza bruta, la sesión y el CSRF ya filtran el acceso y el panel es de uso interno. Se revisará si aparece automatización o abuso.
- **SEC-14:** los diálogos de credenciales no vuelcan secretos al DOM más allá de lo visible y no los incluyen en atributos `title`, `aria-label` ni URLs.

## Supuestos

Si alguno no encaja, se corrige antes de implementar:

- El usuario de la sesión puede gestionar usuarios (D-3); los roles llegan en otra feature.
- Marcar como verificadas las cuentas creadas por el administrador es aceptable (D-7).
- 35 usuarios de demostración se suman al administrador; la pantalla mostrará 36.
- El orden más reciente primero es suficiente; no se pide ordenar por columnas.
- La contraseña generada se comunica en mano o por un canal externo; no hay envío de correos.
- El driver de sesión en producción es `database` (valor por defecto del proyecto); con otro driver la revocación de sesiones activas queda limitada al `remember_token`.
- No se necesita auditoría de cambios para esta feature.
