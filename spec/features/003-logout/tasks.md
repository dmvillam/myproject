# Tareas · 003 Cierre de sesión

> **Estado:** especificada. Ninguna tarea de implementación está iniciada. Las casillas se marcan al implementar y verificar.

## 1. Aprobaciones y alcance

- [ ] Aprobar `POST /api/v1/logout` con respuesta `204 No Content`.
- [ ] Aprobar que el cierre revoca solo la sesión actual y la cookie `remember` del navegador actual.
- [ ] Aprobar que el cierre no se audita en `login_attempts` ni en una tabla nueva.
- [ ] Aprobar que no hay diálogo de confirmación.
- [ ] Aprobar la redirección a `/login` con `router.replace`, sin `next`.
- [ ] Aprobar el tratamiento de `401` como sesión ya cerrada y el refresco de CSRF con un único reintento ante `419`.
- [ ] Aprobar el error inline en el desplegable, sin sistema de toasts.
- [ ] Confirmar que «Perfil» y «Configuración» siguen inertes.

## 2. Backend: endpoint de cierre

- [ ] Añadir `Route::post('/logout', [AuthController::class, 'destroy'])` dentro del grupo `auth:sanctum` de `backend/routes/api.php`.
- [ ] Confirmar que la ruta resultante es `POST /api/v1/logout`.
- [ ] Añadir el método `destroy(Request $request): Response` en `AuthController`.
- [ ] Ejecutar `Auth::guard('web')->logout()`.
- [ ] Ejecutar `$request->session()->invalidate()`.
- [ ] Ejecutar `$request->session()->regenerateToken()`.
- [ ] Devolver `response()->noContent()`.
- [ ] Importar `Illuminate\Http\Response`.
- [ ] Confirmar que no se añade Form Request, API Resource, migración, modelo ni factory.
- [ ] Confirmar que no se añade `throttle` específico.
- [ ] Confirmar que `/api/v1/me` sigue protegido con `auth:sanctum`.

## 3. Backend: tests

- [ ] Crear `backend/tests/Feature/Api/V1/Auth/LogoutTest.php` con `RefreshDatabase`.
- [ ] Probar que `POST /api/v1/logout` sin sesión responde `401`.
- [ ] Probar que el cierre con sesión responde `204 No Content`.
- [ ] Probar que después del cierre `GET /api/v1/me` responde `401`.
- [ ] Probar que el cierre deja al usuario como invitado (`assertGuest`).
- [ ] Probar que el cierre expira la cookie `remember` (`assertCookieExpired` con `Auth::guard('web')->getRecallerName()`).
- [ ] Probar que el cierre rota el `remember_token` del usuario.
- [ ] Probar que el cierre no crea filas nuevas en `login_attempts`.
- [ ] Usar `Origin: http://localhost:3000` en las peticiones stateful.
- [ ] Ejecutar `php artisan test --compact tests/Feature/Api/V1/Auth/LogoutTest.php`.
- [ ] Ejecutar `composer run test`.

## 4. Frontend: cliente de autenticación

- [ ] Añadir `logout(): Promise<void>` en `frontend/lib/auth.ts`.
- [ ] Llamar a `ensureCsrfCookie()` antes del `POST`.
- [ ] Enviar `POST /logout` con `apiFetch`, sin cuerpo.
- [ ] Capturar `ApiError` con `status === 419` y refrescar el token CSRF.
- [ ] Reintentar el `POST` una sola vez tras el `419`.
- [ ] Dejar pasar `401` y el resto de errores a `UserMenu`.
- [ ] Confirmar que no se guardan tokens ni estado de sesión en `localStorage` o `sessionStorage`.

## 5. Frontend: `UserMenu`

- [ ] Importar `useRouter`, `useState`, `useRef` y `useEffect` en `UserMenu`.
- [ ] Importar `ApiError`, `logout` y la ref del botón de cierre.
- [ ] Añadir estado `pending` y `error`.
- [ ] Añadir la ref `inFlight` para bloquear dobles clics.
- [ ] Implementar `handleLogout` con el flujo aprobado.
- [ ] En éxito, ejecutar `router.replace("/login")`.
- [ ] En `401`, ejecutar `router.replace("/login")` sin error.
- [ ] En otros errores, mostrar «No se pudo cerrar la sesión. Inténtalo de nuevo.».
- [ ] Reabrir el desplegable y enfocar el botón de cierre si el error ocurre con el menú cerrado.
- [ ] Deshabilitar el botón y mostrar «Cerrando sesión…» mientras se espera.
- [ ] Añadir `aria-busy` al botón.
- [ ] Mostrar el error en una región `role="alert"`.
- [ ] Limpiar el error al cerrar el desplegable.
- [ ] Mantener «Perfil» y «Configuración» sin acción.
- [ ] No cerrar el desplegable al iniciar el cierre.
- [ ] No cancelar la petición si el usuario cierra el desplegable.
- [ ] Confirmar que Escape y el clic fuera siguen funcionando y devuelven el foco al disparador.

## 6. Estilos y accesibilidad

- [ ] Añadir `.app-dropdown-item:disabled` en `frontend/app/globals.css`.
- [ ] Añadir `.app-dropdown-error` con `var(--negative)`.
- [ ] Confirmar que no se hardcodean colores ni se añaden tokens nuevos.
- [ ] Comprobar el mensaje de error a 390 px sin scroll horizontal.
- [ ] Comprobar el estado de carga y el error en tema claro y oscuro.
- [ ] Verificar el contraste del texto de error (mínimo 4.5:1).
- [ ] Verificar el flujo completo con teclado.
- [ ] Verificar que el foco vuelve al botón tras un error.
- [ ] Verificar `prefers-reduced-motion` si se añade alguna transición.

## 7. Verificación manual

- [ ] Abrir `/`, desplegar el menú de usuario y pulsar «Cerrar sesión».
- [ ] Repetir desde `/users`.
- [ ] Revisar en DevTools: `GET /sanctum/csrf-cookie`, `POST /api/v1/logout` → `204`.
- [ ] Confirmar la redirección a `/login`.
- [ ] Confirmar que `GET /api/v1/me` responde `401` después del cierre.
- [ ] Recargar `/` y comprobar la redirección a `/login?next=%2F`.
- [ ] Iniciar sesión con `remember`, cerrar sesión, reiniciar el navegador y comprobar que no vuelve a entrar.
- [ ] Detener el backend, intentar cerrar sesión y comprobar el error sin redirección.
- [ ] Reiniciar el backend y reintentar el cierre.
- [ ] Simular un token CSRF inválido y comprobar el refresco y el reintento.
- [ ] Pulsar varias veces el botón y confirmar una sola petición.
- [ ] Cerrar el desplegable con Escape durante la petición y comprobar el comportamiento del error.
- [ ] Comprobar que `login_attempts` no recibe filas nuevas.
- [ ] Comprobar 1440 px y 390 px.
- [ ] Comprobar que otras pestañas reciben `401` en su siguiente petición o recarga.

## 8. Checks finales

- [ ] `npm run lint`.
- [ ] `npm run typecheck`.
- [ ] `npm run build` con Node 22 LTS.
- [ ] `vendor/bin/pint --dirty --format agent`.
- [ ] `composer run types:check`.
- [ ] `composer run test`.
- [ ] Confirmar que no se añadieron dependencias.
- [ ] Confirmar que no se añadieron variables de entorno.
- [ ] Confirmar que no se añadieron migraciones ni modelos.
- [ ] Confirmar que no se modifican `/login`, `/demo`, `/old` ni `frontend/samples/`.

## 9. Documentación

- [ ] Actualizar `spec/constitution/roadmap.md` al completar la feature.
- [ ] Actualizar `spec/README.md` con el estado de la feature.
- [ ] Actualizar `AGENTS.md` para reflejar que el cierre de sesión ya está definido e implementado.
- [ ] Actualizar la línea de autenticación de `spec/constitution/tech-stack.md`.
- [ ] Actualizar `README.md`: retirar «Cerrar sesión» de las acciones sin funcionalidad y ajustar los siguientes pasos.
- [ ] Documentar en `plan.md` o `spec.md` cualquier decisión que cambie durante la implementación.
