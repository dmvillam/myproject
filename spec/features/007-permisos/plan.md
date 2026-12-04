# Plan técnico · 007 Permisos por rol y módulos dinámicos

> **Estado:** implementado. Migraciones, modelos, `PermissionCatalog`, comando `permissions:sync`, seeders, middleware, endpoints y tests de backend; navegación dinámica, matriz de permisos y adaptación de roles y usuarios en frontend. Pint, PHPStan, 256 tests, lint, typecheck y build en verde.
>
> Base: [`spec.md`](./spec.md). Respeta la constitución: API REST versionada, Eloquent API Resources, controladores finos, Form Requests, servicios de autorización, tests con factories, sin dependencias nuevas y sin permisos inventados fuera del alcance acordado.

## Enfoque

1. Crear `modules`, `permission_headers`, `permissions` (`label`/`enable`) y `permission_role` (con `id`), con `key` en módulos y cabeceras, y el catálogo base insertado en las migraciones y repetido por seeders idempotentes.
2. Añadir los modelos `Module`, `PermissionHeader` y `Permission` con `Module::path()`, la relación `Role::permissions()` y los helpers de `User`.
3. Implementar `UserPermissions` como única fuente de verdad para las etiquetas efectivas y habilitadas (`system.users.visible`), con atajo para el rol Administrador.
4. Implementar `PermissionCatalog::sync()` y `php artisan permissions:sync`, con `config/permissions.php` como origen de `enable`.
5. Exponer `GET /modules`, `GET /roles/options` y `GET/PUT /roles/{id}/permissions`, y añadir `permissions` a `/me` y al login.
6. Proteger cada endpoint de usuarios y roles con el middleware `permission:clave.completa`; devolver `403` con mensaje por acción.
7. Añadir las reglas de escalada y la inmutabilidad del rol Administrador en un servicio de autorización y en los controladores.
8. Generar la barra lateral desde `modules`, filtrando por `Visible`, sin módulos hardcodeados y con estados de carga y error.
9. Rehacer la tabla de roles con «Ver», «Permisos» y «Borrar»; añadir el detalle de solo lectura, el modal de matriz con celdas deshabilitadas y el tooltip accesible.
10. Adaptar usuarios a los permisos: acciones visibles, detalle de solo lectura y catálogo de roles para selectores sin exigir `system.roles.visible`.
11. Actualizar los tests existentes de 004/006 para actuar con un rol autorizado y cubrir la matriz, la escalada, los seeders, `enable` y la sincronización.
12. Cerrar con Pint, PHPStan, PHPUnit, lint, typecheck, build y revisión visual/accesible.

## Decisiones

| Tema | Decisión | Motivo |
| --- | --- | --- |
| Relación | Catálogo `permissions` (`label`/`enable`) + pivote `permission_role` con `id`. | Muchos a muchos real, sin duplicar la definición del permiso por rol. |
| Clave de permiso | Ruta de claves de módulos + `permission_headers.key`, unidas por puntos: `system.users.visible`, guardada en `permissions.label`. | Lo pide `prompt.md`; la etiqueta es la identidad y evita reconstruirla en cada consulta. |
| Columna `key` | `modules.key` (segmento propio) y `permission_headers.key`; `Module::path()` las concatena al sincronizar. | La clave técnica es explícita y estable, separada del nombre editable. |
| Catálogo | `permissions` sin claves foráneas; `label` única y `enable` booleano. | Es la forma que pide `prompt.md`; el catálogo se regenera desde módulos y cabeceras. |
| `enable` | `config/permissions.php` → `disabled`, por defecto vacío; `enable = 1` salvo etiquetas listadas. | Configuración explícita y versionada; deshabilitar no exige tocar la base a mano. |
| Regeneración | `PermissionCatalog::sync()` + `php artisan permissions:sync`; seeder y migración lo reutilizan. | Un solo camino idempotente para crear, actualizar y retirar etiquetas y asignaciones. |
| Cabeceras | Ids fijos 1–4 y claves `visible`, `create`, `update`, `delete`. | Los nombres visibles pueden cambiar sin romper la autorización; la clave no se edita. |
| Administrador | `role_id = 1` siempre tiene todas las etiquetas con `enable = 1`; matriz y borrado bloqueados. | Evita el bloqueo total del panel y cumple «tiene todos los permisos» aplicables. |
| Datos base | Migraciones con `insertOrIgnore` + seeders idempotentes + sincronización. | `composer run setup` no ejecuta seeders; mismo criterio que 006. |
| Middleware | Alias `permission:clave.completa` que falla cerrado. | Una sola comprobación declarativa en rutas; la UI no es la seguridad. |
| 403 | Mensaje distinto por acción. | La pantalla puede explicar qué falta sin ambigüedad. |
| Escalada | Servicio `AdministratorGuard` + comprobación de rol 1. | La regla depende del actor, del objetivo y del rol solicitado, no solo de la ruta. |
| Navegación | Dashboard fijo; grupos e hijos desde `modules`. | El prompt no incluye Dashboard en la tabla; se conserva el comportamiento actual. |
| Orden | `order_id` y luego `id`. | Orden estable y editable desde la base. |
| Iconos | `modules.icon` con respaldo `layers`. | La navegación dinámica conserva los iconos actuales sin hardcodear módulos. |
| Detalle de rol | Diálogo de solo lectura separado del formulario. | «Ver» y «Editar» tienen semántica distinta; evita inputs deshabilitados. |
| Tooltip | `aria-disabled` + texto en `aria-describedby` + tooltip CSS. | Un `disabled` nativo no recibe foco ni hover de forma fiable. |
| Matriz | Tabla real en escritorio y tarjetas por módulo a 760 px. | Accesibilidad y legibilidad en móvil. |
| Guardado | Explícito con «Guardar». | Evita decenas de peticiones y permite cancelar. |
| Sesión | `/me` incluye permisos; refresco tras cambios propios. | La UI y la API comparten la misma fuente. |
| Catálogo de roles | Endpoint `options` con `system.users.visible`. | El alta de usuarios no debe depender de `system.roles.visible`. |
| Tests | Helper `actingAsAdministrator()` y estados de factory. | Minimiza el ruido al actualizar 004/006. |
| Sin dependencias | Se reutilizan `Icon`, `ConfirmDialog`, `Toast`, `dialog`, tokens y estilos. | Regla del proyecto. |

### Alternativas descartadas

- **Un permiso por rol con `role_id` en `permissions`:** no es muchos a muchos y duplica filas.
- **Permisos como columnas booleanas en `roles`:** no escala a módulos nuevos ni a la tabla `permissions` pedida.
- **Guardar la matriz como JSON en `roles`:** impide integridad referencial y consultas por permiso.
- **Hardcodear los módulos y solo sembrar permisos:** contradice el requisito de módulos en base de datos.
- **Filtrar `/modules` por permisos en el servidor:** el modal necesita el catálogo completo y la metadata no es sensible; el filtro de navegación es de UI.
- **Usar `disabled` nativo para el borrado bloqueado:** el tooltip y el foco no funcionan igual; se usa `aria-disabled`.
- **Guardar checkbox a checkbox:** más peticiones, más estados intermedios y peor recuperación de errores.
- **Redirigir al inicio sin `Visible`:** oculta el motivo; el panel explica qué falta.
- **Revocar sesiones al cambiar permisos:** coste alto y no pedido; la API aplica el cambio en la siguiente petición.
- **Permitir borrar el rol Administrador:** deja el panel sin administración y rompe la regla «todos los permisos habilitados».
- **Un `GET /permission-headers` separado:** la matriz ya devuelve cabeceras y módulos; se evita un endpoint sin consumidor.
- **Mantener `module_id` y `permission_header_id` en `permissions`:** el prompt define `id`, `label` y `enable`; la etiqueta ya identifica la combinación.
- **Gestionar `enable` a mano en la base:** se pierde al regenerar; la configuración versionada es la fuente de verdad.
- **Reconstruir las etiquetas en cada consulta:** obliga a cargar módulos y cabeceras en `/me`; la etiqueta persistida simplifica la autorización.

## Backend

### Archivos

```text
backend/
├── app/
│   ├── Console/Commands/
│   │   └── SyncPermissions.php                  ← nuevo: permissions:sync
│   ├── Http/
│   │   ├── Controllers/Api/V1/
│   │   │   ├── AuthController.php               ← sin cambio de lógica; /me usa el recurso
│   │   │   ├── ModuleController.php             ← nuevo
│   │   │   ├── RoleController.php               ← options, bloqueo del rol 1
│   │   │   ├── RolePermissionController.php     ← nuevo: show/update
│   │   │   └── UserController.php               ← servicio de escalada y borrado
│   │   ├── Middleware/
│   │   │   └── EnsureModulePermission.php       ← nuevo
│   │   ├── Requests/Api/V1/
│   │   │   ├── StoreUserRequest.php             ← sin cambio de reglas
│   │   │   ├── UpdateUserRequest.php            ← sin cambio de reglas
│   │   │   └── UpdateRolePermissionsRequest.php ← nuevo
│   │   └── Resources/
│   │       ├── ModuleResource.php               ← nuevo
│   │       ├── PermissionHeaderResource.php     ← nuevo
│   │       ├── RoleOptionResource.php           ← nuevo
│   │       ├── UserAccountResource.php          ← sin cambio
│   │       └── UserResource.php                 ← añade permissions
│   ├── Models/
│   │   ├── Module.php                           ← nuevo
│   │   ├── Permission.php                       ← nuevo
│   │   ├── PermissionHeader.php                 ← nuevo
│   │   ├── Role.php                             ← permissions()
│   │   └── User.php                             ← effectivePermissions/hasPermission
│   ├── Providers/
│   │   └── AppServiceProvider.php               ← registro del servicio si no es autowiring
│   └── Services/
│       ├── AdministratorGuard.php               ← nuevo: escalada y borrado de Admin
│       ├── PermissionCatalog.php                ← nuevo: regeneración de permissions
│       ├── PermissionSyncResult.php             ← nuevo: resumen de la sincronización
│       └── UserPermissions.php                  ← nuevo
├── bootstrap/app.php                            ← alias del middleware
├── config/permissions.php                       ← nuevo: lista disabled
├── database/
│   ├── factories/
│   │   ├── ModuleFactory.php                    ← nuevo
│   │   ├── PermissionFactory.php                ← nuevo
│   │   └── UserFactory.php                      ← estado administrator()
│   ├── migrations/
│   │   ├── ..._create_modules_table.php         ← nuevo
│   │   ├── ..._create_permission_headers_table.php ← nuevo
│   │   ├── ..._create_permissions_table.php     ← nuevo
│   │   └── ..._create_permission_role_table.php ← nuevo
│   └── seeders/
│       ├── DatabaseSeeder.php                   ← orden de seeders
│       ├── ModuleSeeder.php                     ← nuevo
│       ├── PermissionHeaderSeeder.php           ← nuevo
│       ├── PermissionSeeder.php                 ← nuevo
│       └── RolePermissionSeeder.php             ← nuevo
├── routes/api.php                               ← rutas y middleware
└── tests/Feature/Api/V1/
    ├── Modules/ListModulesTest.php              ← nuevo
    ├── Permissions/RolePermissionsTest.php      ← nuevo
    ├── Permissions/ModulePermissionTest.php     ← nuevo
    ├── Permissions/AdminEscalationTest.php      ← nuevo
    ├── Permissions/PermissionCatalogTest.php    ← nuevo: sync, enable y limpieza
    ├── Permissions/SeedersTest.php              ← nuevo
    ├── Auth/MeTest.php                          ← permissions
    ├── Auth/LoginTest.php                       ← permissions
    ├── Roles/*                                  ← actor Administrador
    └── Users/*                                  ← actor Administrador
```

### Rutas

`backend/routes/api.php` mantiene el grupo `auth:sanctum` y añade el middleware por ruta:

```php
Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/modules', [ModuleController::class, 'index']);

    Route::get('/roles/options', [RoleController::class, 'options'])
        ->middleware('permission:system.users.visible');

    Route::get('/users', [UserController::class, 'index'])
        ->middleware('permission:system.users.visible');
    Route::post('/users', [UserController::class, 'store'])
        ->middleware('permission:system.users.create');
    Route::patch('/users/{user}', [UserController::class, 'update'])
        ->middleware('permission:system.users.update')
        ->missing(fn () => response()->json(['message' => 'Usuario no encontrado.'], 404));
    Route::delete('/users', [UserController::class, 'destroy'])
        ->middleware('permission:system.users.delete');

    Route::get('/roles', [RoleController::class, 'index'])
        ->middleware('permission:system.roles.visible');
    Route::post('/roles', [RoleController::class, 'store'])
        ->middleware('permission:system.roles.create');
    Route::get('/roles/{role}', [RoleController::class, 'show'])
        ->middleware('permission:system.roles.visible')
        ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));
    Route::put('/roles/{role}', [RoleController::class, 'update'])
        ->middleware('permission:system.roles.update')
        ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));
    Route::delete('/roles/{role}', [RoleController::class, 'destroy'])
        ->middleware('permission:system.roles.delete')
        ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));

    Route::get('/roles/{role}/permissions', [RolePermissionController::class, 'show'])
        ->middleware('permission:system.roles.update')
        ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));
    Route::put('/roles/{role}/permissions', [RolePermissionController::class, 'update'])
        ->middleware('permission:system.roles.update')
        ->missing(fn () => response()->json(['message' => 'Rol no encontrado.'], 404));
});
```

- `/roles/options` se declara antes de `/roles/{role}` para que no lo capture el binding.
- CORS no cambia: `PUT` ya está permitido desde 006.
- `POST /api/v1/login`, `GET /api/v1/me` y `POST /api/v1/logout` no cambian sus permisos.

### Middleware

`App\Http\Middleware\EnsureModulePermission`:

```php
public function handle(Request $request, Closure $next, string $permission): Response
{
    $user = $request->user();

    if (! $user instanceof User
        || ! app(UserPermissions::class)->allows($user, $permission)) {
        abort(403, $this->message($permission));
    }

    return $next($request);
}
```

- La ruta declara la clave completa (`permission:system.users.visible`), sin separar módulo y acción.
- `message()` toma el último segmento de la clave (`visible`, `create`, `update`, `delete`) y lo mapea a los mensajes de D-12. Una clave desconocida también deniega.
- Falla cerrado: si la clave no está en el catálogo de permisos, el usuario no la tiene.
- Los puntos en el parámetro del middleware no necesitan escape: el alias solo usa la coma como separador.
- Se registra en `bootstrap/app.php`:

```php
$middleware->alias([
    'permission' => EnsureModulePermission::class,
]);
```

### Servicio `UserPermissions`

`App\Services\UserPermissions`:

```php
final class UserPermissions
{
    /** @var array<int, array<int, string>> */
    private array $cache = [];

    /** @return array<int, string> */
    public function keysFor(User $user): array
    {
        return $this->keysForRole($user->role);
    }

    /** @return array<int, string> */
    public function keysForRole(?Role $role): array
    {
        $cacheKey = $role?->id ?? 0;

        if (array_key_exists($cacheKey, $this->cache)) {
            return $this->cache[$cacheKey];
        }

        $permissions = $role?->id === Role::ADMINISTRATOR_ID
            ? Permission::query()->where('enable', true)->orderBy('id')->pluck('label')
            : ($role?->permissions()->where('enable', true)->orderBy('id')->pluck('label') ?? collect());

        return $this->cache[$cacheKey] = $permissions->values()->all();
    }

    public function allows(User $user, string $permission): bool
    {
        return in_array($permission, $this->keysFor($user), true);
    }

    public function flush(): void
    {
        $this->cache = [];
    }
}
```

- El atajo del Administrador no depende del pivote: si el catálogo existe, tiene todas las etiquetas habilitadas.
- Las claves se ordenan por `permissions.id`, que la sincronización asigna en el orden de módulos y cabeceras.
- El servicio se resuelve por contenedor; no hace falta un singleton, porque la caché vive en la instancia de la petición.

### Servicio `PermissionCatalog`

`App\Services\PermissionCatalog`:

```php
final class PermissionCatalog
{
    public function sync(): PermissionSyncResult
    {
        $modules = Module::query()
            ->whereNotNull('relative_href')
            ->with('parent')
            ->orderBy('order_id')
            ->orderBy('id')
            ->get();

        $headers = PermissionHeader::query()->orderBy('id')->get();
        $disabled = config('permissions.disabled', []);

        $labels = [];
        foreach ($modules as $module) {
            foreach ($headers as $header) {
                $labels[] = [
                    'label' => $module->path().'.'.$header->key,
                    'enable' => ! in_array($module->path().'.'.$header->key, $disabled, true),
                ];
            }
        }

        // upsert por label, borrado de etiquetas obsoletas y limpieza de
        // permission_role para las etiquetas con enable = false
    }
}
```

- `config/permissions.php`:

```php
return [
    'disabled' => [
        // 'system.users.create',
    ],
];
```

- El orden de las etiquetas es el de los módulos (`order_id`, `id`) y las cabeceras (`id`).
- `upsert` por `label` conserva el `id` existente y evita duplicados.
- Las etiquetas que ya no se generan se eliminan; el `cascadeOnDelete` limpia sus asignaciones.
- Los permisos con `enable = false` se eliminan de `permission_role` en todos los roles.
- Todo el `sync()` corre dentro de una transacción.
- `PermissionSyncResult` es un DTO pequeño con `created`, `updated`, `deleted` y `detached`.
- El comando `permissions:sync` ejecuta el servicio e informa del resumen; `--dry-run` es opcional si se necesita ensayar.
- `PermissionSeeder` y el comando llaman al servicio. La migración inserta las 8 filas base directamente para no depender de código de aplicación.

### Migraciones

Orden y contenido:

1. `create_modules_table`
   - Columnas de la spec, incluida `key` no nula.
   - `parent_id` nullable con `nullOnDelete`.
   - Índice `(parent_id, order_id)` y único `(parent_id, key)`.
   - `insertOrIgnore` de los módulos 1–3 con sus claves `system`, `users` y `roles`.
2. `create_permission_headers_table`
   - Columnas de la spec, incluida `key` única.
   - `insertOrIgnore` de las cabeceras 1–4 con claves `visible`, `create`, `update`, `delete` y descripciones.
3. `create_permissions_table`
   - `id`, `label` única (150), `enable` booleano por defecto `true`, timestamps.
   - Sin claves foráneas a módulos ni cabeceras.
   - Inserta las 8 etiquetas de los módulos con `relative_href` y las cabeceras, con `enable = 1`.
4. `create_permission_role_table`
   - `id` PK, `role_id`, `permission_id` y único `(role_id, permission_id)`.
   - Inserta todos los permisos habilitados del rol 1 y `system.users.visible` del rol 2 solo si ambos roles existen.
   - Usa `insertOrIgnore` y consultas de existencia para no fallar en una base donde se borraron roles.

`down()` elimina las tablas en orden inverso: `permission_role`, `permissions`, `permission_headers`, `modules`.

Consideraciones:

- No se editan migraciones existentes.
- SQLite y MySQL soportan el índice único con `NULL` en `relative_href`; no hace falta un índice parcial.
- Las migraciones no dependen de seeders para dejar una instalación usable.
- Si una instalación existente ya tiene filas con los mismos ids, `insertOrIgnore` no las pisa.
- Las inserciones con `DB::table` incluyen `created_at` y `updated_at` con `now()`; `insertOrIgnore` no rellena timestamps.
- Las asignaciones de `permission_role` comprueban que los roles y permisos existan antes de insertar, para no romper una base donde se borraron roles.

### Modelos

No se crea un enum `PermissionAction`: la acción se guarda en `permission_headers.key` (`visible`, `create`, `update`, `delete`) y se valida contra el catálogo.

`Module`:

- `key` es una columna, no un método derivado del `relative_href`.
- `path(): string` recorre `parent` y concatena las claves con puntos; para `Usuarios` devuelve `system.users`.
- `parent()`, `children()`.
- Constantes de ids y de claves iniciales (`SYSTEM_KEY`, `USERS_KEY`, `ROLES_KEY`).

`PermissionHeader`:

- `key` es una columna única (`visible`, `create`, `update`, `delete`).
- Constantes de ids.

`Permission`:

- `HasFactory`.
- `fillable`: `label`, `enable`.
- Cast `enable` a booleano.
- `roles()`.
- No tiene relaciones `module()` ni `header()`; `label` es la clave completa.

`Role`:

- `permissions(): BelongsToMany<Permission, $this>` con `permission_role`.

`User`:

- `effectivePermissions(): array` y `hasPermission(string $permission): bool` delegan en `UserPermissions`.
- Mantiene `role()` y el resto de relaciones.

### Resources

`ModuleResource`:

```php
return [
    'id' => $this->id,
    'name' => $this->name,
    'description' => $this->description,
    'parent_id' => $this->parent_id,
    'order_id' => $this->order_id,
    'relative_href' => $this->relative_href,
    'icon' => $this->icon,
    'key' => $this->key,
    'path' => $this->path(),
];
```

`PermissionHeaderResource`:

```php
return [
    'id' => $this->id,
    'name' => $this->name,
    'description' => $this->description,
    'key' => $this->key,
];
```

`RoleOptionResource`:

```php
return [
    'id' => $this->id,
    'name' => $this->name,
];
```

`UserResource`:

```php
'permissions' => app(UserPermissions::class)->keysFor($this->resource),
```

- Solo se añade a `UserResource`, usado por login y `/me`.
- `UserAccountResource` no incluye permisos.
- `AuthController` sigue cargando la relación `role`; el servicio consulta lo que necesite.

### Controladores, requests y autorización

`ModuleController@index`:

- `Module::query()->orderBy('order_id')->orderBy('id')->get()`.
- `{ "modules": ModuleResource::collection($modules) }`.

`RoleController@options`:

- Roles ordenados por id.
- Si el actor no es Administrador, excluye `id = 1`.
- `{ "roles": RoleOptionResource::collection($roles) }`.

`RoleController@destroy`:

- Si `$role->id === Role::ADMINISTRATOR_ID`, lanza `ValidationException` con `role` = «El rol Administrador no se puede borrar.».
- Mantiene la comprobación de usuarios activos y la transacción de 006.

`RolePermissionController@show`:

- Carga el rol y sus permisos.
- Para el rol 1, las etiquetas se calculan con `UserPermissions::keysForRole($role)`, que ya filtra `enable = 1`.
- Devuelve `role`, `modules` (con `key` y `path`), `headers` (con `key`), `permissions` (etiquetas efectivas) y `disabled` (`Permission::where('enable', false)->orderBy('id')->pluck('label')`).

`RolePermissionController@update`:

- `UpdateRolePermissionsRequest` valida forma, existencia y `enable = 1`.
- Si el rol es 1, `ValidationException` con `role`.
- Deduplica las etiquetas, resuelve los ids con el catálogo habilitado (`label` → `id`) y hace `sync` dentro de una transacción con `lockForUpdate`.
- Invalida la caché de `UserPermissions` (`flush()`) antes de componer la respuesta para no devolver una matriz obsoleta.
- Devuelve el mismo cuerpo que `show`.

`UpdateRolePermissionsRequest`:

- `permissions` → `required`, `array`.
- `permissions.*` → `string`.
- `after()`: cada valor debe existir en el catálogo; si no, error `permissions.<índice>` con «El permiso indicado no existe.».
- Si la etiqueta existe pero tiene `enable = 0`, error `permissions.<índice>` con «El permiso indicado no está disponible.».
- El catálogo se obtiene de `Permission::query()->pluck('enable', 'label')`.
- Mensajes en español y `prepareForValidation` para recortar y deduplicar solo si `permissions` es un array.

`App\Services\AdministratorGuard`:

```php
final class AdministratorGuard
{
    public function assertCanAssignRole(User $actor, ?int $roleId, ?User $target = null): void
    {
        if ($actor->role_id === Role::ADMINISTRATOR_ID) {
            return;
        }

        if ($roleId === Role::ADMINISTRATOR_ID) {
            throw new AuthorizationException('Solo un administrador puede asignar el rol Administrador.');
        }

        if ($target?->role_id === Role::ADMINISTRATOR_ID) {
            throw new AuthorizationException('Solo un administrador puede cambiar el rol de un administrador.');
        }
    }

    public function assertCanDelete(User $actor, User $target): void
    {
        if ($actor->role_id !== Role::ADMINISTRATOR_ID
            && $target->role_id === Role::ADMINISTRATOR_ID) {
            throw new AuthorizationException('Solo un administrador puede borrar a un administrador.');
        }
    }
}
```

- `UserController@store`: `app(AdministratorGuard::class)->assertCanAssignRole($actor, $data['role_id'])`.
- `UserController@update`: si el payload incluye `role_id`, llama a `assertCanAssignRole($actor, $data['role_id'], $user)`.
- `UserController@destroy`: recorre los usuarios objetivo y llama a `assertCanDelete($actor, $target)` antes de borrar; un solo `403` cancela el lote.
- El servicio lanza `AuthorizationException`, que Laravel convierte en `403` con el mensaje indicado.
- La regla no depende del nombre del rol, solo de `role_id`.

### Seeders y factories

`ModuleSeeder`:

```php
DB::table('modules')->insertOrIgnore([
    ['id' => Module::SYSTEM_ID, 'name' => 'Sistema', 'description' => null, 'parent_id' => null, 'order_id' => 1, 'relative_href' => null, 'icon' => 'settings', 'key' => 'system', ...],
    ['id' => Module::USERS_ID, 'name' => 'Usuarios', 'description' => 'Panel para manejo de usuarios', 'parent_id' => Module::SYSTEM_ID, 'order_id' => 1, 'relative_href' => '/users', 'icon' => 'users', 'key' => 'users', ...],
    ['id' => Module::ROLES_ID, 'name' => 'Roles', 'description' => 'Gestión de roles y permisos', 'parent_id' => Module::SYSTEM_ID, 'order_id' => 2, 'relative_href' => '/roles', 'icon' => 'lock', 'key' => 'roles', ...],
]);
```

`PermissionHeaderSeeder`:

- `insertOrIgnore` con ids 1–4, claves `visible`, `create`, `update` y `delete`, y las descripciones de la spec.

`PermissionSeeder`:

- Llama a `app(PermissionCatalog::class)->sync()`.
- No compone etiquetas por su cuenta; el servicio es la única fuente.
- Si la configuración cambia, el seeder actualiza `enable` y retira asignaciones deshabilitadas.

`RolePermissionSeeder`:

- Rol 1: `syncWithoutDetaching` de todos los ids de `permissions` con `enable = 1`.
- Rol 2: `syncWithoutDetaching` del permiso `system.users.visible` si está habilitado.
- Si el rol no existe, no hace nada.
- No elimina permisos habilitados añadidos manualmente; la limpieza de deshabilitados la hace `PermissionCatalog::sync()`.

`DatabaseSeeder`:

```php
$this->call(RoleSeeder::class);
$this->call(ModuleSeeder::class);
$this->call(PermissionHeaderSeeder::class);
$this->call(PermissionSeeder::class);
$this->call(RolePermissionSeeder::class);
$this->call(AdminUserSeeder::class);
$this->call(DemoUsersSeeder::class);
```

Factories:

- `ModuleFactory`: nombre y `key` únicos, `parent_id` null, `order_id` incremental, `relative_href` único con `/` e `icon` opcional.
- `PermissionFactory`: `label` único y `enable` por defecto `true`; no hay relaciones de módulo ni cabecera.
- `UserFactory`: estado `administrator()` que asigna el rol 1.
- No se crea `PermissionHeaderFactory`: el catálogo de cabeceras es fijo (ids 1–4 y claves conocidas) y los tests usan los valores sembrados.

### Tests

Nuevos:

- `tests/Feature/Api/V1/Modules/ListModulesTest.php`
  - Invitado `401`.
  - Devuelve los 3 módulos ordenados, con `key` propia, `path` completa e `icon`.
  - No requiere permiso de módulo, solo sesión.
- `tests/Feature/Api/V1/Permissions/RolePermissionsTest.php`
  - `GET` devuelve módulos, cabeceras, permisos efectivos y `disabled`.
  - Operario (sin `system.roles.update`) recibe `403`.
  - `PUT` sincroniza, valida etiquetas, deduplica y devuelve la matriz.
  - Rol inexistente `404`.
  - Rol 1: `GET` devuelve todo y `PUT` devuelve `422`.
  - Etiqueta desconocida o mal formada `422`.
  - Etiqueta con `enable = 0` en `PUT` devuelve `422` con «El permiso indicado no está disponible.».
- `tests/Feature/Api/V1/Permissions/ModulePermissionTest.php`
  - Matriz de endpoints × rol: Operario puede `GET /users` y recibe `403` en el resto de usuarios y en todas las rutas de roles.
  - Un rol con `system.roles.visible` puede listar roles pero no crear/editar/borrar.
  - Sin rol, todas las rutas protegidas devuelven `403`.
  - `GET /modules` sigue disponible con sesión sin rol.
- `tests/Feature/Api/V1/Permissions/AdminEscalationTest.php`
  - No Administrador no puede crear un usuario con `role_id = 1`.
  - No Administrador no puede cambiar el rol de una cuenta Administrador.
  - No Administrador no puede borrar una cuenta Administrador.
  - Administrador sí puede las tres.
  - `DELETE /roles/1` devuelve `422`.
- `tests/Feature/Api/V1/Permissions/SeedersTest.php`
  - Migraciones/seeders crean 3 módulos, 4 cabeceras y 8 permisos con `label` y `enable`.
  - `Module::path()` devuelve `system`, `system.users` y `system.roles`; `permissions.label` contiene `system.users.visible`, etc.
  - Admin tiene todas las habilitadas, Operario 1 (`system.users.visible`).
  - Ejecutar dos veces no duplica.
  - Un módulo nuevo recibe sus 4 permisos al ejecutar `PermissionSeeder`.
- `tests/Feature/Api/V1/Permissions/PermissionCatalogTest.php`
  - `permissions:sync` crea las 8 etiquetas desde módulos y cabeceras.
  - Un módulo nuevo genera sus 4 etiquetas.
  - Una etiqueta en `config('permissions.disabled')` queda con `enable = 0` y se retira de `permission_role`.
  - Quitar la etiqueta de `disabled` la vuelve a habilitar.
  - Una etiqueta obsoleta se elimina y sus asignaciones caen por cascada.
  - La operación es idempotente y el comando informa del resumen.
- `tests/Feature/Api/V1/Auth/MeTest.php` y `LoginTest.php`
  - `permissions` presente y correcto para Administrador, Operario y sin rol.

Actualizaciones:

- `tests/Feature/Api/V1/Users/*`: sustituir `actingAs(User::factory()->create())` por `actingAsAdministrator()` o por un actor con el permiso concreto.
- `tests/Feature/Api/V1/Roles/*`: mismo cambio.
- `ListUsersTest` mantiene el total esperado; el actor Administrador cuenta como un usuario más.
- `TestCase` añade `actingAsAdministrator(): User` y `actingAsOperator(): User`.
- Los tests de 006 que esperan `200` sin permisos se ajustan al nuevo `403` cuando corresponda.

## Frontend

### Archivos

```text
frontend/
├── app/(app)/(shell)/
│   ├── roles/page.tsx                           ← sin cambio de estructura
│   └── users/page.tsx                           ← sin cambio de estructura
├── components/
│   ├── app-shell/
│   │   └── AppSidebar.tsx                       ← navegación dinámica
│   ├── auth/
│   │   └── AccessDeniedPanel.tsx                ← nuevo
│   ├── roles/
│   │   ├── RolesScreen.tsx                      ← permisos y nuevos diálogos
│   │   ├── RolesHeader.tsx                      ← «Nuevo rol» condicional
│   │   ├── RolesTable.tsx                       ← props de permisos
│   │   ├── RoleRow.tsx                          ← Ver/Permisos/Borrar + tooltip
│   │   ├── RoleViewDialog.tsx                   ← nuevo: detalle de solo lectura
│   │   ├── RolePermissionsDialog.tsx            ← nuevo: matriz
│   │   └── RoleDialog.tsx                       ← se mantiene para crear/editar
│   └── users/
│       ├── UsersScreen.tsx                      ← permisos, opciones y refresco
│       ├── UsersHeader.tsx                      ← «Nuevo usuario» condicional
│       ├── UsersTable.tsx                       ← sin selección si no hay Borrar
│       ├── UserRow.tsx                          ← detalle de solo lectura
│       ├── UserDetailDialog.tsx                 ← modo readOnly
│       ├── UserCreateDialog.tsx                 ← opciones de rol
│       └── RoleSelect.tsx                       ← opciones filtradas
├── lib/
│   ├── auth.ts                                  ← AuthUser.permissions
│   ├── modules.ts                               ← nuevo
│   ├── permissions.ts                           ← nuevo
│   ├── roles.ts                                 ← tipos de matriz/opciones
│   ├── session.tsx                              ← can()
│   └── users.ts                                 ← role options
└── app/globals.css                              ← matriz, tooltip, panel y responsive
```

### Capa de datos

`lib/modules.ts`:

```ts
export type Module = {
  id: number;
  name: string;
  description: string | null;
  parentId: number | null;
  orderId: number;
  relativeHref: string | null;
  icon: string | null;
  key: string;
  path: string;
};

export async function listModules(signal?: AbortSignal): Promise<Module[]>;

export type NavigationGroup = {
  module: Module;
  children: Module[];
};

export function buildNavigation(modules: Module[]): NavigationGroup[];
```

- `buildNavigation` agrupa por `parentId`, ordena por `orderId` y `id` y deja los hijos dentro de su grupo.
- `key` es el segmento propio; `path` es la ruta completa calculada por la API (`system.users`). El filtrado por permisos se hace con `can(`${module.path}.visible`)`.

`lib/permissions.ts`:

```ts
export type PermissionHeaderKey = "visible" | "create" | "update" | "delete";

export type PermissionHeader = {
  id: number;
  name: string;
  description: string | null;
  key: PermissionHeaderKey;
};

export type RolePermissions = {
  role: { id: number; name: string };
  modules: Module[];
  headers: PermissionHeader[];
  permissions: string[];
  disabled: string[];
};

export function permissionKey(
  modulePath: string,
  headerKey: PermissionHeaderKey,
): string {
  return `${modulePath}.${headerKey}`;
}

export async function getRolePermissions(
  roleId: number,
  signal?: AbortSignal,
): Promise<RolePermissions>;

export async function updateRolePermissions(
  roleId: number,
  permissions: string[],
): Promise<RolePermissions>;
```

`lib/auth.ts`:

```ts
export type AuthUser = {
  id: number;
  name: string;
  email: string;
  role: AuthUserRole | null;
  permissions: string[];
};
```

`lib/roles.ts`:

- Añade `RoleOption = { id, name }`.
- `listRoleOptions(signal?)` contra `/roles/options`.
- Mantiene el CRUD existente.

`lib/session.tsx`:

- El contexto añade `can(permission: string): boolean`.
- `useCan()` devuelve la función.
- `SessionProvider` recalcula `can` cuando cambia el usuario.
- `useSessionUpdater` sigue reemplazando el usuario completo.

### Barra lateral

`AppSidebar` deja de tener `SYSTEM_ITEMS`:

- Carga `listModules()` al montar con `AbortController`.
- Estado `loading | ready | error` y `retry`.
- Construye la navegación con `buildNavigation`.
- Filtra:
  - Un grupo es visible si al menos un hijo tiene `can(`${child.path}.visible`)`.
  - Un enlace raíz es visible si `can(`${module.path}.visible`)`.
  - Un grupo sin hijos visibles no se pinta.
- Dashboard se mantiene fijo al principio.
- Grupos: `button` con `aria-expanded`/`aria-controls`; submenú `ul` con enlaces.
- Estado abierto: un mapa `Record<number, boolean>`; por defecto, el grupo de la ruta activa está abierto. El usuario puede plegarlo.
- Si el grupo no tiene hijos visibles, no se renderiza.
- Icono: `module.icon` si es una clave válida de `IconName`; si no, `layers`.
- Error: «No se pudo cargar la navegación.» + «Reintentar». No se usa una lista hardcodeada.
- Al navegar en móvil, `onNavigate` cierra la barra como hoy.

### Pantalla de roles

`RolesScreen`:

- `const can = useCan();`
- Si `!can("system.roles.visible")`, renderiza `<AccessDeniedPanel />` y no llama a la API.
- `canCreate = can("system.roles.create")`, `canUpdate = can("system.roles.update")` y `canDelete = can("system.roles.delete")`.
- Carga roles como hoy; un `403` también muestra el panel.
- Estado de diálogos:
  - `create | edit | view | permissions | null`.
  - `viewTarget: Role | null` y `permissionsTarget: Role | null` se pueden modelar dentro del estado.
- Pasa a `RolesHeader` `canCreate`.
- Pasa a `RolesTable` `canUpdate`, `canDelete`, `onView`, `onPermissions`, `onDelete`.
- Tras guardar permisos:
  - Si el rol editado es el de la sesión (`session.role?.id === role.id`), llama a `me()` y `setUser` para refrescar permisos.
  - Recarga la lista solo si hace falta (los permisos no cambian `users_count`).
- Tras cambiar el propio rol desde el detalle de usuario (en `/users`), se refresca `/me`.
- Mantiene los tratamientos de `401`, `404`, `419` y el toast.

`RolesHeader`:

- «Nuevo rol» solo si `canCreate`.
- El contador y el subtítulo no cambian.

`RolesTable` / `RoleRow`:

- Columnas iguales.
- Acciones:
  - «Ver» (ojo) siempre que la tabla se muestre; `aria-label` «Ver el rol X».
  - «Permisos» (candado) si `canUpdate`.
  - «Borrar» (papelera) si `canDelete`; `aria-disabled` cuando `usersCount > 0` o el rol es el 1.
- Tooltip:
  - `data-tooltip` con «Hay X usuarios con este rol» o «El rol Administrador no se puede borrar.».
  - `aria-describedby` apunta a un `<span className="sr-only" id="...">` con el mismo texto.
  - El botón `aria-disabled="true"` no dispara `onDelete`; sigue siendo enfocable.
  - El tooltip CSS se muestra en `:hover` y `:focus-visible`.
- Pluralización: «Hay 1 usuario con este rol» / «Hay 3 usuarios con este rol».

`RoleViewDialog`:

- `<dialog>` con `aria-labelledby`.
- Muestra nombre, descripción (o «—»), usuarios, alta y actualización.
- Botones: «Cerrar» y, si `canUpdate`, «Editar».
- «Editar» cierra el detalle y abre `RoleDialog` en modo edición con el rol actual.
- Si el rol se borró mientras el diálogo está abierto, el `PUT` devuelve `404` y se sigue el tratamiento de 006.

`RolePermissionsDialog`:

- Carga `getRolePermissions(roleId)` al montar.
- Estado `loading | ready | error`; error con «Reintentar».
- Matriz:
  - Filas: `modules.filter((module) => module.relativeHref !== null)`.
  - Columnas: `headers` ordenadas por id.
  - Cada celda: `<input type="checkbox" checked={selected.has(`${module.path}.${header.key}`)}>`.
  - Si `${module.path}.${header.key}` está en `disabled`, el checkbox se pinta desmarcado, `disabled` y con la ayuda «No aplica».
  - Etiqueta accesible: `${header.name} en ${module.name}`.
  - Descripción de la cabecera asociada con `aria-describedby` (texto visible u oculto).
  - El nombre del módulo es `<th scope="row">`; la cabecera, `<th scope="col">`.
- Rol Administrador (`role.id === 1`):
  - Los checkboxes habilitados aparecen marcados y `disabled`; los de `disabled`, desmarcados y `disabled`.
  - Nota «El rol Administrador siempre tiene todos los permisos habilitados.».
  - Sin botón «Guardar»; solo «Cerrar».
- Estado seleccionado: se inicializa con `permissions` (solo efectivas); no se añaden las etiquetas de `disabled`.
- Guardado:
  - `updateRolePermissions(roleId, Array.from(selected))`.
  - Mientras guarda, `aria-busy` y controles deshabilitados.
  - Éxito: cierra, toast «Permisos actualizados.» y refresco de sesión si es el rol propio.
  - `422`: mensaje en el diálogo, sin cerrar; foco en el primer error o en el banner.
  - `403`: mensaje de permiso; si la sesión ya no tiene `system.roles.update`, se cierra y la pantalla muestra el panel.
  - `404`: cierra y avisa «Ese rol ya no existe.».
  - `401`: sesión expirada.
- A 760 px, la tabla se convierte en tarjetas por módulo con los checkboxes envueltos; se conserva el nombre del módulo como leyenda.

### Pantalla de usuarios

`UsersScreen`:

- `canVisible = can("system.users.visible")`, `canCreate = can("system.users.create")`, `canUpdate = can("system.users.update")` y `canDelete = can("system.users.delete")`.
- `isAdministrator = session.role?.id === 1`.
- Si `!canVisible`, `<AccessDeniedPanel />` y sin peticiones.
- Carga usuarios como hoy; `403` muestra el panel.
- Carga `listRoleOptions()` solo si `canCreate || canUpdate`; si falla, la tabla sigue y los diálogos permiten reintentar.
- `UsersHeader` recibe `canCreate`.
- `UsersTable` recibe `canDelete`; sin `canDelete`, no pinta la columna de selección ni la barra de selección.
- `UserRow` abre el detalle; el detalle recibe `readOnly={!canUpdate}` y `roleLocked={!isAdministrator && user.role?.id === 1}`.
- `UserDetailDialog`:
  - `readOnly`: sin `InlineEdit`, sin selector de rol editable (muestra el nombre), sin botón de contraseña; nota «Solo lectura».
  - `roleLocked`: si el objetivo tiene el rol Administrador y el actor no lo es, el rol se muestra como texto de solo lectura con una ayuda que explica la restricción; no se renderiza el `<select>`.
  - Editable: mantiene el comportamiento de 006, pero el selector usa `roles` de `/roles/options`.
- `UserCreateDialog`:
  - Solo se renderiza si `canCreate`.
  - El selector de rol usa las opciones filtradas (sin Administrador para no Administradores).
- `saveUserField`:
  - Si el usuario editado es el de la sesión y cambió el rol, llama a `me()` y reemplaza el usuario completo (rol + permisos), en lugar de mezclar solo nombre/correo/rol.
  - Si el refresco falla, mantiene la fila actualizada y muestra un aviso; la API ya aplica el cambio.
- Borrado:
  - La API puede devolver `403` si se intenta borrar un Administrador sin serlo; se muestra el mensaje y se recarga.
- `RoleSelect`:
  - Recibe las opciones ya filtradas; no conoce la regla de escalada.

### Acceso denegado

`AccessDeniedPanel`:

```tsx
<section className="access-denied" aria-labelledby="access-denied-title">
  <h1 id="access-denied-title">No tienes acceso a esta sección</h1>
  <p>Tu rol no incluye el permiso Visible para este módulo.</p>
  <Link className="button button-action" href="/">Volver al inicio</Link>
</section>
```

- Se usa en `/users` y `/roles`.
- No redirige ni hace peticiones de datos.
- Si la sesión es válida pero el permiso cambió en servidor, la primera petición devuelve `403` y se muestra el panel.
- No es un `role="alert"` para no interrumpir al lector; es el contenido principal de la página.

### Estilos

En `frontend/app/globals.css`:

- `.access-denied`: tarjeta centrada, `--surface`, `--line`, `--shadow`, texto `--ink`/`--ink-soft`.
- `.role-actions`: contenedor flex con `gap` y `flex-wrap`; botones de 44 × 44.
- `.roles-table .col-actions`: 150–156 px en escritorio para tres botones de 44 px; a 760 px vuelve a `auto` con `flex-wrap`.
- `.action-tooltip`: `position: relative`; `::after` con `content: attr(data-tooltip)`, `--surface`, `--line`, `--ink`, `--shadow`, `max-inline-size`, `white-space: normal`, `z-index`.
  - Visible en `:hover` y `:focus-visible`/`:focus-within`.
  - En 390 px, el tooltip se ancla a la izquierda para no salir del viewport.
- `.permissions-matrix`: contenedor con `overflow-x: auto` y `role="region"` si hace falta.
- `.permissions-table`: tabla con `caption` oculta, cabecera `--surface-2`, filas alternas, `th[scope="row"]` alineado a la izquierda.
- `.permissions-admin-note`: fondo `--brand-soft`, texto `--ink`, borde `--brand`.
- `.permissions-cell-disabled`: checkbox y etiqueta atenuados con `--ink-muted`; la ayuda «No aplica» usa `--ink-soft` y no depende solo del color.
- `.permissions-cards`: a 760 px, `display: grid` de tarjetas por módulo; cada tarjeta con `fieldset`/`legend` o una tabla adaptada.
- `.role-view-*`: reutiliza `user-detail-grid` y `user-dialog`.
- `.is-readonly`: nota y controles de solo lectura con `--ink-soft`.
- `.sidebar-nav-skeleton`: esqueleto de carga de la navegación.
- `prefers-reduced-motion`: sin transición en chevrons ni tooltips.
- No se añaden hex; todo sale de tokens.

### Iconos

- `eye`, `lock` y `trash` ya existen en `Icon.tsx`.
- No se añaden iconos nuevos.
- El icono de módulo se valida contra `IconName`; si no coincide, `layers`.

## Verificación

```bash
# Backend
vendor/bin/pint --dirty --format agent
composer run types:check
# En Windows, si falla el turbo de PHPStan:
# php -d memory_limit=1G vendor/phpstan/phpstan/phpstan analyse --debug
php artisan test --compact tests/Feature/Api/V1/Modules
php artisan test --compact tests/Feature/Api/V1/Permissions
php artisan test --compact tests/Feature/Api/V1/Users
php artisan test --compact tests/Feature/Api/V1/Roles
php artisan test --compact tests/Feature/Api/V1/Auth
composer run test
php artisan route:list --path=api

# Frontend
npm run lint
npm run typecheck
npm run build
```

Comprobaciones manuales:

1. `php artisan migrate` y `php artisan db:seed` en local; revisar que `permissions` tiene 8 filas con `label` y `enable = 1`, y `permission_role` tiene su `id`.
2. `php artisan permissions:sync` no cambia nada en una instalación recién sembrada (idempotencia).
3. Añadir una etiqueta a `config('permissions.disabled')`, ejecutar `permissions:sync` y comprobar `enable = 0`, la desaparición de `permission_role` y la celda «No aplica» en el modal.
4. Login como Administrador: barra lateral con Dashboard y Sistema > Usuarios/Roles.
5. Login como Operario: barra lateral con Dashboard y Sistema > Usuarios; sin Roles.
6. Operario en `/roles` por URL directa: panel de acceso denegado y `403` en la API.
7. Administrador: crear, ver, editar, permisos y borrar rol; comprobar el detalle de solo lectura y el paso a edición.
8. Matriz de Operario: Usuarios · Visible marcado; el resto vacío; guardar y comprobar `system.users.visible` en base de datos.
9. Matriz de Administrador: habilitadas marcadas y deshabilitadas vacías, sin guardar; `PUT` forzado devuelve `422`.
10. Un `PUT` con una etiqueta deshabilitada devuelve `422` con «El permiso indicado no está disponible.».
11. Rol con usuarios: tooltip «Hay X usuarios con este rol» en hover y teclado; el borrado no se ejecuta.
12. Rol 1: tooltip «El rol Administrador no se puede borrar.» y `DELETE` `422`.
13. Usuarios como Operario: sin «Nuevo usuario», sin checkboxes, detalle de solo lectura.
14. Usuarios como Administrador: alta, edición, rol, contraseña y borrado disponibles.
15. Actor no Administrador con `system.users.update`: no ve el rol Administrador en el selector y la API rechaza la escalada.
16. Cambiar el propio rol y los permisos del propio rol; comprobar que `/me` refresca la barra y los botones.
17. Recargar una segunda sesión tras cambiar permisos; comprobar que la API ya aplica el cambio y la UI se actualiza al recargar.
18. 1440, 1024, 760 y 390 px; tema claro y oscuro; teclado y lector de pantalla.
19. `php artisan route:list --path=api` muestra las rutas con `permission:` y `auth:sanctum`.

## Orden de implementación

1. Migraciones, modelos y relaciones; catálogo base en migraciones con `label`/`enable`.
2. `config/permissions.php`, `PermissionCatalog`, `permissions:sync`, factories, seeders y `DatabaseSeeder`; comprobar idempotencia.
3. `UserPermissions` (solo habilitadas), `UserResource@permissions`, `/me` y login.
4. `ModuleResource`, `ModuleController` y `GET /modules`.
5. `RoleOptionResource`, `RoleController@options` y ajuste de 006.
6. `RolePermissionController`, request y `GET/PUT /roles/{id}/permissions`.
7. Middleware, alias y matriz de rutas; `403` por acción.
8. `AdministratorGuard`, escalada y bloqueo del rol 1.
9. Tests nuevos y actualización de 004/006.
10. `lib/auth.ts`, `lib/session.tsx`, `lib/modules.ts` y `lib/permissions.ts`.
11. Barra lateral dinámica con carga, error y filtros.
12. Pantalla de roles: acciones, detalle, matriz y tooltip.
13. Pantalla de usuarios: permisos, solo lectura, opciones y refresco de sesión.
14. `AccessDeniedPanel` y manejo de `403`/`Visible`.
15. Estilos, responsive, accesibilidad y temas.
16. Verificación completa y actualización de `spec/README.md` y `spec/constitution/roadmap.md`.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| Bloqueo total si se borra el rol Administrador o se le quitan permisos | Rol 1 fijo, borrado y `PUT` bloqueados con `422`; atajo en `UserPermissions`. |
| Tests de 004/006 en rojo por el nuevo `403` | Helper `actingAsAdministrator()` y actualización masiva controlada; ejecutar cada suite tras el cambio. |
| Escalada a Administrador desde el alta o la edición | Servicio de autorización en servidor + opciones filtradas en UI + tests específicos. |
| Navegación vacía si faltan migraciones/seeders | Catálogo base en migraciones; `composer run setup` deja datos; seeders idempotentes. |
| `GET /modules` falla y desaparece la navegación | Estado de error con «Reintentar»; Dashboard sigue visible; sin fallback hardcodeado. |
| Icono de módulo inválido | Respaldo `layers`; el API devuelve string y el frontend valida. |
| Matriz ilegible a 390 px | Tarjetas por módulo a 760 px y checkboxes envueltos; prueba visual. |
| Tooltip inaccesible en botón deshabilitado | `aria-disabled` + foco + `aria-describedby` + tooltip CSS en hover/focus. |
| Permisos obsoletos en la sesión | Refresco de `/me` tras cambios propios; la API aplica el cambio en cada petición. |
| Auto-bloqueo de un rol no Administrador con `system.roles.update` | El rol Administrador fijo permite recuperar; se documenta en SEC-16. |
| N+1 en `/me` | `UserPermissions` consulta `permissions.label` directamente; caché por petición. |
| Ruta de permisos desincronizada si cambia un `parent_id` o una `key` | Los módulos no tienen CRUD y las claves no se editan desde el panel; `permissions:sync` regenera las etiquetas y los tests comprueban `Module::path()`. |
| Etiqueta deshabilitada que permanece asignada | `PermissionCatalog::sync()` limpia `permission_role` para `enable = 0`; test específico. |
| Etiqueta inexistente tras regenerar | `upsert` por `label` y borrado de obsoletas; el `cascadeOnDelete` limpia el pivote. |
| Configuración de `disabled` con etiquetas inventadas | Se ignoran al no existir en el catálogo generado; el comando informa del resultado. |
| Deshabilitar un permiso crítico de roles deja el panel sin gestión | Se documenta en SEC-20; la recuperación es editar la configuración y ejecutar `permissions:sync`. |
| Rehabilitar una etiqueta no restaura roles no Administrador | El Administrador la recupera por su atajo virtual; el resto se marca de nuevo desde la matriz. |
| Cadenas de permiso inventadas | Validación contra el catálogo en `UpdateRolePermissionsRequest`; tests de claves inválidas. |
| Cambios de permisos en caliente entre sesiones | Sin revocación; la API manda y la UI se actualiza al recargar. |
| Regresión visual en la barra lateral | Reutilizar las clases `app-nav-*`; probar 1440/1024/760/390 y ambos temas. |
| Dependencia de `system.roles.visible` en el alta de usuarios | Endpoint `/roles/options` con `system.users.visible`. |
| Migración bloqueada por roles borrados | Inserciones de `permission_role` con guardas de existencia. |
| Choque de rutas `/roles/options` con `/roles/{role}` | Declarar `options` antes del binding. |
| Rol 1 renombrado y lógica basada en nombre | Toda la lógica usa `role_id`; el nombre es solo visual. |
