# 003 · Cierre de sesión

> **Estado:** implementada. Backend, cliente y menú de usuario están conectados; el flujo de API se verificó con peticiones reales. Queda pendiente la comprobación manual de la interfaz en navegador (breakpoints, temas y teclado).

## Problema

El panel ya exige una sesión para entrar y el menú del usuario muestra la opción «Cerrar sesión», pero esa opción hoy solo cierra el desplegable. No existe un endpoint que revoque la sesión en el servidor ni que expire la cookie `remember`, así que la sesión sigue válida hasta que caduca o hasta que se borran las cookies del navegador. El botón promete una acción que no ocurre.

## Objetivo

Cerrar la sesión de forma explícita y verificable: revocar la sesión autenticada actual y la cookie `remember` en Laravel, volver a `/login` y dejar el panel inaccesible hasta un nuevo inicio de sesión. La acción parte del botón «Cerrar sesión» del desplegable del usuario, en la esquina superior derecha.

## Alcance

### Incluido

- Endpoint `POST /api/v1/logout`, protegido por `auth:sanctum`, que invalida la sesión stateful y expira la cookie `remember`.
- Rotación del token CSRF después del cierre.
- Respuesta `204 No Content` sin cuerpo.
- Función `logout()` en `frontend/lib/auth.ts` que reutiliza `ensureCsrfCookie()` y `apiFetch()`.
- Conexión real del botón «Cerrar sesión» de `UserMenu` con la API.
- Estado de carga, prevención de peticiones duplicadas y error accesible dentro del desplegable.
- Redirección a `/login` con `router.replace` después de un cierre correcto.
- Tratamiento de `401` como sesión ya cerrada y de `419` con un refresco de CSRF y un único reintento.
- Tests de backend para el endpoint y el efecto sobre la sesión y la cookie `remember`.
- Verificación manual del flujo completo con frontend, backend y navegador.

### Fuera de alcance

- Botón de cierre de sesión en otros lugares distintos del menú del usuario.
- Diálogo de confirmación antes de cerrar sesión.
- Cierre de todas las sesiones o de todos los dispositivos («cerrar sesión en todas partes»).
- Pantalla de gestión de sesiones activas.
- Registro del cierre en `login_attempts` o en una tabla de auditoría nueva.
- Revocación de tokens de API personales; el proyecto usa Sanctum SPA con cookies.
- Eliminación de cuenta, cambio o recuperación de contraseña.
- Roles, permisos o autorización por módulo.
- Sincronización en tiempo real entre pestañas o notificación a otras pestañas.
- Rediseño visual del desplegable, de la barra superior o de `/login`.
- Cambios en `/demo`, `/old`, `frontend/samples/` o las pantallas Inertia del backend.

## Rutas y punto de entrada

| Elemento | Valor |
| --- | --- |
| Punto de entrada | `UserMenu` → botón «Cerrar sesión» |
| Endpoint | `POST /api/v1/logout` |
| Destino tras el cierre | `/login` |
| Protección del endpoint | `auth:sanctum` (sesión stateful) |
| Protección de la pantalla | `AuthGuard` existente; no cambia |

El desplegable del usuario vive en la barra superior del shell nuevo y ya está disponible en `/` y `/users`. Esta feature no añade ninguna entrada de navegación ni modifica el shell congelado de `/old`.

## Requisitos funcionales

- **FR-1 · Punto de entrada:** el botón «Cerrar sesión» del menú del usuario ejecuta el cierre real. Las opciones «Perfil» y «Configuración» siguen sin acción.
- **FR-2 · Petición:** al pulsar el botón se solicita `GET {BACKEND_URL}/sanctum/csrf-cookie` y después `POST {API_URL}/logout`, sin cuerpo, con `credentials: "include"`, `Accept: application/json` y `X-XSRF-TOKEN` cuando exista la cookie.
- **FR-3 · Revocación en servidor:** un `204` confirma que la sesión autenticada actual se invalidó y que la cookie `remember` del navegador actual se expiró. El frontend no borra cookies `HttpOnly` por JavaScript.
- **FR-4 · Redirección:** tras un `204`, el frontend navega a `/login` con `router.replace`, sin añadir `next` y sin dejar la ruta protegida en el historial inmediato.
- **FR-5 · Sesión ya cerrada:** si el cierre responde `401`, se considera que la sesión ya no existe y se redirige a `/login` sin mostrar error.
- **FR-6 · CSRF desincronizado:** si el cierre responde `419`, el frontend solicita un token CSRF nuevo y reintenta el cierre una sola vez. Si el reintento devuelve `401`, se aplica FR-5; si vuelve a fallar, se aplica FR-7.
- **FR-7 · Error:** ante un fallo de red, `5xx`, `419` persistente u otro error no contemplado, el usuario permanece en la pantalla actual sin perder la sesión visible. El desplegable muestra «No se pudo cerrar la sesión. Inténtalo de nuevo.» en una región `role="alert"`, el botón vuelve a estar habilitado y se puede reintentar. No se redirige ni se limpia estado local.
- **FR-8 · Carga:** mientras la petición está en curso, el botón se deshabilita, muestra «Cerrando sesión…», el contenedor expone `aria-busy="true"` y un guard evita peticiones duplicadas. Al terminar en error, el botón se rehabilita.
- **FR-9 · Desplegable:** el desplegable no se cierra al iniciar el cierre. Si el usuario lo cierra con Escape o con un clic fuera mientras la petición está en curso, la petición no se cancela; si falla, el desplegable se reabre con el error y el foco vuelve al botón. El error deja de mostrarse al cerrar el desplegable y se limpia al reabrirlo.
- **FR-10 · Sin efectos colaterales:** el cierre no crea filas en `login_attempts`, no crea tablas nuevas, no añade variables de entorno y no modifica el estado del tema ni de la marca.
- **FR-11 · Vuelta a una ruta protegida:** después del cierre, `GET /api/v1/me` devuelve `401`. Si el usuario usa el historial para volver a una ruta protegida, `AuthGuard` comprueba la sesión y redirige a `/login?next=...` como ya hace hoy.

## Contrato de API

### `POST /api/v1/logout`

- **Autenticación:** sesión stateful de Sanctum (`auth:sanctum`).
- **CSRF:** obligatorio; se envía `X-XSRF-TOKEN` con el valor de la cookie `XSRF-TOKEN`.
- **Cuerpo:** ninguno.
- **Respuesta correcta:** `204 No Content`, sin cuerpo.

Respuestas de error:

- `401 Unauthorized` — no hay sesión válida o ya se cerró:

```json
{
  "message": "Unauthenticated."
}
```

- `419` — token CSRF ausente o desincronizado; lo devuelve el middleware de Laravel antes del controlador.

Notas de contrato:

- No se aplica un `throttle` específico al cierre.
- No se devuelve el usuario ni ningún dato de la sesión.
- No se admite `GET` ni `DELETE`; el cierre es una escritura `POST` para exigir CSRF y evitar cierres accidentales por enlaces o prefetch.
- CORS ya permite `POST` desde el origen del frontend; no cambia.
- El prefijo `/api/v1` lo aporta Laravel.

### Flujo

1. El usuario abre el menú del usuario y pulsa «Cerrar sesión».
2. El frontend obtiene o refresca el token CSRF.
3. El frontend envía `POST /api/v1/logout`.
4. Laravel cierra el guard `web`, invalida la sesión, rota el token CSRF y expira la cookie `remember`.
5. El frontend recibe `204` y navega a `/login`.
6. Cualquier llamada posterior a `/api/v1/me` responde `401`.

## Requisitos de seguridad

- **SEC-1 · Autoridad del servidor:** el cierre no depende solo de la redirección del frontend; la sesión se invalida en Laravel. Un `301`/`router.replace` sin llamada a la API no cumple esta feature.
- **SEC-2 · CSRF:** todas las escrituras usan el token CSRF de Laravel. El cierre es `POST` y no se expone como `GET`.
- **SEC-3 · Invalidación:** el controlador usa `Auth::guard('web')->logout()`, después `$request->session()->invalidate()` y `$request->session()->regenerateToken()`.
- **SEC-4 · Cookie `remember`:** Laravel encola la expiración de la cookie `remember` del navegador actual. La cookie es `HttpOnly`; el frontend no la manipula.
- **SEC-5 · `remember_token`:** el cierre rota el `remember_token` del usuario, como hace Laravel por defecto. Las cookies `remember` de otros navegadores dejan de ser válidas; las sesiones activas en otros navegadores no se destruyen.
- **SEC-6 · Alcance:** se revoca la sesión actual. No se implementa «cerrar todas las sesiones» ni la revocación de sesiones de otros dispositivos.
- **SEC-7 · Sin datos sensibles:** la respuesta no incluye tokens, cookies, IDs de sesión, contraseñas ni datos personales.
- **SEC-8 · Auditoría:** el cierre no se registra en `login_attempts`, que sigue siendo una auditoría exclusiva de intentos de inicio de sesión. Si en el futuro se necesita auditar cierres, será otra feature.
- **SEC-9 · Sin almacenamiento local:** no se guardan tokens ni estado de sesión en `localStorage` o `sessionStorage`.
- **SEC-10 · Endpoint protegido:** sin sesión válida, `/api/v1/logout` responde `401` y no ejecuta la invalidación.

## Requisitos de accesibilidad

- **ACC-1:** «Cerrar sesión» sigue siendo un `<button type="button">` con nombre accesible visible; no se convierte en un enlace.
- **ACC-2:** durante la petición, el botón se deshabilita y expone `aria-busy="true"`; el cambio de texto a «Cerrando sesión…» es perceptible visualmente y no rompe el nombre accesible.
- **ACC-3:** el error se anuncia con `role="alert"`. El foco permanece en el botón de cierre para permitir reintentar sin recorrer el menú.
- **ACC-4:** Escape y el clic fuera siguen cerrando el desplegable cuando no hay una petición en curso; al cerrarse, el foco vuelve al disparador como hoy.
- **ACC-5:** todo el flujo se puede completar con teclado: abrir el menú, tabular hasta «Cerrar sesión», activarlo con Enter o Espacio y reintentar tras un error.
- **ACC-6:** no se añaden animaciones nuevas; si se añade alguna transición al estado deshabilitado, se desactiva con `prefers-reduced-motion`.
- **ACC-7:** el contraste del texto de error cumple el mínimo de 4.5:1 en tema claro y oscuro.

## Requisitos visuales y responsive

- **VIS-1:** se reutiliza el desplegable existente de `UserMenu`; no se rediseña la barra superior ni se añade un nuevo panel.
- **VIS-2:** el estado deshabilitado y el mensaje de error usan tokens existentes (`--negative` para el texto y `--ink-muted` o equivalente para el estado deshabilitado). No se hardcodean colores.
- **VIS-3:** el mensaje de error cabe en el ancho actual del menú (248 px) y no provoca scroll horizontal a 390 px ni a 1440 px.
- **VIS-4:** el estado de carga y el error se ven correctamente en tema claro y oscuro.
- **VIS-5:** no se añaden nuevos breakpoints ni se altera la composición responsive del shell.

## Configuración

- No se añaden variables de entorno.
- Se reutilizan `env.apiUrl`, `env.csrfUrl` y el cliente `apiFetch` existentes.
- No se añaden dependencias de frontend ni de backend.
- No se añaden migraciones, modelos, factories, seeders, Form Requests ni API Resources.
- La configuración de Sanctum stateful, CORS y CSRF ya existe y no se modifica.

## Modelo de datos

Esta feature no modifica el modelo de datos.

- `users` sigue siendo la única fuente de usuarios y credenciales.
- `login_attempts` no recibe filas nuevas por el cierre.
- No se crea una tabla de sesiones ni de auditoría de cierres.
- El `remember_token` de `users` se rota con el comportamiento estándar de Laravel.

## Criterios de aceptación

1. Desde `/` y desde `/users`, abrir el menú del usuario y pulsar «Cerrar sesión» envía un `POST /api/v1/logout` con credenciales, `Accept: application/json`, `X-XSRF-TOKEN` y sin cuerpo.
2. El endpoint responde `204 No Content` y no devuelve cuerpo.
3. Después del `204`, el navegador queda en `/login` mediante `router.replace`, sin `next` y sin volver a mostrar contenido protegido.
4. Después del cierre, `GET /api/v1/me` responde `401` y abrir `/` redirige a `/login?next=%2F`.
5. Tras cerrar sesión con `remember` activo y reiniciar el navegador, la sesión no se restaura.
6. Sin sesión, `POST /api/v1/logout` responde `401`; el frontend lo trata como sesión ya cerrada y redirige a `/login`.
7. Un `419` se recupera con un refresco de CSRF y un único reintento; si el reintento da `401`, se redirige; si persiste, se muestra error.
8. Un fallo de red o un `5xx` no redirige: el desplegable muestra el error, lo anuncia con `role="alert"`, el botón se rehabilita y el reintento funciona.
9. Pulsar varias veces seguidas «Cerrar sesión» no genera más de una petición.
10. Durante la petición, el botón está deshabilitado con «Cerrando sesión…» y `aria-busy="true"`.
11. Cerrar el desplegable mientras se espera no cancela la petición; si falla, el desplegable se reabre con el error y el foco vuelve al botón.
12. Escape y el clic fuera siguen cerrando el desplegable y devolviendo el foco al disparador.
13. Los tests de backend pasan: `204`, sesión invalidada, `/me` con `401`, cookie `remember` expirada, `remember_token` rotado, `401` sin sesión y ninguna fila nueva en `login_attempts`.
14. `npm run lint`, `npm run typecheck`, `npm run build`, Pint, PHPStan y los tests del backend pasan.
15. El flujo se comprueba a 1440 px y 390 px, en tema claro y oscuro, con foco visible y navegación por teclado.
16. No se añaden dependencias, variables de entorno, migraciones ni endpoints distintos de `POST /api/v1/logout`.
17. Las otras pestañas o dispositivos no se sincronizan en tiempo real; su siguiente petición recibe `401` y el guard redirige cuando corresponda.

## Trazabilidad con `prompt.md`

| Solicitud de `prompt.md` | Cobertura |
| --- | --- |
| Elaborar la feature 003 con `spec`, `plan` y `tasks` sin implementar | Estado del documento; este archivo, `plan.md` y `tasks.md`. |
| Añadir la funcionalidad de logout / cierre de sesión | Objetivo; FR-1 a FR-11; contrato `POST /api/v1/logout`. |
| Bajo el botón «Cerrar sesión» del desplegable del usuario | FR-1; rutas y punto de entrada; `UserMenu`. |
| Botón en la esquina superior derecha | Rutas y punto de entrada; el menú ya vive en `AppTopbar`. |
| Como quedó preestablecido en la documentación | `roadmap.md` (003), `001-login` (cierre fuera de alcance) y `002-panel-usuarios` (Cerrar sesión inerte). |

## Decisiones cerradas

- **Endpoint:** `POST /api/v1/logout`, dentro del grupo `auth:sanctum`, con respuesta `204 No Content`.
- **Alcance de la revocación:** sesión actual y cookie `remember` del navegador actual. No se implementa «cerrar todas las sesiones».
- **Auditoría:** el cierre no se registra en `login_attempts` ni en una tabla nueva.
- **Confirmación:** no hay diálogo de confirmación; el cierre empieza al pulsar el botón.
- **Destino:** `/login` sin `next`, usando `router.replace`.
- **Errores:** se muestran dentro del desplegable; no se añade un sistema de toasts.
- **CSRF:** refresco y un único reintento ante `419`.
- **Sesión ya cerrada:** `401` se trata como cierre correcto y se redirige.
- **Implementación:** se reutilizan `apiFetch`, `ensureCsrfCookie`, `useDismissable` y los tokens CSS existentes.
- **Sin cambios:** `AuthGuard`, `SessionProvider`, `/login`, `/demo` y `/old` no se modifican.

## Supuestos

Si alguno no encaja, se corrige antes de implementar:

- El desplegable del usuario sigue siendo el único punto de entrada al cierre de sesión.
- `AuthGuard` y `SessionProvider` no necesitan cambios: al redirigir a `/login`, el contenido protegido se desmonta.
- El middleware de Sanctum ya valida CSRF en las peticiones stateful; no hay que añadir middleware nuevo.
- Laravel rota `remember_token` al ejecutar `Auth::guard('web')->logout()`; la spec lo documenta como comportamiento esperado.
- Las pestañas abiertas no se avisan entre sí; cada una descubre el cierre en su siguiente petición o recarga.
- El error de red no demuestra que la sesión siga viva, pero el frontend no afirma que se haya cerrado; el usuario puede reintentar.
- «Perfil» y «Configuración» continúan inertes hasta que existan sus features.
