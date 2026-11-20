# 001 · Login por API

> **Estado:** spec propuesta. No implementar hasta aprobar las decisiones del `plan.md`.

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
- Usuario inicial `admin@my.project` con contraseña `12345678`, solo para desarrollo local.
- Tests de backend para login, sesión, validación y límite de intentos.

### Fuera de alcance

- Registro de usuarios.
- Recuperación o cambio de contraseña.
- Cierre de sesión y revocación explícita. Se propone como siguiente feature de autenticación.
- Roles, permisos y autorización por módulo.
- Verificación de correo, 2FA, passkeys y login social.
- Multiempresa o aislamiento de datos por empresa.
- Rediseño visual completo de la pantalla de login.

## Rutas y configuración

- **Frontend local:** `http://localhost:3000` (`NEXT_PUBLIC_APP_URL`).
- **Backend local:** `http://localhost/myproject` (`NEXT_PUBLIC_BACKEND_URL` en el frontend y `APP_URL` en Laravel).
- **API local:** `http://localhost/myproject/api/v1`.
- **Backend futuro enmascarado:** por ejemplo `http://my.project`, sin cambios de código; solo configuración.
- **Frontend futuro:** por ejemplo `https://app.my.project`; debe seguir siendo del mismo sitio que el backend para que las cookies de sesión funcionen.

El frontend nunca debe componer URLs de API a mano fuera de `frontend/config/env.ts`.

## Requisitos funcionales

- **FR-1 · Login:** el formulario de `/login` envía correo, contraseña y `remember` a `POST {API_URL}/login`.
- **FR-2 · Sesión:** una respuesta `200` autentica al usuario, regenera la sesión y devuelve sus datos públicos.
- **FR-3 · Remember:** si `remember` es `true`, la sesión sobrevive al cierre del navegador según la cookie de Laravel. Si es `false`, la sesión dura lo que la sesión del navegador.
- **FR-4 · Ruta protegida:** al abrir `/` sin sesión, el frontend redirige a `/login?next=%2F` sin mostrar el contenido protegido.
- **FR-5 · Vuelta al destino:** tras un login correcto, se vuelve al valor seguro de `next`; si no existe o no es seguro, se va a `/`.
- **FR-6 · Sesión existente:** al recargar `/`, el frontend consulta `GET {API_URL}/me` y mantiene la sesión si la cookie es válida.
- **FR-7 · Errores:** credenciales incorrectas, validación, exceso de intentos y fallo de red muestran mensajes claros y accesibles, sin revelar si el correo existe.
- **FR-8 · Carga:** el botón se deshabilita mientras se envía y la pantalla muestra un estado de carga; no se envían peticiones duplicadas.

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

## Requisitos de seguridad

- **SEC-1 · Contraseñas:** se guardan con el cast `hashed` de Laravel; nunca se devuelven ni se registran.
- **SEC-2 · Cookies:** sesión y `remember` con `HttpOnly`; `Secure` en producción; `SameSite=Lax` para el escenario same-site local.
- **SEC-3 · CSRF:** todas las peticiones de escritura usan el token CSRF de Laravel.
- **SEC-4 · CORS:** solo se permite el origen exacto del frontend, con credenciales.
- **SEC-5 · Fuerza bruta:** límite de 5 intentos por minuto por combinación de correo e IP; respuesta `429`.
- **SEC-6 · Enumeración:** credenciales incorrectas y correo inexistente devuelven el mismo `401` genérico.
- **SEC-7 · Sesión:** se regenera el ID de sesión tras un login correcto.
- **SEC-8 · Tokens:** no se guardan tokens en `localStorage` ni `sessionStorage`.
- **SEC-9 · Datos:** la respuesta solo incluye `id`, `name` y `email`; nunca `password`, `remember_token` ni secretos 2FA.
- **SEC-10 · Redirección:** `next` solo acepta rutas internas que empiecen por `/` y no sean `//`, `/\` ni `/login`.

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
9. La base `myproject` existe, las migraciones están aplicadas y el usuario inicial puede autenticarse.
10. Cambiar `NEXT_PUBLIC_BACKEND_URL` y reconstruir apunta todas las llamadas al nuevo backend.
11. Las cookies de sesión son `HttpOnly`; `XSRF-TOKEN` es legible por el frontend y se envía en `X-XSRF-TOKEN`.
12. El login funciona en 390 px y 1440 px, con foco visible, etiquetas y errores anunciados.
13. `npm run lint`, `npm run typecheck`, `npm run build`, Pint, PHPStan y los tests del backend pasan.

## Decisiones pendientes de aprobación

- Usar **Laravel Sanctum en modo SPA** con cookies de sesión. Es la vía oficial de Laravel para un SPA propio y evita guardar tokens en JavaScript. Requiere instalar `laravel/sanctum` (dependencia nueva).
- Mantener el frontend como export estático y proteger rutas en cliente. Si se abandona `output: "export"`, se puede mover la protección a middleware o a un servidor.
- Confirmar los dominios de producción y que frontend y backend compartan sitio para las cookies.
- Confirmar si el login debe conservar la composición visual actual o si el rediseño se trata en otra feature.
