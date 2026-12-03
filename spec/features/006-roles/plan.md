# Plan técnico · 006 Sistema, roles y asignación de usuarios

> **Estado:** implementado y verificado con Pint, PHPStan, 192 tests de PHPUnit, lint, typecheck y build.
>
> Base: [`spec.md`](./spec.md). Respeta la constitución: API REST versionada, Eloquent API Resources, controladores finos, Form Requests, tests con factories, sin dependencias nuevas y sin permisos inventados.

## Enfoque

1. Crear el modelo `Role`, su migración, factory y seeder, y añadir `role_id` a `users` con backfill.
2. Exponer el CRUD de roles en `/api/v1` con validación por Form Request y respuestas con `RoleResource`.
3. Asignar `Administrador` al usuario id 1 y `Operario` al resto; el alta del panel exige `role_id` y el registro de Fortify sigue asignando `Operario`.
4. Ampliar `POST /api/v1/users` con `role_id` obligatorio y `PATCH /api/v1/users/{id}` con `{ field: "role_id", value: "<id>" }`; incluir `role` en `UserAccountResource`.
5. Añadir `role` a `UserResource`, `/api/v1/me` y login, y mostrar el rol real en la barra superior.
6. Convertir la entrada plana «Usuarios» de la barra lateral en la divulgación «Sistema» con dos enlaces.
7. Construir `/roles` con un contenedor cliente: listado, alta, edición y borrado individual con confirmación.
8. Añadir el selector de rol al alta y al detalle de usuario, cargando el catálogo desde `/api/v1/roles`.
9. Reutilizar el diálogo de confirmación y el toast existentes, sin duplicar componentes.
10. Cerrar con tests de cada error del contrato, Pint, PHPStan, PHPUnit, lint, typecheck y build.

## Decisiones

| Tema | Decisión | Motivo |
| --- | --- | --- |
| Rutas | `Route::get/post/put/delete` declaradas a mano, no `apiResource`. | El contrato usa `PUT` y una ruta de borrado por id; no hace falta el resource completo. |
| Respuestas | `{roles}`, `{role}` y `204` al borrar. | Coherente con `{users}`, `{user}` y el resto del panel. |
| Orden | `Role::query()->orderBy('id')`. | D-8: del más antiguo al más reciente. |
| Paginación | Ninguna. | El catálogo de roles es pequeño y el prompt lo excluye. |
| Borrado | Físico, en transacción, con comprobación de usuarios activos. | D-5; sin `SoftDeletes`. |
| Rol por defecto | Constantes `Role::ADMINISTRATOR_ID = 1` y `Role::OPERATOR_ID = 2`; backfill, seeders y Fortify las usan. El alta del panel exige `role_id` y no aplica un valor por defecto en servidor. | D-4, D-10; el formulario preselecciona Operario, pero el cliente debe enviar el rol elegido. |
| Backfill | Migración con `DB::table('users')` después de añadir `role_id`. | Garantiza la asignación en instalaciones existentes sin depender de `db:seed`. |
| Roles base | Insertados en la migración con id 1 y 2 y repetidos con `insertOrIgnore` en `RoleSeeder`. | Instalación nueva y `db:seed` idempotente sin pisar nombres editados. |
| Nombre único | `Rule::unique` exacto + comprobación `LOWER(name)` en `after()`. | MySQL ya compara sin distinguir mayúsculas; SQLite no. |
| Actualización | `PUT` con reemplazo completo; `description` ausente se guarda como `null`. | D-7; semántica de reemplazo pedida con `PUT`. |
| CORS | Añadir `PUT` a `allowed_methods` en `backend/config/cors.php`. | Sin él, el preflight del navegador bloquea la edición aunque la API funcione por consola. |
| `users_count` | `withCount('users')`; el ámbito de `SoftDeletes` excluye cuentas borradas. | D-9; el dato coincide con el listado de usuarios. |
| UI de borrado | Botón deshabilitado si `users_count > 0`; la API vuelve a validar. | Evita el error obvio y cubre carreras. |
| Barra lateral | «Sistema» es un `button` con submenú de enlaces, no un `role="menu"`. | Accesibilidad y semántica de navegación. |
| Frontend | Server Component de página + `RolesScreen` cliente. | Mantiene el patrón de 004. |
| Fetch | `AbortController` en cada carga. | Evita respuestas fuera de orden al recargar. |
| Mutaciones | Pesimistas; sin optimismo. | Consistencia con 004 y errores visibles. |
| Estado del submenú | Abierto por defecto si la ruta es `/users` o `/roles`; se puede plegar. | D-1, FR-3. |
| Toast y confirmación | Extraer `ConfirmDialog` y `UserToast` a `components/ui/` y actualizar imports de 004. | Reutilización sin duplicar; cambio sin comportamiento. |
| Icono de editar | Añadir `edit` al mapa de `Icon.tsx`. | No hay icono de lápiz y no se añaden librerías. |
| Alta con rol | `StoreUserRequest` exige `role_id` entero y existente; `UserCreateDialog` añade un `<select>` obligatorio. | D-16; evita cuentas sin rol. |
| Detalle con rol | `UserAccountResource` incluye `role`; `UserDetailDialog` añade un `<select>` que guarda con `{field,value}`. | D-17, D-18; cambio inmediato sin botón extra. |
| Catálogo en usuarios | `UsersScreen` carga `GET /api/v1/roles` en paralelo y comparte el resultado con los dos diálogos. | D-19; evita dos cargas y permite reintentar. |
| Columna Rol | `UsersTable` añade una columna «Rol» entre correo y estado; `UserRow` pinta el nombre o «Sin rol». | D-20; el rol queda visible sin abrir el detalle. |
| Rol de sesión | `UserResource` añade `role`; `AuthController` carga la relación; `AuthUser` y `UserMenu` lo usan. | D-21; la barra superior deja de mostrar un texto fijo. |
| CSS | Reutilizar estructura de `.users-page`, `.users-head`, `.table-wrapper` y `.user-dialog`; añadir solo lo específico de roles, selectores y submenú. | Evita duplicar estilos y mantiene la coherencia visual. |

### Alternativas descartadas

- **Tabla `permissions` o pivote de permisos:** fuera de alcance; los permisos se definirán en otra feature.
- **`role` como cadena en `users`:** impide renombrar roles sin actualizar usuarios y no tiene integridad referencial.
- **Muchos a muchos usuario-rol:** el prompt describe un rol por usuario y no pide múltiples perfiles.
- **Borrado en cascada de usuarios al borrar un rol:** destruye cuentas; se bloquea el borrado con `422`.
- **`role_id` no nullable:** obliga a tener siempre el rol por defecto y complica instalaciones antiguas; se usa nullable con backfill.
- **`PATCH` en lugar de `PUT`:** el prompt pide explícitamente `PUT`.
- **Paginación en cliente:** innecesaria para un catálogo pequeño y contradice el requisito de no paginar.
- **Menú desplegable con `role="menu"`:** un menú ARIA obliga a gestionar flechas y focus roving; aquí es navegación, no un menú de comandos.

## Backend

### Archivos

```text
backend/
├── app/
│   ├── Http/
│   │   ├── Controllers/Api/V1/
│   │   │   ├── AuthController.php              ← role en login/me
│   │   │   ├── RoleController.php              ← nuevo
│   │   │   └── UserController.php              ← role_id en alta/edición
│   │   ├── Requests/Api/V1/
│   │   │   ├── StoreRoleRequest.php            ← nuevo
│   │   │   ├── UpdateRoleRequest.php           ← nuevo
│   │   │   ├── StoreUserRequest.php            ← exige role_id
│   │   │   └── UpdateUserRequest.php           ← field role_id
│   │   └── Resources/
│   │       ├── RoleResource.php                ← nuevo
│   │       ├── UserAccountResource.php         ← añade role
│   │       └── UserResource.php                ← role en /me y login
│   ├── Actions/Fortify/
│   │   └── CreateNewUser.php                   ← asigna Operario
│   └── Models/
│       ├── Role.php                            ← nuevo
│       └── User.php                            ← relación y fillable
├── database/
│   ├── factories/
│   │   ├── RoleFactory.php                     ← nuevo
│   │   └── UserFactory.php                     ← estado con rol
│   ├── migrations/
│   │   ├── ..._create_roles_table.php          ← nueva
│   │   └── ..._add_role_id_to_users_table.php  ← nueva
│   └── seeders/
│       ├── RoleSeeder.php                      ← nuevo
│       ├── AdminUserSeeder.php                 ← asigna Administrador
│       ├── DemoUsersSeeder.php                 ← asigna Operario
│       └── DatabaseSeeder.php                  ← invoca RoleSeeder
├── config/cors.php                             ← añade PUT
├── routes/api.php                              ← cinco rutas nuevas
└── tests/Feature/Api/V1/
    ├── Roles/
    │   ├── ListRolesTest.php                   ← nuevo
    │   ├── CreateRoleTest.php                  ← nuevo
    │   ├── ShowRoleTest.php                    ← nuevo
    │   ├── UpdateRoleTest.php                  ← nuevo
    │   ├── DeleteRoleTest.php                  ← nuevo
    │   ├── RoleSeederTest.php                  ← nuevo
    │   └── UserRoleAssignmentTest.php          ← nuevo
    └── Users/                                  ← tests actualizados
        ├── ListUsersTest.php
        ├── CreateUserTest.php
        └── UpdateUserTest.php
```

Todos los archivos se crean con `php artisan make:` y `--no-interaction`, salvo los cambios en archivos existentes.

### Rutas

```php
Route::middleware('auth:sanctum')->group(function (): void {
    // Rutas existentes de /login, /me, /logout y /users.

    Route::get('/roles', [RoleController::class, 'index']);
    Route::post('/roles', [RoleController::class, 'store']);

    Route::get('/roles/{role}', [RoleController::class, 'show'])
        ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));

    Route::put('/roles/{role}', [RoleController::class, 'update'])
        ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));

    Route::delete('/roles/{role}', [RoleController::class, 'destroy'])
        ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));
});
```

Se mantienen las rutas existentes y el render global del `401` en `bootstrap/app.php`.

### CORS

`backend/config/cors.php` pasa de `['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS']` a `['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']`. Sin `PUT`, el preflight de `PUT /api/v1/roles/{id}` falla en el navegador cuando frontend y API no comparten origen (por ejemplo, `localhost:3000` → `localhost:8000`). Se añade un test que comprueba `Access-Control-Allow-Methods` en el preflight.

### Migraciones

`create_roles_table`:

```php
Schema::create('roles', function (Blueprint $table): void {
    $table->id();
    $table->string('name', 100)->unique();
    $table->string('description', 255)->nullable();
    $table->timestamps();
});

DB::table('roles')->insert([
    ['id' => 1, 'name' => 'Administrador', 'description' => null, 'created_at' => now(), 'updated_at' => now()],
    ['id' => 2, 'name' => 'Operario', 'description' => null, 'created_at' => now(), 'updated_at' => now()],
]);
```

`add_role_id_to_users_table`:

```php
Schema::table('users', function (Blueprint $table): void {
    $table->foreignId('role_id')
        ->nullable()
        ->after('id')
        ->constrained('roles')
        ->nullOnDelete();
});

DB::table('users')->where('id', 1)->update(['role_id' => 1]);
DB::table('users')->where('id', '!=', 1)->update(['role_id' => 2]);
```

Reglas:

- Las migraciones ya aplicadas no se editan.
- `down()` elimina la clave foránea y la columna de `users`, y después la tabla `roles`.
- El backfill incluye filas con `deleted_at` porque usa `DB::table('users')`.
- Si la instalación no tiene usuarios, el backfill no hace nada.
- Los roles base se insertan en la migración para que `composer run setup` (que no ejecuta seeders) deje una base válida.
- SQLite reconstruye `users` al añadir la FK y pierde el `WHERE deleted_at IS NULL` del índice parcial de correo; la migración lo elimina y lo vuelve a crear. `down()` hace lo mismo tras quitar `role_id`.

### Modelos

`App\Models\Role`:

```php
/**
 * @property int $id
 * @property string $name
 * @property string|null $description
 * @property int|null $users_count
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Role extends Model
{
    /** @use HasFactory<RoleFactory> */
    use HasFactory;

    public const ADMINISTRATOR_ID = 1;

    public const OPERATOR_ID = 2;

    /** @var list<string> */
    protected $fillable = ['name', 'description'];

    /**
     * @return HasMany<User, $this>
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }
}
```

`App\Models\User`:

- Añadir `role_id` a `#[Fillable]`.
- Añadir `@property int|null $role_id` al PHPDoc.
- Añadir la relación:

```php
/**
 * @return BelongsTo<Role, $this>
 */
public function role(): BelongsTo
{
    return $this->belongsTo(Role::class);
}
```

- El resto de casts, `SoftDeletes`, passkeys y notificaciones no cambian.
- `role_id` se asigna desde los campos validados de `StoreUserRequest`/`UpdateUserRequest`; no se acepta en el formulario de roles ni por asignación masiva.

### `RoleController`

Fino: recibe Form Requests validados, delega el borrado a una transacción y responde con el recurso.

```php
public function index(): JsonResponse
{
    $roles = Role::query()
        ->orderBy('id')
        ->withCount('users')
        ->get();

    return response()->json([
        'roles' => RoleResource::collection($roles)->resolve(),
    ]);
}

public function store(StoreRoleRequest $request): JsonResponse
{
    $role = Role::query()->create($request->validated());
    $role->loadCount('users');

    return response()->json(['role' => new RoleResource($role)], 201);
}

public function show(Role $role): JsonResponse
{
    $role->loadCount('users');

    return response()->json(['role' => new RoleResource($role)]);
}

public function update(UpdateRoleRequest $request, Role $role): JsonResponse
{
    $data = $request->validated();
    $data['description'] = $request->input('description');

    $role->fill($data);
    $role->save();
    $role->loadCount('users');

    return response()->json(['role' => new RoleResource($role)]);
}

public function destroy(Role $role): Response
{
    DB::transaction(function () use ($role): void {
        $locked = Role::query()->whereKey($role->id)->lockForUpdate()->first();

        if ($locked === null) {
            abort(404, 'Rol no encontrado.');
        }

        if ($locked->users()->count() > 0) {
            throw ValidationException::withMessages([
                'role' => 'No puedes borrar un rol con usuarios asignados. Reasigna antes a esos usuarios.',
            ]);
        }

        $locked->delete();
    });

    return response()->noContent();
}
```

Notas:

- `users()->count()` aplica el ámbito de `SoftDeletes` de `User`, así que no cuenta cuentas borradas.
- La clave foránea `nullOnDelete` deja a `null` las referencias de cuentas con borrado lógico si el rol se elimina.
- `lockForUpdate` evita dos borrados simultáneos del mismo rol.
- El `404` habitual lo produce `->missing()` en la ruta; el `abort(404, 'Rol no encontrado.')` cubre que la fila desaparezca entre el binding y la transacción.
- `destroy` devuelve `Response` porque `noContent()` no es `JsonResponse`.

### `RoleResource`

```php
/**
 * @mixin Role
 */
class RoleResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'users_count' => (int) ($this->users_count ?? 0),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
```

`users_count` siempre está presente: los controladores cargan el contador antes de responder.

### Form Requests

Reglas comunes:

- `authorize(): true`; la autenticación la resuelve `auth:sanctum`.
- `prepareForValidation()`: `trim` de `name` y `description` solo cuando son cadenas; una descripción vacía se convierte en `null`. En `PUT`, se fuerza la presencia de `description` (aunque sea `null`) para que el reemplazo vacíe el campo si no llega.
- `messages()` devuelve exactamente los textos de la matriz de errores de la spec.
- Un único método privado o trait compartido para la comprobación de nombre único sin distinguir mayúsculas.

`StoreRoleRequest`:

```php
'name' => ['required', 'string', 'max:100'],
'description' => ['nullable', 'string', 'max:255'],
```

`UpdateRoleRequest`:

```php
'name' => ['required', 'string', 'max:100'],
'description' => ['nullable', 'string', 'max:255'],
```

Comprobación de duplicado en `after()`:

```php
$name = $this->input('name');

if (! is_string($name) || trim($name) === '') {
    return;
}

$name = trim($name);

$query = Role::query()->whereRaw('LOWER(name) = ?', [mb_strtolower($name)]);
$role = $this->route('role');

if ($role instanceof Role) {
    $query->whereKeyNot($role->id);
}

if ($query->exists()) {
    $validator->errors()->add('name', 'Ya existe un rol con ese nombre.');
}
```

- En `PUT`, el rol de la ruta se excluye de la comprobación.
- No se cambia el locale global.
- No se aceptan `id`, `users_count`, timestamps ni campos de permisos.

### Asignación de rol a usuarios

- `AdminUserSeeder` añade `'role_id' => Role::ADMINISTRATOR_ID` al `updateOrCreate` del administrador local.
- `DemoUsersSeeder` añade `'role_id' => Role::OPERATOR_ID` a cada `firstOrCreate`.
- `CreateNewUser` de Fortify asigna `Role::OPERATOR_ID` al registrar una cuenta, para que la vía de registro del starter kit no deje usuarios sin rol.
- El alta del panel exige el rol; no aplica un valor por defecto en servidor.

### Integración con el contrato de usuarios

#### `StoreUserRequest`

Añadir:

```php
'role_id' => ['required', 'integer', 'exists:roles,id'],
```

Mensajes:

```php
'role_id.required' => 'El rol es obligatorio.',
'role_id.integer' => 'El rol debe ser un número entero.',
'role_id.exists' => 'El rol seleccionado no existe.',
```

`UserController@store` asigna el rol validado y carga la relación para la respuesta:

```php
/** @var array{name: string, email: string, role_id: int} $data */
$data = $request->validated();

$user = new User;
$user->name = $data['name'];
$user->email = $data['email'];
$user->role_id = $data['role_id'];
$user->password = Str::password(16);
$user->forceFill(['email_verified_at' => now()]);
$user->save();
$user->load('role');
```

- El `password` generado y el envío por correo no cambian.
- La respuesta `201` mantiene `email_sent` y añade `role` dentro de `user`.
- Si `role_id` no existe, el `422` se produce antes de crear la cuenta.

#### `UpdateUserRequest`

Añadir la regla canónica y la normalización de la notación de un campo:

```php
'role_id' => ['sometimes', 'required', 'integer', 'exists:roles,id'],
```

Mensajes:

```php
'role_id.required' => 'El rol es obligatorio.',
'role_id.integer' => 'El rol debe ser un número entero.',
'role_id.exists' => 'El rol seleccionado no existe.',
```

En `prepareForValidation()`:

```php
if ($this->input('field') === 'role_id' && $this->has('value')) {
    $value = $this->input('value');

    if (is_int($value) || (is_string($value) && ctype_digit($value))) {
        $this->merge(['role_id' => (int) $value]);
    }
}
```

En `after()`:

- `field` admite `name`, `email` y `role_id`.
- Si falta `value`, error `value` → «El valor es obligatorio.».
- Para `field: "role_id"`, si `value` no es entero ni cadena numérica, error `value` → «El rol debe ser un número entero.».
- La comprobación existente de que `value` es texto se limita a `name`/`email`; para `role_id` se acepta entero o cadena numérica.
- La existencia del rol la valida la regla `role_id.exists` y el mensaje se publica bajo `role_id`.
- El chequeo de «No hay cambios que guardar.» incluye `role_id`.
- El mensaje de `field` pasa a: «El campo debe ser name, email o role_id.».
- No se toca la normalización existente de `name` y `email`.

`UserController@update`:

```php
$data = $request->validated();
$passwordChanged = array_key_exists('password', $data);

$user->fill($data);
// ...
$user->save();
$user->load('role');
```

- El cambio de rol no modifica `remember_token` ni revoca sesiones.
- El cambio de contraseña conserva su comportamiento actual.

#### `UserAccountResource`

Añadir:

```php
'role' => $this->role ? [
    'id' => $this->role->id,
    'name' => $this->role->name,
] : null,
```

- `UserController@index` añade `with('role')` antes de paginar.
- `store` y `update` cargan la relación antes de responder.
- El recurso siempre devuelve `role`; no se expone la relación completa.

#### `UserResource`, `/me` y login

Añadir el mismo bloque `role` a `UserResource`.

- `AuthController@store` llama a `$user->loadMissing('role')` antes de responder.
- `AuthController@me` hace lo mismo con el usuario autenticado.
- El frontend recibe el rol en el login y en `GET /api/v1/me`; `AuthUser` incluye `role`.
- `UserMenu` muestra `role?.name ?? "Sin rol"`.
- Si el usuario cambia su propio rol, `UsersScreen@saveUserField` actualiza el contexto de sesión con el `role` devuelto por la API.

#### Tests de usuarios que cambian

- `ListUsersTest`: cada usuario incluye `role` y no hay N+1.
- `CreateUserTest`: todas las altas envían `role_id`; se añaden los errores de rol obligatorio, no entero e inexistente; la respuesta incluye `role`.
- `UpdateUserTest`: se añaden cambios con `{field:"role_id", value:"<id>"}`, `role_id` directo, rol inexistente, valor no numérico, mismo rol y respuesta con `role`.
- Cualquier test que consuma `UserAccountResource` (por ejemplo, los de listado y edición): actualizar la forma esperada.
- `UserRoleAssignmentTest`: el alta del panel exige rol; `CreateNewUser` sigue asignando Operario.

### Seeders y factory

`RoleSeeder`:

```php
DB::table('roles')->insertOrIgnore([
    [
        'id' => Role::ADMINISTRATOR_ID,
        'name' => 'Administrador',
        'description' => null,
        'created_at' => now(),
        'updated_at' => now(),
    ],
    [
        'id' => Role::OPERATOR_ID,
        'name' => 'Operario',
        'description' => null,
        'created_at' => now(),
        'updated_at' => now(),
    ],
]);
```

- Idempotente: ejecutarlo dos veces no duplica ni pisa un nombre editado.
- Usa `insertOrIgnore` con ids explícitos para garantizar que los roles base conservan los ids 1 y 2, incluso si el autoincremento ya avanzó.
- `DatabaseSeeder` lo invoca antes de `AdminUserSeeder` y `DemoUsersSeeder`.
- Las instalaciones nuevas ya reciben los roles desde la migración; el seeder es una red de seguridad para entornos sembrados.

`RoleFactory`:

```php
public function definition(): array
{
    return [
        'name' => fake()->unique()->words(2, true),
        'description' => fake()->optional()->sentence(),
    ];
}
```

`UserFactory`:

- `role_id => null` por defecto.
- Nuevo estado `withRole(Role $role): static` que asigna `role_id`.

### Tests

Convenciones: `RefreshDatabase`, `Tests\TestCase`, autenticación con `$this->actingAs($user)` (Sanctum usa el guard web en peticiones stateful). Los tests usan factories y los roles base creados por la migración.

| Archivo | Casos |
| --- | --- |
| `ListRolesTest` | `401` sin sesión; `200` con sesión; devuelve los dos roles iniciales; orden `id` ascendente; `users_count` correcto; descripción `null`; no incluye usuarios ni permisos; fechas ISO 8601; sin paginación (`meta` ausente). |
| `CreateRoleTest` | `401`; `201` con nombre y descripción; `description` omitida queda `null`; normalización de espacios; nombre vacío; nombre no textual; nombre > 100; nombre duplicado exacto; duplicado con distinto uso de mayúsculas; descripción no textual; descripción > 255; `users_count` 0; respuesta sin campos internos. |
| `ShowRoleTest` | `401`; `200` con el rol y `users_count`; `404` con mensaje propio. |
| `UpdateRoleTest` | `401`; `404`; actualiza nombre y descripción; `description: null` la vacía; `description` ausente la vacía; normalización; nombre vacío/no textual/> 100; duplicado de otro rol; mismo nombre propio; descripción > 255; no se puede cambiar `id`; respuesta sin campos internos; preflight CORS de `PUT` con `Access-Control-Allow-Methods` correcto. |
| `DeleteRoleTest` | `401`; `204` y la fila desaparece; `404`; rol con usuario activo `422` con `errors.role` y sin borrar; rol solo con usuario con borrado lógico se borra y deja `role_id = null`; no hay `deleted_at`; borrar dos veces devuelve `404`; no existe borrado múltiple. |
| `RoleSeederTest` | Crea los dos roles; idempotente; no pisa un nombre editado; ids 1 y 2; `DatabaseSeeder` los deja disponibles. |
| `UserRoleAssignmentTest` | El administrador local sembrado recibe Administrador; los 35 demo reciben Operario; el alta del panel exige `role_id` y asigna el rol enviado; un `role_id` inexistente devuelve `422`; el registro de Fortify asigna Operario; `UserFactory::withRole` funciona. El backfill de la migración se comprueba manualmente en una base con usuarios previos. |
| Tests de usuarios de 004 | Actualizar `ListUsersTest`, `CreateUserTest` y `UpdateUserTest` para el nuevo campo `role` y el `role_id` obligatorio; añadir el caso `{field:"role_id", value:"<id>"}`, el rol inexistente y el valor no numérico. |
| Tests de sesión | `MeTest` y `LoginTest` comprueban `role`; `RegistrationTest` comprueba que el registro de Fortify recibe Operario. |

Cerrar con:

```bash
vendor/bin/pint --dirty --format agent
composer run types:check
php artisan test --compact tests/Feature/Api/V1/Roles
```

Después, `composer run test` para la suite completa y `php artisan route:list --path=api`.

## Frontend

### Archivos

```text
frontend/
├── app/(app)/(shell)/roles/page.tsx             ← nuevo: metadata + <RolesScreen />
├── components/
│   ├── Icon.tsx                                 ← añade "edit"
│   ├── app-shell/
│   │   ├── AppSidebar.tsx                       ← «Sistema» desplegable
│   │   └── UserMenu.tsx                         ← rol real en la barra superior
│   ├── ui/
│   │   ├── ConfirmDialog.tsx                    ← movido desde users
│   │   └── Toast.tsx                            ← movido desde users/UserToast
│   ├── users/
│   │   ├── UsersScreen.tsx                      ← imports de ui/, carga roles
│   │   ├── UsersTable.tsx                       ← columna Rol
│   │   ├── UserRow.tsx                          ← insignia de rol
│   │   ├── UserCreateDialog.tsx                 ← selector de rol obligatorio
│   │   ├── UserDetailDialog.tsx                 ← selector de rol editable
│   │   └── RoleSelect.tsx                       ← nuevo: selector reutilizable
│   └── roles/
│       ├── RolesScreen.tsx                      ← nuevo: estado, fetch, mutaciones
│       ├── RolesHeader.tsx                      ← nuevo
│       ├── RolesTable.tsx                       ← nuevo
│       ├── RoleRow.tsx                          ← nuevo
│       └── RoleDialog.tsx                       ← nuevo: alta y edición
├── lib/
│   ├── auth.ts                                  ← role en AuthUser
│   ├── roles.ts                                 ← nuevo: tipos y llamadas
│   └── users.ts                                 ← role en DirectoryUser y role_id
└── app/globals.css                              ← submenú, tabla y formularios
```

`app/(app)/(shell)/roles/page.tsx` es un Server Component con `metadata.title = "Roles"` que renderiza `RolesScreen`.

### Capa de datos (`lib/roles.ts`)

```ts
export type Role = {
  id: number;
  name: string;
  description: string | null;
  usersCount: number;
  createdAt: string;
  updatedAt: string;
};

export type RoleInput = {
  name: string;
  description: string | null;
};
```

Funciones:

- `listRoles(signal?: AbortSignal): Promise<Role[]>`.
- `getRole(id: number, signal?: AbortSignal): Promise<Role>` (contrato completo; la pantalla puede usar los datos de la fila).
- `createRole(input: RoleInput): Promise<Role>`.
- `updateRole(id: number, input: RoleInput): Promise<Role>`.
- `deleteRole(id: number): Promise<void>`.

Todas las escrituras usan `apiWrite` y las lecturas `apiFetch`; la conversión `snake_case` → `camelCase` se hace solo en este módulo. La UI nunca ve `snake_case` ni rutas de Laravel.

### Integración con usuarios (`lib/users.ts`)

- Añadir a `DirectoryUser`:

```ts
export type UserRole = {
  id: number;
  name: string;
};

export type DirectoryUser = {
  id: number;
  name: string;
  email: string;
  emailVerified: boolean;
  role: UserRole | null;
  createdAt: string;
  updatedAt: string;
};
```

- Añadir `role: { id: number; name: string } | null` a `ApiUser` y mapearlo en `mapUser`.
- Añadir `roleId: number` a `CreateUserInput` y enviarlo como `role_id` en `createUser`.
- Ampliar `EditableUserField` a `"name" | "email" | "role_id"` para que `updateUserField` pueda enviar `{ field: "role_id", value: String(roleId) }`.
- Mantener `updateUser` con `name`, `email` y `password`; no hace falta un método nuevo para el rol.
- La respuesta de alta y edición se mapea con el mismo `mapUser`, así que el rol llega al estado sin código extra.

### `RolesScreen`

Estado:

```ts
type LoadState = "loading" | "ready" | "error";

type RoleDialogState =
  | { mode: "create" }
  | { mode: "edit"; role: Role }
  | null;

const [roles, setRoles] = useState<Role[]>([]);
const [state, setState] = useState<LoadState>("loading");
const [loadError, setLoadError] = useState<string | null>(null);
const [sessionExpired, setSessionExpired] = useState(false);
const [dialog, setDialog] = useState<RoleDialogState>(null);
const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
const [deleting, setDeleting] = useState(false);
const [deleteError, setDeleteError] = useState<string | null>(null);
const [notice, setNotice] = useState<{ id: number; message: string } | null>(null);
```

Carga:

- `useEffect` al montar; `AbortController` para descartar respuestas antiguas.
- `load()` guarda los roles y pasa a `ready`.
- `401` → `sessionExpired`.
- Error de red → `error` con «Reintentar».

Mutaciones:

- `handleCreate`: `createRole`, cierra el diálogo, recarga la lista, anuncia «Rol creado.».
- `handleUpdate`: `updateRole`, cierra, recarga y anuncia «Rol actualizado.».
- `handleDelete`: `deleteRole`; en éxito cierra la confirmación, recarga y anuncia «Rol eliminado.»; en `422` mantiene el diálogo con el mensaje; en `404` cierra, recarga y anuncia «Ese rol ya no existe.»; en `401` marca sesión expirada.
- La recarga mantiene el orden de la API; no se insertan filas de forma optimista.

Render:

```tsx
<section className="users-page roles-page" aria-labelledby="roles-title">
  <RolesHeader total={roles.length} loading={state === "loading"} onCreate={...} />

  <p className="sr-only" role="status" aria-live="polite">{notice?.message ?? ""}</p>
  {notice ? <Toast key={notice.id} message={notice.message} onDismiss={...} /> : null}

  {sessionExpired ? <SessionExpiredPanel /> : null}

  {!sessionExpired && state === "loading" ? <RolesLoading /> : null}
  {!sessionExpired && state === "error" ? <RolesError onRetry={...} /> : null}
  {!sessionExpired && state === "ready" && roles.length === 0 ? <RolesEmpty onCreate={...} /> : null}
  {!sessionExpired && state === "ready" && roles.length > 0 ? (
    <RolesTable
      roles={roles}
      onEdit={(role) => setDialog({ mode: "edit", role })}
      onDelete={(role) => { setDeleteError(null); setDeleteTarget(role); }}
    />
  ) : null}

  {dialog ? <RoleDialog mode={dialog.mode} role={...} onClose={...} onSaved={...} /> : null}

  <ConfirmDialog
    open={deleteTarget !== null}
    title="Borrar rol"
    message={...}
    confirmLabel="Borrar"
    pending={deleting}
    error={deleteError}
    onConfirm={...}
    onCancel={...}
  />
</section>
```

### `RolesHeader`

- Reutiliza las clases `users-head`, `users-head-main`, `users-head-meta`, `users-head-actions` y `users-count`.
- `<h1 id="roles-title">Roles</h1>`.
- `<p>Gestiona los roles del panel.</p>`.
- Píldora `users-count`: «—» mientras carga; después `1 rol`, `N roles`, `0 roles`.
- Botón `.button-action` con icono `plus` y texto «Nuevo rol», a la derecha.

### `RolesTable`

- `div.table-wrapper` con `role="region"`, `aria-label="Listado de roles"` y `tabIndex={0}`.
- `<table className="users-table roles-table">` para reutilizar estilos.
- `<caption className="sr-only">Roles disponibles en el panel</caption>`.
- Columnas: Nombre, Descripción, Usuarios, Alta, Acciones.
- Sin columna de selección.
- `th scope="col"` en cabecera; el nombre de cada fila es `th scope="row"`.
- `data-label` en las celdas para el layout apilado a 760 px.
- `role.usersCount` se muestra como número; si es 0, «0».
- `description` vacía → «—».

### `RoleRow`

- Nombre y descripción como texto.
- Fecha con `formatDate(role.createdAt)` y `<time dateTime={...}>`.
- Botón editar: `icon-button`, icono `edit`, `aria-label={`Editar ${role.name}`}`, `title="Editar rol"`.
- Botón borrar: `icon-button`, icono `trash`, `aria-label` y `title`; si `usersCount > 0`, `disabled` y etiqueta «No puedes borrar un rol con usuarios asignados».
- Ambos botones con área mínima de 44 × 44 px.

### `RoleDialog`

- `<dialog className="user-dialog">` con `showModal()`, `aria-labelledby`, cierre con Escape y retorno del foco.
- Props: `mode` (`create`/`edit`), `role` (solo en edición), `onClose`, `onSaved`.
- Campos:
  - `<label>` «Nombre» + `<input maxLength={100} required>`.
  - `<label>` «Descripción» + `<textarea maxLength={255} rows={4}>`.
  - Texto de ayuda: «La descripción es opcional.».
- `noValidate`; validación local mínima: nombre no vacío y máximo 100; descripción máximo 255. Se envía el nombre con `trim` y `description: null` si el campo queda vacío.
- Al enviar: `saving = true`, botón deshabilitado; `POST` o `PUT` según el modo.
- Errores de la API: `getValidationErrors` → `errors.name` y `errors.description` bajo cada campo, `aria-invalid` y `aria-describedby`; el foco va al primero con error. Error general en un banner `aria-live`.
- Éxito: el padre cierra, recarga y anuncia; no se muestra una pantalla de confirmación separada porque el cambio es inmediato en la tabla.
- Escape cancela; si está guardando, no cierra.

### Integración de usuarios

`UsersScreen` carga el catálogo de roles una vez y lo comparte con los dos diálogos:

```ts
type RolesState = "loading" | "ready" | "error";

const [roles, setRoles] = useState<Role[]>([]);
const [rolesState, setRolesState] = useState<RolesState>("loading");
const [rolesError, setRolesError] = useState<string | null>(null);
```

- `useEffect` al montar llama a `listRoles()` con `AbortController`.
- `401` → `sessionExpired`.
- Error → `rolesState = "error"` y `rolesError`; la tabla de usuarios sigue funcionando.
- `retryRoles()` vuelve a pedir el catálogo.
- Pasa `roles`, `rolesState`, `rolesError` y `retryRoles` a `UserCreateDialog` y `UserDetailDialog`.

`UsersTable` y `UserRow`:

- La tabla añade una columna «Rol» entre «Correo» y «Estado».
- `UserRow` pinta `user.role?.name ?? "Sin rol"` dentro de una insignia neutra `.user-role`.
- La insignia usa `--surface-2`, `--line` y `--ink-soft`; «Sin rol» usa borde discontinuo. No se usan colores de estado.
- La celda lleva `data-label="Rol"` para el layout apilado a 760 px.
- El valor se actualiza solo con el estado `users` de `UsersScreen`, que ya recibe el `role` actualizado tras el `PATCH`.

`RoleSelect` (nuevo, en `components/users/`):

- Props: `id`, `label`, `value: number | null`, `roles`, `state`, `disabled`, `error`, `onChange`, `onRetry`.
- Renderiza un `<label>` asociado y un `<select>`. En el alta la opción vacía es «Selecciona un rol»; en el detalle solo aparece «Sin rol» cuando el usuario no tiene rol, porque el cambio exige un rol válido.
- Mientras `state === "loading"`, muestra «Cargando roles…» y deshabilita el control.
- Si `state === "error"`, muestra el mensaje y un botón «Reintentar»; el control queda deshabilitado.
- Si `error`, aplica `aria-invalid` y `aria-describedby`.
- No conoce `role_id` ni rutas de Laravel; recibe ids y nombres ya mapeados.

`UserCreateDialog`:

- Añade `roles`, `rolesState`, `rolesError` y `onRetryRoles`.
- Nuevo campo «Rol» con `RoleSelect`; es obligatorio.
- Preselecciona el rol cuyo nombre sea «Operario» si existe; si no, queda vacío.
- `roleId` local como `string`; se valida que no esté vacío y se envía como número en `roleId`.
- Los errores de la API `errors.role_id` se muestran bajo el selector; el foco va al primer error.
- El botón de envío se deshabilita mientras los roles no están listos o no hay rol seleccionado.

`UserDetailDialog`:

- Añade las mismas props de roles y un estado local `roleSaving` y `roleError`.
- Nueva fila «Rol» con `RoleSelect`, usando `user.role?.id ?? null`.
- Al cambiar:
  1. `setRoleSaving(true)` y limpiar el error.
  2. `await onUpdate(user.id, "role_id", String(roleId))`.
  3. El padre actualiza la fila, el `detailUser` y anuncia «Rol actualizado.».
  4. En error, el selector vuelve al valor anterior y no se cierra el modal. `roleError` se obtiene de `errors.value[0]`, `errors.role_id[0]` o `getErrorMessage`.
- `onUpdate` ya devuelve `Promise<void>`; el tipo `EditableUserField` incluye `role_id`.
- No se usa `InlineEdit` para el rol: es un selector, no un campo de texto.
- Si el usuario no tiene rol, el selector muestra «Sin rol» y permite asignar uno.

`saveUserField` en `UsersScreen`:

- Al recibir la respuesta de `updateUserField`, actualiza la fila y el detalle con el usuario devuelto (incluido `role`).
- Añade el aviso «Rol actualizado.» cuando `field === "role_id"`.
- Si el usuario editado es el de la sesión, actualiza también `role` en el contexto.
- Mantiene el tratamiento de `401`, `404` y errores de validación existente.

### Rol en la sesión y la barra superior

- `AuthUser` añade `role: { id, name } | null`.
- `UserMenu` sustituye el texto fijo «Administrador» por `role?.name ?? "Sin rol"`.
- El contexto `SessionProvider` no cambia de forma; `useSessionUpdater` ya permite reemplazar el usuario completo.
- Al cambiar el propio rol desde el detalle, `UsersScreen` llama a `updateSession` con el usuario devuelto.
- `AuthGuard` no necesita cambios: `me()` ya devuelve el nuevo campo.

### Barra lateral

`AppSidebar` deja de usar un array plano y renderiza explícitamente:

```text
Dashboard        → enlace / (icono grid)
Sistema          → botón desplegable (icono settings + chevronDown)
  Usuarios       → enlace /users (icono users)
  Roles          → enlace /roles (icono lock)
```

Implementación:

```tsx
const pathname = usePathname();
const systemActive = pathname === "/users" || pathname === "/roles";
const [toggleState, setToggleState] = useState<{
  path: string;
  open: boolean;
} | null>(null);
const systemOpen =
  toggleState?.path === pathname ? toggleState.open : systemActive;
```

- Botón «Sistema»: `type="button"`, `aria-expanded={systemOpen}`, `aria-controls="system-nav"`, `className="app-nav-link app-nav-toggle"`, `onClick={() => setToggleState({ path: pathname, open: !systemOpen })}`.
- Submenú: `<ul id="system-nav" className="app-nav-sub" hidden={!systemOpen}>`.
- Enlaces hijos: `.app-nav-link app-nav-sublink`, `aria-current={pathname === href ? "page" : undefined}`, `onClick={onNavigate}`.
- El botón no llama a `onNavigate`; en móvil solo cierran los enlaces.
- `Dashboard` conserva `aria-current`.
- La sección activa usa una clase visual `is-section-active` en el botón; el enlace hijo activo conserva `is-active`.
- No se usa `role="menu"` ni `aria-haspopup`; es una divulgación de navegación.

### Icono `edit`

Añadir a `IconName` y al mapa de `Icon.tsx`:

```tsx
edit: (
  <>
    <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z" />
    <path d="m13.5 6.5 3 3" />
  </>
),
```

Se usa en el botón de editar de cada fila. No se añaden librerías de iconos.

### Componentes compartidos

- Mover `frontend/components/users/ConfirmDialog.tsx` a `frontend/components/ui/ConfirmDialog.tsx`.
- Mover `frontend/components/users/UserToast.tsx` a `frontend/components/ui/Toast.tsx` y exportar `Toast`.
- Actualizar los imports de `UsersScreen` y cualquier otro consumidor.
- No cambia el comportamiento del toast ni del diálogo; solo la ubicación y el nombre.
- `RolesScreen` importa ambos desde `components/ui/`.

### Estilos

Añadir en `globals.css`:

- `.app-nav-toggle`: ancho completo, `justify-content: space-between`, fondo transparente, borde 0, texto heredado, cursor pointer.
- `.app-nav-toggle .app-nav-chevron`: transición de `transform` 0.15 s.
- `.app-nav-toggle[aria-expanded="true"] .app-nav-chevron`: `transform: rotate(180deg)`.
- `.app-nav-toggle.is-section-active`: fondo `--sidebar-hover` y color `--sidebar-ink`.
- `.app-nav-sub`: margen superior, `padding-inline-start`, `border-inline-start: 1px solid var(--sidebar-line)`.
- `.app-nav-sub[hidden]`: `display: none` explícito, porque la regla existente `.app-nav ul { display: flex; }` tiene más especificidad que el estilo nativo de `[hidden]`.
- `.app-nav-sublink`: tipografía 13 px, padding ligeramente menor, `color: var(--sidebar-muted)`; hover y activo con los tokens existentes.
- `.roles-page`: solo ajustes específicos; la estructura base la aporta `.users-page`.
- `.roles-table .col-description`: ancho flexible; `overflow-wrap: anywhere`.
- `.roles-table tbody th.col-name`: `white-space: normal` y `overflow-wrap: anywhere`, porque el nombre admite hasta 100 caracteres y la regla de usuarios lo fuerza a una línea.
- `.roles-table .col-users`: ancho 110 px.
- `.roles-table .col-date`: ancho 130 px.
- `.roles-table .col-actions`: ancho 96 px.
- `.roles-table .icon-button`: 44 × 44 px para cumplir el área de clic mínima, aunque el `.icon-button` general sea de 36 px.
- `.roles-description-empty`: color `--ink-muted`.
- `.users-table .col-role`: ancho 140 px; a 760 px vuelve a `auto`.
- `.user-role`: insignia neutra con `--surface-2`, `--line` y `--ink-soft`; `.is-empty` con borde discontinuo.
- `.role-select` y `.role-select select`: reutilizan `form-field`/`form-input`; ancho completo, altura de control y foco visibles.
- `.role-select-status`: texto de ayuda/error; no usa colores fuera de los tokens.
- Ajustes responsive:
  - A 760 px, extender los selectores de `.users-table` para incluir `.roles-table` (layout apilado, `data-label`, cabecera oculta).
  - A 520 px, `.roles-head-actions .button-action` a ancho completo, igual que usuarios.
- Los diálogos reutilizan `.user-dialog` y sus clases; no se duplican.

Reglas:

- Solo tokens; ningún hex en TSX.
- `prefers-reduced-motion`: desactivar la rotación del chevron y las transiciones nuevas.
- No se introducen sombras, radios ni colores fuera de la paleta.
- El botón de peligro usa `--negative-strong` y texto `--on-action`.

## Verificación

Backend:

```bash
vendor/bin/pint --dirty --format agent
composer run types:check
# En Windows, si falla el turbo de PHPStan: php -d memory_limit=1G vendor/phpstan/phpstan/phpstan analyse --debug
php artisan test --compact tests/Feature/Api/V1/Roles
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

Pruebas manuales contra la API local:

1. `php artisan migrate` y comprobar que `roles` tiene los ids 1 y 2; el usuario id 1 queda con `role_id = 1` y el resto con `2`.
2. `php artisan db:seed --class=RoleSeeder` dos veces y comprobar que no duplica.
3. Iniciar sesión como administrador: «Sistema» despliega «Usuarios» y «Roles»; el submenú se abre en `/roles`.
4. `/roles` muestra los dos roles, el contador y el botón «Nuevo rol».
5. Crear un rol; comprobar el `201`, el toast y que aparece al final.
6. Intentar crear un rol con nombre vacío, demasiado largo o duplicado; comprobar los mensajes.
7. Editar nombre y descripción; recargar y comprobar persistencia.
8. Vaciar la descripción con `PUT` y comprobar que vuelve a «—».
9. Intentar borrar un rol con usuarios: botón deshabilitado y API `422` si se fuerza la petición.
10. Crear un rol sin usuarios y borrarlo; comprobar el `204`, el toast y que desaparece.
11. Crear un usuario con la pantalla de 004 y comprobar que el selector de rol es obligatorio, que se envía `role_id`, que la respuesta incluye `role` y que `users_count` sube al recargar `/roles`.
12. Abrir el detalle de un usuario, cambiar el rol y comprobar el `PATCH` con `{field:"role_id", value:"<id>"}`, el toast «Rol actualizado.» y la nueva asignación en la API.
13. Forzar un rol inexistente en el alta y en el detalle; comprobar el `422`, el mensaje y que el detalle vuelve al valor anterior.
14. Simular un fallo de `GET /api/v1/roles` en `/users`; la tabla debe seguir funcionando y los selectores deben permitir reintentar.
15. Comprobar que la tabla de usuarios muestra la columna «Rol» con el rol de cada cuenta o «Sin rol», y que se actualiza tras cambiar el rol en el detalle.
16. Comprobar que la barra superior muestra el rol real del usuario autenticado y que cambia al modificar el propio rol desde el detalle.
17. 1440, 1024, 760 y 390 px; tema claro y oscuro; teclado y lector de pantalla.
18. DevTools: las llamadas son solo a `/api/v1/roles`, `/api/v1/me`, `/sanctum/csrf-cookie` y `/api/v1/users`; ninguna ruta de Laravel hardcodeada fuera de `env.ts`. La edición con `PUT` no muestra errores de CORS.

Al cerrar: actualizar `spec/README.md`, `spec/constitution/roadmap.md` y marcar `tasks.md`.

## Orden de implementación

1. Migraciones, modelo `Role`, relación y `role_id` en `User`; backfill.
2. Factory, `RoleSeeder`, asignación en `AdminUserSeeder`, `DemoUsersSeeder` y `CreateNewUser`.
3. `RoleResource`, Form Requests, `RoleController` y rutas de roles.
4. Tests de listado, alta, detalle, edición, borrado, seeder y asignación.
5. `role_id` obligatorio en `StoreUserRequest`, `{field:"role_id"}` en `UpdateUserRequest`, `role` en `UserAccountResource` y ajustes de `UserController`.
6. `role` en `UserResource`, login y `/me`; rol real en `UserMenu` y actualización del contexto al cambiar el propio rol.
7. Actualizar los tests de usuarios, sesión y registro por el nuevo contrato.
8. Pint, PHPStan y suite de backend.
9. `lib/auth.ts`, `lib/roles.ts`, `lib/users.ts` y los tipos del frontend.
10. Barra lateral «Sistema» con el submenú y el icono `edit`.
11. `RolesScreen`, `RolesHeader`, `RolesTable`, `RoleRow` y estados.
12. `RoleDialog` y reutilización de `ConfirmDialog`/`Toast`.
13. `RoleSelect`, selector de alta, selector de detalle y carga del catálogo en `UsersScreen`.
14. Columna «Rol» en `UsersTable`/`UserRow`.
15. Rol real en `UserMenu` y actualización del contexto al cambiar el propio rol.
16. Estilos, responsive, accesibilidad y temas.
17. Verificación completa y actualización de la documentación.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| Borrar un rol asignado deja usuarios sin rol | Se bloquea con `422` si hay usuarios activos; la UI deshabilita el botón. |
| Rol id 2 borrado sin usuarios | El formulario no lo preselecciona y exige elegir otro rol; `CreateNewUser` de Fortify queda con `role_id = null` hasta que se defina una asignación por defecto. |
| Backfill incorrecto si el administrador no es el id 1 | Se sigue el prompt; en instalaciones nuevas, `AdminUserSeeder` asigna el rol a la cuenta `admin@my.project`. |
| Duplicados con mayúsculas distintas en SQLite | Comprobación `LOWER(name)` en `after()` además de la regla de unicidad. |
| Carrera entre borrado y asignación de rol | Transacción con `lockForUpdate`; la clave foránea evita referencias huérfanas. |
| Usuarios con borrado lógico impiden borrar el rol | `users_count` y la comprobación usan el ámbito de `SoftDeletes`; la FK pone su `role_id` a `null`. |
| El submenú rompe la navegación móvil o el foco | Botón con `aria-expanded`/`aria-controls`, submenú con enlaces reales y cierre móvil solo al navegar. |
| Respuestas fuera de orden al recargar | `AbortController` en cada carga. |
| Toast y confirmación duplicados | Se extraen a `components/ui/` y se actualizan los imports existentes. |
| Mensajes de validación en inglés | `messages()` por Form Request, sin tocar el locale global. |
| PHPStan con `users_count` dinámico | PHPDoc `@property int|null $users_count` y cast a entero en el recurso. |
| No hay permisos y cualquier usuario autenticado gestiona roles | Deuda explícita en D-13/SEC-10; se resolverá en la feature de autorización. |
| Cualquier usuario autenticado puede asignar Administrador | Deuda explícita en SEC-13/SEC-14; la feature de permisos limitará quién puede cambiar roles. |
| Los permisos futuros dependen del nombre editable | D-15/SEC-11: usar siempre `role_id`. |
| El alta de usuarios cambia y rompe tests existentes | Actualizar `CreateUserTest`, `UpdateUserTest`, `ListUsersTest` y el frontend en la misma tarea; el contrato es explícito en la spec. |
| El catálogo de roles falla y bloquea el alta | `UsersScreen` carga roles en paralelo; la tabla sigue funcionando y los selectores permiten reintentar. |
| El cambio de rol deja el selector desincronizado | Actualización pesimista: hasta que la API confirma no se cambia el usuario; en error se vuelve al rol anterior. |
| El usuario no tiene rol (`role_id = null`) | El detalle muestra «Sin rol» y permite asignar; la API devuelve `role: null`. La barra superior muestra «Sin rol». |
| La barra superior queda con un rol antiguo | `UsersScreen@saveUserField` actualiza el contexto cuando el usuario editado es el de la sesión; al recargar, `/me` devuelve el rol actual. |
| Se preselecciona Operario por nombre y el rol fue renombrado | La preselección es una ayuda: si no encuentra «Operario», deja el selector vacío y exige elegir. |
| Dependencia de datos iniciales en producción | La migración inserta los roles; `composer run setup` no depende de seeders. |
