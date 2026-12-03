# 001 · Login por API

> **Modificada por 006:** `POST /api/v1/login` y `GET /api/v1/me` añaden `role` con `id` y `name` (o `null`). Ver [`../006-roles/spec.md`](../006-roles/spec.md).

> **Estado:** implementada. La validación automatizada y de API está completa, incluida la retención de `login_attempts`; solo queda la verificación manual en navegador.

## Problema

El panel todavía no tiene autenticación. La pantalla `/login` es una réplica estática y cualquier persona puede abrir `/` sin identificarse. Además, las URLs del frontend y del backend están dispersas o no existen como configuración centralizada.

## Objetivo

Permitir que un usuario inicie sesión contra la API Laravel, mantenga la sesión según la bandera `remember` y no pueda ver las rutas protegidas del panel sin autenticarse.

## Alcance

### Incluido

- Login con correo y contraseña desde `frontend/app/login`.
- Petición `POST {BACKEND_URL}/api/v1/login` con `email`, `password` y `remember`.
- Sesión gestionada por Laravel mediante cookies seguras y CSRF.
- Endpoint de comprobación de sesión `GET {BACKEND_URL}/api/v1/me`.
- Redirección a `/login` al intentar abrir una ruta protegida sin sesión.
- Configuración centralizada de la URL del frontend y del backend en el frontend.
- Configuración centralizada del backend en `.env` y `config/`.
- Base de datos MySQL `myproject`.
- Uso de la tabla `users` existente como origen único de usuarios y credenciales.
- Nueva tabla `login_attempts` para registrar los intentos de inicio de sesión, correctos y fallidos.
- Usuario inicial `admin@my.project` con contraseña `12345678`, solo para desarrollo local.
- Tests de backend para login, sesión, validación, límite de intentos, registro de intentos y retención.

### Fuera de alcance

- Registro de usuarios.
- Recuperación o cambio de contraseña.
- Cierre de sesión y revocación explícita. Se propone como siguiente feature de autenticación.
- Roles, permisos y autorización por módulo.
- Verificación de correo, 2FA, passkeys y login social.
- Multiempresa o aislamiento de datos por empresa.
- Rediseño visual completo de la pantalla de login.
- Pantalla o endpoint para consultar el historial de inicios de sesión.
- Alertas o reportes sobre `login_attempts`.

## Rutas y configuración

- **Frontend local:** `http://localhost:3000` (`NEXT_PUBLIC_APP_URL`).
- **Backend local:** `http://localhost:8000` (`NEXT_PUBLIC_BACKEND_URL` en el frontend y `APP_URL` en Laravel).
- **API local:** `http://localhost:8000/api/v1`.
- **Producción (confirmado):** frontend y API comparten el mismo origen. Ejemplo: `https://mysite.com` sirve el frontend y `https://mysite.com/api/v1/...` sirve la API. No hay subdominio de API ni CORS entre sitios: el servidor web sirve el export estático y enruta `/api/*` y `/sanctum/*` a Laravel.
- **Cookies en producción:** al compartir sitio, la sesión usa `Secure` y `SameSite=Lax` con el dominio compartido; el CSRF se lee del mismo origen.

El frontend nunca debe componer URLs de API a mano fuera de `frontend/config/env.ts`. En producción `NEXT_PUBLIC_APP_URL` y `NEXT_PUBLIC_BACKEND_URL` valen el mismo origen.

## Requisitos funcionales

- **FR-1 · Login:** el formulario de `/login` envía correo, contraseña y `remember` a `POST {API_URL}/login`.
- **FR-2 · Sesión:** una respuesta `200` autentica al usuario, regenera la sesión y devuelve sus datos públicos.
- **FR-3 · Remember:** si `remember` es `true`, la sesión sobrevive al cierre del navegador según la cookie de Laravel. Si es `false`, la sesión dura lo que la sesión del navegador.
- **FR-4 · Ruta protegida:** al abrir `/` sin sesión, el frontend redirige a `/login?next=%2F` sin mostrar el contenido protegido.
- **FR-5 · Vuelta al destino:** tras un login correcto, se vuelve al valor seguro de `next`; si no existe o no es seguro, se va a `/`.
- **FR-6 · Sesión existente:** al recargar `/`, el frontend consulta `GET {API_URL}/me` y mantiene la sesión si la cookie es válida.
- **FR-7 · Errores:** credenciales incorrectas, validación, exceso de intentos y fallo de red muestran mensajes claros y accesibles, sin revelar si el correo existe.
- **FR-8 · Carga:** el botón se deshabilita mientras se envía y la pantalla muestra un estado de carga; no se envían peticiones duplicadas.
- **FR-9 · Registro correcto:** cada login válido inserta una fila en `login_attempts` con el usuario, correo, IP, usuario de navegador y valor de `remember`.
- **FR-10 · Registro fallido:** cada intento con credenciales incorrectas inserta una fila con `successful = false`, el correo intentado y los mismos metadatos, sin contraseña.
- **FR-11 · Tabla de usuarios:** los usuarios, incluido el inicial, viven en la tabla `users`; `login_attempts` solo referencia al usuario y no duplica credenciales.

## Contrato de API

### `POST /api/v1/login`

```json
{
  "email": "admin@my.project",
  "password": "12345678",
  "remember": true
}
```

Respuestas:

- `200` — sesión creada:

```json
{
  "user": {
    "id": 1,
    "name": "Administrador",
    "email": "admin@my.project"
  }
}
```

- `401` — credenciales incorrectas, mensaje genérico.
- `422` — campos inválidos o ausentes.
- `429` — demasiados intentos; incluye `Retry-After`.

### `GET /api/v1/me`

- `200` — usuario autenticado con los mismos campos públicos.
- `401` — sin sesión válida.

### CSRF

Antes de la primera petición de escritura, el frontend solicita `GET {BACKEND_URL}/sanctum/csrf-cookie` y envía el valor de la cookie `XSRF-TOKEN` en `X-XSRF-TOKEN`.

## Modelo de datos

### `users` (existente)

- Es la única tabla de usuarios y credenciales.
- Campos relevantes: `id`, `name`, `email`, `password`, `remember_token`, `email_verified_at`, `created_at`, `updated_at`.
- El usuario inicial y cualquier usuario futuro se crean aquí.
- El modelo `User` ya usa el cast `hashed` para la contraseña.

### `login_attempts` (nueva)

Tabla append-only para auditar intentos de login.

| Campo | Tipo | Reglas |
| --- | --- | --- |
| `id` | bigint unsigned | Clave primaria. |
| `user_id` | bigint unsigned, nullable | FK a `users.id` con `nullOnDelete`. Se resuelve por correo si el usuario existe. |
| `email` | string(255) | Correo normalizado que se intentó usar. |
| `ip_address` | string(45), nullable | IP del cliente. |
| `user_agent` | text, nullable | User-Agent, truncado a 512 caracteres. |
| `successful` | boolean | `true` si el login fue correcto; `false` si falló. |
| `remember` | boolean | Valor solicitado; `false` en intentos fallidos. |
| `created_at` | timestamp | Momento del intento; sin `updated_at` porque es append-only. |

Índices:

- `(user_id, created_at)` para historial por usuario.
- `(email, created_at)` para investigar intentos por correo.
- `created_at` para consultas por periodo.
- Clave foránea `user_id` con `nullOnDelete`.

Reglas:

- Nunca se guardan contraseñas, tokens, cookies, IDs de sesión ni el cuerpo completo de la petición.
- Los intentos rechazados por validación (`422`) o por rate limit (`429`) no llegan al controlador y no se registran en esta feature.
- No habrá endpoint público para leer `login_attempts` en esta feature.
- **Retención definida:** se conservan **90 días** por defecto, configurables con `LOGIN_ATTEMPTS_RETENTION_DAYS`. Una purga diaria programada (`model:prune` para `LoginAttempt`, a las 03:00) elimina las filas con `created_at` anterior al periodo. Un valor ausente, no numérico o menor que 1 cae al valor por defecto de 90 días.
- La purga no distingue entre intentos correctos y fallidos: se aplica la misma retención a toda la fila.
- **Acceso:** la auditoría no se expone por API. Solo se consulta con acceso directo a la base de datos por el equipo técnico responsable de operación y seguridad, para investigar accesos anómalos. Cualquier backoffice futuro exigirá rol de administrador y su propia feature.
- No se exportan estos datos a terceros ni se usan para fines distintos de la seguridad del acceso.

## Requisitos de seguridad

- **SEC-1 · Contraseñas:** se guardan con el cast `hashed` de Laravel; nunca se devuelven ni se registran.
- **SEC-2 · Cookies:** sesión y `remember` con `HttpOnly`; `Secure` en producción; `SameSite=Lax` porque frontend y API comparten sitio.
- **SEC-3 · CSRF:** todas las peticiones de escritura usan el token CSRF de Laravel.
- **SEC-4 · CORS:** solo se permite el origen exacto del frontend, con credenciales.
- **SEC-5 · Fuerza bruta:** límite de 5 intentos por minuto por combinación de correo e IP; respuesta `429`.
- **SEC-6 · Enumeración:** credenciales incorrectas y correo inexistente devuelven el mismo `401` genérico.
- **SEC-7 · Sesión:** se regenera el ID de sesión tras un login correcto.
- **SEC-8 · Tokens:** no se guardan tokens en `localStorage` ni `sessionStorage`.
- **SEC-9 · Datos:** la respuesta solo incluye `id`, `name` y `email`; nunca `password`, `remember_token` ni secretos 2FA.
- **SEC-10 · Redirección:** `next` solo acepta rutas internas que empiecen por `/` y no sean `//`, `/\` ni `/login`.
- **SEC-11 · Auditoría:** `login_attempts` no guarda contraseñas, tokens, cookies ni IDs de sesión.
- **SEC-12 · Acceso a la auditoría:** la tabla no se expone por API en esta feature; solo se consulta con acceso directo a la base de datos por el equipo técnico responsable de operación y seguridad.
- **SEC-13 · Datos personales:** correo, IP y User-Agent son datos personales; se limitan a lo necesario, se conservan 90 días por defecto (`LOGIN_ATTEMPTS_RETENTION_DAYS`) y se purgan automáticamente cada día.

## Requisitos de configuración

- **CFG-1 · Frontend:** `frontend/config/env.ts` lee `NEXT_PUBLIC_APP_URL` y `NEXT_PUBLIC_BACKEND_URL`, valida las URLs, quita la barra final y deriva `API_URL` y `CSRF_URL`.
- **CFG-2 · Entorno frontend:** `.env.example` documenta las variables; `.env.local` contiene los valores locales y no se versiona.
- **CFG-3 · Backend:** `APP_URL`, `FRONTEND_URL`, `SANCTUM_STATEFUL_DOMAINS`, `SESSION_DOMAIN`, `SESSION_SECURE_COOKIE` y `SESSION_SAME_SITE` viven en `.env` y `.env.example`.
- **CFG-4 · Sin hardcodeos:** ningún componente, controlador o test funcional repite las URLs base.
- **CFG-5 · Build:** si falta una variable obligatoria, el build del frontend falla con un mensaje claro.
- **CFG-6 · Export estático:** los valores `NEXT_PUBLIC_*` se incorporan en el build; cambiarlos exige reconstruir el frontend.

## Base de datos y usuario inicial

- Motor local: MySQL de XAMPP.
- Base de datos: `myproject`, `utf8mb4` y `utf8mb4_unicode_ci`.
- Migraciones de Laravel aplicadas sobre esa base.
- Usuario inicial:
  - Correo: `admin@my.project`
  - Contraseña: `12345678`
  - Nombre: `Administrador`
  - Correo verificado para no bloquear rutas futuras con `verified`.
- El seeder es idempotente y solo se ejecuta en `local` o `testing`.
- La contraseña es de desarrollo; no debe usarse en producción.

## Criterios de aceptación

1. Al abrir `http://localhost:3000/` sin sesión, se redirige a `/login?next=%2F` y no se muestra el dashboard.
2. Al iniciar sesión con `admin@my.project` / `12345678` y `remember` desactivado, se vuelve a `/`.
3. Al recargar `/` con la sesión activa, el dashboard se muestra sin volver a pedir credenciales.
4. Al activar `remember`, cerrar y reabrir el navegador, la sesión sigue activa.
5. Con credenciales incorrectas, se muestra un error genérico y no se redirige.
6. Enviar el formulario sin correo o contraseña muestra validación accesible y no llama a la API.
7. El sexto intento en un minuto devuelve `429` y un mensaje de espera.
8. `GET /api/v1/me` devuelve `401` sin sesión y `200` con sesión.
9. La base `myproject` existe, las migraciones están aplicadas y el usuario inicial puede autenticarse desde la tabla `users`.
10. Cambiar `NEXT_PUBLIC_BACKEND_URL` y reconstruir apunta todas las llamadas al nuevo backend.
11. Las cookies de sesión son `HttpOnly`; `XSRF-TOKEN` es legible por el frontend y se envía en `X-XSRF-TOKEN`.
12. Un login correcto crea una fila en `login_attempts` con `successful = true`, `user_id` del usuario, correo, IP, User-Agent y `remember`.
13. Un login con credenciales incorrectas crea una fila con `successful = false`, el correo intentado y sin contraseña ni tokens.
14. La tabla `login_attempts` no guarda contraseñas, cookies, IDs de sesión ni cuerpos completos de peticiones.
15. El login funciona en 390 px y 1440 px, con foco visible, etiquetas y errores anunciados.
16. `npm run lint`, `npm run typecheck`, `npm run build`, Pint, PHPStan y los tests del backend pasan.
17. La purga diaria elimina los intentos con más de 90 días y conserva los recientes; `LOGIN_ATTEMPTS_RETENTION_DAYS` permite cambiar el periodo.
18. En producción, frontend y API comparten origen (`https://mysite.com` y `https://mysite.com/api/v1`), sin CORS entre sitios y con cookies first-party.

## Decisiones cerradas

- Laravel Sanctum en modo SPA con cookies de sesión; instalado y en uso.
- El frontend sigue como export estático y protege rutas en cliente.
- Frontend y backend comparten dominio en producción: `https://mysite.com` y `https://mysite.com/api/v1`. El servidor web sirve el export y enruta `/api/*` y `/sanctum/*` a Laravel.
- Se mantiene la composición visual actual del login.
- Retención de `login_attempts`: 90 días por defecto, configurables, con purga diaria. Acceso solo por base de datos para el equipo técnico; sin API en esta feature.
- Los intentos bloqueados por rate limit (`429`) no se registran; si se necesitan, será una feature posterior.
