# Tech stack y convenciones

## Tecnologías

- **Frontend:** TypeScript estricto, Next.js 16.4.6 con App Router y React 19.3.
- **Estilos:** CSS global con tokens en `frontend/app/globals.css`; sin Tailwind ni kit de UI en el frontend.
- **Gráficos e iconos:** SVG propios; iconos desde `frontend/components/Icon.tsx`.
- **Backend:** PHP 8.5 (Laravel exige `^8.3`), Laravel 13.17.
- **API:** REST en JSON, versionada desde el inicio (`/api/v1/...`), con Eloquent API Resources.
- **Base de datos:** MySQL `myproject` (`utf8mb4` / `utf8mb4_unicode_ci`) en local, gestionado con XAMPP. El motor de producción está por definir; los tests usan SQLite en memoria.
- **Tests:** PHPUnit en el backend. El frontend todavía no tiene suite de tests; se valida con lint, typecheck y build.
- **Runtime del frontend:** Node.js 22 LTS recomendado (`frontend/.nvmrc`).
- **Despliegue:** frontend y API comparten origen en producción (por ejemplo `https://mysite.com` y `https://mysite.com/api/v1`). El servidor web sirve el export estático y enruta `/api/*` y `/sanctum/*` a Laravel. El frontend se mantiene como export estático mientras `frontend/next.config.ts` declare `output: "export"`.
- **Autenticación:** Laravel Sanctum en modo SPA con cookies de sesión y CSRF (`XSRF-TOKEN` + `X-XSRF-TOKEN`). El frontend no guarda tokens; protege rutas con un guard cliente porque el export es estático. Sin roles ni permisos todavía; el cierre de sesión se define en `spec/features/003-logout/` y usa `POST /api/v1/logout`. En producción frontend y API comparten origen (`https://mysite.com` y `/api/v1`). Ver `spec/features/001-login/`.

## Archivos / módulos clave

- `frontend/app/` — rutas, layout y estilos globales. `/` y `/users` viven en `app/(app)/(shell)/` detrás del guard de sesión; `/old` conserva el dashboard de analítica anterior; `/login` y `/demo` son públicas.
- `frontend/components/` — `app-shell/` (marca, barra lateral, barra superior, menús, tema y fecha), `users/` (tabla, fila, edición en línea y modal), `AuthGuard`, iconos y gráficos SVG. `Sidebar` y `Topbar` pertenecen al shell anterior de `/old`.
- `frontend/config/env.ts` — única fuente de `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_BACKEND_URL` y la marca (`NEXT_PUBLIC_BRAND_NAME`, `NEXT_PUBLIC_BRAND_TAGLINE`, `NEXT_PUBLIC_BRAND_LOGO_URL`); deriva `apiUrl`, `csrfUrl` y `brand`.
- `frontend/lib/` — cliente HTTP (`api.ts`), autenticación (`auth.ts`), contexto de sesión (`session.tsx`) y formato de fechas (`format.ts`).
- `frontend/data/` — `dashboard.ts` para `/old` y `users.ts` (simulado) para `/users`.
- `frontend/next.config.ts` — configuración del export estático.
- `backend/app/Http/Controllers/Api/V1/` — controladores de la API versionada; separados de los de Inertia.
- `backend/app/Models/` — modelos Eloquent (`User`, `LoginAttempt`, etc.).
- `backend/routes/api.php` — rutas `/api/v1/login` y `/api/v1/me`.
- `backend/database/` — migraciones, factories y seeders.
- `backend/tests/` — tests Feature y Unit con PHPUnit.
- `AGENTS.md` — reglas de desarrollo y flujo de trabajo.
- `spec/` — esta constitución y las specs de cada feature.

## Comandos

### Frontend (desde `frontend/`)

- `npm install` — instala dependencias.
- `npm run dev` — arranca el panel en `http://localhost:3000`.
- `npm run lint` — revisa el estilo con ESLint.
- `npm run typecheck` — comprueba TypeScript.
- `npm run build` — genera el export estático en `frontend/out/`.
- `npx serve out` — sirve el export estático.

### Backend (desde `backend/`)

- `php -v` — debe mostrar PHP 8.3 o superior antes de usar Artisan o Composer.
- `composer run setup` — primera instalación: dependencias, `.env`, clave, migraciones y assets.
- `composer run dev` — entorno de desarrollo de Laravel.
- `php artisan serve` — solo la API en `http://localhost:8000`.
- `php artisan migrate` — aplica migraciones pendientes.
- `php artisan test --compact` — ejecuta los tests; acota con `--filter` o una ruta.
- `composer run lint` — Pint.
- `composer run types:check` — PHPStan/Larastan.
- `composer run test` — comprobación completa: Pint, PHPStan y PHPUnit.

## Modelo de datos / dominio

Todavía no hay entidades de negocio acordadas. Los módulos candidatos son:

- Empresas y trabajadores.
- Inventario y activos.
- Cotizaciones.
- Servicios de entrega.

La feature 001 define el modelo de autenticación:

- `users` — tabla existente y única fuente de usuarios y credenciales. El usuario inicial se crea aquí.
- `login_attempts` — auditoría append-only de intentos de login correctos y fallidos; referencia a `users`, correo, IP, User-Agent, `successful`, `remember` y `created_at`. No guarda contraseñas, tokens, cookies ni IDs de sesión. Retención de 90 días por defecto (`LOGIN_ATTEMPTS_RETENTION_DAYS`) con purga diaria programada; sin API de consulta.

Los modelos `User`, passkeys y sesiones que trae el starter kit son infraestructura de autenticación. Cualquier entidad de dominio nueva debe definirse en una `spec.md` antes de crear migraciones o modelos.

## Convenciones

- Código e identificadores en inglés; copy de interfaz en español, en sentence case.
- La API es la única vía de acceso a los datos; el frontend no conoce la base de datos.
- Define el contrato antes de implementar: recurso, métodos, payloads, validaciones, permisos, errores y paginación.
- La API devuelve valores sin formatear (números, fechas ISO 8601, booleanos); el formato `es-ES` se aplica solo al mostrar.
- Controladores finos: Form Requests para validar, API Resources para transformar, Policies para autorizar y acciones o servicios para la lógica de negocio.
- Rutas REST con sustantivos en plural, códigos HTTP correctos y paginación en listados.
- Controladores de API separados de los de Inertia y organizados por versión (`app/Http/Controllers/Api/V1/...`).
- Las migraciones ya aplicadas no se editan; se crea una nueva.
- Cada modelo nuevo debe tener factory y seeder; los tests usan factories.
- Usa `php artisan make:` para crear archivos del backend y respeta las reglas de `backend/AGENTS.md`.

## Estilo visual

- **Paleta oficial:** la de `/demo` (Admindek, `preset-1`), registrada en `AGENTS.md` → «Paleta visual». Acción azul `#4680ff` (botones con texto blanco sobre `#3866cc`), acento teal `#1abc9c`, lienzo `#f4f7fa`, superficie `#ffffff`, barra lateral `#263544`; éxito `#2ecc71`, aviso `#f1c40f`, peligro `#e74c3c` e información `#4680ff`.
- Tokens de color, radios y sombras en `:root` y `[data-theme="dark"]`; no se hardcodean colores. Los componentes nuevos usan la paleta; los existentes se migran cuando se tocan.
- Tipografías: Sora para títulos, IBM Plex Sans para texto e IBM Plex Mono para datos técnicos.
- Temas claro y oscuro obligatorios en toda pantalla nueva.
- Breakpoints actuales en `globals.css`: 1280, 1024, 760 y 520 px.
- Accesibilidad obligatoria: HTML semántico, foco visible, contraste suficiente, etiquetas y textos alternativos en gráficos.
- Respeta `prefers-reduced-motion` en animaciones.

## Límites duros

- No implementar módulos, entidades o reglas de negocio sin una spec acordada.
- No añadir dependencias nuevas (frontend o backend) sin pedir permiso.
- No conectar el frontend directamente a la base de datos ni duplicar lógica del backend.
- No exponer secretos, credenciales ni claves de servicio en el frontend.
- No añadir Route Handlers, Server Actions, `cookies()`, `headers()` ni fetching de servidor que rompan el `output: "export"`; las llamadas a la API desde cliente sí son válidas.
- No añadir pantallas Inertia nuevas ni lógica de presentación en `backend/resources/js`.
- No editar `frontend/samples/` ni `spec_template/`; son material de referencia.
- No asumir multiempresa, roles o permisos sin definirlos.
- No usar `any`, `@ts-ignore` ni casts forzados sin justificarlo.
- No ejecutar `migrate:fresh` ni borrar datos fuera de un entorno local.
