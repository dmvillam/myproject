# Tareas · 001 Login por API

> **Estado:** implementada en local. Las pruebas automatizadas y las comprobaciones de API pasan; queda pendiente la validación manual en navegador (sección 12).

## 1. Aprobaciones y preparación

- [x] Aprobar el enfoque Sanctum SPA con cookies de sesión.
- [x] Aprobar la instalación de `laravel/sanctum`.
- [x] Confirmar que frontend y backend compartirán sitio en producción: mismo origen (`https://mysite.com` y `https://mysite.com/api/v1`).
- [x] Confirmar si se mantiene la composición visual actual del login.
- [x] Confirmar los nombres de las variables de entorno.
- [x] Definir la retención de `login_attempts` y quién podrá consultarla: 90 días por defecto, purga diaria y acceso directo solo para el equipo técnico.

## 2. Base de datos y entorno backend

- [x] Crear la base MySQL `myproject` con `utf8mb4` y `utf8mb4_unicode_ci`.
- [x] Actualizar `backend/.env` con la conexión MySQL local.
- [x] Actualizar `backend/.env.example` con las variables de base de datos, `APP_URL`, `FRONTEND_URL`, Sanctum y sesión.
- [x] Verificar que `php -v` sea 8.3 o superior.
- [x] Verificar que la migración de `users` exista y que el admin se cree en esa tabla.
- [x] Ejecutar `php artisan config:clear`.

## 3. Sanctum y configuración de API

- [x] Ejecutar `php artisan install:api --no-interaction`.
- [x] Verificar que exista `backend/routes/api.php`.
- [x] Publicar o ajustar `backend/config/sanctum.php` si `install:api` no lo deja configurado.
- [x] Publicar o crear `backend/config/cors.php`.
- [x] Configurar CORS con el origen exacto de `FRONTEND_URL` y `supports_credentials=true`.
- [x] Añadir `$middleware->statefulApi();` en `backend/bootstrap/app.php`.
- [x] Añadir `HasApiTokens` al modelo `User`.
- [x] Ejecutar `php artisan migrate` sobre `myproject`.

## 4. Modelo de auditoría `login_attempts`

- [x] Crear la migración `create_login_attempts_table`.
- [x] Añadir `id`, `user_id` nullable, `email`, `ip_address`, `user_agent`, `successful`, `remember` y `created_at`.
- [x] Definir la FK `user_id` a `users.id` con `nullOnDelete`.
- [x] Añadir índices `(user_id, created_at)`, `(email, created_at)` y `created_at`.
- [x] No añadir `updated_at`: la tabla es append-only.
- [x] Crear el modelo `LoginAttempt`.
- [x] Añadir la relación `User::loginAttempts()`.
- [x] Crear `LoginAttemptFactory`.
- [x] Verificar que no existan columnas para contraseña, tokens, cookies o IDs de sesión.
- [x] Ejecutar `php artisan migrate`.

## 5. Usuario administrador

- [x] Crear `backend/database/seeders/AdminUserSeeder.php`.
- [x] Usar `updateOrCreate` para que el seeder sea idempotente.
- [x] Crear `admin@my.project` con nombre `Administrador`.
- [x] Asignar la contraseña `12345678` y dejar que el cast `hashed` la cifre.
- [x] Marcar `email_verified_at` con la fecha actual.
- [x] Limitar el seeder a `local` y `testing`.
- [x] Actualizar `DatabaseSeeder` para llamar al seeder del admin y no crear el usuario de prueba.
- [x] Ejecutar `php artisan db:seed --class=AdminUserSeeder`.
- [x] Verificar el hash con `Hash::check('12345678', $user->password)`.

## 6. Backend: login y sesión

- [x] Crear `LoginRequest` con validación de `email`, `password` y `remember`.
- [x] Normalizar el correo a minúsculas y recortar espacios.
- [x] Crear `UserResource` con `id`, `name` y `email`.
- [x] Crear `Api/V1/AuthController` con `store` y `me`.
- [x] Implementar `Auth::attempt` con la bandera `remember`.
- [x] Registrar en `login_attempts` el login correcto con `successful = true`.
- [x] Registrar en `login_attempts` el login fallido con `successful = false`.
- [x] Resolver `user_id` por correo si el usuario existe; usar `null` si no.
- [x] Guardar `email`, `ip_address`, `user_agent` truncado y `remember`.
- [x] No guardar contraseña, tokens, cookies ni ID de sesión.
- [x] Regenerar la sesión tras un login correcto.
- [x] Devolver `401` genérico para credenciales incorrectas.
- [x] Devolver `422` para validación y `429` para el límite.
- [x] Definir el rate limiter `login` en `AppServiceProvider`.
- [x] Crear las rutas `POST /api/v1/login` y `GET /api/v1/me`.
- [x] Proteger `/me` con `auth:sanctum`.
- [x] Verificar que no se devuelvan campos sensibles.

## 7. Tests de backend

- [x] Crear `tests/Feature/Api/V1/Auth/LoginTest.php`.
- [x] Probar login correcto y datos públicos.
- [x] Probar `remember=true` y emisión de la cookie persistente.
- [x] Probar credenciales incorrectas con `401`.
- [x] Probar validación con `422`.
- [x] Probar el límite de intentos con `429`.
- [x] Crear `tests/Feature/Api/V1/Auth/MeTest.php`.
- [x] Probar `/me` con `401` y `200`.
- [x] Crear `tests/Feature/Api/V1/Auth/LoginAttemptTest.php`.
- [x] Probar que un login correcto crea una fila con `successful = true`.
- [x] Probar que un login fallido crea una fila con `successful = false`.
- [x] Probar que un correo inexistente deja `user_id = null`.
- [x] Probar que no se guardan contraseñas, tokens ni IDs de sesión.
- [x] Probar la relación `User::loginAttempts()`.
- [x] Probar que `422` y `429` no crean filas.
- [x] Probar el seeder y su idempotencia.
- [x] Ejecutar `php artisan test --compact tests/Feature/Api/V1/Auth`.
- [x] Ejecutar `composer run test`.

## 8. Frontend: configuración centralizada

- [x] Crear `frontend/config/env.ts`.
- [x] Leer `NEXT_PUBLIC_APP_URL` y `NEXT_PUBLIC_BACKEND_URL`.
- [x] Validar URLs y quitar barras finales.
- [x] Derivar `apiUrl` y `csrfUrl`.
- [x] Fallar con un mensaje claro si falta una variable.
- [x] Crear `frontend/.env.example`.
- [x] Crear `frontend/.env.local` con los valores locales.
- [x] Ajustar `.gitignore` para versionar `.env.example` y seguir ignorando `.env.local`.

## 9. Frontend: cliente API y autenticación

- [x] Crear `frontend/lib/api.ts`.
- [x] Implementar `getCookie`, `ensureCsrfCookie` y `apiFetch`.
- [x] Enviar `credentials: "include"` en todas las llamadas.
- [x] Añadir `X-XSRF-TOKEN` cuando exista la cookie.
- [x] Normalizar errores con estado y payload.
- [x] Crear `frontend/lib/auth.ts` con `login` y `me`.
- [x] Definir los tipos `AuthUser` y `LoginPayload`.

## 10. Frontend: formulario de login

- [x] Extraer `LoginForm.tsx` como Client Component.
- [x] Conectar correo, contraseña y `remember`.
- [x] Añadir validación cliente accesible.
- [x] Implementar mostrar/ocultar contraseña.
- [x] Llamar a `ensureCsrfCookie` antes del `POST`.
- [x] Gestionar `200`, `401`, `422`, `429`, red y `5xx`.
- [x] Deshabilitar el botón y mostrar carga durante el envío.
- [x] Anunciar errores con `aria-live`.
- [x] Enfocar el primer campo inválido.
- [x] Traducir el copy al español.
- [x] Retirar temporalmente controles sin funcionalidad (recuperación y sociales).
- [x] Actualizar metadatos de la página.
- [x] Implementar la vuelta segura a `next`.

## 11. Frontend: protección de rutas

- [x] Mover el dashboard a `frontend/app/(app)/page.tsx`.
- [x] Crear `frontend/app/(app)/layout.tsx`.
- [x] Crear `AuthGuard` como Client Component.
- [x] Consultar `me()` al montar.
- [x] Mostrar carga accesible sin renderizar el dashboard.
- [x] Redirigir a `/login?next=...` en `401`.
- [x] Mostrar error con reintento ante fallo de red.
- [x] Validar `next` y evitar bucles con `/login`.
- [x] Confirmar que la API sigue siendo la autoridad y devuelve `401`.

## 12. Verificación manual

Las comprobaciones de API, cookies, CORS y auditoría se validaron con peticiones reales a `http://localhost:8000`; las de interfaz quedan pendientes de navegador.

- [ ] Abrir `/` sin sesión y comprobar la redirección.
- [ ] Iniciar sesión con el admin y volver a `/`.
- [ ] Recargar y comprobar que la sesión sigue activa.
- [ ] Probar `remember` tras reiniciar el navegador.
- [ ] Probar credenciales incorrectas.
- [ ] Probar campos vacíos.
- [ ] Probar el sexto intento y el mensaje de espera.
- [x] Revisar `login_attempts` tras un login correcto: `successful = true`, `user_id`, correo, IP, User-Agent y `remember`.
- [x] Revisar `login_attempts` tras un login fallido: `successful = false` y sin datos sensibles.
- [x] Confirmar que `422` y `429` no crean filas.
- [ ] Probar `next` malicioso o externo en el navegador.
- [x] Revisar cookies en DevTools: `HttpOnly`, `SameSite`, `Secure` en producción.
- [x] Revisar CORS y preflight contra `http://localhost:3000`.
- [ ] Probar el flujo real bajo XAMPP en `http://localhost/myproject`.
- [ ] Probar 390 px y 1440 px.
- [ ] Verificar foco visible y navegación con teclado.
- [x] Confirmar que no hay credenciales en `localStorage` ni `sessionStorage`.

## 13. Checks finales y documentación

- [x] `npm run lint`.
- [x] `npm run typecheck`.
- [x] `npm run build` (generó el export; este entorno usa Node 26).
- [x] `vendor/bin/pint --dirty --format agent`.
- [x] `composer run types:check`.
- [x] `composer run test`.
- [x] Actualizar `spec/constitution/roadmap.md` al completar la feature.
- [x] Actualizar `spec/constitution/tech-stack.md` con la decisión de autenticación y el modelo `login_attempts`.
- [x] Documentar las variables de entorno en `README.md` si cambia el arranque local.
- [x] Documentar la retención y el acceso a `login_attempts`.

## 14. Retención de la auditoría

- [x] Crear `backend/config/login_attempts.php` con `retention_days` desde `LOGIN_ATTEMPTS_RETENTION_DAYS`.
- [x] Añadir `LOGIN_ATTEMPTS_RETENTION_DAYS=90` a `backend/.env` y `.env.example`.
- [x] Implementar `MassPrunable` y `prunable()` en `LoginAttempt`.
- [x] Caer al valor por defecto si el periodo configurado es inválido.
- [x] Programar `model:prune` para `LoginAttempt` a diario en `routes/console.php`.
- [x] Crear `tests/Feature/Api/V1/Auth/LoginAttemptRetentionTest.php`.
- [x] Verificar `php artisan schedule:list`.
- [x] Documentar el acceso restringido y la ausencia de endpoint público.
- [x] Documentar el requisito de ejecutar el scheduler en producción.
