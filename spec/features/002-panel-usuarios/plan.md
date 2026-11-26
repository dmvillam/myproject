# Plan técnico · 002 Panel, navegación y usuarios

> Solo frontend. No se toca `backend/`, `/login`, `/demo` ni `frontend/samples/`.

## Enfoque

1. Mover la vista actual de `/` a `/old` sin alterar su comportamiento.
2. Crear un shell nuevo (barra lateral + barra superior) reutilizable por `/` y `/users`, con estilos propios sobre los tokens existentes.
3. Exponer el usuario de la sesión desde `AuthGuard` mediante un contexto de React, sin peticiones nuevas.
4. Añadir la marca configurable en `frontend/config/env.ts`.
5. Implementar `/users` con datos simulados, tabla semántica, modal nativo y edición en línea local.

## Decisiones

| Tema | Decisión | Motivo |
| --- | --- | --- |
| Rutas | Grupo anidado `app/(app)/(shell)/` para `/` y `/users`; `/old` queda fuera del shell nuevo. | Permite compartir layout y estado del shell sin arrastrarlo a `/old`. |
| Shell | Layout de grupo + componentes cliente. | La barra lateral, el tema y los desplegables necesitan estado. |
| Sesión | `AuthGuard` publica el usuario en un `SessionContext`; `useSession()` lo consume la barra superior. | Evita duplicar `GET /api/v1/me` y no toca la API. |
| Desplegables | Patrón disclosure: botón con `aria-expanded` + panel condicional, cierre por Escape y clic fuera. | Es el patrón ya probado en `Topbar` y no requiere polyfill de Popover. |
| Modal | `<dialog>` nativo con `showModal()` desde una ref. | Semántica, foco atrapado, capa superior y Escape gratis. |
| Tabla | `<table>` semántica con contenedor `role="region"`; apilado por CSS a 760 px. | Mantiene la relación dato/encabezado en todos los tamaños. |
| Edición | Estado local en `UsersTable`, clave `userId:field`. | Requisito de «solo front». |
| Datos | `frontend/data/users.ts` con la forma del futuro recurso. | Sin backend ni contratos inventados. |
| Marca | `env.brand` derivado de tres `NEXT_PUBLIC_*`. | Centralización existente en `config/env.ts`. |
| Tema | Se reutiliza `data-theme` y la clave `northstar:theme`. | Continuidad con `/old` y los tokens actuales. |

### Alternativas descartadas

- **Popover API con polyfill:** añade dependencia y complejidad de estilos para un menú de disclosure simple.
- **`role="menu"` / `aria-haspopup`:** obliga a implementar navegación con flechas y semántica de menú; aquí son listas de acciones, no menús de aplicación.
- **Endpoint `GET /api/v1/users`:** fuera de alcance y sin contrato acordado.
- **Librería de tablas o de modales:** prohibido añadir dependencias.
- **Barra lateral colapsada a iconos:** el requisito dice ocultar/mostrar.

## Rutas y estructura de archivos

```
frontend/app/
├── (app)/
│   ├── layout.tsx                 ← AuthGuard (sin cambios de comportamiento)
│   ├── (shell)/
│   │   ├── layout.tsx             ← nuevo: AppShell (AuthGuard se hereda de (app)/layout.tsx)
│   │   ├── page.tsx               ← nuevo `/` (bienvenida)
│   │   └── users/page.tsx         ← nuevo `/users`
│   └── old/page.tsx               ← movido desde (app)/page.tsx, sin cambios
└── login/, demo/                  ← sin cambios
```

No hay conflicto de rutas: los grupos no aportan segmento de URL.

## Configuración de marca

`frontend/config/env.ts` añade:

```ts
const brandName = readText("NEXT_PUBLIC_BRAND_NAME", process.env.NEXT_PUBLIC_BRAND_NAME);
const brandTagline = (process.env.NEXT_PUBLIC_BRAND_TAGLINE ?? "").trim();
const brandLogoUrl = readLogoUrl(
  "NEXT_PUBLIC_BRAND_LOGO_URL",
  process.env.NEXT_PUBLIC_BRAND_LOGO_URL,
);

export const env = {
  // ...existentes
  brand: {
    name: brandName,
    tagline: brandTagline,
    logoUrl: brandLogoUrl,
  },
} as const;
```

Reglas:

- `readText` falla si el valor falta o queda vacío tras `trim()`.
- `readLogoUrl` acepta `http(s)` absoluto o ruta que empiece por `/`; vacío devuelve `null`.
- `frontend/.env.example` documenta las tres variables con valores de ejemplo.
- `frontend/.env.local` (no versionado) recibe los valores locales.

`Brand.tsx` decide el render:

- Con `logoUrl`: `<img>` de 38 × 38, `object-fit: contain`, `alt="Logo de {name}"`.
- Sin `logoUrl`: el SVG de marca actual (`brandMark` o el path inline ya usado en `Sidebar.tsx`).

## Sesión compartida

`frontend/lib/session.tsx` (cliente):

```tsx
const SessionContext = createContext<AuthUser | null>(null);

export function SessionProvider({ user, children }: { user: AuthUser; children: ReactNode }) { ... }

export function useSession(): AuthUser {
  // Lanza si se usa fuera del provider; los consumidores viven bajo AuthGuard.
}
```

`AuthGuard` mantiene su contrato actual (`children`) y, al pasar a `authorized`, envuelve el contenido con `SessionProvider`. No cambia el flujo de `401`, error ni reintento.

La barra superior consume `useSession()` para nombre, correo e iniciales. No hay fetch adicional.

## Componentes

```
frontend/components/
├── app-shell/
│   ├── AppShell.tsx           ← estado: colapsado (escritorio) y abierto (móvil)
│   ├── AppSidebar.tsx         ← marca + navegación + cierre móvil
│   ├── AppTopbar.tsx          ← composición de la barra superior
│   ├── Brand.tsx              ← logo | marca SVG + nombre + submensaje
│   ├── NotificationsMenu.tsx  ← campana + panel vacío
│   ├── ThemeToggle.tsx        ← claro/oscuro persistido
│   ├── SystemDate.tsx         ← fecha local formateada
│   └── UserMenu.tsx           ← avatar + nombre/rol + panel
└── users/
    ├── UsersTable.tsx         ← datos, selección y edición en estado local
    ├── UserDetailDialog.tsx   ← <dialog> de solo lectura
    └── UserRow.tsx            ← fila, celdas editables y acciones
```

### AppShell

- Recibe `children`.
- Estado `collapsed` (escritorio) y `mobileOpen`.
- Aplica clases al contenedor: `app-shell`, `is-collapsed`, `nav-open`.
- En `AppSidebar` móvil: `visibility: hidden` cuando está cerrada para que sus enlaces no sean enfocables; al abrir, el foco pasa al primer enlace.
- Cierra el panel móvil con Escape y con clic en el fondo; devuelve el foco al botón.
- Al cambiar de ruta en móvil, se cierra el panel.

### AppSidebar

- `<aside>` con `aria-label="Navegación principal"`.
- `Brand` arriba.
- `<nav>` con dos `<a>`: Dashboard (`/`) y Usuarios (`/users`).
- Activo con `usePathname()`: `/` exacto y `/users` exacto; `aria-current="page"`.
- Sin submenús, sin tercera entrada y sin tarjetas de estado ni cuenta al pie (eso pertenece a `/old`).

### AppTopbar

Composición, de izquierda a derecha:

1. Botón `menu` (`aria-expanded`, `aria-controls`).
2. Grupo derecho: `SystemDate` → `ThemeToggle` → `NotificationsMenu` → separador → `UserMenu`.

Sin buscador: no está en el requisito y la paleta actual pertenece a `/old`.

Las medidas, tipografías y separadores del grupo derecho toman como referencia visual `.date-pill`, `.icon-button`, `.notification` y `.account.compact` de `/old`; las clases nuevas llevan el prefijo `app-` para no acoplar el shell nuevo al legado.

### SystemDate

```tsx
"use client";

const formatter = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
```

- Se calcula en `useEffect` para no congelar la fecha en el build.
- Antes de montar se renderiza un hueco vacío (`aria-hidden`) para evitar desajustes de hidratación.
- Se elimina el punto final del mes si el locale lo añade: `label.replace(/\.$/, "")`.
- Salida esperada: `26 nov 2026`.

### ThemeToggle

- Lee `document.documentElement.dataset.theme` y `localStorage["northstar:theme"]`.
- Alterna `data-theme` entre `dark` y `light`.
- `aria-pressed` refleja el modo oscuro; iconos `moon`/`sun` como en `/old`.
- Sin script de inicialización global para no alterar `/login`; si aparece destello al cargar, se resolverá en una tarea aparte.

## Vistas

### `/` · Bienvenida

```tsx
<main id="contenido">
  <h1>Bienvenido a {env.brand.name}</h1>
  <p>Usa el menú lateral para navegar por el panel.</p>
</main>
```

Sin tarjetas, gráficos ni métricas. El resto del cuerpo queda vacío.

### `/old` · Referencia

- Se mueve el contenido actual de `app/(app)/page.tsx` a `app/(app)/old/page.tsx` sin cambios funcionales.
- Conserva `Sidebar`, `Topbar`, `data/dashboard.ts` y los gráficos.
- Metadatos propios: título «Panel anterior · Referencia».
- No se enlaza desde el shell nuevo.
- `Sidebar` y `Topbar` quedan como componentes del legado; los nuevos usan el prefijo `App*`.

### `/users`

Estructura:

```
Encabezado (h1 «Usuarios» + contador)
Tabla
  - caption accesible
  - thead: checkbox global + Nombre + Correo + Estado + Alta + Acciones
  - tbody: UserRow[]
Modal de detalle
```

Datos y estado:

- `UsersTable` clona `users` en estado local: `const [rows, setRows] = useState(users)`.
- `selected: Set<number>` para los checkboxes.
- `editing: { userId: number; field: "name" | "email" } | null`.
- El borrado no muta `rows`.

Columnas:

| Columna | Contenido | Editable |
| --- | --- | --- |
| Selección | Checkbox con etiqueta «Seleccionar a {nombre}» | — |
| Nombre | Texto | Sí (doble clic) |
| Correo | Texto | Sí (doble clic) |
| Estado | Insignia «Verificado» / «Pendiente» | No |
| Alta | Fecha `es-ES` sin hora | No |
| Acciones | Ver (abre modal), Borrar (deshabilitado) | — |

Checkbox global:

- Ref al `<input>`; se ajusta `indeterminate` en un efecto cuando hay selección parcial.
- Al cambiar, selecciona o vacía todo.
- Nunca se usa el atributo `indeterminate` (no existe).

Edición en línea:

- La celda muestra un `<button>` con el texto para poder activarla con teclado; doble clic o Enter abren el `<input>`.
- El input arranca con `autoFocus`, valor actual y `aria-label="Editar nombre de {nombre}"`.
- Enter o blur: `setRows` y salida del modo edición; una región `aria-live="polite"` confirma «Nombre actualizado».
- Escape: descarta y sale sin cambiar el estado.
- Solo `name` y `email`; el resto de celdas no son editables.

Modal:

- `UserDetailDialog` recibe `user | null`.
- Se abre con `ref.current?.showModal()` en un efecto cuando cambia el usuario.
- `<dialog aria-labelledby="user-detail-title">` con formulario `method="dialog"` para el botón «Cerrar».
- Muestra: ID, nombre, correo, estado, alta y última actualización (solo lectura).
- No muestra `password` ni `remember_token`; el mock no los tiene.
- CSS obligatorio:

```css
.user-dialog:modal { overscroll-behavior: contain; }
.user-dialog::backdrop { overflow: hidden; overscroll-behavior: contain; }
```

- No se añade `role="dialog"`, `aria-modal`, trampa de foco ni manejador de Escape.
- No se define `display` sobre `dialog` sin `[open]`.

## Estilos

Se añaden bloques semánticos en `frontend/app/globals.css`, junto a los existentes:

- `app-shell`, `app-shell.is-collapsed`, `app-shell.nav-open`.
- `app-sidebar`, `app-brand`, `app-nav`, `app-nav-link`, `app-nav-link.is-active`.
- `app-topbar`, `app-topbar-left`, `app-topbar-right`, `app-avatar`, `app-user-trigger`, `app-user-copy`.
- `app-date`, `app-theme-toggle`, `app-bell`, `app-dropdown`, `app-dropdown-header`, `app-dropdown-item`, `app-dropdown-sep`, `app-empty`.
- `users-page`, `users-head`, `table-wrapper`, `users-table`, `user-cell-button`, `user-inline-input`, `user-status`, `user-actions`, `row-check`, `user-dialog`, `user-detail-grid`.
- `app-sidebar-backdrop`.

Reglas:

- Solo tokens; si falta un color (por ejemplo, fondo de insignia de estado), se añade en `:root` y `[data-theme="dark"]`.
- Sin estilos inline salvo valores calculados.
- Transiciones de la barra lateral desactivadas con `prefers-reduced-motion`.

## Responsive

| Breakpoint | Comportamiento |
| --- | --- |
| ≥ 1025 px | Barra lateral fija; el botón la oculta y el contenido ocupa el ancho. |
| ≤ 1024 px | Barra lateral fuera de pantalla; fondo oscurecido; apertura desde la izquierda. |
| ≤ 1280 px | Se oculta el texto del usuario (queda avatar) si el ancho no alcanza. |
| ≤ 760 px | Se oculta la fecha; tabla apilada con etiquetas inyectadas; acciones a la vista. |
| ≤ 520 px | Ajuste de espaciados; sin scroll horizontal. |

La tabla apilada usa `data-label` en cada `<td>` y `content: attr(data-label)` en un `::before`; el `thead` se oculta del layout y de lectores de pantalla. La celda de selección y el nombre quedan como cabecera de la tarjeta.

Se mantiene la adaptación con `@media` porque el resto de `globals.css` funciona así; no se introduce un sistema de container queries para una sola tabla.

## Accesibilidad

- Contraste mínimo 4.5:1 en texto y 3:1 en indicadores de foco.
- Orden de tabulación natural: barra superior, barra lateral, contenido.
- El fondo móvil es un `<button>` con `aria-label="Cerrar navegación"` y `tabIndex={-1}`.
- Los desplegables devuelven el foco al disparador al cerrarse y no prometen semántica de menú.
- El modal usa el foco nativo de `<dialog>`; el botón «Cerrar» lleva `autofocus`.
- `aria-live="polite"` para el resultado de la edición; sin anuncios redundantes.

## Verificación

- `npm run lint`.
- `npm run typecheck`.
- `npm run build` con Node 22 LTS.
- Manual en navegador a 1440, 1024, 760 y 390 px, en tema claro y oscuro.
- Teclado: Tab, Enter, Escape, doble activación por teclado en celdas y modal.
- DevTools → Network: solo `GET /api/v1/me`; ninguna otra petición.
- `grep` de la marca: ningún nombre de compañía hardcodeado fuera de `.env.local` y del mock.
- Confirmar que `backend/` no tiene cambios (`git status`).

No hay tests automatizados de frontend en el proyecto; la validación es lint, typecheck, build y revisión manual. No se añaden tests de backend porque no hay cambios de backend.

## Orden de implementación

1. Crear `app/(app)/old/page.tsx`, mover el contenido actual y verificar `/old`.
2. Crear el layout del grupo `(shell)` y las páginas vacías `/` y `/users`.
3. Añadir la marca a `config/env.ts`, `.env.example` y `.env.local`.
4. Implementar `SessionProvider` y adaptar `AuthGuard`.
5. Implementar `Brand`, `AppSidebar`, `AppTopbar` y el shell con su responsive.
6. Implementar `SystemDate`, `ThemeToggle`, `NotificationsMenu` y `UserMenu`.
7. Implementar la bienvenida de `/`.
8. Crear `data/users.ts` y la tabla con selección.
9. Implementar la edición en línea.
10. Implementar el modal de detalle.
11. Ajustar estilos de tema claro/oscuro y breakpoints.
12. Ejecutar lint, typecheck, build y la revisión manual.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| Duplicar la vista antigua en `/old` y que se desincronice del diseño nuevo | `/old` es una referencia congelada; no se enlaza y no se mantiene. |
| Desajuste de hidratación por la fecha | La fecha se calcula tras montar y antes se renderiza un hueco. |
| El panel móvil deja enlaces enfocables cuando está cerrado | `visibility: hidden` en el estado cerrado y foco gestionado al abrir/cerrar. |
| El tema parpadea al cargar | Se mantiene el comportamiento actual; si molesta, se aborda con un script acotado al shell en otra tarea. |
| `dialog` con estilos inconsistentes entre navegadores | Se estiliza con tokens y se prueba en Chrome y Firefox; sin `display` fuera de `[open]`. |
| Cambios de estado local se pierden al navegar | Aceptado y documentado: la edición no persiste en esta feature. |
| Confusión entre el shell nuevo y el legado | Componentes nuevos con prefijo `App*`; los antiguos quedan solo para `/old`. |
