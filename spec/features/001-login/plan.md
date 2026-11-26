# Plan técnico · 001 Login por API

> **Estado:** implementada. Sanctum instalado, despliegue en un solo dominio confirmado y retención de `login_attempts` definida con purga diaria.

## Enfoque

Autenticación de SPA con **Laravel Sanctum en modo stateful**: el backend mantiene la sesión en una cookie `HttpOnly` y protege las escrituras con CSRF. El frontend no guarda tokens en JavaScript. La sesión se comprueba con `GET /api/v1/me`; como el frontend es un export estático, la protección de rutas se hace en un componente cliente.

Flujo:

1. El usuario abre `/`.
2. `AuthGuard` llama a `GET /api/v1/me` con `credentials: "include"`.
3. Sin sesión, redirige a `/login?next=%2F`.
4. El formulario solicita `GET /sanctum/csrf-cookie`, envía `POST /api/v1/login` y, si recibe `200`, vuelve al destino seguro.
5. Laravel autentica con `Auth::attempt`, regenera la sesión y, si `remember` es verdadero, emite la cookie persistente.

## Decisiones

| Tema | Decisión | Motivo |
| --- | --- | --- |
| Autenticación | Sanctum SPA con cookies de sesión | Vía oficial para SPA propio; evita tokens en `localStorage`. |
| CSRF | Cookie `XSRF-TOKEN` + cabecera `X-XSRF-TOKEN` | Protege escrituras con cookies. |
| Protección de rutas | Guard cliente en el layout protegido | `output: "export"` no soporta middleware/proxy ni redirecciones de servidor. |
| Config frontend | `NEXT_PUBLIC_APP_URL` y `NEXT_PUBLIC_BACKEND_URL` | URLs centralizadas; `API_URL` y `CSRF_URL` se derivan. |
| Config backend | `.env` + `config/` de Laravel | Laravel ya centraliza URL, sesión, CORS y Sanctum. |
| Base de datos | MySQL `myproject` | Lo pedido; SQLite deja de ser el motor local. |
| Seeder admin | Solo `local`/`testing`, idempotente | Evita crear un admin débil en producción. |
| Dependencia nueva | `laravel/sanctum` mediante `php artisan install:api` | Requiere aprobación explícita antes de implementar. |
| Auditoría | Tabla `login_attempts` append-only | Registra logins correctos y fallidos sin datos sensibles. |
| Usuarios | Tabla `users` existente | Única fuente de credenciales; la auditoría solo la referencia. |

### Alternativas descartadas

- **Token Bearer en `localStorage`:** expone el token a XSS y obliga a gestionar expiración/renovación a mano.
- **Sesión propia sin Sanctum en rutas `api`:** reimplementa CSRF, stateful domains y cookies; más superficie de error.
- **Redirección desde middleware de Next.js:** no está disponible con `output: "export"`.
- **Guardar solo un flag en el frontend:** no valida la sesión real ni sobrevive a una recarga.

## Backend

### Dependencia y rutas

- Instalar Sanctum con `php artisan install:api --no-interaction` (crea `routes/api.php`, publica la configuración y añade la migración de tokens).
- Añadir `$middleware->statefulApi();` en `backend/bootstrap/app.php`.
- Añadir `HasApiTokens` a `App\Models\User`.
- Crear `routes/api.php` con prefijo `v1`:

```php
Route::prefix('v1')->group(function () {
    Route::post('/login', [AuthController::class, 'store'])
        ->middleware('throttle:login');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
    });
});
```

El prefijo `/api` lo aporta Laravel; el resultado es `/api/v1/login` y `/api/v1/me`.

### Archivos previstos

- `backend/database/migrations/..._create_login_attempts_table.php` — nueva tabla de auditoría.
- `backend/app/Models/LoginAttempt.php` — modelo de la auditoría.
- `backend/app/Models/User.php` — relación `loginAttempts`.
- `backend/database/factories/LoginAttemptFactory.php` — datos de prueba.
- `backend/app/Http/Controllers/Api/V1/AuthController.php` — `store` y `me`.
- `backend/app/Http/Requests/Api/V1/LoginRequest.php` — validación y normalización del correo.
- `backend/app/Http/Resources/UserResource.php` — `id`, `name`, `email`.
- `backend/app/Providers/AppServiceProvider.php` — rate limiter `login`.
- `backend/config/login_attempts.php` — días de retención de la auditoría.
- `backend/routes/console.php` — purga diaria programada.
- `backend/config/cors.php` — origen del frontend y credenciales.
- `backend/config/sanctum.php` — dominios stateful.
- `backend/.env.example` — variables nuevas.
- `backend/tests/Feature/Api/V1/Auth/LoginTest.php`.
- `backend/tests/Feature/Api/V1/Auth/MeTest.php`.
- `backend/tests/Feature/Api/V1/Auth/LoginAttemptTest.php`.
- `backend/tests/Feature/Api/V1/Auth/LoginAttemptRetentionTest.php`.

### LoginRequest

- `email`: `required`, `string`, `email`, `max:255`; se normaliza a minúsculas y se recorta.
- `password`: `required`, `string`; no se recorta.
- `remember`: `sometimes`, `boolean`; por defecto `false`.
- Mensajes de validación en español si se añaden traducciones; el frontend no depende del texto del backend.

### AuthController

`store`:

1. Valida con `LoginRequest`.
2. Ejecuta `Auth::attempt(['email' => ..., 'password' => ...], $request->boolean('remember'))`.
3. Crea una fila en `login_attempts` con el resultado, el correo normalizado, IP, User-Agent, `remember` y `user_id` si se puede resolver.
4. Si falla, responde `401` con un mensaje genérico y no revela el motivo.
5. Si acierta, `$request->session()->regenerate()`.
6. Devuelve `200` con `UserResource`.

`me`:

- Devuelve `200` con `UserResource` o deja que `auth:sanctum` responda `401` en JSON.

No se registran contraseñas ni tokens. No se devuelven campos sensibles.

### Modelo `login_attempts`

Migración:

- `id`.
- `user_id` nullable, FK a `users.id` con `nullOnDelete`.
- `email` string(255), normalizado.
- `ip_address` string(45), nullable.
- `user_agent` text, nullable; se trunca a 512 caracteres antes de guardar.
- `successful` boolean, por defecto `false`.
- `remember` boolean, por defecto `false`.
- `created_at` timestamp con valor actual; sin `updated_at`.
- Índices: `(user_id, created_at)`, `(email, created_at)` y `created_at`.
- Sin claves foráneas en cascada que borren historial: al borrar un usuario, `user_id` pasa a `null`.

Modelo `LoginAttempt`:

- `belongsTo(User::class)`.
- `User::loginAttempts()` con `hasMany(LoginAttempt::class)`.
- Solo `created_at`; se desactiva `updated_at`.
- Sigue el patrón de atributos del modelo `User` (`#[Fillable]`).
- Factory `LoginAttemptFactory` con valores por defecto válidos.

Contenido permitido:

- `user_id`, `email`, `ip_address`, `user_agent`, `successful`, `remember`, `created_at`.

Contenido prohibido:

- Contraseñas, hashes, tokens, cookies, IDs de sesión y cuerpos completos de peticiones.
- Cualquier dato que no sea necesario para auditar el intento.

Registro:

- Login correcto: `successful = true`, `user_id = $request->user()->id`, `remember` con el valor solicitado.
- Login fallido: `successful = false`, `remember = false`, `user_id` resuelto por correo si existe o `null`.
- La inserción es síncrona; si falla, la excepción se propaga y no se silencia.
- Los `422` y `429` no llegan al controlador y no se registran en esta feature.

### Rate limiting

En `AppServiceProvider::boot`:

```php
RateLimiter::for('login', function (Request $request) {
    $email = Str::lower((string) $request->input('email'));

    return Limit::perMinute(5)->by($email.'|'.$request->ip());
});
```

El middleware `throttle:login` devuelve `429` y `Retry-After`.

### CORS y sesión

`config/cors.php`:

- `paths`: `api/*`, `sanctum/csrf-cookie`.
- `allowed_origins`: `[env('FRONTEND_URL', 'http://localhost:3000')]`.
- `allowed_methods`: `GET`, `POST`, `OPTIONS`.
- `allowed_headers`: `Content-Type`, `Accept`, `X-Requested-With`, `X-XSRF-TOKEN`.
- `supports_credentials`: `true`.
- No usar `*` con credenciales.

`.env` local propuesto:

```dotenv
APP_NAME=MyProject
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000

SANCTUM_STATEFUL_DOMAINS=localhost:3000,localhost,127.0.0.1:3000,127.0.0.1:8000
SESSION_DOMAIN=localhost
SESSION_SECURE_COOKIE=false
SESSION_SAME_SITE=lax
LOGIN_ATTEMPTS_RETENTION_DAYS=90
```

Producción (mismo dominio, confirmado):

```dotenv
APP_URL=https://mysite.com
FRONTEND_URL=https://mysite.com
SANCTUM_STATEFUL_DOMAINS=mysite.com
SESSION_DOMAIN=mysite.com
SESSION_SECURE_COOKIE=true
SESSION_SAME_SITE=lax
LOGIN_ATTEMPTS_RETENTION_DAYS=90
```

El servidor web sirve el export estático en `/` y enruta `/api/*` y `/sanctum/*` a Laravel. Al compartir origen no hay CORS entre sitios y las cookies son first-party; `SameSite=None` no es necesario.

### Retención de `login_attempts`

- `config/login_attempts.php` expone `retention_days` desde `LOGIN_ATTEMPTS_RETENTION_DAYS` (90 por defecto).
- `LoginAttempt` usa `MassPrunable`; `prunable()` selecciona las filas con `created_at` anterior a `now()->subDays(retention_days)`. Un valor inválido cae al valor por defecto.
- `routes/console.php` programa `model:prune --model=App\Models\LoginAttempt` todos los días a las 03:00 con `withoutOverlapping()`.
- La purga requiere que el servidor ejecute el scheduler (`php artisan schedule:work` en local o el cron `schedule:run` en producción).
- No hay endpoint para consultar la auditoría; el acceso es directo a la base de datos por el equipo técnico.
- Tests: `tests/Feature/Api/V1/Auth/LoginAttemptRetentionTest.php` cubre periodo por defecto, periodo personalizado y valor inválido.

### Cookies y CSRF

- `SESSION_PATH=/` para que el frontend pueda leer `XSRF-TOKEN`. La cookie de sesión sigue siendo `HttpOnly`.
- `XSRF-TOKEN` no es `HttpOnly`; el frontend la lee y la envía como `X-XSRF-TOKEN`.
- El frontend usa `credentials: "include"` en todas las llamadas.
- No se usa `localStorage` ni `sessionStorage` para credenciales.

### Base de datos

1. Crear la base con MySQL de XAMPP:

```sql
CREATE DATABASE IF NOT EXISTS myproject
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

2. Actualizar `backend/.env`:

```dotenv
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=myproject
DB_USERNAME=root
DB_PASSWORD=
```

3. Ejecutar con PHP 8.3+:

```bash
php artisan config:clear
php artisan migrate --seed
```

### Seeder del administrador

- Crear `backend/database/seeders/AdminUserSeeder.php`.
- Guardar con `User::updateOrCreate(['email' => 'admin@my.project'], [...])`.
- Asignar `name = Administrador`, `password = 12345678`, `email_verified_at = now()`.
- El cast `hashed` del modelo se encarga del hash.
- Ejecutar solo en `local` o `testing`; en otros entornos no crear el usuario.
- `DatabaseSeeder` llama a `AdminUserSeeder` y deja de crear el usuario de prueba genérico.
- Verificar con `Hash::check('12345678', $user->password)`.

## Frontend

### Configuración centralizada

- Crear `frontend/config/env.ts`.
- Variables:
  - `NEXT_PUBLIC_APP_URL` — origen del frontend.
  - `NEXT_PUBLIC_BACKEND_URL` — origen del backend, sin `/api/v1`.
- Derivados:
  - `env.appUrl`
  - `env.backendUrl`
  - `env.apiUrl = ${backendUrl}/api/v1`
  - `env.csrfUrl = ${backendUrl}/sanctum/csrf-cookie`
- Normalizar barras finales y validar con `new URL`.
- Referenciar `process.env.NEXT_PUBLIC_*` de forma estática; Next los incorpora en build.
- Si falta o es inválida una variable, lanzar un error claro al cargar el módulo.
- Ningún otro archivo lee `process.env.NEXT_PUBLIC_*`.

Archivos:

- `frontend/.env.example`:

```dotenv
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_BACKEND_URL=http://localhost/myproject
```

- `frontend/.env.local` — mismos valores para desarrollo; no se versiona.
- `.gitignore` — permitir `.env.example` y seguir ignorando `.env.local`.

### Cliente API

`frontend/lib/api.ts`:

- `getCookie(name)`.
- `ensureCsrfCookie()` — `GET env.csrfUrl` con `credentials: "include"`.
- `apiFetch<T>(path, init)`:
  - Base `env.apiUrl`.
  - `credentials: "include"`.
  - `Accept: application/json`.
  - `Content-Type: application/json` cuando hay body.
  - `X-XSRF-TOKEN` con el valor de la cookie `XSRF-TOKEN` decodificado con `decodeURIComponent`, si existe.
  - `cache: "no-store"`.
  - Errores normalizados en `ApiError` con `status` y payload.

`frontend/lib/auth.ts`:

- Tipos `AuthUser`, `LoginPayload`.
- `login(payload)` → `POST /login`.
- `me()` → `GET /me`.
- Sin dependencias nuevas.

### Protección de rutas

- Mover el dashboard actual de `frontend/app/page.tsx` a `frontend/app/(app)/page.tsx`.
- Crear `frontend/app/(app)/layout.tsx` que renderice `<AuthGuard>{children}</AuthGuard>`.
- `AuthGuard` es cliente y:
  - Consulta `me()` al montar.
  - Mientras carga, muestra un estado accesible y no renderiza el contenido protegido.
  - En `401`, redirige a `/login?next=<ruta actual>` con `router.replace`.
  - En error de red, muestra un estado de error con reintento; no muestra el contenido.
  - No redirige si ya está en `/login`.
- `next` se construye con `pathname + search` y se valida antes de usarlo.
- El guard es solo de interfaz: la API sigue siendo la autoridad y devuelve `401` cuando corresponde.

### Pantalla de login

- Mantener `frontend/app/login/page.tsx` como Server Component con metadatos.
- Extraer `frontend/app/login/LoginForm.tsx` como Client Component.
- Campos:
  - Correo (`type="email"`, `autoComplete="email"`).
  - Contraseña (`type="password"`, `autoComplete="current-password"`).
  - `remember` booleano.
  - Mostrar/ocultar contraseña con botón accesible.
- Envío:
  1. Validación cliente.
  2. `ensureCsrfCookie()`.
  3. `login()`.
  4. `router.replace(safeNext)`.
- Errores:
  - `401` → «Correo o contraseña incorrectos.»
  - `422` → mensaje de revisión y errores por campo si llegan.
  - `429` → «Demasiados intentos. Espera un minuto e inténtalo de nuevo.»
  - Red/5xx → «No se pudo conectar con el servidor.»
- Estados:
  - Botón deshabilitado y texto de carga.
  - `aria-live` para errores.
  - Foco en el primer campo inválido.
- Copy en español y sin controles muertos:
  - Traducir textos de plantilla.
  - Retirar temporalmente «Forgot password?» y los botones sociales hasta que existan sus features.
  - Mantener la composición visual y los estilos existentes; añadir solo clases para error/carga.
- `next` seguro:
  - Debe empezar por `/`.
  - Rechazar `//`, `/\`, URLs absolutas y `/login`.
  - Si no es válido, usar `/`.

### Variables de entorno y build

- `NEXT_PUBLIC_*` se inlinean en el export estático.
- Documentar que cambiar la URL del backend exige `npm run build`.
- En desarrollo, `npm run dev` carga `.env.local`.
- No usar `NEXT_PUBLIC_*` para secretos.

## Pruebas

### Backend

- Login correcto: `200`, usuario seguro, sesión autenticada.
- Login correcto: crea una fila en `login_attempts` con `successful = true`, `user_id`, correo, IP, User-Agent y `remember`.
- Login con `remember=true`: se emite la cookie persistente y se registra `remember = true`.
- Credenciales incorrectas: `401` genérico y fila con `successful = false`.
- El intento fallido no guarda contraseña, tokens, cookies ni ID de sesión.
- Correo inexistente: fila con `user_id = null` y el correo intentado.
- Campos ausentes o inválidos: `422` y sin fila nueva.
- Sexto intento en un minuto: `429` con `Retry-After`; no se registra en esta feature.
- `GET /me` sin sesión: `401`.
- `GET /me` con sesión: `200` y solo campos públicos.
- Seeder: crea el admin en `users`, contraseña verificable y es idempotente.
- Relación `User::loginAttempts()` y factory `LoginAttemptFactory`.
- Retención: la purga elimina filas fuera del periodo, respeta el periodo configurado y cae al valor por defecto si es inválido.
- Ejecutar `composer run test` o, para acotar, `php artisan test --compact --filter=Login`.

### Frontend

- `npm run lint`.
- `npm run typecheck`.
- `npm run build` con Node 22.
- Verificación manual:
  - `/` sin sesión → `/login?next=%2F`.
  - Login correcto → vuelta a `/`.
  - Recarga de `/` → sigue autenticado.
  - `remember` activo → sesión tras reiniciar el navegador.
  - Credenciales incorrectas → error y sin redirección.
  - Sexto intento → mensaje de límite.
  - `next` malicioso (`https://evil.test`, `//evil.test`) → se ignora.
  - 390 px y 1440 px; foco visible; errores anunciados.

## Orden de implementación

1. Aprobar decisiones y dependencia.
2. Crear la base `myproject` y configurar el backend.
3. Instalar Sanctum y configurar CORS, sesión y stateful API.
4. Crear la migración, el modelo, la relación y la factory de `login_attempts`.
5. Implementar backend, seeder y tests; validar con PHPUnit y Pint.
6. Crear la configuración centralizada del frontend y el cliente API.
7. Implementar el formulario de login y el guard de rutas.
8. Ejecutar checks de frontend y probar el flujo completo contra XAMPP.
9. Actualizar `spec/constitution/roadmap.md` y la documentación afectada.
10. Definir la retención de `login_attempts` y programar la purga diaria.

## Riesgos y mitigaciones

- **Cookies entre puertos (solo local):** frontend en `:3000` y backend en `:8000` comparten sitio `localhost`; se verificó que el navegador envía la sesión y permite leer `XSRF-TOKEN`.
- **Servidor único en producción:** el servidor debe servir el export estático y enrutar `/api/*` y `/sanctum/*` a Laravel en el mismo origen (`https://mysite.com`). Si se separan en subdominios o sitios distintos, habría que revisar cookies y CORS.
- **CORS mal configurado (local):** usar origen exacto y `supports_credentials=true`; probar preflight.
- **Contraseña débil:** `12345678` es solo para desarrollo; el seeder se bloquea fuera de `local`/`testing`.
- **Export estático:** el guard cliente no sustituye la autorización del backend; ningún dato sensible puede estar en el bundle.
- **Sin logout:** la sesión se mantiene hasta caducar o hasta borrar cookies. Se recomienda una feature 002 de cierre de sesión.
- **Datos personales en la auditoría:** `login_attempts` guarda correo, IP y User-Agent. Se limita el acceso al equipo técnico y se purga a los 90 días por defecto.
- **Scheduler apagado:** si `schedule:run` no está programado en el servidor, la purga no se ejecuta; hay que comprobarlo al desplegar.
- **IP detrás de proxy:** `$request->ip()` depende de los proxies de confianza; en producción habrá que configurarlos para no guardar la IP del balanceador.
- **Fallo al registrar el intento:** la inserción es síncrona y una excepción se propaga; no se silencia para no perder auditoría.
