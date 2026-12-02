# Northstar Analytics — panel estático con React y Next.js

Dashboard de analítica de una sola página, con estética de producto y datos de demostración. La interfaz está construida con Next.js (App Router) y React, y toma como referencia la estructura del HTML incluido en `frontend/samples/`.

La página que se levanta en localhost es la que vive en **`frontend/app/(app)/page.tsx`**, protegida por sesión; todos los componentes, estilos, datos y configuración de la aplicación están contenidos en **`frontend/`**.

La autenticación se resuelve contra la API de Laravel (`backend/`) con Sanctum en modo SPA: cookies de sesión `HttpOnly` y CSRF, sin tokens en `localStorage`. El detalle está en [`spec/features/001-login/`](./spec/features/001-login/spec.md).

---

## 1. Requisitos

- **Node.js 20.9 o superior.** Recomendado: **Node 22 LTS** (el proyecto incluye `frontend/.nvmrc` con `22`).
- **npm 10 o superior** (viene con Node).
- **PHP 8.3 o superior y MySQL** (XAMPP) para la API y la autenticación; ver §3.1.
- Conexión a internet la primera vez: npm descarga dependencias y `next/font` obtiene las tipografías durante el primer arranque/build.

> ⚠️ **Node 26:** `npm run dev` funciona, pero `next build` falla en Node 26 con un error de prerender de Next 16.4.6 (`Cannot read properties of null (reading 'useContext')`). Si necesitas generar el export estático, usa Node 22 LTS.

Comprueba tu versión en una terminal:

```bash
node -v
npm -v
```

Si usas nvm:

```bash
nvm install 22
nvm use 22
```

---

## 2. Instalación

Abre una terminal en la carpeta del proyecto Next.js (`front/frontend`, donde está `package.json`) e instala las dependencias:

```bash
cd frontend
npm install
```

Solo es necesario la primera vez (o cuando cambie `package.json`).

---

## 3. Arrancar en localhost

Desde `frontend/`:

```bash
npm run dev
```

Cuando Next termine de compilar verás algo así:

```text
▲ Next.js 16.4.6
- Local: http://localhost:3000
```

Abre **http://localhost:3000** en el navegador. La primera carga puede tardar unos segundos mientras se compila la página.

Para detener el servidor: `Ctrl + C` en la terminal.

Si el puerto 3000 está ocupado:

```bash
npm run dev -- -p 3001
```

y abre `http://localhost:3001`.

### 3.1 API y autenticación en local

El dashboard exige sesión. El frontend solo necesita `frontend/.env.local` (copia de `frontend/.env.example`):

```dotenv
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
NEXT_PUBLIC_BRAND_NAME=Northstar
NEXT_PUBLIC_BRAND_TAGLINE=Panel de administración
NEXT_PUBLIC_BRAND_LOGO_URL=
```

`NEXT_PUBLIC_BACKEND_URL` es el origen del backend **sin** `/api/v1`; `frontend/config/env.ts` deriva la URL de la API y la de CSRF. `NEXT_PUBLIC_BRAND_NAME` es obligatorio; `NEXT_PUBLIC_BRAND_TAGLINE` y `NEXT_PUBLIC_BRAND_LOGO_URL` son opcionales. El logo admite una URL `http(s)` o una ruta pública que empiece por `/`; si está vacío se usa la marca SVG interna. Los valores `NEXT_PUBLIC_*` se incorporan en el build: si cambias el backend o la marca, vuelve a ejecutar `npm run build`.

El backend, desde `backend/`, debe estar en marcha:

```bash
composer install
php artisan migrate --seed
php artisan serve
```

- Base de datos local: MySQL `myproject` (XAMPP), `utf8mb4` y `utf8mb4_unicode_ci`.
- Usuario de desarrollo: `admin@my.project` / `12345678`. El seeder solo crea este usuario en `local` y `testing`.
- CORS, Sanctum y cookies se configuran en `backend/.env`: `APP_URL`, `FRONTEND_URL`, `SANCTUM_STATEFUL_DOMAINS`, `SESSION_DOMAIN`, `SESSION_SECURE_COOKIE` y `SESSION_SAME_SITE`.
- La auditoría `login_attempts` se conserva 90 días por defecto (`LOGIN_ATTEMPTS_RETENTION_DAYS`); la purga diaria la ejecuta el scheduler de Laravel.
- Al abrir `/` sin sesión, la app redirige a `/login?next=%2F`.

Si usas un dominio local (por ejemplo `http://my.project`), usa ese mismo origen en `NEXT_PUBLIC_APP_URL` y en `FRONTEND_URL` del backend; los enlaces de los correos se construyen con `FRONTEND_URL`.

### 3.2 Correo local con Mailpit

Para ver los correos reales en local (recuperación de contraseña, invitaciones futuras) sin enviarlos a Internet, usa [Mailpit](https://mailpit.axllent.org/):

1. Descarga el binario de Windows desde sus releases o instálalo con `scoop install mailpit`.
2. Arráncalo: `mailpit` (SMTP en `127.0.0.1:1025`, interfaz en `http://localhost:8025`).
3. En `backend/.env`:

```dotenv
MAIL_MAILER=smtp
MAIL_HOST=127.0.0.1
MAIL_PORT=1025
MAIL_USERNAME=null
MAIL_PASSWORD=null
MAIL_FROM_ADDRESS="no-reply@my.project"
MAIL_FROM_NAME="${APP_NAME}"
```

4. Ejecuta `php artisan config:clear` y prueba:

```bash
php artisan tinker --execute 'Mail::raw("Prueba", function ($message) { $message->to("admin@my.project")->subject("Prueba local"); });'
```

El correo aparece en `http://localhost:8025`. `MAIL_MAILER=log` sigue siendo el valor por defecto de `.env.example`; Mailpit es solo para el entorno local. En producción se configurará un proveedor real (SES, Postmark, Resend o Mailgun) con SPF/DKIM/DMARC.

Si despliegas el backend en un subdirectorio de XAMPP (`http://localhost/myproject`), apunta el `DocumentRoot` del host virtual a `backend/public` y actualiza `NEXT_PUBLIC_BACKEND_URL`; con `php artisan serve` el backend queda en `http://localhost:8000`.

---

## 4. Qué incluye la aplicación

- **Shell nuevo** (`app/(app)/(shell)/`) con barra lateral de marca y barra superior compartida por las vistas nuevas.
- **`/`**: bienvenida con el nombre de la compañía. El resto del cuerpo queda vacío por ahora.
- **`/users`**: listado real paginado contra la API, alta con contraseña generada, edición en línea de nombre y correo, cambio de contraseña desde el detalle y borrado individual y múltiple.
- **`/old`**: el dashboard de analítica anterior (sidebar, topbar, KPI, gráficos y tablas), conservado como referencia.
- **`/login`**: inicio de sesión; todas las vistas de `(app)` quedan detrás del guard de sesión. Incluye el enlace a la recuperación de contraseña.
- **`/forgot-password`** y **`/reset-password`**: recuperación de contraseña por correo con enlace de un solo uso y caducidad de 60 minutos.
- **Barra superior**: usuario de la sesión con rol provisional, campana con notificaciones vacías, tema claro/oscuro y fecha del sistema.
- **Responsive**: barra lateral deslizante en móvil y tabla apilada por filas a 760 px o menos.

Interacciones disponibles (el tema persiste en `localStorage`; los datos de ejemplo no se guardan):

- Iniciar sesión con correo, contraseña y la opción de mantener la sesión; mostrar u ocultar la contraseña.
- Cambiar entre tema claro y oscuro con el botón de sol/luna. La preferencia se guarda en `localStorage` (`northstar:theme`).
- Ocultar/mostrar la barra lateral en escritorio y abrirla/cerrarla en móvil con el botón de menú.
- Abrir el menú de usuario y el panel de notificaciones; ambos se cierran con Escape o clic fuera.
- Cerrar la sesión desde el menú de usuario: revoca la sesión en la API, expira la cookie `remember` y vuelve a `/login`.
- En `/users`: ver el detalle en un modal, editar nombre y correo con doble clic o Enter, y seleccionar filas con el checkbox.
- El borrado y las acciones de Perfil y Configuración todavía no tienen funcionalidad.

Los datos de `/old` viven en `frontend/data/dashboard.ts`; los usuarios simulados de `/users`, en `frontend/data/users.ts`. La tabla no consulta la API: las llamadas al backend se limitan a autenticación (`/api/v1/login`, `/api/v1/me` y `/api/v1/logout`).

---

## 5. Estructura relevante

```text
myproject/
├── AGENTS.md              ← reglas para agentes que trabajen en el proyecto
├── README.md              ← este archivo
├── spec/                  ← constitución y features del proyecto
├── spec_template/         ← plantilla SDD opcional (no es código de la app)
├── frontend/              ← proyecto Next.js: aquí se ejecutan los comandos npm
│   ├── package.json
│   ├── next.config.ts     ← output: "export"
│   ├── tsconfig.json
│   ├── eslint.config.mjs
│   ├── .nvmrc
│   ├── .env.example       ← variables públicas documentadas
│   ├── app/
│   │   ├── layout.tsx     ← fuentes, metadatos y estructura del documento
│   │   ├── (app)/
│   │   │   ├── layout.tsx ← guard de sesión
│   │   │   ├── (shell)/
│   │   │   │   ├── layout.tsx ← AppShell (barra lateral + superior)
│   │   │   │   ├── page.tsx   ← bienvenida (/)
│   │   │   │   └── users/     ← listado de usuarios (/users)
│   │   │   └── old/page.tsx   ← dashboard de analítica anterior (/old)
│   │   ├── login/         ← pantalla de acceso y formulario
│   │   ├── demo/          ← réplica del template de referencia
│   │   ├── globals.css    ← tokens y estilos
│   │   └── icon.svg       ← favicon
│   ├── config/env.ts      ← URLs y marca del frontend
│   ├── lib/               ← cliente HTTP, autenticación, sesión y formato
│   ├── components/
│   │   ├── app-shell/     ← shell nuevo, marca, menús, tema y fecha
│   │   ├── users/         ← tabla, fila, edición en línea y modal
│   │   ├── AuthGuard.tsx
│   │   ├── Sidebar.tsx    ← shell anterior (/old)
│   │   ├── Topbar.tsx     ← shell anterior (/old)
│   │   ├── Icon.tsx
│   │   └── charts/        ← gráficos SVG y utilidades
│   ├── data/
│   │   ├── dashboard.ts   ← contenido de /old
│   │   └── users.ts       ← usuarios simulados de /users
│   └── samples/           ← referencia visual (no forma parte de la app)
└── backend/               ← Laravel y API REST (aquí se ejecutan composer/artisan)
    ├── routes/api.php     ← /api/v1/login, /api/v1/me y /api/v1/logout
    ├── app/Http/Controllers/Api/V1/
    └── database/          ← migraciones, factories y seeders
```

---

## 6. Scripts disponibles

Todos se ejecutan desde `frontend/`.

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Arranca el entorno de desarrollo en `http://localhost:3000`. |
| `npm run lint` | Revisa el código con ESLint. |
| `npm run typecheck` | Comprueba los tipos con TypeScript (`tsc --noEmit`). |
| `npm run build` | Genera el sitio estático en `frontend/out/` (usar Node 22 LTS). |
| `npx serve out` | Sirve el export estático para probarlo en local. |

Backend, desde `backend/`:

| Comando | Qué hace |
| --- | --- |
| `php artisan serve` | Arranca la API en `http://localhost:8000`. |
| `php artisan migrate --seed` | Aplica migraciones y crea el admin local. |
| `php artisan test --compact` | Ejecuta la suite de PHPUnit. |
| `composer run test` | Pint, PHPStan y PHPUnit. |

---

## 7. Generar y previsualizar el sitio estático (opcional)

La página está configurada con `output: "export"` en `next.config.ts`, así que `npm run build` produce HTML, CSS y JS listos para cualquier hosting estático.

```bash
cd frontend
npm run build
npx serve out
```

`serve` indicará la URL local (normalmente `http://localhost:3000`; si está ocupado, usa `npx serve out -l 4000`). No uses `npm run start` / `next start`: no está pensado para un export estático.

### 7.1 Producción con frontend y API en el mismo dominio

El escenario confirmado es un único origen: `https://mysite.com` sirve el frontend y `https://mysite.com/api/v1/...` sirve la API.

- Frontend: `NEXT_PUBLIC_APP_URL=https://mysite.com` y `NEXT_PUBLIC_BACKEND_URL=https://mysite.com`; reconstruye el export con `npm run build`.
- Backend: `APP_URL=https://mysite.com`, `FRONTEND_URL=https://mysite.com`, `SANCTUM_STATEFUL_DOMAINS=mysite.com`, `SESSION_DOMAIN=mysite.com`, `SESSION_SECURE_COOKIE=true` y `SESSION_SAME_SITE=lax`.
- El servidor web sirve `frontend/out/` en `/` y enruta `/api/*` y `/sanctum/*` a Laravel mediante proxy inverso. Al compartir origen no hay CORS entre sitios y las cookies son first-party.
- Programa el scheduler de Laravel (`php artisan schedule:run` cada minuto vía cron) para que la purga diaria de `login_attempts` se ejecute a las 03:00.
- Si algún día el frontend y la API quedan en orígenes distintos, habrá que revisar `SameSite`, `Secure`, CORS y `SANCTUM_STATEFUL_DOMAINS`.

---

## 8. Problemas frecuentes

**El puerto 3000 ya está en uso**

```bash
npm run dev -- -p 3001
```

**`next build` falla con `Invalid hook call` o `useContext` en el prerender**

Estás en Node 26. Cambia a Node 22 LTS (`nvm use 22` o instala Node 22 desde nodejs.org) y vuelve a ejecutar `npm run build`. El modo desarrollo no se ve afectado.

**Cambios que no se reflejan o errores raros tras actualizar**

Borra la caché de Next (`frontend/.next`) y vuelve a arrancar desde `frontend/`:

```bash
# PowerShell / CMD
rmdir /s /q .next

# macOS / Linux / Git Bash
rm -rf .next

npm run dev
```

**Fallan las tipografías o la instalación por red**

`next/font` descarga Sora e IBM Plex durante el primer arranque/build. Comprueba la conexión y vuelve a intentarlo. Si trabajas tras un proxy, configura `HTTPS_PROXY` antes de `npm install` / `npm run dev`.

**El login falla o se queda en «Comprobando la sesión…»**

Comprueba que el backend esté escuchando en la URL de `NEXT_PUBLIC_BACKEND_URL` y que `FRONTEND_URL` en `backend/.env` sea exactamente el origen del frontend (`http://localhost:3000`). Si cambiaste `NEXT_PUBLIC_BACKEND_URL`, reconstruye el frontend. Las cookies de sesión se comparten porque el dominio configurado es `localhost`.

**Quiero cambiar los datos**

- `/old`: edita `frontend/data/dashboard.ts`. La estructura visual está en `frontend/app/(app)/old/page.tsx`.
- `/users`: edita `frontend/data/users.ts`. La tabla, la edición y el modal están en `frontend/components/users/`.
- Tokens de color y tipografía: `frontend/app/globals.css`.

---

## 9. Siguientes pasos

- Definir el contrato de `GET /api/v1/users` y sustituir el mock de `/users` por datos reales.
- Conectar el resto de módulos del panel cuando se acuerden sus specs.
- Incorporar tests visuales o de accesibilidad si el proyecto crece.

Para las reglas de desarrollo y el flujo de trabajo del proyecto, consulta [`AGENTS.md`](./AGENTS.md).
