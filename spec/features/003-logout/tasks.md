# Tareas · 003 Cierre de sesión

> **Estado:** implementada. Backend, frontend y tests completados; el flujo de API se verificó contra `api.my.project`. Queda pendiente la verificación manual de la interfaz en navegador (sección 7).

## 1. Aprobaciones y alcance

- [x] Aprobar `POST /api/v1/logout` con respuesta `204 No Content`.
- [x] Aprobar que el cierre revoca solo la sesión actual y la cookie `remember` del navegador actual.
- [x] Aprobar que el cierre no se audita en `login_attempts` ni en una tabla nueva.
- [x] Aprobar que no hay diálogo de confirmación.
- [x] Aprobar la redirección a `/login` con `router.replace`, sin `next`.
- [x] Aprobar el tratamiento de `401` como sesión ya cerrada y el refresco de CSRF con un único reintento ante `419`.
- [x] Aprobar el error inline en el desplegable, sin sistema de toasts.
- [x] Confirmar que «Perfil» y «Configuración» siguen inertes.

## 2. Backend: endpoint de cierre

- [x] Añadir `Route::post('/logout', [AuthController::class, 'destroy'])` dentro del grupo `auth:sanctum` de `backend/routes/api.php`.
- [x] Confirmar que la ruta resultante es `POST /api/v1/logout`.
- [x] Añadir el método `destroy(Request $request): Response` en `AuthController`.
- [x] Ejecutar `Auth::guard('web')->logout()`.
- [x] Ejecutar `$request->session()->invalidate()`.
- [x] Ejecutar `$request->session()->regenerateToken()`.
- [x] Devolver `response()->noContent()`.
- [x] Importar `Illuminate\Http\Response`.
- [x] Confirmar que no se añade Form Request, API Resource, migración, modelo ni factory.
- [x] Confirmar que no se añade `throttle` específico.
- [x] Confirmar que `/api/v1/me` sigue protegido con `auth:sanctum`.

## 3. Backend: tests

- [x] Crear `backend/tests/Feature/Api/V1/Auth/LogoutTest.php` con `RefreshDatabase`.
- [x] Probar que `POST /api/v1/logout` sin sesión responde `401`.
- [x] Probar que el cierre con sesión responde `204 No Content`.
- [x] Probar que después del cierre `GET /api/v1/me` responde `401`.
- [x] Probar que el cierre deja el guard `web` sin usuario (`Auth::guard('web')->check()`).
- [x] Probar que el cierre expira la cookie `remember` (`assertCookieExpired` con `Auth::guard('web')->getRecallerName()`).
- [x] Probar que el cierre rota el `remember_token` del usuario.
- [x] Probar que el cierre no crea filas nuevas en `login_attempts`.
- [x] Usar `Origin: http://localhost:3000` en las peticiones stateful.
- [x] Fijar `APP_URL`, `FRONTEND_URL`, `SANCTUM_STATEFUL_DOMAINS` y las variables de sesión en `phpunit.xml` para no depender del `.env` local.
- [x] Usar `Auth::forgetGuards()` antes de la petición posterior al logout por el caché de guards dentro del mismo test.
- [x] Ejecutar `php artisan test --compact tests/Feature/Api/V1/Auth/LogoutTest.php`.
- [x] Ejecutar `composer run test`.

## 4. Frontend: cliente de autenticación

- [x] Añadir `logout(): Promise<void>` en `frontend/lib/auth.ts`.
- [x] Llamar a `ensureCsrfCookie()` antes del `POST`.
- [x] Enviar `POST /logout` con `apiFetch`, sin cuerpo.
- [x] Capturar `ApiError` con `status === 419` y refrescar el token CSRF.
- [x] Reintentar el `POST` una sola vez tras el `419`.
- [x] Dejar pasar `401` y el resto de errores a `UserMenu`.
- [x] Confirmar que no se guardan tokens ni estado de sesión en `localStorage` o `sessionStorage`.

## 5. Frontend: `UserMenu`

- [x] Importar `useRouter`, `useState`, `useRef` y `useEffect` en `UserMenu`.
- [x] Importar `ApiError`, `logout` y la ref del botón de cierre.
- [x] Añadir estado `loggingOut` y `logoutError`.
- [x] Añadir la ref `inFlight` para bloquear dobles clics.
- [x] Implementar `handleLogout` con el flujo aprobado.
- [x] En éxito, ejecutar `router.replace("/login")`.
- [x] En `401`, ejecutar `router.replace("/login")` sin error.
- [x] En otros errores, mostrar «No se pudo cerrar la sesión. Inténtalo de nuevo.».
- [x] Reabrir el desplegable y enfocar el botón de cierre si el error ocurre con el menú cerrado.
- [x] Deshabilitar el botón y mostrar «Cerrando sesión…» mientras se espera.
- [x] Añadir `aria-busy` al botón.
- [x] Mostrar el error en una región `role="alert"`.
- [x] Limpiar el error al cerrar o reabrir el desplegable.
- [x] Mantener «Perfil» y «Configuración» sin acción.
- [x] No cerrar el desplegable al iniciar el cierre.
- [x] No cancelar la petición si el usuario cierra el desplegable.
- [ ] Confirmar en navegador que Escape y el clic fuera siguen funcionando y devuelven el foco al disparador.

## 6. Estilos y accesibilidad

- [x] Añadir `.app-dropdown-item:disabled` en `frontend/app/globals.css`.
- [x] Añadir `.app-dropdown-error` con `var(--negative)`.
- [x] Confirmar que no se hardcodean colores ni se añaden tokens nuevos.
- [x] Confirmar que no se añaden transiciones nuevas; no hay nada que desactivar con `prefers-reduced-motion`.
- [ ] Comprobar el mensaje de error a 390 px sin scroll horizontal.
- [ ] Comprobar el estado de carga y el error en tema claro y oscuro.
- [ ] Verificar el contraste del texto de error (mínimo 4.5:1).
- [ ] Verificar el flujo completo con teclado.
- [ ] Verificar que el foco vuelve al botón tras un error.

## 7. Verificación manual

> La API se verificó con peticiones reales contra `api.my.project`. Las comprobaciones de interfaz siguen pendientes de navegador.

- [x] Verificar con peticiones reales: `GET /sanctum/csrf-cookie`, `POST /api/v1/login` → `200`, `GET /api/v1/me` → `200`, `POST /api/v1/logout` → `204` sin cuerpo y `GET /api/v1/me` → `401`.
- [x] Verificar que `POST /api/v1/logout` sin `X-XSRF-TOKEN` responde `419`.
- [x] Verificar que el logout con `remember` activo devuelve `Set-Cookie` con `Max-Age=0` para la cookie `remember`.
- [x] Confirmar mediante tests que el cierre no crea filas nuevas en `login_attempts`.
- [ ] Abrir `/`, desplegar el menú de usuario y pulsar «Cerrar sesión».
- [ ] Repetir desde `/users`.
- [ ] Comprobar en DevTools las peticiones y la redirección a `/login`.
- [ ] Recargar `/` y comprobar la redirección a `/login?next=%2F`.
- [ ] Iniciar sesión con `remember`, cerrar sesión, reiniciar el navegador y comprobar que no vuelve a entrar.
- [ ] Detener el backend, intentar cerrar sesión y comprobar el error sin redirección.
- [ ] Reiniciar el backend y reintentar el cierre.
- [ ] Simular un token CSRF inválido y comprobar el refresco y el reintento del cliente.
- [ ] Pulsar varias veces el botón y confirmar una sola petición.
- [ ] Cerrar el desplegable con Escape durante la petición y comprobar el comportamiento del error.
- [ ] Comprobar 1440 px y 390 px.
- [ ] Comprobar que otras pestañas reciben `401` en su siguiente petición o recarga.

## 8. Checks finales

- [x] `npm run lint`.
- [x] `npm run typecheck`.
- [x] `npm run build` (pasó también con Node 26; el proyecto recomienda Node 22 LTS).
- [x] `vendor/bin/pint --dirty --format agent`.
- [x] `composer run types:check`.
- [x] `composer run test`.
- [x] Confirmar que no se añadieron dependencias.
- [x] Confirmar que no se añadieron variables de entorno.
- [x] Confirmar que no se añadieron migraciones ni modelos.
- [x] Confirmar que no se modifican `/login`, `/demo`, `/old` ni `frontend/samples/`.

## 9. Documentación

- [x] Actualizar `spec/constitution/roadmap.md` al completar la feature.
- [x] Actualizar `spec/README.md` con el estado de la feature.
- [x] Actualizar `AGENTS.md` para reflejar que el cierre de sesión ya está implementado.
- [x] Actualizar la línea de autenticación de `spec/constitution/tech-stack.md`.
- [x] Actualizar `README.md`: retirar «Cerrar sesión» de las acciones sin funcionalidad y ajustar los siguientes pasos.
- [x] Documentar en `plan.md` el cambio de entorno de tests y el uso de `Auth::forgetGuards()`.

## 10. Pendiente

- [ ] Verificación manual de la interfaz en navegador: flujo completo desde `/` y `/users`, error de red, reintento de CSRF, teclado, foco, 390/1440 px y temas claro/oscuro.
