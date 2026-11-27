# Plan técnico · 003 Cierre de sesión

> **Estado:** implementada. `POST /api/v1/logout`, `logout()` en el cliente y el botón del menú están en su sitio; el flujo de API se validó con peticiones reales. Queda pendiente la revisión visual y de teclado en navegador.

## Enfoque

1. Añadir `POST /api/v1/logout` al grupo autenticado de Sanctum.
2. Cerrar el guard `web`, invalidar la sesión y regenerar el token CSRF en el controlador.
3. Exponer `logout()` en `frontend/lib/auth.ts` reutilizando el cliente API existente.
4. Conectar el botón «Cerrar sesión» de `UserMenu` con estados de carga, error y redirección.
5. Probar el flujo completo contra la API local.

El cierre es deliberadamente pequeño: no hay formulario, no hay cuerpo, no hay recurso nuevo y no se toca el modelo de datos.

## Decisiones

| Tema | Decisión | Motivo |
| --- | --- | --- |
| Verbo y ruta | `POST /api/v1/logout` | Es una escritura con CSRF; evita cierres accidentales por `GET`, enlaces o prefetch. |
| Protección | `auth:sanctum` | Sin sesión válida no se ejecuta la invalidación; devuelve `401` JSON. |
| Respuesta | `204 No Content` | No hay datos que devolver y evita un contrato ficticio. |
| Controlador | `AuthController::destroy` | Mantiene juntos login, `me` y cierre; no hace falta un controlador nuevo. |
| Sesión | `Auth::guard('web')->logout()` + `invalidate()` + `regenerateToken()` | Es el flujo estándar de Laravel para revocar la sesión y rotar CSRF. |
| Cookie `remember` | La expira Laravel al cerrar el guard `web` | La cookie es `HttpOnly`; el frontend no debe manipularla. |
| Auditoría | Sin cambios en `login_attempts` | Esa tabla audita inicios de sesión, no cierres; no se inventa una tabla nueva. |
| Cliente | Nueva `logout()` en `lib/auth.ts` | Centraliza CSRF, `apiFetch` y el reintento de `419`. |
| UI | Estado local en `UserMenu` | El desplegable ya tiene el botón y el patrón de cierre con Escape/clic fuera. |
| Redirección | `router.replace("/login")` | No deja la pantalla protegida en el historial inmediato y reutiliza el login existente. |
| Errores | Mensaje inline en el desplegable | No existe un sistema de toasts y no se añade uno para un solo caso. |
| CSRF | Refresco y un único reintento ante `419` | Un token viejo puede recuperarse sin obligar al usuario a recargar. |
| Dependencias | Ninguna nueva | Todo se resuelve con Laravel, Next.js y el código actual. |

### Alternativas descartadas

- **Cerrar solo en el frontend:** no revoca la sesión en el servidor; una cookie copiada seguiría siendo válida.
- **Borrar cookies desde JavaScript:** la cookie de sesión y la de `remember` son `HttpOnly`; además duplicaría lógica del backend.
- **`GET /api/v1/logout`:** una imagen, un enlace o un prefetch podrían cerrar la sesión sin intención del usuario.
- **Respuesta `200` con mensaje:** no aporta nada; `204` describe mejor la operación.
- **`DELETE /api/v1/session`:** encaja en REST, pero se aleja del nombre «logout» ya usado en la documentación y en el menú. Se prefiere `POST /logout`.
- **Auditar el cierre en `login_attempts`:** mezcla dos eventos distintos y exigiría cambiar el significado de una tabla ya implementada.
- **Confirmación modal:** añade fricción y no estaba pedida.
- **Cerrar todas las sesiones:** requiere almacenar y recorrer sesiones o tokens; es otra feature.
- **Notificar a otras pestañas con `BroadcastChannel`:** mejora de UX no pedida; el `401` en la siguiente petición ya protege los datos.
- **Recarga completa con `window.location.replace`:** limpiaría todo el estado cliente, pero rompe la consistencia con las navegaciones actuales y no hay estado sensible que limpiar; `router.replace` basta.

## Backend

### Ruta

En `backend/routes/api.php`, dentro del grupo existente:

```php
Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'destroy']);
});
```

No se añade `throttle`. El middleware de Sanctum stateful ya aporta sesión, cookies y validación CSRF.

### Controlador

En `backend/app/Http/Controllers/Api/V1/AuthController.php`:

```php
public function destroy(Request $request): Response
{
    Auth::guard('web')->logout();

    $request->session()->invalidate();
    $request->session()->regenerateToken();

    return response()->noContent();
}
```

Detalles:

- Importar `Illuminate\Http\Response`.
- No hace falta Form Request: no hay cuerpo.
- No hace falta API Resource: no hay cuerpo de respuesta.
- `Auth::guard('web')->logout()` elimina los datos de autenticación de la sesión, encola la expiración de la cookie `remember` y rota el `remember_token` del usuario.
- `invalidate()` destruye el contenido de la sesión y cambia su ID.
- `regenerateToken()` renueva el token CSRF; el middleware de cookies actualiza `XSRF-TOKEN` en la respuesta.
- Un `401` lo genera `auth:sanctum` antes de entrar al método.
- Un `419` lo genera `ValidateCsrfToken` antes de entrar al método.

### Archivos previstos

- `backend/routes/api.php` — nueva ruta.
- `backend/app/Http/Controllers/Api/V1/AuthController.php` — `destroy`.
- `backend/tests/Feature/Api/V1/Auth/LogoutTest.php` — tests nuevos.
- `backend/phpunit.xml` — entorno de tests fijado para no depender del `.env` local.

No se modifican migraciones, modelos, factories, seeders, `config/sanctum.php`, `config/cors.php` ni `composer.json`.

### Tests

Crear `backend/tests/Feature/Api/V1/Auth/LogoutTest.php` con `RefreshDatabase` y el mismo patrón de `Origin` que `LoginTest` y `MeTest`:

- `test_logout_requires_an_authenticated_session`: `POST` sin sesión → `401`.
- `test_logout_invalidates_the_current_session`: login, `POST` → `204`; el guard `web` queda sin usuario y `GET /me` → `401`.
- `test_logout_expires_the_remember_cookie`: login con `remember = true`, comprobar la cookie con `Auth::guard('web')->getRecallerName()`, cerrar y usar `assertCookieExpired`.
- `test_logout_rotates_the_remember_token`: guardar el token tras el login con `remember`, cerrar y comprobar que cambió.
- `test_logout_does_not_record_a_login_attempt`: contar filas antes y después; solo debe existir la fila del login.
- `test_logout_returns_no_content`: cubierto por los tests anteriores con `assertNoContent()`.

Notas:

- El test de `419` no es fiable en PHPUnit porque Laravel desactiva la validación CSRF en el entorno de tests. Se verificó con una petición real sin cabecera `X-XSRF-TOKEN` (respuesta `419`) y con la cabecera (respuesta `204`).
- Los tests usan `Origin: http://localhost:3000` para que Sanctum trate la petición como stateful.
- `phpunit.xml` fija `APP_URL`, `FRONTEND_URL`, `SANCTUM_STATEFUL_DOMAINS`, `SESSION_DOMAIN` y las variables de sesión para que la suite no dependa de que el `.env` local use `localhost` o `my.project`.
- En el test de invalidación se llama a `Auth::forgetGuards()` antes de la petición posterior: el guard de Sanctum cachea el usuario resuelto dentro del mismo proceso de test.
- No se crean tests de frontend: el proyecto no tiene suite de UI.

## Frontend

### Cliente de autenticación

En `frontend/lib/auth.ts`:

```ts
import { ApiError, apiFetch, ensureCsrfCookie } from "@/lib/api";

export async function logout(): Promise<void> {
  await ensureCsrfCookie();

  try {
    await apiFetch<void>("/logout", { method: "POST" });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 419) {
      throw error;
    }

    await ensureCsrfCookie();
    await apiFetch<void>("/logout", { method: "POST" });
  }
}
```

Reglas:

- No se añade body; `apiFetch` solo pone `Content-Type` cuando hay cuerpo de texto.
- `apiFetch` ya envía `credentials: "include"` y `X-XSRF-TOKEN` si existe la cookie.
- El reintento se hace una sola vez. Si el segundo intento falla, el error sube a `UserMenu`.
- Un `401` no se captura aquí: lo decide la UI para redirigir sin mostrar error.

### `UserMenu`

`frontend/components/app-shell/UserMenu.tsx` pasa a tener:

- `useRouter` de `next/navigation`.
- Estado `pending` y `error`.
- Una ref `inFlight` para bloquear dobles clics, como en `LoginForm`.
- Una ref al botón de cierre para devolver el foco si el menú se cerró durante la petición.
- El error se renderiza solo dentro del panel abierto y se limpia al reabrir el menú o al usar «Perfil»/«Configuración».

Flujo de `handleLogout`:

1. Si `inFlight.current` es `true`, salir.
2. Limpiar el error, marcar `inFlight` y `pending`.
3. `await logout()`.
4. Si responde bien, `router.replace("/login")`.
5. Si el error es `ApiError` con `401`, `router.replace("/login")` sin mensaje.
6. En cualquier otro error, mostrar «No se pudo cerrar la sesión. Inténtalo de nuevo.» y reabrir el desplegable.
7. En el `finally`, liberar `inFlight` y `pending`; si la navegación a `/login` ya se inició, el componente se desmonta y el cambio de estado no tiene efecto visible.

El foco del paso 6 se aplica en un `useEffect` que observa `open` y `error`, porque el botón no está montado en el mismo tick en que se reabre el panel.

Render del botón:

```tsx
<button
  ref={logoutRef}
  className="app-dropdown-item"
  type="button"
  disabled={pending}
  aria-busy={pending}
  onClick={() => {
    void handleLogout();
  }}
>
  <Icon name="logout" size={16} />
  <span>{pending ? "Cerrando sesión…" : "Cerrar sesión"}</span>
</button>

{error ? (
  <p className="app-dropdown-error" role="alert">
    {error}
  </p>
) : null}
```

Reglas:

- «Perfil» y «Configuración» siguen llamando a `close()` sin efectos.
- El error se muestra después del separador o justo debajo del botón, dentro del panel, sin alterar el ancho mínimo de 248 px.
- No se usa `window.location.href`: `router.replace` conserva el comportamiento de la SPA estática y no añade historial.
- No se limpia `localStorage` ni `sessionStorage`; el tema y la marca no tienen relación con la sesión.
- No se desmonta el `SessionProvider` a mano; la navegación a `/login` sale de `(app)` y lo desmonta.

### Estilos

Añadir en `frontend/app/globals.css`, junto a `.app-dropdown-item`:

```css
.app-dropdown-item:disabled {
  cursor: not-allowed;
  opacity: 0.65;
}

.app-dropdown-error {
  margin: 2px 8px 6px;
  color: var(--negative);
  font-size: 11.5px;
  line-height: 1.4;
}
```

Reglas:

- Solo tokens existentes; no se añaden colores nuevos.
- No hay estilos inline.
- No se añaden animaciones; si se añade una transición al estado deshabilitado, se respeta `prefers-reduced-motion`.
- El texto de error se comprueba en claro y oscuro.

## Flujo completo

```text
Usuario pulsa «Cerrar sesión»
        │
        ▼
ensureCsrfCookie()  →  GET /sanctum/csrf-cookie
        │
        ▼
POST /api/v1/logout  (sin cuerpo, X-XSRF-TOKEN)
        │
        ├── 204 ──► router.replace("/login")
        │              └── GET /api/v1/me → 401 en la siguiente visita
        │
        ├── 401 ──► router.replace("/login")  (sesión ya cerrada)
        │
        └── 419 ──► ensureCsrfCookie() + un reintento
                       ├── 204/401 ──► como arriba
                       └── otro ─────► error inline, sin redirigir
```

## Verificación

### Backend

- [x] `php artisan test --compact tests/Feature/Api/V1/Auth/LogoutTest.php` → 5 tests, 21 aserciones.
- [x] `composer run test` → 69 tests, 239 aserciones, Pint y PHPStan en verde.
- [x] `vendor/bin/pint --dirty --format agent`.
- [x] `composer run types:check`.

### Frontend

- [x] `npm run lint`.
- [x] `npm run typecheck`.
- [x] `npm run build` (pasó con Node 26; se recomienda Node 22 LTS).
- [x] No se añaden dependencias.

### API real

Verificado con peticiones `curl` contra `http://api.my.project` y `Origin: http://my.project`:

- [x] `GET /sanctum/csrf-cookie`.
- [x] `POST /api/v1/login` → `200`.
- [x] `GET /api/v1/me` → `200` con la sesión activa.
- [x] `POST /api/v1/logout` → `204` sin cuerpo.
- [x] `GET /api/v1/me` → `401` después del cierre.
- [x] `POST /api/v1/logout` sin `X-XSRF-TOKEN` → `419`.
- [x] `POST /api/v1/logout` con `remember` → `Set-Cookie` de `remember_web_*` con `Max-Age=0`.

### Manual pendiente

- [ ] Abrir el menú desde `/` y `/users`, pulsar «Cerrar sesión» y comprobar en DevTools las peticiones y la redirección a `/login`.
- [ ] Repetir con `remember` activo y reiniciar el navegador: la sesión no debe restaurarse.
- [ ] Detener el backend y pulsar «Cerrar sesión»: error visible, sin redirección; reiniciar el backend y reintentar.
- [ ] Simular un token CSRF inválido desde DevTools y comprobar el refresco y el reintento.
- [ ] Pulsar varias veces el botón y confirmar que solo sale una petición.
- [ ] Cerrar el desplegable con Escape mientras se espera y comprobar que la petición termina; si falla, se reabre con el error.
- [ ] Navegar con teclado: abrir menú, tabular, activar, reintentar.
- [ ] Comprobar 1440 px y 390 px, tema claro y oscuro.
- [ ] Confirmar que otras pestañas siguen mostrando la UI hasta su siguiente petición o recarga; entonces reciben `401`.

### Entorno de tests

- `phpunit.xml` fija `APP_URL`, `FRONTEND_URL`, `SANCTUM_STATEFUL_DOMAINS` y las variables de sesión. Antes, la suite dependía de que el `.env` local usara `localhost`; con el entorno actual (`my.project`) los tests de login fallaban con «Session store not set on request».
- `Auth::forgetGuards()` se usa en el test de invalidación porque el guard de Sanctum cachea el usuario entre peticiones dentro del mismo proceso de test.

## Orden de implementación

1. Aprobar alcance y decisiones de esta spec.
2. Añadir la ruta `POST /api/v1/logout` y `AuthController::destroy`.
3. Crear `LogoutTest` y ejecutar los tests del backend.
4. Añadir `logout()` en `frontend/lib/auth.ts`.
5. Conectar `UserMenu` con estados de carga, error y redirección.
6. Añadir los estilos de deshabilitado y error.
7. Verificar el flujo completo contra la API local.
8. Actualizar `spec/constitution/roadmap.md`, `spec/README.md`, `AGENTS.md`, `README.md` y la línea de autenticación de `tech-stack.md`.
9. Ejecutar lint, typecheck, build, Pint, PHPStan y los tests.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| Token CSRF viejo al cerrar | Refresco con `ensureCsrfCookie()` y un único reintento. |
| Fallo de red y falsa sensación de cierre | No se redirige; se muestra error, se rehabilita el botón y se conserva la sesión visible. |
| La cookie de sesión es `HttpOnly` | Solo el servidor la invalida; el frontend no intenta borrarla. |
| Otras pestañas siguen mostrando datos | El `401` en la siguiente petición y el `AuthGuard` protegen el acceso; la sincronización en vivo queda fuera de alcance. |
| Rotación de `remember_token` en otros dispositivos | Es el comportamiento estándar de Laravel y queda documentado en la spec. |
| `419` persistente | Se muestra error y se evita afirmar que la sesión se cerró; el usuario puede recargar e intentarlo de nuevo. |
| Historial del navegador | `router.replace` evita la entrada inmediata; si se vuelve a una ruta protegida, `AuthGuard` vuelve a comprobar `/me`. |
| Doble clic | Ref `inFlight` y botón deshabilitado durante la petición. |
| Mezclar auditoría de login y logout | `login_attempts` no se toca; cualquier auditoría de cierres será otra feature. |
