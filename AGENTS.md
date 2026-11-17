# Northstar Analytics

Panel de analítica de producto de una sola página, construido con React y Next.js. Reproduce la estructura del dashboard de referencia incluido en `samples/` (sidebar, topbar, KPIs, gráficos, tabla y actividad) con datos de demostración y sin backend.

## Contexto y alcance

- La aplicación es una página estática en `/`; todo el código de la interfaz vive en `src/`.
- No hay backend, base de datos, autenticación ni llamadas a APIs. Los datos son de demostración y viven en `src/data/dashboard.ts`.
- El objetivo es local y visual: servir como base para iterar el diseño y, más adelante, conectar datos reales.
- `samples/Analytics Dashboard _ Admindek Dashboard Template.html` es solo una **referencia de estructura**. No se copia su HTML/CSS ni se modifica esa carpeta.
- `spec_template/` es una plantilla opcional de trabajo por especificación; no es código de la aplicación.

## Stack

- Lenguaje: TypeScript estricto (`strict: true`, sin `any`).
- Framework: Next.js 16.4.6 con App Router y React 19.3.
- Estilos: CSS global con tokens en `src/app/globals.css`; sin Tailwind ni kit de UI.
- Gráficos: SVG propios (sin librería de charts).
- Iconos: componente `src/components/Icon.tsx` con un mapa de SVG inline.
- Runtime: Node.js 22 LTS recomendado (`.nvmrc`). `next dev` funciona en Node 26, pero `next build` falla en esa versión por un bug de prerender de Next 16.4.6.

## Comandos

- `npm install` — instala dependencias (una vez).
- `npm run dev` — arranca el servidor en `http://localhost:3000`.
- `npm run lint` — ESLint; debe pasar antes de dar una tarea por terminada.
- `npm run typecheck` — TypeScript sin emitir; debe pasar antes de cada commit.
- `npm run build` — genera el export estático en `out/` (usar Node 22 LTS).
- `npx serve out` — sirve el export estático para comprobarlo.

## Estructura del proyecto

```
front/
├── AGENTS.md                 ← este archivo
├── README.md                 ← cómo montar el proyecto en localhost
├── package.json              ← scripts y dependencias
├── next.config.ts            ← output: "export" (sitio estático)
├── tsconfig.json             ← TypeScript estricto y alias @/*
├── eslint.config.mjs         ← reglas de Next + React
├── .nvmrc                    ← Node 22
├── samples/                  ← referencia visual; solo lectura
├── spec_template/            ← plantilla SDD opcional; solo lectura
└── src/
    ├── app/
    │   ├── layout.tsx        ← fuentes, metadatos y <html lang="es">
    │   ├── page.tsx          ← composición completa del dashboard
    │   ├── globals.css       ← tokens, layout, componentes y responsive
    │   └── icon.svg          ← favicon de la app
    ├── components/
    │   ├── Sidebar.tsx       ← navegación lateral y estado del workspace
    │   ├── Topbar.tsx        ← cliente: tema, menú móvil y buscador (⌘K / Ctrl+K)
    │   ├── Icon.tsx          ← mapa tipado de iconos SVG
    │   └── charts/
    │       ├── TrafficChart.tsx
    │       ├── ForecastChart.tsx
    │       ├── Sparkline.tsx
    │       ├── Donut.tsx
    │       └── utils.ts      ← suavizado de líneas y escalado de puntos
    └── data/
        └── dashboard.ts      ← KPIs, series, regiones, canales y actividad
```

## Convenciones

- Componentes en PascalCase y un componente exportado por archivo (salvo helpers). Funciones y variables en camelCase.
- Server Components por defecto. Usa `"use client"` solo para estado/interacción real (hoy: `Topbar`). No conviertas la página entera en cliente.
- CSS: clases semánticas en kebab-case (`kpi-grid`, `card-head`, `chart-note`). No uses estilos inline salvo valores calculados por datos (anchos de barras, colores de series).
- Colores, radios y sombras siempre desde los tokens de `:root` / `[data-theme="dark"]`. Si un token no existe, añádelo en ambos temas.
- Datos y textos de ejemplo en `src/data/dashboard.ts`; la presentación en `page.tsx` y componentes. Mantén los importes y porcentajes en formato `es-ES`.
- Para un icono nuevo, añade su nombre a `IconName` y su SVG al mapa de `Icon.tsx`; no introduzcas librerías de iconos.
- Los gráficos son SVG puros con `viewBox`, ancho 100 % y `role="img"` + `aria-label`. Reutiliza `smoothPath`, `areaPath` y `toPoints` de `components/charts/utils.ts`.
- Accesibilidad obligatoria: HTML semántico, `aria-current` en la navegación, foco visible, contraste suficiente, textos alternativos en gráficos y respeto a `prefers-reduced-motion`.
- Copy de interfaz en español, en sentence case, directo y sin relleno. Los enlaces deben describir lo que hacen.
- Responsive: comprueba al menos 1440 px y 390 px. Breakpoints actuales en `globals.css`: 1280, 1024, 760 y 520 px.
- Antes de terminar una tarea visual, valida en tema claro y oscuro y ejecuta `npm run lint`, `npm run typecheck` y `npm run build`.

## No hagas

- No añadas rutas de API, Server Actions, `cookies()`, `headers()`, redirecciones ni fetching dinámico: rompen el `output: "export"`.
- No instales dependencias nuevas (charts, UI kits, icon packs, animaciones) sin pedir permiso.
- No modifiques `samples/` ni `spec_template/`; son material de referencia.
- No copies el HTML/CSS del template de muestra; replica la estructura, no el código.
- No uses `any`, `@ts-ignore` ni casts forzados sin justificarlo en el código.
- No hardcodees colores fuera de los tokens ni dupliques estilos en línea.
- No subas `.next/`, `out/` ni `node_modules/` al repositorio.
- No elimines ni reduzcas la accesibilidad (foco, etiquetas, contraste) por estética.
- No uses `next start` con este proyecto: al ser un export estático se sirve `out/` con un servidor estático.

## Flujo de trabajo

- Antes de una tarea no trivial, propón un plan breve y espera confirmación.
- Una tarea a la vez; al terminar, resume qué cambiaste y cómo verificarlo.
- Si hay una decisión de diseño o de alcance con menos del 80 % de certeza, pregunta. No inventes requisitos.
- Si un cambio afecta a varios breakpoints o al tema oscuro, pruébalo explícitamente antes de cerrar.

## Documentación

- `README.md` — requisitos, instalación, arranque en localhost y export estático.
- `samples/` — página de referencia visual de la que se toma la estructura.
- `spec_template/` — plantilla opcional para documentar features con spec, plan y tareas.
- `node_modules/next/dist/docs/` — documentación de la versión exacta de Next.js instalada; consúltala antes de usar APIs nuevas.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
