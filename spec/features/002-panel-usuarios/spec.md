# 002 · Panel, navegación y usuarios

> **Estado:** implementada y verificada en navegador (1440, 1024, 760 y 390 px; tema claro y oscuro). Solo frontend: no añade endpoints, modelos ni migraciones. Queda pendiente una pasada con lector de pantalla real.

## Problema

La vista `/` actual es un dashboard de analítica demostrativo. Su diseño no es el definitivo y no representa la estructura que el producto necesita: una aplicación operativa con navegación lateral, barra superior y módulos de administración.

El template de referencia (`/demo`) tiene una estructura que encaja mejor, pero vive aislado en un `iframe` y no forma parte de la aplicación.

## Objetivo

Sustituir la estructura visual de `/` por la de `/demo`, conservar la vista actual como referencia en `/old` y añadir la primera vista de administración, `/users`, con datos simulados en el frontend. Toda la interacción es de interfaz: nada persiste ni llama a la API.

## Alcance

### Incluido

- Shell nuevo compartido por `/` y `/users`: barra lateral, barra superior y área de contenido.
- Barra lateral con la marca (logo, nombre y submensaje) y dos entradas: Dashboard (`/`) y Usuarios (`/users`).
- Marca configurable por variables de entorno: nombre, submensaje y URL de logo opcional.
- Barra superior con:
  - Botón para ocultar/mostrar la barra lateral.
  - Fecha del sistema con icono de calendario, en formato `26 nov 2026`.
  - Botón de tema claro/oscuro.
  - Campana de notificaciones con desplegable vacío.
  - Usuario de la sesión: avatar con iniciales, nombre y rol provisional «Administrador».
  - Menú del usuario: nombre, correo, Perfil, Configuración, separador y Cerrar sesión.
- `/` con un mensaje de bienvenida que incluye el nombre de la compañía; sin tarjetas ni métricas.
- `/old` con una copia fiel del dashboard de analítica actual y su shell anterior, accesible solo con sesión y sin entrada en la navegación nueva.
- `/users` con:
  - Tabla de usuarios simulados con todos sus datos públicos.
  - Modal de detalle (solo lectura) con el icono «ver».
  - Edición en línea al hacer doble clic sobre los campos de texto.
  - Checkbox por fila y checkbox de selección total con estado indeterminado.
  - Botón «borrar» visible y deshabilitado.
- Temas claro y oscuro en todas las vistas nuevas.
- Layout responsive desde 390 px hasta 1440 px.

### Fuera de alcance

- Endpoints, controladores, recursos, policies, migraciones o seeders de usuarios.
- Persistencia de la edición en línea, del borrado o del multiborrado.
- Cierre de sesión real (feature 003).
- Roles, permisos y autorización por módulo; el rol «Administrador» es un texto provisional.
- Contenido real de notificaciones.
- Páginas de Perfil y Configuración.
- Gestión o subida de avatares: el avatar se compone con las iniciales.
- Paginación, búsqueda, ordenación y filtros de la tabla.
- Cambios en `/demo` o en `frontend/samples/`.
- Rediseño de `/login`.

## Rutas

| Ruta | Contenido | Protección |
| --- | --- | --- |
| `/` | Bienvenida con el shell nuevo | Sesión (`AuthGuard`) |
| `/users` | Tabla de usuarios con el shell nuevo | Sesión (`AuthGuard`) |
| `/old` | Dashboard de analítica actual con el shell anterior | Sesión (`AuthGuard`) |
| `/login` | Sin cambios | Pública |
| `/demo` | Sin cambios | Pública |

La barra lateral nueva solo enlaza `/` y `/users`. `/old` no aparece en ninguna navegación.

## Requisitos funcionales

- **FR-1 · Shell compartido:** `/` y `/users` usan la misma barra lateral, barra superior y contenedor de contenido.
- **FR-2 · Marca:** la barra lateral muestra logo, nombre y submensaje desde configuración. Sin `NEXT_PUBLIC_BRAND_LOGO_URL`, se usa la marca SVG interna del proyecto.
- **FR-3 · Navegación:** dos entradas, Dashboard (`/`) y Usuarios (`/users`). La entrada activa se marca con `aria-current="page"`. La barra lateral no tiene submenús ni entradas adicionales.
- **FR-4 · Ocultar barra lateral:** en escritorio, el botón izquierdo de la barra superior oculta y muestra la barra lateral; el contenido ocupa el ancho liberado. El estado vive en memoria y no se persiste.
- **FR-5 · Barra lateral móvil:** por debajo del breakpoint de 1024 px la barra lateral está oculta por defecto, también en la orientación vertical de los móviles. El mismo botón la despliega desde la izquierda hacia la derecha sobre un fondo oscurecido. Se cierra con Escape, con el fondo, con el propio botón o al elegir una entrada.
- **FR-6 · Usuario de la sesión:** la barra superior muestra el nombre y el correo que ya devuelve `GET /api/v1/me`. No se añade ninguna petición nueva.
- **FR-7 · Avatar:** círculo con las iniciales del nombre (máximo dos letras). Si no hay nombre utilizable, muestra el icono de usuario.
- **FR-8 · Rol provisional:** debajo del nombre se muestra «Administrador» como texto fijo. No se lee de la API ni se guarda.
- **FR-9 · Notificaciones:** la campana abre un desplegable con el título «Notificaciones» y el estado vacío «No tienes notificaciones.». Sin contador ni insignia.
- **FR-10 · Tema:** el botón alterna entre claro y oscuro, actualiza `data-theme` en `<html>` y guarda la preferencia en `localStorage` con la clave existente `northstar:theme`, compartida con `/old`.
- **FR-11 · Fecha:** icono de calendario y fecha local del navegador en formato `d mmm yyyy` con mes en minúsculas (`26 nov 2026`). Se calcula en el cliente al montar; no se congela en el build.
- **FR-12 · Menú del usuario:** al pulsar el bloque de usuario se despliega un panel con el nombre (mayor), el correo (menor), Perfil, Configuración, un separador y Cerrar sesión. Se cierra con Escape o al pulsar fuera. Las opciones no ejecutan acciones.
- **FR-13 · Bienvenida:** `/` muestra un título «Bienvenido a {nombre de la compañía}» y una línea de apoyo. Sin métricas ni tarjetas; el resto del cuerpo queda vacío.
- **FR-14 · Referencia `/old`:** reproduce la vista actual de analítica, incluidos sus datos de demostración, su barra lateral y su barra superior, sin cambios funcionales.
- **FR-15 · Listado de usuarios:** `/users` muestra una tabla con los usuarios simulados: nombre, correo, estado de verificación, fecha de alta y acciones.
- **FR-16 · Detalle:** el icono «ver» abre un modal con todos los datos públicos del usuario (ID, nombre, correo, estado, alta y última actualización). Nunca muestra contraseña, `remember_token` ni otros campos sensibles.
- **FR-17 · Edición en línea:** doble clic sobre el nombre o el correo de una fila reemplaza el texto por un campo de entrada con el valor actual. Enter o perder el foco conserva el valor solo en memoria; Escape lo descarta. Al recargar se recuperan los datos simulados.
- **FR-18 · Selección:** cada fila tiene un checkbox. El checkbox de cabecera selecciona y deselecciona todas las filas y muestra el estado indeterminado cuando la selección es parcial. No existe ninguna acción de multiborrado.
- **FR-19 · Borrado inerte:** el icono «borrar» está presente y deshabilitado, con una etiqueta accesible que indica que todavía no está disponible. No abre diálogo ni modifica la tabla.

## Branding y configuración

| Variable | Obligatoria | Valor por defecto | Uso |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_BRAND_NAME` | Sí | — | Nombre de la compañía en la barra lateral y en la bienvenida. |
| `NEXT_PUBLIC_BRAND_TAGLINE` | No | Vacío | Submensaje bajo el nombre. Si está vacío, no se renderiza. |
| `NEXT_PUBLIC_BRAND_LOGO_URL` | No | Vacío | URL absoluta `http(s)` o ruta pública que empiece por `/`. Si está vacío, se usa la marca SVG interna. |

Reglas:

- **CFG-1:** `frontend/config/env.ts` es la única fuente de estas variables y expone un objeto `brand`.
- **CFG-2:** si falta `NEXT_PUBLIC_BRAND_NAME` o está vacío, el build falla con un mensaje que nombra la variable.
- **CFG-3:** si `NEXT_PUBLIC_BRAND_LOGO_URL` no es una URL `http(s)` ni una ruta que empiece por `/`, el build falla.
- **CFG-4:** `frontend/.env.example` documenta las tres variables; `.env.local` contiene los valores locales y no se versiona.
- **CFG-5:** los valores `NEXT_PUBLIC_*` se incorporan en el build; cambiarlos exige reconstruir el export.
- **CFG-6:** el `alt` del logo es «Logo de {nombre de la compañía}».

## Datos de `/users` (simulados)

`frontend/data/users.ts` define la forma que tendrá el recurso real y cuatro usuarios ficticios, incluido el administrador local:

```ts
type DirectoryUser = {
  id: number;
  name: string;
  email: string;
  emailVerified: boolean;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
};
```

Reglas:

- Los cuatro usuarios son datos de demostración; el primero coincide con el administrador de desarrollo (`admin@my.project`).
- Los correos usan el dominio local `@my.project`.
- Ningún campo contiene contraseñas ni tokens.
- Las fechas se guardan en ISO 8601; el formato `es-ES` se aplica al mostrar.

## Contrato de API

Esta feature **no añade ni modifica endpoints**. La única llamada al backend sigue siendo `GET /api/v1/me`, ya existente. La tabla no consulta la API.

Cuando exista la feature de usuarios, el listado requerirá al menos `GET /api/v1/users` con paginación; su contrato se definirá en su propia spec antes de implementarlo.

## Requisitos de accesibilidad

- **ACC-1:** la barra lateral es un `<aside>` con etiqueta accesible; la navegación usa `<nav>` y `aria-current="page"`.
- **ACC-2:** los botones de icono tienen nombre accesible (`aria-label` o texto visible); el botón de tema expone su estado con `aria-pressed`.
- **ACC-3:** el botón de la barra lateral usa `aria-expanded` y `aria-controls`.
- **ACC-4:** el modal es un `<dialog>` nativo abierto con `showModal()`; se nombra con `aria-labelledby`; cierra con Escape y con un botón visible; el foco vuelve al botón que lo abrió sin código adicional.
- **ACC-5:** los desplegables usan `aria-expanded`/`aria-controls`, se cierran con Escape y con clic fuera, y devuelven el foco al disparador.
- **ACC-6:** la tabla es semántica (`table`, `caption`, `thead`, `th` con `scope`), con un contenedor desplazable enfocable (`tabindex="0"`, `role="region"` y nombre accesible).
- **ACC-7:** los checkboxes usan `<input type="checkbox">` con etiqueta accesible y área de clic de al menos 44 × 44 px. El estado indeterminado se aplica por propiedad DOM, no por atributo.
- **ACC-8:** la edición en línea se puede iniciar con doble clic y con teclado (Enter sobre la celda enfocada); el campo tiene etiqueta, recibe el foco y anuncia el resultado con una región `aria-live` discreta.
- **ACC-9:** foco visible en todos los controles y respeto a `prefers-reduced-motion` en transiciones y animaciones.

## Requisitos visuales y responsive

- **VIS-1:** el estilo replica la estructura de `/demo` —barra lateral con marca y navegación, barra superior con acciones y zona de contenido— sin copiar su HTML ni su CSS ni trasladar el resto del template.
- **VIS-2:** la barra superior imita la composición y el tratamiento visual de `/old` en el grupo derecho: fecha, tema, campana y usuario, con el avatar centrado verticalmente respecto al nombre y el rol.
- **VIS-3:** colores, radios y sombras salen de los tokens de `:root` y `[data-theme="dark"]`. Cualquier token nuevo se añade en ambos temas.
- **VIS-4:** tema claro y oscuro con el mismo contraste y jerarquía.
- **VIS-5:** a partir de 1025 px la barra lateral está visible y el botón la oculta por completo.
- **VIS-6:** entre 1024 px y 761 px la barra lateral es un panel deslizante; la fecha y el texto del usuario pueden simplificarse para no romper la barra superior.
- **VIS-7:** a 760 px o menos la tabla pasa a un layout apilado por filas, conservando las etiquetas de cada dato y la relación con sus encabezados.
- **VIS-8:** a 390 px no hay scroll horizontal de página; la barra superior mantiene visibles el menú, el tema y el avatar.

## Criterios de aceptación

1. `/` muestra el shell nuevo con la marca configurada y exactamente dos entradas de navegación.
2. `/users` reutiliza el mismo shell y lista los cuatro usuarios simulados.
3. `/old` muestra el dashboard de analítica anterior sin cambios visuales y exige sesión.
4. Cambiar `NEXT_PUBLIC_BRAND_NAME`, `NEXT_PUBLIC_BRAND_TAGLINE` o `NEXT_PUBLIC_BRAND_LOGO_URL` y reconstruir actualiza la marca; sin logo se ve la marca SVG interna.
5. Sin `NEXT_PUBLIC_BRAND_NAME` el build falla con un mensaje que nombra la variable.
6. En escritorio, el botón izquierdo oculta y muestra la barra lateral, y el contenido se reacomoda.
7. A 390 px la barra lateral está oculta; el botón la despliega desde la izquierda y Escape la cierra devolviendo el foco al botón.
8. El bloque de usuario muestra el nombre y el correo de la sesión, el rol «Administrador» y las iniciales correctas.
9. El menú del usuario muestra nombre, correo, Perfil, Configuración, separador y Cerrar sesión; Escape y el clic fuera lo cierran.
10. La campana abre un desplegable con el estado vacío «No tienes notificaciones.».
11. El botón de tema alterna claro/oscuro, persiste tras recargar y mantiene el contraste en ambas vistas nuevas.
12. La fecha se muestra como `26 nov 2026` con la fecha local del navegador y sin errores de hidratación.
13. El icono «ver» abre el modal con todos los datos públicos y sin campos sensibles; Escape y «Cerrar» lo cierran y el foco vuelve al icono.
14. Doble clic en nombre o correo abre el campo de edición; Enter conserva el valor en memoria, Escape lo descarta y recargar restaura los datos simulados.
15. El checkbox de cabecera selecciona todo y muestra el estado indeterminado con selección parcial; el botón de borrar no modifica ninguna fila.
16. DevTools no registra llamadas nuevas a la API: la única es `GET /api/v1/me`.
17. `npm run lint`, `npm run typecheck` y `npm run build` pasan; no se añaden dependencias.
18. La interfaz se comprueba a 1440 px, 1024 px, 760 px y 390 px, en tema claro y oscuro, con foco visible y navegación por teclado.

## Trazabilidad con `prompt.md`

| Solicitud de `prompt.md` | Cobertura |
| --- | --- |
| Copiar la estructura de `/demo` en `/` y descartar el diseño actual | Objetivo; VIS-1; plan «Componentes». |
| Conservar la vista actual como referencia en `/old` | Rutas; FR-14. |
| Sin funcionalidad de backend; interacciones de front que no hacen nada | Fuera de alcance; FR-12, FR-16 a FR-19. |
| Logo, nombre de compañía y submensaje configurables desde `.env` | Branding y configuración (CFG-1 a CFG-6). |
| Barra lateral con Dashboard (`/`) y Usuarios (`/users`) | FR-3. |
| Cuerpo de `/` vacío con un mensaje de bienvenida y el nombre de la empresa | FR-13. |
| `/users` con la misma barra lateral y el listado de usuarios con todos sus datos | FR-15; «Datos de `/users`». |
| Tres controles por fila: ver, borrar y checkbox | FR-15, FR-18, FR-19; decisiones cerradas. |
| «Ver» abre un modal con los datos del usuario | FR-16. |
| Doble clic sobre un texto lo reemplaza por un campo de edición | FR-17. |
| «Borrar» no hace nada | FR-19. |
| Checkbox para seleccionar y preparar el multiborrado, que aún no aplica | FR-18. |
| Zona superior derecha: usuario con rol y avatar, campana, tema y fecha | FR-6 a FR-11; VIS-2. |
| Imitar el estilo visual de `/old` en esa zona | VIS-2; plan «AppTopbar». |
| Botón izquierdo para ocultar/mostrar la barra lateral | FR-4; VIS-5 y VIS-6. |
| En móvil en vertical la barra está oculta y se despliega desde la izquierda | FR-5. |
| Menú del usuario: nombre, correo, Perfil, Configuración, separador y Cerrar sesión | FR-12. |
| Ningún botón tiene funcionalidad todavía | Fuera de alcance; FR-12, FR-19. |

## Decisiones cerradas

- **Numeración:** esta feature es la 002; el cierre de sesión pasa a ser la 003.
- **Datos:** usuarios simulados en `frontend/data/users.ts`; sin endpoint ni persistencia.
- **Acciones por fila:** tres controles: «ver» (ojo), «borrar» (papelera deshabilitada) y checkbox de selección.
- **Identidad:** el nombre y el correo salen de la sesión real (`/api/v1/me`), expuestos por `AuthGuard` mediante contexto. Sin peticiones nuevas.
- **Marca:** nombre obligatorio, submensaje y URL de logo opcionales, con la marca SVG interna como respaldo.
- **Barra lateral de escritorio:** se oculta por completo; no se colapsa a una barra de iconos.
- **Modal:** solo lectura; la edición en línea vive en la tabla.
- **Rol:** «Administrador» fijo en la barra superior; no se añade a la tabla ni se persiste.

## Supuestos

Si alguno no encaja, se corrige antes de implementar:

- La edición en línea conserva el valor en el estado del componente (la tabla lo refleja) pero no lo persiste; recargar restaura el mock.
- Los cuatro usuarios simulados existen para poder probar selección, indeterminado y modal; el primero es el administrador local.
- El breakpoint móvil de la barra lateral es 1024 px, el mismo que usa hoy `/old`.
- Las opciones Perfil, Configuración y Cerrar sesión se renderizan como botones sin acción; no navegan ni cierran sesión.
