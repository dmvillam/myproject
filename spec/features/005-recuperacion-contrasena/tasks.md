# Tareas · 005 Recuperación de contraseña

> **Estado:** planificada. Nada marcado hasta recibir la orden de ejecución.
>
> Referencias: [`spec.md`](./spec.md) y [`plan.md`](./plan.md). Depende de 004 para reutilizar `RevokeUserSessions`, `apiWrite` y `getValidationErrors`.

## 1. Aprobaciones y decisiones

- [ ] Aprobar la numeración 005 y el nombre `005-recuperacion-contrasena`.
- [ ] Aprobar los endpoints públicos `POST /api/v1/forgot-password` y `POST /api/v1/reset-password` (`D-1`).
- [ ] Aprobar la respuesta genérica sin enumeración (`D-2`).
- [ ] Aprobar el enlace al frontend y la notificación propia (`D-3`, `D-4`).
- [ ] Aprobar la caducidad de 60 minutos y los límites 5/min y 10/min (`D-5`).
- [ ] Aprobar la revocación de sesiones y la rotación de `remember_token` (`D-7`).
- [ ] Aprobar la política de contraseña de 004: mínimo 8, máximo 255 y confirmación (`D-8`).
- [ ] Aprobar la superficie de autenticación clara en ambos temas (`D-10`).
- [ ] Confirmar que las invitaciones para cuentas creadas desde el panel quedan fuera de 005.

## 2. Backend · configuración

- [ ] Añadir `frontend_url` a `config/app.php` leyendo `FRONTEND_URL`.
- [ ] Confirmar que `FRONTEND_URL` coincide con el origen real del frontend.
- [ ] Añadir los limitadores `password-forgot` y `password-reset` en `AppServiceProvider`.
- [ ] Confirmar `expire => 60` y `throttle => 60` en `config/auth.php`.
- [ ] Documentar Mailpit en `README.md` (instalación, `.env`, `config:clear`, prueba con tinker).
- [ ] Mantener `MAIL_MAILER=log` en `.env.example` y Mailpit solo en `.env` local.
- [ ] Alinear `APP_NAME`/`MAIL_FROM_NAME` con la marca visible o documentar la diferencia en el pie del correo.

## 3. Backend · notificación y correo

- [ ] Crear `App\Notifications\ResetPasswordNotification` con `token` público.
- [ ] Implementar `toMail` con asunto «Restablece tu contraseña» y URL de `config('app.frontend_url')`.
- [ ] Añadir la vista HTML `resources/views/emails/reset-password.blade.php` con la paleta en hex inline.
- [ ] Añadir la vista de texto `resources/views/emails/reset-password-text.blade.php`.
- [ ] Incluir nombre, explicación, caducidad, aviso de ignorar y URL de respaldo.
- [ ] Sobrescribir `User::sendPasswordResetNotification`.
- [ ] Verificar que el correo no contiene imágenes externas ni variables CSS.

## 4. Backend · forgot password

- [ ] Crear `ForgotPasswordRequest` con correo obligatorio, formato, máximo y normalización.
- [ ] Añadir los mensajes en español del contrato.
- [ ] Implementar `PasswordResetController::sendLink` con `Password::broker()->sendResetLink` dentro de `try/catch`.
- [ ] Registrar el fallo de transporte sin token ni datos sensibles y devolver el mismo `200`.
- [ ] Devolver `200` genérico para existente, inexistente y throttle del broker.
- [ ] Registrar `POST /api/v1/forgot-password` con `throttle:password-forgot`.
- [ ] Crear `ForgotPasswordTest` con todos los casos de la spec.
- [ ] Comprobar que la respuesta no incluye token, id, nombre ni indicios de existencia.
- [ ] Comprobar que un fallo de transporte de correo sigue devolviendo `200`.
- [ ] Comprobar que el token se guarda con hash en `password_reset_tokens`.

## 5. Backend · reset password

- [ ] Crear `ResetPasswordRequest` con token, correo, contraseña y confirmación.
- [ ] Añadir los mensajes de la matriz de errores.
- [ ] Implementar `PasswordResetController::reset` con `Password::broker()->reset`.
- [ ] En el callback: guardar contraseña, rotar `remember_token` y llamar a `RevokeUserSessions`.
- [ ] Mapear token inválido, caducado, usado o correo inexistente a `422` con clave `token`.
- [ ] Registrar `POST /api/v1/reset-password` con `throttle:password-reset`.
- [ ] Crear `ResetPasswordTest` con todos los casos de la spec.
- [ ] Probar token válido, caducado, reutilizado y correo inexistente.
- [ ] Probar que la contraseña anterior falla y la nueva funciona.
- [ ] Probar la rotación de `remember_token` y el borrado de sesiones.

## 6. Backend · purga

- [ ] Crear el comando `password-reset:prune` con opción `--hours=24`.
- [ ] Programarlo a diario en `routes/console.php` con `withoutOverlapping`.
- [ ] Crear `PrunePasswordResetTokensTest` con filas antiguas y recientes.
- [ ] Comprobar que la salida indica cuántos tokens se eliminaron.

## 7. Backend · cierre

- [ ] Ejecutar `vendor/bin/pint --dirty --format agent`.
- [ ] Ejecutar `composer run types:check`.
- [ ] Ejecutar `php artisan test --compact tests/Feature/Api/V1/Auth`.
- [ ] Ejecutar `composer run test`.
- [ ] Revisar `php artisan route:list --path=api` y confirmar las dos rutas nuevas.
- [ ] Confirmar que `/login`, `/me` y `/logout` mantienen su comportamiento.

## 8. Frontend · shell de autenticación

- [ ] Mover `app/login/` a `app/(auth)/login/` sin cambiar la URL.
- [ ] Mover `login.module.css` a `app/(auth)/auth.module.css` y actualizar imports.
- [ ] Crear `app/(auth)/layout.tsx` con el fondo, la marca desde `env.brand` y la tarjeta.
- [ ] Añadir un color de respaldo al fondo por si la imagen remota no carga.
- [ ] Ajustar `login/page.tsx` para que solo aporte icono, título, subtítulo y formulario.
- [ ] Verificar que `/login` se ve igual a 1440 y 390 px.
- [ ] Confirmar que `/login` sigue siendo público y que `(app)` sigue protegido.

## 9. Frontend · enlace y cliente de API

- [ ] Añadir «¿Olvidaste tu contraseña?» en la fila de opciones de `LoginForm`.
- [ ] Usar `next/link` y una clase `.forgotLink` con la paleta.
- [ ] Permitir que `.options` haga wrap a 390 px.
- [ ] Crear `lib/password-reset.ts` con `requestPasswordReset` y `resetPassword`.
- [ ] Reutilizar `ensureCsrfCookie`, `apiFetch` y el reintento único en `419`.
- [ ] No guardar el token en `localStorage` ni `sessionStorage`.

## 10. Frontend · forgot password

- [ ] Crear `app/(auth)/forgot-password/page.tsx` con metadatos y `noindex`.
- [ ] Crear `ForgotPasswordForm` con correo, validación y estados de carga/error/éxito.
- [ ] Mostrar el mensaje genérico tanto para correo existente como inexistente.
- [ ] Añadir «Volver a iniciar sesión» y «Probar con otro correo».
- [ ] Mapear `422`, `429`, `419` persistente y errores de red.
- [ ] Anunciar el éxito con `role="status"` y los errores generales con `role="alert"`.

## 11. Frontend · reset password

- [ ] Crear `app/(auth)/reset-password/page.tsx` con `Suspense` alrededor del formulario.
- [ ] Añadir metadatos con `noindex` y `referrer: "no-referrer"`.
- [ ] Leer `token` y `email` con `useSearchParams`.
- [ ] Mostrar el correo en solo lectura y los campos de contraseña y confirmación.
- [ ] Implementar mostrar/ocultar y `autoComplete="new-password"`.
- [ ] Añadir el estado de enlace inválido con enlace a `/forgot-password`.
- [ ] Mapear `422` de token/correo al estado inválido y `422` de contraseña a los campos.
- [ ] Mapear `429`, `419` persistente y errores de red.
- [ ] Mostrar el éxito con enlace a `/login`.
- [ ] Limpiar el token de la URL visible al terminar con `history.replaceState`.

## 12. Frontend · estilos, accesibilidad y responsive

- [ ] Añadir `.submitAction` con `--brand-active`, `--brand-active-hover` y `--on-action`.
- [ ] Añadir esos tokens en `:root` y `[data-theme="dark"]` si 004 no los ha creado.
- [ ] Añadir `.forgotLink`, `.authLink`, `.success`, `.hint` y `.invalidLink`.
- [ ] Mantener la superficie de autenticación clara en ambos temas (D-10).
- [ ] Revisar foco al primer error y foco en el estado inválido.
- [ ] Revisar etiquetas, `aria-invalid`, `aria-describedby`, `aria-busy` y `aria-pressed`.
- [ ] Revisar contraste del botón azul y de los enlaces.
- [ ] Comprobar 1440 y 390 px, teclado, lector de pantalla y `prefers-reduced-motion`.
- [ ] Confirmar que el token no se filtra por `Referer` ni queda en la URL tras el éxito.

## 13. Verificación final

- [ ] `npm run lint`.
- [ ] `npm run typecheck`.
- [ ] `npm run build` con Node 22 LTS.
- [ ] Flujo completo manual con Mailpit: solicitud, correo, enlace, reset y login.
- [ ] Correo inexistente: misma respuesta y sin correo.
- [ ] Token caducado, reutilizado y manipulado: estado inválido.
- [ ] Rate limits: `429` con `Retry-After` en forgot y reset.
- [ ] Purga: tokens de más de 24 horas eliminados.
- [ ] Confirmar que no se añadieron dependencias.
- [ ] Confirmar que no se tocaron `frontend/samples/`, `spec_template/`, `/demo` ni `/old`.
- [ ] Actualizar `README.md`, `spec/README.md` y `spec/constitution/roadmap.md`.
- [ ] Marcar este checklist y resumir el resultado.
