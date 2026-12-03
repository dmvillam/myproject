# Plan técnico · 004 Gestión de usuarios

> **Modificado por 006:** el alta pasa a exigir `role_id`, `UserAccountResource` incluye `role` y el detalle permite cambiar el rol con `{field:"role_id", value:"<id>"}`. Ver [`../006-roles/plan.md`](../006-roles/plan.md).
>
> Implementado según este plan. Se conserva como referencia técnica.
>
> Base: `spec/features/004-gestion-usuarios/spec.md`. Respeta la constitución: API REST versionada, Eloquent API Resources, controladores finos, Form Requests, tests con factories, sin dependencias nuevas.

## Enfoque

1. Añadir el CRUD de usuarios a la API con paginación en servidor, validación por Form Request y respuestas con `UserAccountResource`.
2. Sembrar 35 usuarios de demostración de forma idempotente y solo en `local`/`testing`.
3. Sustituir los datos simulados de `/users` por llamadas reales a la API desde un contenedor cliente.
4. Rehacer el encabezado (contador junto al subtítulo, botón de alta a la derecha), la tabla con paginación y los diálogos de alta, contraseña y borrado.
5. Persistir la edición en línea y el borrado con estados pesimistas, errores por campo y reconciliación de página.
6. Cubrir cada error del contrato con tests de backend y cerrar con Pint, PHPStan, PHPUnit, lint, typecheck y build.

## Decisiones

| Tema | Decisión | Motivo |
| --- | --- | --- |
| Rutas | `Route::apiResource` no aplica: se declaran a mano `index`, `store`, `update` (PATCH) y `destroy`. | El borrado es masivo por `ids`, no por recurso individual. |
| Actualización | `PATCH` parcial con campos opcionales. | D-1 de la spec; valida varios campos a la vez. |
| Respuestas | Envoltorio explícito `{users, meta}`, `{user}`, `{deleted}`. | Coherente con `{user}` de `/me`; evita `data/links/meta` genéricos. |
| Listado | `User::query()->orderByDesc('id')->paginate($perPage)`. | D-6; el alta aparece primero. |
| Transformación | `UserAccountResource` nueva; `UserResource` de `/me` no se toca. | No cambia el contrato de 001. |
| Validación | Un Form Request por operación, mensajes en español en `messages()`. | Tests por mensaje sin cambiar el locale global. |
| Borrado | Validación completa en `DeleteUsersRequest` + transacción con `lockForUpdate` y `SoftDeletes`. | Todo o nada, conserva la fila y libera el correo. |
| Contraseña generada | `Str::password(16)` siempre en el controlador; se envía con `UserCredentialsNotification`; la API devuelve `email_sent`. | D-2; el administrador ya no ve ni copia la contraseña. |
| Revocación | Acción `RevokeUserSessions` + rotación de `remember_token`. | D-11; testeable con el driver `database`. |
| 404 | `->missing()` en la ruta `PATCH`. | Mensaje propio sin exponer el modelo. |
| 401 | Render global de `AuthenticationException` solo para `api/*`. | Mensaje en español coherente con el panel. |
| Frontend | Contenedor cliente `UsersScreen`; tabla y diálogos presentacionales. | Estado y fetch en un solo sitio; páginas siguen siendo Server Components. |
| Fetch | `AbortController` + identificador de petición. | Evita respuestas fuera de orden al cambiar de página rápido. |
| Mutaciones | Pesimistas, sin optimismo. | D-12. |
| Errores | Mapa `errors.campo[]` → mensaje bajo el campo. | Contrato uniforme de Laravel. |
| Contraseña local | Generador propio con `crypto.getRandomValues`. | Sin dependencias; el servidor sigue siendo la autoridad. |
| Paleta | Paleta oficial de `/demo` registrada en `AGENTS.md` → «Paleta visual». | Regla general; la UI nueva de 004 debe usarla. |
| Tema y estilos | Tokens de la paleta en `:root`/`[data-theme="dark"]`; se añaden los que falten. | Sin colores fuera de la paleta. |
| Botón primario | Nueva clase `.button-action` con `--brand-active` y texto blanco; hover `--brand-active-hover`. | `.button-primary` sigue en verde para las pantallas existentes hasta la alineación global. |
| Botón de peligro | `.button-danger` con `--negative-strong` y texto blanco. | `--negative` (#e74c3c) no cumple 4.5:1 con blanco. |
| Edición de nombre/correo | Movida al modal de detalle; la tabla es de solo lectura. | Revisión de `prompt.md`: el listado no debe ser editable. |
| PATCH de un campo | Acepta `{field, value}` además de `{name}`/`{email}`/`{password}`; se normaliza a los campos canónicos. | El modal envía `field`/`value` sin duplicar validación ni unicidad. |
| CORS | `allowed_methods` incluye `PATCH` y `DELETE`. | Sin ellos el preflight bloqueaba edición y borrado en el navegador. |
| Soft delete | `deleted_at` + `SoftDeletes`; `deleted_at` oculta el registro de consultas y autenticación. | D-5; la fila se conserva. |
| Correo reutilizable | Índice único parcial en SQLite/PostgreSQL y columna generada `active_email` en MySQL. | D-15; la unicidad solo aplica a cuentas activas. |
| Toast | Componente `UserToast` fijo, entrada/salida suave, autocierre a 5 s, botón de cierre y región `aria-live` persistente. | D-16; aviso visual tras el borrado. |

### Alternativas descartadas

- **`PUT /user/{id}` con `{field, value}`:** no permite validar nombre y correo juntos ni expresar unicidad correctamente.
- **Paginación en cliente:** no escala y contradice el requisito de «gran cantidad de usuarios».
- **`data/links/meta` de Laravel:** obliga al frontend a leer URLs de paginación y mezcla dos convenciones de respuesta.
- **Borrado con `DELETE /users/{id}` por fila:** el requisito pide un único endpoint con `ids`.
- **Borrado físico:** pierde la auditoría y no permite reutilizar el correo; se descartó al pedir soft delete.
- **Generación de contraseña por el administrador:** obliga a mostrarla o copiarla; se descartó porque el correo es el canal acordado.

## Backend

### Archivos

```
backend/
├── app/
│   ├── Actions/
│   │   └── RevokeUserSessions.php          ← nuevo
│   ├── Http/
│   │   ├── Controllers/Api/V1/
│   │   │   └── UserController.php          ← nuevo
│   │   ├── Requests/Api/V1/
│   │   │   ├── ListUsersRequest.php        ← nuevo
│   │   │   ├── StoreUserRequest.php        ← nuevo
│   │   │   ├── UpdateUserRequest.php       ← nuevo
│   │   │   └── DeleteUsersRequest.php      ← nuevo
│   │   └── Resources/
│   │       └── UserAccountResource.php     ← nuevo
│   └── Models/User.php                     ← sin cambios
├── bootstrap/app.php                       ← render del 401 en api/*
├── database/seeders/
│   ├── DemoUsersSeeder.php                 ← nuevo
│   └── DatabaseSeeder.php                  ← invoca el nuevo seeder
├── routes/api.php                          ← cuatro rutas nuevas
└── tests/Feature/Api/V1/Users/
    ├── ListUsersTest.php                   ← nuevo
    ├── CreateUserTest.php                  ← nuevo
    ├── UpdateUserTest.php                  ← nuevo
    ├── DeleteUsersTest.php                 ← nuevo
    └── DemoUsersSeederTest.php             ← nuevo
```

Todos los archivos se crean con `php artisan make:` y `--no-interaction`.

### Rutas

```php
Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/users', [UserController::class, 'index']);
    Route::post('/users', [UserController::class, 'store']);

    Route::patch('/users/{user}', [UserController::class, 'update'])
        ->missing(fn () => response()->json(['message' => 'Usuario no encontrado.'], 404));

    Route::delete('/users', [UserController::class, 'destroy']);
});
```

Se mantienen las rutas existentes de `/login`, `/me` y `/logout`.

### `bootstrap/app.php`

```php
$exceptions->render(function (AuthenticationException $exception, Request $request) {
    if ($request->is('api/*')) {
        return response()->json(['message' => 'No autenticado.'], 401);
    }

    return null;
});
```

No altera el `401` del login, que lo construye `AuthController`.

### `UserController`

Fino: recibe Form Requests validados, delega la revocación y responde con el recurso.

```php
public function index(ListUsersRequest $request): JsonResponse
{
    $paginator = User::query()->orderByDesc('id')->paginate(
        $request->integer('per_page', 10),
    );

    return response()->json([
        'users' => UserAccountResource::collection($paginator->items())->resolve(),
        'meta' => [
            'current_page' => $paginator->currentPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'last_page' => $paginator->lastPage(),
            'from' => $paginator->firstItem(),
            'to' => $paginator->lastItem(),
        ],
    ]);
}
```

`store`:

- `$data = $request->validated();`
- `$password = Str::password(16);`
- Crear con `new User()`, asignar `name`, `email`, `password` y `email_verified_at = now()`; `save()`.
- Enviar `UserCredentialsNotification($password)`; si lanza, `report()` y `email_sent = false`.
- `201` con `['user' => new UserAccountResource($user), 'email_sent' => $emailSent]`.

`update`:

- `$user = $request->route('user');` (binding tipado `User $user` en la firma).
- Detectar si llega `password` antes de rellenar.
- Rellenar solo los campos presentes con `$user->fill($request->safe()->only([...]))`.
- Si hubo contraseña: `$user->setRememberToken(Str::random(60));` y `RevokeUserSessions::handle($user, $request->session()->getId())` después de `save()`.
- `200` con `['user' => new UserAccountResource($user)]`.

`destroy`:

- `$ids = $request->validated('ids');`
- `DB::transaction(function () use ($ids): void { ... })`:
  - `User::query()->whereIn('id', $ids)->lockForUpdate()->get()`.
  - Si la cuenta no coincide con `count($ids)`, lanzar `ValidationException::withMessages(['ids' => 'Uno de los usuarios ya no existe. Actualiza la lista.'])`.
  - `User::query()->whereIn('id', $ids)->delete()` (soft delete).
- `200` con `['deleted' => count($ids)]`.

### `UserAccountResource`

```php
/**
 * @mixin User
 */
class UserAccountResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'email_verified' => $this->email_verified_at !== null,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
```

### Form Requests

Reglas comunes:

- `authorize(): true`; la autenticación la resuelve el middleware.
- `prepareForValidation()` en `StoreUserRequest` y `UpdateUserRequest`: `trim` del nombre y `Str::lower(trim())` del correo.
- `messages()` devuelve exactamente los textos de la matriz de errores de la spec.

`ListUsersRequest`:

```php
'page' => ['sometimes', 'integer', 'min:1'],
'per_page' => ['sometimes', 'integer', Rule::in([5, 10, 25, 50, 100])],
```

`StoreUserRequest`:

```php
'name' => ['required', 'string', 'max:255'],
'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
'password' => ['nullable', 'string', 'min:8', 'max:255'],
```

`UpdateUserRequest`:

```php
'name' => ['sometimes', 'required', 'string', 'max:255'],
'email' => ['sometimes', 'required', 'string', 'email', 'max:255',
    Rule::unique('users', 'email')->ignore($this->route('user'))],
'password' => ['sometimes', 'required', 'string', 'min:8', 'max:255'],
```

`after()`: si no llega ninguno de los tres, añadir `payload` → «No hay cambios que guardar.».

`DeleteUsersRequest`:

```php
'ids' => ['required', 'array', 'min:1'],
```

`after()` concentra el resto bajo la clave `ids`:

1. Todos los elementos son enteros → «Cada identificador debe ser un número entero.».
2. Sin repetidos → «Hay identificadores repetidos.».
3. Todos existen en `users` → «Uno de los usuarios ya no existe. Actualiza la lista.».
4. No incluye `$this->user()->id` → «No puedes eliminar tu propia cuenta.».

Así la API devuelve siempre `errors.ids[0]` y el frontend no tiene que leer índices.

### `RevokeUserSessions`

```php
final class RevokeUserSessions
{
    public function handle(User $user, ?string $keepSessionId = null): void
    {
        if (config('session.driver') !== 'database') {
            return;
        }

        DB::connection(config('session.connection'))
            ->table(config('session.table', 'sessions'))
            ->where('user_id', $user->id)
            ->when($keepSessionId !== null, fn ($query) => $query->where('id', '!=', $keepSessionId))
            ->delete();
    }
}
```

- Con `session.driver = database` (valor del proyecto en local y producción) borra las sesiones del afectado.
- Con `array` en tests, el test configura el driver a `database`, inserta filas en `sessions` y verifica el borrado.

### `DemoUsersSeeder`

- Guarda de entorno: `if (! app()->environment(['local', 'testing'])) { return; }`.
- 35 iteraciones con correos `demo01@my.project` … `demo35@my.project`.
- `User::firstOrCreate(['email' => $email], [...])` con nombre, contraseña `12345678`, `email_verified_at` (`null` en múltiplos de 5) y `created_at`/`updated_at` escalonados.
- No modifica `admin@my.project`.
- `DatabaseSeeder::run()` llama a `AdminUserSeeder` y después a `DemoUsersSeeder`.

Comando de uso local:

```bash
php artisan db:seed --class=DemoUsersSeeder
```

### Tests

Convenciones: `RefreshDatabase`, `Tests\TestCase`, autenticación con `$this->actingAs($user)` (Sanctum usa el guard web en peticiones stateful), cabecera `Origin` cuando se pruebe el flujo real de login.

| Archivo | Casos |
| --- | --- |
| `ListUsersTest` | `401` sin sesión; `200` con sesión; orden `id` desc; 35 usuarios → 4 páginas y `meta` correcta; `per_page` 25; `per_page` inválido `422`; `page` 0/no numérico `422`; página fuera de rango devuelve lista vacía; no se exponen campos sensibles; fechas ISO y `email_verified` booleano. |
| `CreateUserTest` | `401`; alta con contraseña `201` y `Hash::check`; alta sin contraseña genera y la devuelve una vez; cadena vacía equivale a generar; nombre obligatorio; nombre > 255; correo obligatorio/inválido/> 255/duplicado; normalización de correo; contraseña < 8; contraseña > 255; `email_verified_at` relleno; respuesta sin contraseña ni `remember_token`; el usuario creado puede iniciar sesión con su contraseña. |
| `UpdateUserTest` | `401`; id inexistente `404` con mensaje propio; actualizar nombre; actualizar correo y normalizarlo; correo duplicado de otro usuario `422`; mismo correo propio `200`; nombre vacío/> 255; correo inválido; contraseña < 8; contraseña vacía `422`; cambio de contraseña rota `remember_token`; cambio de nombre no lo rota; cambio de contraseña borra las sesiones de `sessions` del afectado y conserva la actual; `PATCH` vacío `422` `payload`; respuesta sin contraseña. |
| `DeleteUsersTest` | `401`; borrar uno; borrar varios; `ids` ausente/no lista/vacío/no entero/repetido/inexistente/propio, cada uno con su mensaje; un id inexistente no borra ninguno (todo o nada); los `login_attempts` del usuario borrado quedan con `user_id = null`; respuesta `{deleted}`. |
| `DemoUsersSeederTest` | Crea 35; idempotente al ejecutarlo dos veces; no toca al administrador; no hace nada fuera de `local`/`testing`; correos únicos; estados de verificación mixtos. |

Cerrar con:

```bash
vendor/bin/pint --dirty --format agent
composer run types:check
php artisan test --compact tests/Feature/Api/V1/Users
```

Después, `composer run test` para la suite completa.

## Frontend

### Archivos

```
frontend/
├── app/(app)/(shell)/users/page.tsx        ← metadata + <UsersScreen />
├── components/
│   ├── Icon.tsx                            ← añade "plus" y "copy"
│   └── users/
│       ├── UsersScreen.tsx                 ← nuevo: estado, fetch, mutaciones
│       ├── UsersHeader.tsx                 ← nuevo: título, contador y alta
│       ├── UsersSelectionBar.tsx           ← nuevo: selección y borrado múltiple
│       ├── UsersTable.tsx                  ← reescrito: presentacional
│       ├── UserRow.tsx                     ← adaptado: acciones reales
│       ├── InlineEdit.tsx                  ← reescrito: guardado y errores
│       ├── UsersPagination.tsx             ← nuevo
│       ├── UserCreateDialog.tsx            ← nuevo
│       ├── UserPasswordDialog.tsx          ← nuevo
│       ├── UserDetailDialog.tsx            ← adaptado: botón de contraseña
│       ├── UserToast.tsx                    ← nuevo: aviso emergente accesible
│       └── ConfirmDialog.tsx               ← nuevo: confirmación reutilizable
├── lib/
│   ├── api.ts                              ← errores de validación + escritura con reintento 419
│   ├── users.ts                            ← nuevo: tipos, constantes y llamadas
│   ├── password.ts                         ← nuevo: generador local
│   └── session.tsx                         ← añade actualización del usuario de sesión
├── data/users.ts                           ← se elimina
└── app/globals.css                         ← estilos nuevos y ajustes responsive
```

`app/(app)/(shell)/users/page.tsx` sigue siendo Server Component (solo metadatos) y renderiza `UsersScreen`.

### Tipos y API (`lib/users.ts`)

```ts
export const PER_PAGE_OPTIONS = [5, 10, 25, 50, 100] as const;
export type PerPage = (typeof PER_PAGE_OPTIONS)[number];
export const DEFAULT_PER_PAGE: PerPage = 10;

export type DirectoryUser = {
  id: number;
  name: string;
  email: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
};

export type UsersMeta = {
  currentPage: number;
  perPage: number;
  total: number;
  lastPage: number;
  from: number | null;
  to: number | null;
};
```

Funciones:

- `listUsers({ page, perPage, signal }): Promise<{ users: DirectoryUser[]; meta: UsersMeta }>`.
- `createUser({ name, email, password }): Promise<{ user: DirectoryUser; generatedPassword: string | null }>`.
- `updateUser(id, patch): Promise<DirectoryUser>`.
- `deleteUsers(ids): Promise<number>`.

Todas las escrituras:

1. `await ensureCsrfCookie()`.
2. `apiFetch` con `credentials: "include"`.
3. Si `ApiError.status === 419`, renovar CSRF y reintentar una vez.
4. Si `ApiError.status === 401`, propagar un error marcado para que la pantalla muestre el enlace al login.

La conversión `snake_case` → `camelCase` se hace solo aquí; los componentes nunca ven `snake_case`.

### `lib/api.ts`

- `getValidationErrors(error: unknown): Record<string, string[]>`: comprueba `payload.errors` sin `any`, descarta valores que no sean listas de cadenas.
- `getErrorMessage(error: unknown, fallback: string): string`: usa `payload.message` cuando exista.
- `apiWrite(path, init)`: `ensureCsrfCookie` + reintento único en `419`, reutilizable por las cuatro mutaciones.

No cambia el comportamiento de `login`, `me` ni `logout`.

### `lib/password.ts`

- `generatePassword(length = 16): string` con `crypto.getRandomValues` y rechazo de valores fuera de rango para evitar sesgo.
- Alfabeto sin caracteres ambiguos (`l`, `I`, `1`, `O`, `0`).
- Garantiza al menos una minúscula, una mayúscula, un dígito y un símbolo, y mezcla con Fisher–Yates usando bytes aleatorios.
- Si `crypto` no está disponible, lanza un error controlado y la UI muestra «No se pudo generar la contraseña; escríbela manualmente.».

### `lib/session.tsx`

- Mantiene `useSession(): AuthUser`.
- Añade `useSessionUpdater(): (user: AuthUser) => void` para que, si el administrador edita su propio nombre o correo, la barra superior se actualice sin recargar.

### `UsersScreen`

Estado:

```ts
type LoadState = "loading" | "ready" | "error";

const [users, setUsers] = useState<DirectoryUser[]>([]);
const [meta, setMeta] = useState<UsersMeta | null>(null);
const [page, setPage] = useState(1);
const [perPage, setPerPage] = useState<PerPage>(DEFAULT_PER_PAGE);
const [state, setState] = useState<LoadState>("loading");
const [loadError, setLoadError] = useState<string | null>(null);
const [sessionExpired, setSessionExpired] = useState(false);
const [selected, setSelected] = useState<Set<number>>(new Set());
const [editing, setEditing] = useState<{ userId: number; field: "name" | "email" } | null>(null);
const [detailUser, setDetailUser] = useState<DirectoryUser | null>(null);
const [passwordUser, setPasswordUser] = useState<DirectoryUser | null>(null);
const [createOpen, setCreateOpen] = useState(false);
const [deleteTarget, setDeleteTarget] = useState<{ ids: number[]; label: string } | null>(null);
const [notice, setNotice] = useState("");
```

Carga:

- `useEffect` sobre `page` y `perPage`.
- `AbortController` + `requestId` para descartar respuestas antiguas.
- Al cambiar `perPage`, `setPage(1)` y limpiar selección (D-13).
- Al cambiar de página, limpiar selección y edición.

Mutaciones:

- `handleCreate`: `createUser`, luego `load(1, perPage)`; cierra el diálogo y anuncia.
- `handleInlineSave`: `updateUser`, actualiza la fila en `users` con la respuesta; si es el usuario de la sesión, `updateSession`; en error, relanza para que `InlineEdit` lo muestre; si `404`, recarga y anuncia.
- `handlePassword`: `updateUser(id, { password })`; cierra, anuncia y, si es el propio usuario, no toca el resto.
- `handleDelete`: `deleteUsers(ids)`; calcula la página destino:

```ts
const totalAfter = (meta?.total ?? 0) - deleted;
const lastPageAfter = Math.max(1, Math.ceil(totalAfter / perPage));
const targetPage = Math.min(page, lastPageAfter);
setSelected(new Set());
setDetailUser(null);
await load(targetPage, perPage);
```

- `401` en cualquier llamada → `setSessionExpired(true)` y panel con enlace a `/login?next=/users`.
- `419` persistente → mensaje que pide recargar.

Render:

```tsx
<section className="users-page" aria-labelledby="users-title">
  <UsersHeader
    total={meta?.total ?? null}
    onCreate={() => setCreateOpen(true)}
  />
  <p className="sr-only" role="status" aria-live="polite">{notice}</p>

  {selected.size > 0 && meta ? <UsersSelectionBar ... /> : null}

  {state === "loading" ? <UsersTableSkeleton /> : null}
  {state === "error" ? <UsersError ... /> : null}
  {state === "ready" && sessionExpired ? <SessionExpired /> : null}
  {state === "ready" && !sessionExpired ? (
    users.length === 0 ? <UsersEmpty onCreate={...} /> :
    <>
      <UsersTable ... />
      <UsersPagination ... />
    </>
  ) : null}

  <UserCreateDialog ... />
  <UserDetailDialog ... />
  <UserPasswordDialog ... />
  <ConfirmDialog ... />
</section>
```

### `UsersHeader`

- `<h1>Usuarios</h1>`.
- Fila con `<p>Gestiona las cuentas con acceso al panel.</p>` y la píldora `{total} usuario(s)`.
- Botón `<button className="button button-action">` con icono `plus` y texto «Nuevo usuario».
- Mientras `total === null`, la píldora muestra «—» con `aria-label="Cargando total de usuarios"`.
- Singular/plural: `total === 1 ? "usuario" : "usuarios"`.

### `UsersTable`

Presentacional:

- Recibe `users`, `selected`, `editing`, `currentUserId` y callbacks.
- Conserva `caption`, `thead`, `th scope`, `role="region"` y `tabIndex={0}`.
- Cabecera con checkbox global: selecciona solo la página visible; el estado indeterminado se aplica en un efecto.
- Columnas: selección, nombre, correo, estado, alta, acciones.
- Fila del usuario de la sesión: papelera `disabled` con `aria-label="No puedes borrar tu propia cuenta"`.
- Sin datos: no se renderiza la tabla; `UsersEmpty` muestra «No hay usuarios todavía.» y un botón de alta.

### `UserRow`

- Nombre y correo con `CellButton` (doble clic o Enter) → `onStartEdit`.
- `InlineEdit` recibe `onSubmit` que devuelve `Promise<void>`.
- Ver → `onView`; borrar → `onDelete` (abre confirmación).
- Estado y fecha sin cambios de formato.

### `InlineEdit`

- Estado `draft`, `saving`, `error`.
- Enter o blur: si el valor no cambió, cancela; si está vacío, error local «El nombre no puede estar vacío.» / «El correo no puede estar vacío.»; si no, `saving = true` y `await onSubmit(draft)`.
- Éxito: el padre cierra la edición y actualiza la fila.
- Error: `saving = false`, `error = mensaje`, `aria-invalid`, mensaje bajo el campo y el editor sigue abierto con el valor escrito.
- Escape: cancela siempre; si está guardando, ignora.
- Evita doble envío con el flag `saving`.

### Diálogos

`UserCreateDialog`:

- `<dialog>` con `aria-labelledby`; se abre con `showModal()` desde una ref.
- Campos: nombre (`maxLength 255`) y correo (`type="email"`, `maxLength 255`). No hay campo de contraseña.
- Texto de ayuda: «Enviaremos la contraseña a este correo al crear la cuenta.».
- `noValidate`; validación local mínima antes de enviar (presencia, email, máximo).
- Envío: `saving`, botón deshabilitado, errores por campo desde `getValidationErrors`.
- Éxito: confirmación con nombre y correo; indica que la contraseña se envió por correo. Si `emailSent` es `false`, advierte del fallo y sugiere «He olvidado mi contraseña». No hay vista de credenciales ni botones de copia.

`UserPasswordDialog`:

- Se abre desde el detalle; `<dialog>` apilado en la capa superior.
- Un campo de contraseña con las mismas ayudas (generar, mostrar, copiar).
- Envío con `PATCH { password }`; en éxito cierra y anuncia «Contraseña actualizada.».
- No muestra la contraseña actual.

`UserDetailDialog`:

- Conserva los datos actuales.
- Añade el botón «Cambiar contraseña» junto a «Cerrar».
- La fecha de «Última actualización» se refresca con la fila actual.

`ConfirmDialog`:

- Props: `open`, `title`, `message`, `confirmLabel`, `pending`, `error`, `onConfirm`, `onCancel`.
- `<dialog>` con foco inicial en «Cancelar», botón de confirmación con clase `button button-danger`.
- Mientras `pending`, ambos botones deshabilitados.
- `error` se muestra dentro del diálogo y se anuncia.

### `UsersPagination`

- `<footer className="users-pagination">`.
- Texto «Mostrando {from}–{to} de {total}».
- `<nav aria-label="Paginación de usuarios">` con:
  - «Anterior» y «Siguiente» deshabilitados en los extremos.
  - Páginas con ventana compacta: primera, última, actual ±1 y elipsis.
  - `aria-current="page"` en la actual.
- `<label>` «Usuarios por página» + `<select>` con `PER_PAGE_OPTIONS`.
- Al cambiar: `setPerPage`, `setPage(1)`.
- Si `meta.from`/`to` son `null`, mostrar «Sin resultados».

### Estilos

Añadir en `globals.css`:

- `users-head-main`, `users-head-meta`, `users-head-actions`.
- `users-selection`, `users-selection-copy`, `users-selection-actions`.
- `users-pagination`, `users-range`, `pagination-pages`, `pagination-page`, `pagination-page.is-current`, `pagination-ellipsis`, `users-per-page`.
- `users-empty`, `users-error`, `users-loading`, `skeleton-row`.
- `form-grid`, `form-field`, `form-label`, `form-input`, `form-hint`, `form-error`, `form-error-banner`.
- `password-input`, `password-actions`, `icon-text-button`, `secret-once`, `secret-value`.
- `button-danger`, `button-action`, `button-ghost`.
- `inline-edit`, `inline-edit-error`.
- `user-dialog` se reutiliza; añadir `max-block-size: min(90vh, 720px)`, `overflow: auto` en el cuerpo y `overscroll-behavior: contain`.

Reglas:

- Solo tokens; `--brand-active`, `--brand-active-hover`, `--negative-strong` y `--on-warning` se añaden en `:root` y `[data-theme="dark"]` si no existen.
- Sin estilos inline salvo valores calculados.
- `prefers-reduced-motion` en las transiciones nuevas.

#### Paleta aplicada (referencia `/demo`)

La UI nueva usa la paleta registrada en `AGENTS.md` → «Paleta visual»:

- `--brand` `#4680ff`: enlaces, iconos activos, foco e indicadores.
- `--brand-strong` `#3c6dd9`: hover.
- `--brand-active` `#3866cc` / `--brand-active-hover` `#3560bf`: fondo del botón «Nuevo usuario» y estados pressed/hover (5.33:1 y 5.87:1 con blanco).
- `--brand-soft` `#edf2ff`: fondos de selección, insignias y hover de filas.
- `--canvas` `#f4f7fa`, `--surface` `#ffffff`, `--surface-2` `#f3f5f7`, `--line` `#f1f1f1`, `--line-strong` `#dbe0e5`.
- `--ink` `#1d2630`, `--ink-soft` `#5b6b79`.
- `--on-action` `#ffffff`: texto de botones con relleno fijo (acción y peligro).
- `--positive` `#2ecc71` / `--positive-strong` `#1e7e45`; `--warning` `#f1c40f` / `--on-warning` `#131920`; `--negative` `#e74c3c` / `--negative-strong` `#b4472e`.

Receta del botón «Nuevo usuario»:

```css
.button-action {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 16px;
  border: 0;
  border-radius: 6px;
  background: var(--brand-active);
  color: var(--on-action);
  font-size: 14px;
  font-weight: 600;
}

.button-action:hover {
  background: var(--brand-active-hover);
}

.button-action:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}
```

Reglas:

- Ningún hex en TSX; los valores viven en `globals.css`.
- `#4680ff` no se usa como fondo con texto blanco pequeño; para eso está `--brand-active`.
- El botón de borrado usa `.button-danger` con `--negative-strong` y texto blanco.
- Las insignias de estado existentes conservan sus tokens actuales; no se remapean en 004.
- `--focus` se alinea a `#4680ff` en claro y `#6ea8fe` en oscuro si sigue en verde; el anillo debe cumplir 3:1 sobre el lienzo.
- La migración del resto de tokens verdes de la app (marca, barra lateral, lienzo) queda fuera de 004 y se hará en una tarea de alineación visual.

### Responsive

| Breakpoint | Comportamiento |
| --- | --- |
| ≥ 1025 px | Encabezado en una línea; paginación en una fila (rango, páginas, selector). |
| ≤ 1024 px | Se mantiene la barra lateral deslizante de 002; la tabla no genera scroll horizontal. |
| ≤ 760 px | Encabezado apilado; botón de alta a la izquierda; paginación en dos filas; tabla apilada existente. |
| ≤ 520 px | Botón «Nuevo usuario» a ancho completo; diálogos a ancho completo con margen; controles de página compactos. |

### Accesibilidad

- Diálogos nativos; foco al primer campo o al botón seguro; retorno al disparador.
- Errores con `aria-invalid`/`aria-describedby`; resumen en `aria-live`.
- Avisos de mutación en una sola región `aria-live="polite"`.
- Paginación con `nav`, `aria-current` y `disabled` real.
- Contraste y foco visible en ambos temas.

## Verificación

Backend:

```bash
vendor/bin/pint --dirty --format agent
composer run types:check
php artisan test --compact tests/Feature/Api/V1/Users
composer run test
php artisan route:list --path=api
```

Frontend:

```bash
npm run lint
npm run typecheck
npm run build
```

Manual contra la API local:

1. `php artisan db:seed --class=DemoUsersSeeder` y comprobar 36 usuarios.
2. Login, carga de `/users`, cambio de página y de `per_page`.
3. Alta sin contraseña: comprobar el correo en Mailpit y iniciar sesión con la contraseña recibida.
4. Alta con nombre vacío, correo duplicado y `password` enviada.
5. Edición de nombre y correo; recargar y comprobar persistencia; correo duplicado.
6. Cambio de contraseña y verificación de que la anterior ya no inicia sesión.
7. Borrado individual, múltiple y de la última fila de la última página; comprobar el toast y el soft delete en base de datos.
8. Intento de autoborrado (UI deshabilitada y API `422`).
9. Sesión expirada (borrar cookie o reiniciar sesión en otro navegador) → enlace al login.
10. 1440, 1024, 760 y 390 px; tema claro y oscuro; teclado y lector de pantalla.
11. DevTools: las llamadas son solo a `/api/v1/users`, `/api/v1/me` y `/sanctum/csrf-cookie`; ninguna ruta de Laravel hardcodeada fuera de `env.ts`.
12. Paleta: el botón «Nuevo usuario» es azul (`#3866cc`), no verde; hover `#3560bf`; texto blanco con 4.5:1 o más; ningún hex en TSX; el botón de peligro usa `#b4472e`. Comparar visualmente con `/demo`.

Al cerrar: actualizar `spec/README.md`, `spec/constitution/roadmap.md` y marcar `tasks.md`.

## Orden de implementación

1. Backend: rutas, `UserAccountResource`, `UserController::index` y `ListUsersTest`.
2. `StoreUserRequest`, `store` y `CreateUserTest` (incluida la contraseña generada).
3. `UpdateUserRequest`, `RevokeUserSessions`, `update` y `UpdateUserTest`.
4. `DeleteUsersRequest`, `destroy` y `DeleteUsersTest`.
5. Render del `401` en `bootstrap/app.php`; revisar que `/login`, `/me` y `/logout` siguen igual.
6. `DemoUsersSeeder`, `DatabaseSeeder` y `DemoUsersSeederTest`; ejecutar el seeder local.
7. Frontend: `lib/users.ts`, `lib/api.ts`, `lib/password.ts` y tipos.
8. `UsersScreen` con carga, paginación y estados; eliminar `data/users.ts`.
9. `UsersHeader` y `UsersPagination` con estilos y responsive.
10. Alta (`UserCreateDialog`) con generación, copia y vista de credenciales.
11. Edición en línea persistida con errores.
12. Detalle y cambio de contraseña.
13. Borrado individual y múltiple con `ConfirmDialog` y `UsersSelectionBar`.
14. Autoprotección, sesión expirada, 419 y reconciliación de página.
15. Accesibilidad, temas, breakpoints y verificación completa.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| Devolver una contraseña en la API | Ya no se devuelve: viaja solo en el correo al usuario. |
| El administrador pierde la contraseña generada | No la necesita; el usuario la recibe por correo y puede recuperarla con 005. |
| Respuestas fuera de orden al paginar rápido | `AbortController` + `requestId`. |
| Borrado parcial si un id desaparece entre validación y ejecución | Transacción con `lockForUpdate` y `422` si la cuenta no coincide. |
| Edición en línea que pierde lo escrito | El editor permanece abierto y conserva el borrador ante error. |
| Autoborrado accidental | UI deshabilitada + `422` en la API. |
| Cambio de contraseña sin cerrar sesiones | Rotación de `remember_token` + revocación en driver `database`. |
| Seeder duplicado en cada `db:seed` | `firstOrCreate` por correo e idempotencia testeada. |
| Tabla vacía tras borrar la última fila | Cálculo de `lastPageAfter` y recarga de la página destino. |
| Mensajes de validación en inglés | `messages()` por Form Request, sin tocar el locale global. |
| PHPStan con recursos y paginadores | `resolve()` explícito y tipos PHPDoc en el recurso y el controlador. |
| `dialog` apilados (detalle + contraseña) | Ambos nativos en la capa superior; foco gestionado y Escape cierra solo el superior. |
| Contador desincronizado | Siempre desde `meta.total` y recarga tras mutaciones. |
| Correo de credenciales no enviado | La cuenta se crea igualmente, se registra el error y `email_sent: false` permite avisar al administrador. |
| Correo duplicado tras borrar | Índice único parcial / columna generada y validación `whereNull('deleted_at')`. |

## Revisión 1 · Correcciones de `prompt.md`

1. **Borrado bloqueado por CORS.** `backend/config/cors.php` solo permitía `GET`, `POST` y `OPTIONS`. El preflight de `DELETE` y `PATCH` fallaba en el navegador y `getErrorMessage` caía en el texto genérico «No se pudieron eliminar los usuarios». Se añadieron `PATCH` y `DELETE` a `allowed_methods`; los tests de API ya cubrían el borrado, pero no el preflight del navegador.
2. **Botón «Nuevo usuario» alineado abajo.** `.users-head` pasa de `align-items: flex-start` a `flex-end`; en escritorio el botón queda alineado con la base del título y el subtítulo. A 760 px se mantiene el apilado existente.
3. **Tabla de solo lectura.** `UserRow` deja de renderizar `InlineEdit` y botones de celda; nombre y correo son texto. Se eliminan de la tabla los props de edición y el estado `editing` de `UsersScreen`.
4. **Edición en el modal de detalle.** `UserDetailDialog` guarda `editingField` local, muestra `InlineEdit` con el valor anterior y guarda en `blur` o Enter. `UsersScreen@saveUserField` llama a `updateUserField` (`PATCH {field, value}`), actualiza la fila, el modal y la sesión si es el usuario actual. Escape cancela sin petición; el error de validación mantiene el editor abierto.
5. **Contrato `{field, value}`.** `UpdateUserRequest::prepareForValidation` mapea `field` (`name`/`email`) y `value` al campo canónico antes de validar; `after()` valida el campo y el valor. Se conserva el `PATCH` parcial y el cambio de contraseña.
6. **Documentación y verificación.** Se añadieron tests de la notación `{field, value}`, se actualizaron spec, plan, tareas y estado; se ejecutaron Pint, PHPStan, tests de usuarios, lint, typecheck y build.

## Revisión 2 · Correcciones de `prompt.md`

1. **Soft delete.** Migración `add_soft_deletes_and_active_email_to_users_table`, trait `SoftDeletes` en `User` y `@property Carbon|null $deleted_at`. El borrado individual y múltiple actualiza `deleted_at`; el listado, la autenticación, la recuperación y el `PATCH` excluyen las cuentas borradas. `LoginAttempt` conserva el `user_id`.
2. **Correo reutilizable.** Se elimina el índice único global de `email`. En SQLite/PostgreSQL se crea un índice único parcial limitado a `deleted_at IS NULL`; en MySQL, una columna generada `active_email` (`CASE WHEN deleted_at IS NULL THEN email ELSE NULL END`) con índice único. `StoreUserRequest` y `UpdateUserRequest` usan `Rule::unique(...)->whereNull('deleted_at')`.
3. **Contraseña siempre generada.** `StoreUserRequest` deja de aceptar `password` (respuesta `422` si llega no vacío). `UserController@store` genera `Str::password(16)`, guarda el hash y envía `UserCredentialsNotification` con el correo, la contraseña y el enlace de acceso. La respuesta `201` devuelve `email_sent` y nunca la contraseña.
4. **Frontend del alta.** `UserCreateDialog` pierde el campo de contraseña, «Generar», «Mostrar/Ocultar» y «Copiar». Solo pide nombre y correo; la confirmación indica que las credenciales se enviaron por correo y advierte si `email_sent` es `false`.
5. **Toast de borrado.** Nuevo `UserToast` con entrada y salida suaves, autocierre a 5 s, botón «Cerrar aviso» y animación desactivada con `prefers-reduced-motion`; el mensaje se anuncia en una región `aria-live` persistente. `UsersScreen` lo usa para el resultado de borrados, altas, ediciones y cambios de contraseña.
6. **Documentación y verificación.** Tests nuevos de soft delete, exclusión del listado, correo reutilizable, contraseña prohibida y credenciales por notificación. Verificado en MySQL local y con PHPUnit sobre SQLite, además de Pint, PHPStan, lint, typecheck y build.

## Revisión 3 · Animación del toast

1. **Entrada y salida suaves.** `UserToast` añade el estado `leaving`; la entrada usa `toast-in` (opacidad 0 y `translateY(10px)` → posición final) y la salida `toast-out` (posición final → opacidad 0 y `translateY(10px)`), ambas de 0.22 s.
2. **Autocierre a 5 s.** El temporizador inicia la salida a los 5 segundos y desmonta el toast al terminar la animación. El botón «Cerrar aviso» ejecuta la misma salida; una ref evita dobles cierres.
3. **Movimiento reducido.** Con `prefers-reduced-motion: reduce`, el toast se desmonta sin esperar animación y el CSS desactiva `toast-in`/`toast-out`.
4. **Documentación y verificación.** Se actualizaron spec, plan y tareas; lint, typecheck y build pasan.
