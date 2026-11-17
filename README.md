# Northstar Analytics — panel estático con React y Next.js

Dashboard de analítica de una sola página, con estética de producto y datos de demostración. La interfaz está construida con Next.js (App Router) y React, y toma como referencia la estructura del HTML incluido en `frontend/samples/`.

La página que se levanta en localhost es la que vive en **`/front/frontend/app/page.tsx`**; todos los componentes, estilos, datos y configuración de la aplicación están contenidos en **`/front/frontend`**.

---

## 1. Requisitos

- **Node.js 20.9 o superior.** Recomendado: **Node 22 LTS** (el proyecto incluye `frontend/.nvmrc` con `22`).
- **npm 10 o superior** (viene con Node).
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

---

## 4. Qué incluye la página

- **Sidebar** con navegación, estado del workspace y cuenta.
- **Topbar** con buscador de vistas, fecha, cambio de tema claro/oscuro y menú móvil.
- **Cabecera** con breadcrumb y resumen del periodo.
- **4 tarjetas KPI** con variación y sparkline.
- **Tráfico en tiempo real** (gráfico de área con comparativa).
- **Dispositivos** (donut + porcentajes).
- **Ingresos y previsión** (gráfico de líneas con objetivo y llamada de insight).
- **Mercados principales** y objetivos anuales.
- **Tabla de rendimiento por canal** y **actividad reciente**.

Interacciones disponibles (todo en cliente, sin backend):

- Cambiar entre tema claro y oscuro con el botón de sol/luna. La preferencia se guarda en `localStorage`.
- Abrir el buscador de vistas con el botón de búsqueda, `⌘K` o `Ctrl + K`.
- En pantallas pequeñas, abrir/cerrar la navegación con el botón de menú.

Todos los datos son ficticios y están centralizados en `frontend/data/dashboard.ts`.

---

## 5. Estructura relevante

```text
front/
├── AGENTS.md              ← reglas para agentes que trabajen en el proyecto
├── README.md              ← este archivo
├── spec_template/         ← plantilla SDD opcional (no es código de la app)
└── frontend/              ← proyecto Next.js: aquí se ejecutan los comandos
    ├── package.json
    ├── next.config.ts     ← output: "export"
    ├── tsconfig.json
    ├── eslint.config.mjs
    ├── .nvmrc
    ├── app/
    │   ├── layout.tsx     ← fuentes, metadatos y estructura del documento
    │   ├── page.tsx       ← página del dashboard
    │   ├── globals.css    ← tokens y estilos
    │   └── icon.svg       ← favicon
    ├── components/
    │   ├── Sidebar.tsx
    │   ├── Topbar.tsx
    │   ├── Icon.tsx
    │   └── charts/        ← gráficos SVG y utilidades
    ├── data/
    │   └── dashboard.ts   ← contenido de demostración
    └── samples/           ← referencia visual (no forma parte de la app)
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

---

## 7. Generar y previsualizar el sitio estático (opcional)

La página está configurada con `output: "export"` en `next.config.ts`, así que `npm run build` produce HTML, CSS y JS listos para cualquier hosting estático.

```bash
cd frontend
npm run build
npx serve out
```

`serve` indicará la URL local (normalmente `http://localhost:3000`; si está ocupado, usa `npx serve out -l 4000`). No uses `npm run start` / `next start`: no está pensado para un export estático.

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

**Quiero cambiar los datos**

Edita `frontend/data/dashboard.ts`. La estructura visual de cada bloque está en `frontend/app/page.tsx` y los tokens de color/tipografía en `frontend/app/globals.css`.

---

## 9. Siguientes pasos

- Conectar una fuente de datos real (API o CMS) manteniendo el modo estático para el contenido de demostración.
- Añadir rutas para las vistas del sidebar (`/campanas`, `/audiencias`, etc.).
- Incorporar tests visuales o de accesibilidad si el proyecto crece.

Para las reglas de desarrollo y el flujo de trabajo del proyecto, consulta [`AGENTS.md`](./AGENTS.md).
