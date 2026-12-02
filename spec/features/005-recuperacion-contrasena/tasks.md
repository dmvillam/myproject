# Tareas · 005 Recuperación de contraseña

> **Estado:** implementada. Endpoints, notificación, vistas de correo, purga, pantallas públicas y tests completados. Queda pendiente la comprobación manual del flujo con Mailpit y la revisión visual en navegador.
>
> Referencias: [`spec.md`](./spec.md) y [`plan.md`](./plan.md). Depende de 004 para reutilizar `RevokeUserSessions`, `apiWrite` y `getValidationErrors`.

## 1. Aprobaciones y decisiones

- [x] Aprobar la numeración 005 y el nombre `005-recuperacion-contrasena`.
- [x] Aprobar los endpoints públicos `POST /api/v1/forgot-password` y `POST /api/v1/reset-password` (`D-1`).
- [x] Aprobar la respuesta genérica sin enumeración (`D-2`).
- [x] Aprobar el enlace al frontend y la notificación propia (`D-3`, `D-4`).
- [x] Aprobar la caducidad de 60 minutos y los límites 5/min y 10/min (`D-5`).
- [x] Aprobar la revocación de sesiones y la rotación de `remember_token` (`D-7`).
- [x] Aprobar la política de contraseña de 004: mínimo 8, máximo 255 y confirmación (`D-8`).
- [x] Aprobar la superficie de autenticación clara en ambos temas (`D-10`).
- [x] Confirmar que las invitaciones para cuentas creadas desde el panel quedan fuera de 005.

## 2. Backend · configuración

- [x] Añadir `frontend_url` a `config/app.php` leyendo `FRONTEND_URL`.
- [x] Confirmar que `FRONTEND_URL` coincide con el origen real del frontend.
- [x] Añadir los limitadores `password-forgot` y `password-reset` en `AppServiceProvider`.
- [x] Confirmar `expire => 60` y `throttle => 60` en `config/auth.php`.
- [x] Documentar Mailpit en `README.md` (instalación, `.env`, `config:clear`, prueba con tinker).
- [x] Mantener `MAIL_MAILER=log` en `.env.example` y Mailpit solo en `.env` local.
- [x] Alinear `APP_NAME`/`MAIL_FROM_NAME` con la marca visible o documentar la diferencia en el pie del correo.

## 3. Backend · notificación y correo

- [x] Crear `App\Notifications\ResetPasswordNotification` con `token` público.
- [x] Implementar `toMail` con asunto «Restablece tu contraseña» y URL de `config('app.frontend_url')`.
- [x] Añadir la vista HTML `resources/views/emails/reset-password.blade.php` con la paleta en hex inline.
- [x] Añadir la vista de texto `resources/views/emails/reset-password-text.blade.php`.
- [x] Incluir nombre, explicación, caducidad, aviso de ignorar y URL de respaldo.
- [x] Sobrescribir `User::sendPasswordResetNotification`.
- [x] Verificar que el correo no contiene imágenes externas ni variables CSS.

## 4. Backend · forgot password

- [x] Crear `ForgotPasswordRequest` con correo obligatorio, formato, máximo y normalización.
- [x] Añadir los mensajes en español del contrato.
- [x] Implementar `PasswordResetController::sendLink` con `Password::broker()->sendResetLink` dentro de `try/catch`.
- [x] Registrar el fallo de transporte sin token ni datos sensibles y devolver el mismo `200`.
- [x] Devolver `200` genérico para existente, inexistente y throttle del broker.
- [x] Registrar `POST /api/v1/forgot-password` con `throttle:password-forgot`.
- [x] Crear `ForgotPasswordTest` con todos los casos de la spec.
- [x] Comprobar que la respuesta no incluye token, id, nombre ni indicios de existencia.
- [x] Comprobar que un fallo de transporte de correo sigue devolviendo `200`.
- [x] Comprobar que el token se guarda con hash en `password_reset_tokens`.

## 5. Backend · reset password

- [x] Crear `ResetPasswordRequest` con token, correo, contraseña y confirmación.
- [x] Añadir los mensajes de la matriz de errores.
- [x] Implementar `PasswordResetController::reset` con `Password::broker()->reset`.
- [x] En el callback: guardar contraseña, rotar `remember_token` y llamar a `RevokeUserSessions`.
- [x] Mapear token inválido, caducado, usado o correo inexistente a `422` con clave `token`.
- [x] Registrar `POST /api/v1/reset-password` con `throttle:password-reset`.
- [x] Crear `ResetPasswordTest` con todos los casos de la spec.
- [x] Probar token válido, caducado, reutilizado y correo inexistente.
- [x] Probar que la contraseña anterior falla y la nueva funciona.
- [x] Probar la rotación de `remember_token` y el borrado de sesiones.

## 6. Backend · purga

- [x] Crear el comando `password-reset:prune` con opción `--hours=24`.
- [x] Programarlo a diario en `routes/console.php` con `withoutOverlapping`.
- [x] Crear `PrunePasswordResetTokensTest` con filas antiguas y recientes.
- [x] Comprobar que la salida indica cuántos tokens se eliminaron.

## 7. Backend · cierre

- [x] Ejecutar `vendor/bin/pint --dirty --format agent`.
- [x] Ejecutar PHPStan (workaround del turbo en Windows: `php -d memory_limit=1G vendor/phpstan/phpstan/phpstan analyse --debug`).
- [x] Ejecutar `php artisan test --compact tests/Feature/Api/V1/Auth`.
- [x] Ejecutar Pint, PHPStan y la suite completa (`php artisan test`).
- [x] Revisar `php artisan route:list --path=api` y confirmar las dos rutas nuevas.
- [x] Confirmar que `/login`, `/me` y `/logout` mantienen su comportamiento.

## 8. Frontend · shell de autenticación

- [x] Mover `app/login/` a `app/(auth)/login/` sin cambiar la URL.
- [x] Mover `login.module.css` a `app/(auth)/auth.module.css` y actualizar imports.
- [x] Crear `app/(auth)/layout.tsx` con el fondo, la marca desde `env.brand` y la tarjeta.
- [x] Añadir un color de respaldo al fondo por si la imagen remota no carga.
- [x] Ajustar `login/page.tsx` para que solo aporte icono, título, subtítulo y formulario.
- [ ] Verificar que `/login` se ve igual a 1440 y 390 px.
- [x] Confirmar que `/login` sigue siendo público y que `(app)` sigue protegido.

## 9. Frontend · enlace y cliente de API

- [x] Añadir «¿Olvidaste tu contraseña?» en la fila de opciones de `LoginForm`.
- [x] Usar `next/link` y una clase `.forgotLink` con la paleta.
- [x] Permitir que `.options` haga wrap a 390 px.
- [x] Crear `lib/password-reset.ts` con `requestPasswordReset` y `resetPassword`.
- [x] Reutilizar `ensureCsrfCookie`, `apiFetch` y el reintento único en `419`.
- [x] No guardar el token en `localStorage` ni `sessionStorage`.

## 10. Frontend · forgot password

- [x] Crear `app/(auth)/forgot-password/page.tsx` con metadatos y `noindex`.
- [x] Crear `ForgotPasswordForm` con correo, validación y estados de carga/error/éxito.
- [x] Mostrar el mensaje genérico tanto para correo existente como inexistente.
- [x] Añadir «Volver a iniciar sesión» y «Probar con otro correo».
- [x] Mapear `422`, `429`, `419` persistente y errores de red.
- [x] Anunciar el éxito con `role="status"` y los errores generales con `role="alert"`.

## 11. Frontend · reset password

- [x] Crear `app/(auth)/reset-password/page.tsx` con `Suspense` alrededor del formulario.
- [x] Añadir metadatos con `noindex` y `referrer: "no-referrer"`.
- [x] Leer `token` y `email` con `useSearchParams`.
- [x] Mostrar el correo en solo lectura y los campos de contraseña y confirmación.
- [x] Implementar mostrar/ocultar y `autoComplete="new-password"`.
- [x] Añadir el estado de enlace inválido con enlace a `/forgot-password`.
- [x] Mapear `422` de token/correo al estado inválido y `422` de contraseña a los campos.
- [x] Mapear `429`, `419` persistente y errores de red.
- [x] Mostrar el éxito con enlace a `/login`.
- [x] Limpiar el token de la URL visible al terminar con `history.replaceState`.

## 12. Frontend · estilos, accesibilidad y responsive

- [x] Añadir `.submitAction` con `--brand-active`, `--brand-active-hover` y `--on-action`.
- [x] Añadir esos tokens en `:root` y `[data-theme="dark"]` si 004 no los ha creado.
- [x] Añadir `.forgotLink`, `.authLink`, `.success`, `.hint` y `.invalidLink`.
- [x] Mantener la superficie de autenticación clara en ambos temas (D-10).
- [x] Revisar foco al primer error y foco en el estado inválido.
- [x] Revisar etiquetas, `aria-invalid`, `aria-describedby`, `aria-busy` y `aria-pressed`.
- [x] Revisar contraste del botón azul y de los enlaces.
- [ ] Comprobar 1440 y 390 px, teclado, lector de pantalla y `prefers-reduced-motion`.
- [x] Confirmar que el token no se filtra por `Referer` ni queda en la URL tras el éxito.

## 13. Verificación final

- [x] `npm run lint`.
- [x] `npm run typecheck`.
- [x] `npm run build` (en este entorno con Node 26; el export se generó correctamente).
- [ ] Flujo completo manual con Mailpit: solicitud, correo, enlace, reset y login.
- [x] Correo inexistente: misma respuesta y sin correo (cubierto por `ForgotPasswordTest`).
- [x] Token caducado, reutilizado y manipulado: estado inválido.
- [x] Rate limits: `429` con `Retry-After` en forgot y reset.
- [x] Purga: tokens de más de 24 horas eliminados.
- [x] Confirmar que no se añadieron dependencias.
- [x] Confirmar que no se tocaron `frontend/samples/`, `spec_template/`, `/demo` ni `/old`.
- [x] Actualizar `README.md`, `spec/README.md` y `spec/constitution/roadmap.md`.
- [x] Marcar este checklist y resumir el resultado.
