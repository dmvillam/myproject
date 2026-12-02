# Panel de administración

Panel de administración para gestionar empresas y sus operaciones: trabajadores, inventario, activos, cotizaciones y servicios de entrega, entre otros módulos todavía por definir. La interfaz es una aplicación React con Next.js y los datos se obtienen de una API REST construida con Laravel.

## Contexto y alcance

- El repositorio tiene dos aplicaciones: `frontend/` (Next.js) y `backend/` (Laravel).
- El alcance funcional está abierto. Los módulos tentativos son:
  - Empresas y sus trabajadores.
  - Inventario y activos.
  - Cotizaciones.
  - Servicios de entrega.
  - Otros módulos por definir.
- No inventes entidades, campos, relaciones, roles, permisos ni reglas de negocio. Antes de implementar un módulo, acuerda su alcance y su contrato de API.
- No asumas multiempresa ni aislamiento de datos por empresa hasta que se defina explícitamente.
- El panel nuevo vive en `/` y `/users` (shell de la feature 002); el dashboard de analítica anterior se conserva en `/old` como referencia, la réplica del template en `/demo` y la pantalla `/login`. `frontend/samples/` es solo una referencia de estructura.
- `backend/` parte del Laravel React Starter Kit (Inertia, Fortify y passkeys). La arquitectura objetivo es una API REST consumida por `frontend/`; las vistas Inertia existentes no son el destino de la interfaz nueva.
- `spec/` recoge la constitución, el roadmap y las features del proyecto siguiendo SDD. `spec_template/` es la plantilla original de referencia; no es código de la aplicación.

## Stack

- Frontend: TypeScript estricto (`strict: true`, sin `any`), Next.js 16.4.6 con App Router y React 19.3.
- Estilos del frontend: CSS global con tokens en `frontend/app/globals.css`; sin Tailwind ni kit de UI.
- Gráficos: SVG propios (sin librería de charts).
- Iconos: componente `frontend/components/Icon.tsx` con un mapa de SVG inline.
- Backend: PHP 8.5 (Laravel exige `^8.3`), Laravel 13.17 y SQLite como base local.
- API: REST en JSON, versionada desde el inicio (`/api/v1/...`) y con Eloquent API Resources.
- Runtime del frontend: Node.js 22 LTS recomendado (`frontend/.nvmrc`). `next dev` funciona en Node 26, pero `next build` falla en esa versión por un bug de prerender de Next 16.4.6.
- El frontend se mantiene como export estático mientras `next.config.ts` declare `output: "export"`.

## Comandos

### Frontend (desde `frontend/`)

- `npm install` — instala dependencias (una vez).
- `npm run dev` — arranca el servidor en `http://localhost:3000`.
- `npm run lint` — ESLint; debe pasar antes de dar una tarea por terminada.
- `npm run typecheck` — TypeScript sin emitir; debe pasar antes de cada commit.
- `npm run build` — genera el export estático en `frontend/out/` (usar Node 22 LTS).
- `npx serve out` — sirve el export estático para comprobarlo.

### Backend (desde `backend/`)

- Comprueba que `php -v` sea 8.3 o superior antes de ejecutar Artisan o Composer.
- `composer run setup` — primera instalación: dependencias, `.env`, clave, migraciones y build de assets.
- `composer run dev` — entorno de desarrollo de Laravel.
- `php artisan serve` — solo la API en `http://localhost:8000`.
- `php artisan migrate` — aplica migraciones pendientes.
- `php artisan route:list --path=api` — revisa las rutas de la API cuando existan.
- `composer run lint` — Pint.
- `composer run types:check` — PHPStan/Larastan.
- `php artisan test --compact` — tests; usa `--filter` o una ruta para acotar.
- `composer run test` — comprobación completa: Pint en modo test, PHPStan y PHPUnit.
- `vendor/bin/pint --dirty --format agent` — formatea los PHP modificados antes de cerrar una tarea.

## Estructura del proyecto

```
myproject/
├── AGENTS.md                 ← este archivo
├── README.md                 ← arranque del frontend en localhost y export estático
├── prompt.md                 ← notas de trabajo
├── spec/                     ← constitución, roadmap y features del proyecto
│   ├── constitution/         ← misión, stack y roadmap
│   └── features/             ← vacío hasta definir la primera feature
├── spec_template/            ← plantilla original SDD; solo lectura
├── frontend/                 ← aplicación Next.js (aquí se ejecuta npm)
│   ├── package.json          ← scripts y dependencias
│   ├── next.config.ts        ← output: "export" (sitio estático)
│   ├── tsconfig.json         ← TypeScript estricto y alias @/*
│   ├── eslint.config.mjs     ← reglas de Next + React
│   ├── .nvmrc                ← Node 22
│   ├── samples/              ← referencia visual; solo lectura
│   ├── app/
│   │   ├── layout.tsx        ← fuentes, metadatos y <html lang="es">
│   │   ├── (app)/            ← rutas protegidas por sesión
│   │   │   ├── layout.tsx    ← AuthGuard
│   │   │   ├── (shell)/
│   │   │   │   ├── layout.tsx ← AppShell: barra lateral + superior
│   │   │   │   ├── page.tsx   ← bienvenida (/)
│   │   │   │   └── users/     ← listado de usuarios (/users)
│   │   │   └── old/page.tsx  ← dashboard de analítica anterior (/old)
│   │   ├── globals.css       ← tokens, layout, componentes y responsive
│   │   ├── icon.svg          ← favicon de la app
│   │   ├── demo/             ← réplica visual del template de referencia
│   │   └── login/            ← pantalla de acceso y LoginForm
│   ├── config/
│   │   └── env.ts            ← URLs centralizadas del frontend y backend
│   ├── lib/
│   │   ├── api.ts            ← fetch con CSRF, credenciales y errores
│   │   └── auth.ts           ← login, me y validación de next
│   ├── components/
│   │   ├── app-shell/        ← shell nuevo: marca, sidebar, topbar y menús
│   │   ├── users/            ← tabla, fila, edición en línea y modal
│   │   ├── AuthGuard.tsx     ← comprobación de sesión en cliente
│   │   ├── Sidebar.tsx       ← shell anterior (/old): navegación lateral
│   │   ├── Topbar.tsx        ← shell anterior (/old): tema y buscador
│   │   ├── Icon.tsx          ← mapa tipado de iconos SVG
│   │   └── charts/
│   │       ├── TrafficChart.tsx
│   │       ├── ForecastChart.tsx
│   │       ├── Sparkline.tsx
│   │       ├── Donut.tsx
│   │       └── utils.ts      ← suavizado de líneas y escalado de puntos
│   └── data/
│       ├── dashboard.ts      ← datos de demostración de /old
│       └── users.ts          ← usuarios simulados de /users
└── backend/                  ← Laravel y API REST (aquí se ejecuta composer/artisan)
    ├── AGENTS.md             ← reglas de Laravel Boost para este backend
    ├── app/
    │   ├── Actions/          ← acciones del starter kit
    │   ├── Concerns/         ← traits compartidos
    │   ├── Http/Controllers/ ← controladores web/Inertia y Api/V1
    │   ├── Http/Middleware/
    │   ├── Http/Requests/    ← validación de formularios y API
    │   ├── Http/Resources/   ← transformación de respuestas API
    │   ├── Models/
    │   └── Providers/
    ├── bootstrap/app.php     ← configuración de rutas y middleware
    ├── config/               ← configuración de Laravel
    ├── database/
    │   ├── migrations/
    │   ├── factories/
    │   └── seeders/
    ├── routes/
    │   ├── web.php
    │   ├── settings.php
    │   ├── api.php           ← /api/v1/login y /api/v1/me
    │   └── console.php
    ├── tests/                ← PHPUnit (Feature y Unit)
    ├── resources/js/         ← starter kit Inertia; no es la UI objetivo
    ├── public/
    ├── composer.json
    └── package.json
```

## Convenciones

### Generales

- Código e identificadores en inglés; copy de interfaz en español, en sentence case, directo y sin relleno.
- La API es la única vía de acceso a los datos. El frontend no conoce la base de datos ni importa código PHP.
- Define el contrato antes de implementar: recurso, métodos, payloads, validaciones, permisos, errores y paginación.
- Mantén el frontend y el backend desacoplados: sin rutas de Laravel hardcodeadas en componentes ni lógica de negocio en la UI.
- La API devuelve datos sin formatear (números, fechas ISO 8601, booleanos). El formato `es-ES` se aplica solo al mostrar.
- Si un cambio afecta a ambos lados, actualiza contrato, implementación y tests en la misma tarea.

### Frontend

- Componentes en PascalCase y un componente exportado por archivo (salvo helpers). Funciones y variables en camelCase.
- Server Components por defecto. Usa `"use client"` solo para estado o interacción real (hoy: `Topbar`). No conviertas la página entera en cliente.
- CSS: clases semánticas en kebab-case (`kpi-grid`, `card-head`, `chart-note`). No uses estilos inline salvo valores calculados por datos (anchos de barras, colores de series).
- Colores, radios y sombras siempre desde los tokens de `:root` / `[data-theme="dark"]`. La paleta oficial es la de `/demo`; cualquier componente nuevo debe usarla (ver «Paleta visual»). Si un token no existe, añádelo en ambos temas.
- Para un icono nuevo, añade su nombre a `IconName` y su SVG al mapa de `Icon.tsx`; no introduzcas librerías de iconos.
- Los gráficos son SVG puros con `viewBox`, ancho 100 % y `role="img"` + `aria-label`. Reutiliza `smoothPath`, `areaPath` y `toPoints` de `frontend/components/charts/utils.ts`.
- Accesibilidad obligatoria: HTML semántico, `aria-current` en la navegación, foco visible, contraste suficiente, textos alternativos en gráficos y respeto a `prefers-reduced-motion`.
- Responsive: comprueba al menos 1440 px y 390 px. Breakpoints actuales en `globals.css`: 1280, 1024, 760 y 520 px.
- La URL base de la API se configura por variable de entorno; no la repitas en cada componente.

### Paleta visual (referencia `/demo`)

La paleta oficial de la interfaz es la de `/demo` (Admindek, `data-pc-preset="preset-1"`). Fuente: `frontend/public/demo-assets/css/style.css` (`:root`) y `style-preset.css` (`preset-1`). Toda pantalla o componente nuevo debe usar estos valores a través de los tokens de `frontend/app/globals.css`; no se hardcodean hex en componentes ni se introducen tonos, degradados o sombras fuera de esta tabla. Al tocar un componente existente, migra sus tokens a esta paleta.

#### Superficies y texto (tema claro)

| Rol | Valor | Token | Uso |
| --- | --- | --- | --- |
| Lienzo | `#f4f7fa` | `--canvas` | Fondo general del área de contenido. |
| Superficie | `#ffffff` | `--surface` | Tarjetas, tablas, modales y menús. |
| Superficie sutil | `#f3f5f7` | `--surface-2` | Hover de filas, cabecera de tabla y fondos de control. |
| Superficie tenue | `#f8f9fa` | `--surface-3` | Inputs, estados deshabilitados y zonas vacías. |
| Barra superior | `rgba(255,255,255,.7)` | `--header-bg` | Fondo translúcido de la barra superior sobre el lienzo. |
| Borde | `#f1f1f1` | `--line` | Separadores de tablas y tarjetas. |
| Borde fuerte | `#dbe0e5` | `--line-strong` | Bordes de inputs y divisores con más contraste. |
| Texto principal | `#1d2630` | `--ink` | Títulos y texto principal. |
| Texto secundario | `#5b6b79` | `--ink-soft` | Párrafos, metadatos e iconos. |
| Texto sutil | `#8996a4` | `--ink-muted` | Placeholder y ayudas no esenciales; no para texto pequeño. |
| Texto sobre color | `#ffffff` | `--on-action` | Texto sobre rellenos de acción y peligro (botones azules o rojos). |

`--on-brand` sigue siendo el texto sobre `--brand` cuando el fondo es el color de marca del tema (puede cambiar entre claro y oscuro); para rellenos fijos usa `--on-action`.

#### Marca, acento y semánticos

| Rol | Valor | Token | Uso |
| --- | --- | --- | --- |
| Marca / acción | `#4680ff` | `--brand` | Enlaces, iconos activos, foco, navegación activa, indicadores y texto grande. |
| Marca hover | `#3c6dd9` | `--brand-strong` | Hover de enlaces y controles. |
| Marca activa | `#3866cc` / `#3560bf` | `--brand-active` / `--brand-active-hover` | Estado pressed y fondo de botones con texto blanco (5.33:1); hover más oscuro (5.87:1). |
| Marca suave | `#edf2ff` | `--brand-soft` | Fondos de selección, insignias y hover de filas. |
| Acento teal | `#1abc9c` | `--accent` | Series de datos y detalles secundarios; no como texto sobre blanco. |
| Éxito | `#2ecc71` / `#1e7e45` | `--positive` / `--positive-strong` | Relleno e iconos de éxito; el texto sobre fondo claro usa la variante fuerte. |
| Éxito suave | `#d5f5e3` | `--positive-soft` | Fondo de insignias y avisos de éxito. |
| Aviso | `#f1c40f` / `#131920` | `--warning` / `--on-warning` | Relleno e iconos; el texto encima usa siempre `--on-warning`, nunca blanco. |
| Aviso suave | `#fcf3cf` | `--warning-soft` | Fondo de insignias pendientes. |
| Peligro | `#e74c3c` / `#b4472e` | `--negative` / `--negative-strong` | Iconos y bordes destructivos; texto o botón con blanco usan la variante fuerte. |
| Peligro suave | `#fadbd8` | `--negative-soft` | Fondo de errores e insignias. |
| Información | `#4680ff` | `--info` | Avisos informativos; mismo tratamiento que la marca. |

#### Barra lateral

| Rol | Valor | Token | Uso |
| --- | --- | --- | --- |
| Fondo | `#263544` | `--sidebar` | Fondo de la barra lateral. |
| Texto e iconos | `#a9b7d0` | `--sidebar-ink` | Enlaces inactivos (6.19:1). |
| Texto activo | `#ffffff` | `--sidebar-ink-active` | Enlace y título activos. |
| Acento activo | `#4680ff` | `--sidebar-active` | Indicador de la entrada activa. |
| Hover | `rgba(255,255,255,.06)` | `--sidebar-hover` | Fondo al pasar el ratón. |
| Línea | `rgba(255,255,255,.08)` | `--sidebar-line` | Separadores internos. |

#### Tema oscuro

| Rol | Valor | Token | Uso |
| --- | --- | --- | --- |
| Lienzo | `#212529` | `--canvas` | Fondo general. |
| Superficie | `#2b2c2f` | `--surface` | Tarjetas, tablas y modales. |
| Superficie sutil | `#343a40` | `--surface-2` | Hover y cabeceras. |
| Barra superior | `rgba(33,37,41,.7)` | `--header-bg` | Fondo translúcido de la barra superior. |
| Borde | `#46484c` | `--line` | Separadores. |
| Borde fuerte | `#495057` | `--line-strong` | Bordes de inputs. |
| Texto | `#dee2e6` | `--ink` | Texto principal. |
| Texto secundario | `rgba(222,226,230,.75)` | `--ink-soft` | Texto secundario. |
| Marca | `#6ea8fe` | `--brand` | Enlaces e indicadores. |
| Marca hover | `#8bb9fe` | `--brand-strong` | Hover. |
| Marca suave | `#031633` | `--brand-soft` | Fondos de selección. |
| Éxito (texto) | `#75b798` | `--positive` | Texto de éxito. |
| Aviso (texto) | `#ffda6a` | `--warning` | Texto de aviso. |
| Peligro (texto) | `#ea868f` | `--negative` | Texto de error. |
| Barra lateral | `#263544` | `--sidebar` | Se mantiene igual que en claro. |

`--brand-active`, `--brand-active-hover`, `--negative-strong`, `--positive-strong` y `--on-warning` se mantienen iguales en ambos temas: son rellenos que siempre llevan texto blanco o texto oscuro sobre amarillo.

#### Series de datos

Mismo orden en ambos temas: `#4680ff`, `#1abc9c`, `#2ecc71`, `#f1c40f`, `#e74c3c`, `#9b59b6`, `#7c4dff`, `#3ebfea`, `#e83e8c`, `#fd7e14`. Los colores de serie son relleno: las etiquetas usan `--ink` o `--ink-soft`, nunca el color de la serie.

#### Reglas de contraste (obligatorias)

- `#4680ff` sobre blanco da 3.63:1: solo vale para texto grande (≥ 24 px, o ≥ 18.66 px en negrita), iconos e indicadores. Para botones con texto blanco usa `#3866cc` (5.33:1).
- Blanco sobre `#e74c3c` da 3.82:1: usa `#b4472e` (5.41:1) para texto o botones destructivos con blanco.
- `#2ecc71` (2.10:1) y `#f1c40f` (1.66:1) no se usan como texto sobre blanco; con texto oscuro `#131920` sí (8.41:1 y 10.65:1).
- `#888` del template (3.54:1) no se usa para texto pequeño; usa `--ink-soft` (`#5b6b79`, 5.49:1).
- `--ink-muted` (`#8996a4`, 3.02:1) solo para placeholder o metadatos no esenciales.
- El foco visible usa `--focus` derivado de la marca y cumple 3:1 sobre el fondo.

#### Reglas de uso

- Un color, un rol: no uses `--brand` para éxito ni `--negative` para decoración.
- Si un token no existe, se añade en `:root` y `[data-theme="dark"]` en la misma tarea.
- Prohibido hardcodear hex en JSX/TSX o en estilos inline; la única excepción son valores calculados por datos (series de gráficos).
- Si un color de la tabla no tiene equivalente oscuro, se deriva de la misma familia y se registra en esta tabla antes de usarlo.

### Backend

- Lee `backend/AGENTS.md` antes de tocar el backend; contiene las reglas de Laravel Boost y las skills aplicables.
- Sigue el estilo existente y crea archivos con `php artisan make:` (`--no-interaction` incluido).
- Controladores finos: valida con Form Requests, transforma con API Resources, autoriza con Policies y mueve la lógica de negocio a acciones o servicios.
- Usa rutas REST con sustantivos en plural, códigos HTTP correctos y paginación en los listados.
- Organiza los controladores de la API separados de los de Inertia y por versión (`app/Http/Controllers/Api/V1/...`).
- Las migraciones ya aplicadas no se editan: crea una migración nueva.
- Crea factories y seeders para los modelos nuevos; los tests usan factories.
- El login con Sanctum (cookies de sesión y CSRF) está definido en `spec/features/001-login/` y el cierre de sesión en `spec/features/003-logout/` e implementado. Los roles y los permisos siguen pendientes de definir: no los implementes por tu cuenta ni dejes endpoints de negocio sin protección.
- No añadas nuevas pantallas Inertia ni lógica de presentación en `backend/resources/js`; la interfaz vive en `frontend/`.

## No hagas

- No implementes módulos, entidades o reglas de negocio sin alcance y contrato acordados.
- No añadas Route Handlers, Server Actions, `cookies()`, `headers()`, redirecciones ni fetching en el servidor que rompan el `output: "export"`. Las llamadas a la API desde componentes cliente sí son válidas.
- No conectes el frontend directamente a la base de datos ni dupliques lógica del backend.
- No expongas secretos, credenciales ni claves de servicio en el frontend.
- No instales dependencias nuevas (charts, UI kits, icon packs, animaciones, paquetes PHP) sin pedir permiso.
- No modifiques `frontend/samples/` ni `spec_template/`; son material de referencia. `spec/` sí se actualiza con cada feature acordada.
- No copies el HTML/CSS del template de muestra; replica la estructura, no el código.
- No uses `any`, `@ts-ignore` ni casts forzados sin justificarlo en el código.
- No hardcodees colores fuera de los tokens ni dupliques estilos en línea. No introduzcas colores, degradados ni sombras que no estén en la paleta de `/demo`.
- No subas `frontend/.next/`, `frontend/out/`, `frontend/node_modules/`, `backend/vendor/`, `backend/.env` ni la base SQLite local al repositorio.
- No elimines ni reduzcas la accesibilidad (foco, etiquetas, contraste) por estética.
- No uses `next start` con este proyecto: al ser un export estático se sirve `frontend/out/` con un servidor estático.
- No ejecutes `migrate:fresh` ni borres datos fuera de un entorno local.

## Flujo de trabajo

- Antes de una tarea no trivial, propón un plan breve y espera confirmación.
- Trabaja un módulo o una tarea a la vez; al terminar, resume qué cambiaste y cómo verificarlo.
- Para cada módulo nuevo, acuerda primero alcance, entidades, permisos, endpoints y validaciones.
- Si hay una decisión de diseño, arquitectura o alcance con menos del 80 % de certeza, pregunta. No inventes requisitos.
- Cierra una tarea de frontend con `npm run lint`, `npm run typecheck` y `npm run build`; valida tema claro y oscuro y los breakpoints afectados.
- Cierra una tarea de backend con Pint, PHPStan y los tests afectados; no dejes tests en rojo.
- Si el cambio cruza frontend y backend, verifica el flujo completo contra la API local antes de darlo por terminado.

## Documentación

- `README.md` — requisitos, instalación, arranque del frontend en localhost y export estático.
- `backend/AGENTS.md` — reglas de Laravel Boost, herramientas y convenciones del backend.
- `frontend/AGENTS.md` — reglas específicas de Next.js 16 que se regeneran con `next dev`; respétalas al tocar el frontend.
- `frontend/samples/` — página de referencia visual de la que se toma la estructura.
- `spec/README.md` — cómo usar la carpeta de especificación y el flujo de una feature.
- `spec/constitution/` — misión, stack técnico y roadmap del proyecto.
- `spec/features/` — una carpeta por feature; vacío hasta acordar la primera.
- `spec_template/` — plantilla original de la que nace `spec/`; solo lectura.
- `frontend/node_modules/next/dist/docs/` — documentación de la versión exacta de Next.js instalada; consúltala antes de usar APIs nuevas.
