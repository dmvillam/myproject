# Tareas · 001 Login por API

> **No ejecutar todavía.** Las tareas se activan cuando se aprueben la spec y el plan, incluida la dependencia `laravel/sanctum`.

## 1. Aprobaciones y preparación

- [ ] Aprobar el enfoque Sanctum SPA con cookies de sesión.
- [ ] Aprobar la instalación de `laravel/sanctum`.
- [ ] Confirmar que frontend y backend compartirán sitio en producción.
- [ ] Confirmar si se mantiene la composición visual actual del login.
- [ ] Confirmar los nombres de las variables de entorno.

## 2. Base de datos y entorno backend

- [ ] Crear la base MySQL `myproject` con `utf8mb4` y `utf8mb4_unicode_ci`.
- [ ] Actualizar `backend/.env` con la conexión MySQL local.
- [ ] Actualizar `backend/.env.example` con las variables de base de datos, `APP_URL`, `FRONTEND_URL`, Sanctum y sesión.
- [ ] Verificar que `php -v` sea 8.3 o superior.
- [ ] Ejecutar `php artisan config:clear`.

## 3. Sanctum y configuración de API

- [ ] Ejecutar `php artisan install:api --no-interaction`.
- [ ] Verificar que exista `backend/routes/api.php`.
- [ ] Publicar o ajustar `backend/config/sanctum.php` si `install:api` no lo deja configurado.
- [ ] Publicar o crear `backend/config/cors.php`.
- [ ] Configurar CORS con el origen exacto de `FRONTEND_URL` y `supports_credentials=true`.
- [ ] Añadir `$middleware->statefulApi();` en `backend/bootstrap/app.php`.
- [ ] Añadir `HasApiTokens` al modelo `User`.
- [ ] Ejecutar `php artisan migrate` sobre `myproject`.

## 4. Usuario administrador

- [ ] Crear `backend/database/seeders/AdminUserSeeder.php`.
- [ ] Usar `updateOrCreate` para que el seeder sea idempotente.
- [ ] Crear `admin@my.project` con nombre `Administrador`.
- [ ] Asignar la contraseña `12345678` y dejar que el cast `hashed` la cifre.
- [ ] Marcar `email_verified_at` con la fecha actual.
- [ ] Limitar el seeder a `local` y `testing`.
- [ ] Actualizar `DatabaseSeeder` para llamar al seeder del admin y no crear el usuario de prueba.
- [ ] Ejecutar `php artisan db:seed --class=AdminUserSeeder`.
- [ ] Verificar el hash con `Hash::check('12345678', $user->password)`.

## 5. Backend: login y sesión

- [ ] Crear `LoginRequest` con validación de `email`, `password` y `remember`.
- [ ] Normalizar el correo a minúsculas y recortar espacios.
- [ ] Crear `UserResource` con `id`, `name` y `email`.
- [ ] Crear `Api/V1/AuthController` con `store` y `me`.
- [ ] Implementar `Auth::attempt` con la bandera `remember`.
- [ ] Regenerar la sesión tras un login correcto.
- [ ] Devolver `401` genérico para credenciales incorrectas.
- [ ] Devolver `422` para validación y `429` para el límite.
- [ ] Definir el rate limiter `login` en `AppServiceProvider`.
- [ ] Crear las rutas `POST /api/v1/login` y `GET /api/v1/me`.
- [ ] Proteger `/me` con `auth:sanctum`.
- [ ] Verificar que no se devuelvan campos sensibles.

## 6. Tests de backend

- [ ] Crear `tests/Feature/Api/V1/Auth/LoginTest.php`.
- [ ] Probar login correcto y datos públicos.
- [ ] Probar `remember=true` y emisión de la cookie persistente.
- [ ] Probar credenciales incorrectas con `401`.
- [ ] Probar validación con `422`.
- [ ] Probar el límite de intentos con `429`.
- [ ] Crear `tests/Feature/Api/V1/Auth/MeTest.php`.
- [ ] Probar `/me` con `401` y `200`.
- [ ] Probar el seeder y su idempotencia.
- [ ] Ejecutar `php artisan test --compact --filter=Login`.
- [ ] Ejecutar `composer run test`.

## 7. Frontend: configuración centralizada

- [ ] Crear `frontend/config/env.ts`.
- [ ] Leer `NEXT_PUBLIC_APP_URL` y `NEXT_PUBLIC_BACKEND_URL`.
- [ ] Validar URLs y quitar barras finales.
- [ ] Derivar `apiUrl` y `csrfUrl`.
- [ ] Fallar con un mensaje claro si falta una variable.
- [ ] Crear `frontend/.env.example`.
- [ ] Crear `frontend/.env.local` con los valores locales.
- [ ] Ajustar `.gitignore` para versionar `.env.example` y seguir ignorando `.env.local`.

## 8. Frontend: cliente API y autenticación

- [ ] Crear `frontend/lib/api.ts`.
- [ ] Implementar `getCookie`, `ensureCsrfCookie` y `apiFetch`.
- [ ] Enviar `credentials: "include"` en todas las llamadas.
- [ ] Añadir `X-XSRF-TOKEN` cuando exista la cookie.
- [ ] Normalizar errores con estado y payload.
- [ ] Crear `frontend/lib/auth.ts` con `login` y `me`.
- [ ] Definir los tipos `AuthUser` y `LoginPayload`.

## 9. Frontend: formulario de login

- [ ] Extraer `LoginForm.tsx` como Client Component.
- [ ] Conectar correo, contraseña y `remember`.
- [ ] Añadir validación cliente accesible.
- [ ] Implementar mostrar/ocultar contraseña.
- [ ] Llamar a `ensureCsrfCookie` antes del `POST`.
- [ ] Gestionar `200`, `401`, `422`, `429`, red y `5xx`.
- [ ] Deshabilitar el botón y mostrar carga durante el envío.
- [ ] Anunciar errores con `aria-live`.
- [ ] Enfocar el primer campo inválido.
- [ ] Traducir el copy al español.
- [ ] Retirar temporalmente controles sin funcionalidad (recuperación y sociales).
- [ ] Actualizar metadatos de la página.
- [ ] Implementar la vuelta segura a `next`.

## 10. Frontend: protección de rutas

- [ ] Mover el dashboard a `frontend/app/(app)/page.tsx`.
- [ ] Crear `frontend/app/(app)/layout.tsx`.
- [ ] Crear `AuthGuard` como Client Component.
- [ ] Consultar `me()` al montar.
- [ ] Mostrar carga accesible sin renderizar el dashboard.
- [ ] Redirigir a `/login?next=...` en `401`.
- [ ] Mostrar error con reintento ante fallo de red.
- [ ] Validar `next` y evitar bucles con `/login`.
- [ ] Confirmar que la API sigue siendo la autoridad y devuelve `401`.

## 11. Verificación manual

- [ ] Abrir `/` sin sesión y comprobar la redirección.
- [ ] Iniciar sesión con el admin y volver a `/`.
- [ ] Recargar y comprobar que la sesión sigue activa.
- [ ] Probar `remember` tras reiniciar el navegador.
- [ ] Probar credenciales incorrectas.
- [ ] Probar campos vacíos.
- [ ] Probar el sexto intento y el mensaje de espera.
- [ ] Probar `next` malicioso o externo.
- [ ] Revisar cookies en DevTools: `HttpOnly`, `SameSite`, `Secure` en producción.
- [ ] Revisar CORS y preflight contra `http://localhost:3000`.
- [ ] Probar el flujo real bajo XAMPP en `http://localhost/myproject`.
- [ ] Probar 390 px y 1440 px.
- [ ] Verificar foco visible y navegación con teclado.
- [ ] Confirmar que no hay credenciales en `localStorage` ni `sessionStorage`.

## 12. Checks finales y documentación

- [ ] `npm run lint`.
- [ ] `npm run typecheck`.
- [ ] `npm run build` con Node 22.
- [ ] `vendor/bin/pint --dirty --format agent`.
- [ ] `composer run types:check`.
- [ ] `composer run test`.
- [ ] Actualizar `spec/constitution/roadmap.md` al completar la feature.
- [ ] Actualizar `spec/constitution/tech-stack.md` con la decisión de autenticación.
- [ ] Documentar las variables de entorno en `README.md` si cambia el arranque local.
