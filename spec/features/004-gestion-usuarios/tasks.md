# Tareas · 004 Gestión de usuarios

> **Modificada por 006:** el alta exige `role_id`, el detalle cambia el rol con `{field:"role_id", value:"<id>"}` y los tests de usuarios se actualizan. Ver [`../006-roles/tasks.md`](../006-roles/tasks.md).
>
> **Estado:** implementada y revisada en tres rondas. Backend, frontend y tests completados; la segunda revisión añadió soft delete con correo reutilizable, contraseña generada y enviada por correo, y toast de borrado; la tercera pulió su animación de entrada y salida. Quedan las comprobaciones manuales de navegador (1440, 1024, 760 y 390 px; claro y oscuro; teclado y lector de pantalla) y con Mailpit.
>
> Referencias: [`spec.md`](./spec.md) y [`plan.md`](./plan.md).

## 1. Aprobaciones y decisiones

- [x] Aprobar la numeración 004 y el nombre `004-gestion-usuarios`.
- [x] Aprobar el contrato en plural con `PATCH` parcial (`D-1`).
- [x] Aprobar la contraseña opcional generada por el backend y devuelta una sola vez (`D-2`). Sustituido en la revisión 2: siempre generada y enviada por correo.
- [x] Aprobar el acceso para cualquier usuario autenticado como deuda temporal (`D-3`).
- [x] Aprobar el cambio de contraseña desde el modal de detalle (`D-4`).
- [x] Aprobar el alta de cuentas como verificadas (`D-7`).
- [x] Confirmar el orden `id` descendente y la paginación por defecto de 10 (`D-6`, `D-9`).
- [x] Confirmar la revocación de sesiones al cambiar contraseña (`D-11`).
- [x] Confirmar que la contraseña de demostración `12345678` solo se usa en `local`/`testing`.
- [x] Aprobar la paleta de `/demo` como paleta oficial (registrada en `AGENTS.md` y `spec/constitution/tech-stack.md`).

## 2. Backend · listado

- [x] Crear `App\Http\Resources\UserAccountResource` con `id`, `name`, `email`, `email_verified`, `created_at`, `updated_at`.
- [x] Crear `ListUsersRequest` con `page` y `per_page` validados y mensajes en español.
- [x] Crear `Api\V1\UserController@index` con paginación y envoltorio `{users, meta}`.
- [x] Registrar `GET /api/v1/users` bajo `auth:sanctum`.
- [x] Añadir `ListUsersTest`: `401`, orden, página por defecto, `per_page` 25, valores inválidos, página fuera de rango, campos sensibles ausentes, fechas ISO y `email_verified`.
- [x] Ejecutar `php artisan test --compact tests/Feature/Api/V1/Users/ListUsersTest.php`.

## 3. Backend · alta

- [x] Crear `StoreUserRequest` con `name`, `email`, normalización y mensajes; `password` prohibida en la revisión 2.
- [x] Implementar `UserController@store`: `Str::password(16)`, `email_verified_at`, envío de `UserCredentialsNotification` y respuesta `201` con `email_sent`.
- [x] Registrar `POST /api/v1/users`.
- [x] Añadir `CreateUserTest`: `401`, alta con contraseña generada, contraseña prohibida, todas las validaciones, normalización, duplicado, hash, correo reutilizable tras soft delete, campos sensibles y login con la contraseña recibida.
- [x] Verificar que `password` nunca aparece en la respuesta.

## 4. Backend · edición

- [x] Crear `UpdateUserRequest` con campos opcionales, `Rule::unique()->ignore()` y `after()` para el cuerpo vacío.
- [x] Crear `App\Actions\RevokeUserSessions` con guarda para el driver `database`.
- [x] Implementar `UserController@update`: relleno parcial, `remember_token` y revocación al cambiar contraseña.
- [x] Registrar `PATCH /api/v1/users/{user}` con `->missing()` para el `404` en español.
- [x] Añadir `UpdateUserTest`: `401`, `404`, nombre, correo, duplicado, mismo correo, validaciones, contraseña, rotación de token, revocación de sesiones, `PATCH` vacío y campos sensibles.
- [x] Comprobar que un cambio de nombre o correo no rota `remember_token`.

## 5. Backend · borrado

- [x] Crear `DeleteUsersRequest` con `ids` y validaciones consolidadas bajo la clave `ids`.
- [x] Implementar `UserController@destroy` en transacción con `lockForUpdate` y respuesta `{deleted}`.
- [x] Registrar `DELETE /api/v1/users`.
- [x] Añadir `DeleteUsersTest`: `401`, uno, varios, todos los errores de `ids`, autoborrado, todo o nada y `login_attempts` con `user_id = null`.
- [x] Verificar que un `ids` inexistente no borra ninguna fila.

## 6. Backend · errores globales y seeder

- [x] Renderizar `AuthenticationException` como `401 {"message":"No autenticado."}` solo en `api/*`.
- [x] Confirmar que `/login`, `/me` y `/logout` mantienen su comportamiento y sus tests.
- [x] Crear `DemoUsersSeeder` con 35 usuarios, correos `demoNN@my.project`, estados mixtos e idempotencia.
- [x] Invocar `DemoUsersSeeder` desde `DatabaseSeeder` después de `AdminUserSeeder`.
- [x] Añadir `DemoUsersSeederTest`: 35, idempotencia, administrador intacto, guarda de entorno, correos únicos y estados mixtos.
- [x] Ejecutar `php artisan db:seed --class=DemoUsersSeeder` en local y comprobar 36 usuarios.

## 7. Backend · cierre

- [x] Ejecutar `vendor/bin/pint --dirty --format agent`.
- [x] Ejecutar PHPStan (workaround del turbo en Windows: `php -d memory_limit=1G vendor/phpstan/phpstan/phpstan analyse --debug`).
- [x] Ejecutar `php artisan test --compact tests/Feature/Api/V1/Users`.
- [x] Ejecutar Pint, PHPStan y la suite completa (`php artisan test`).
- [x] Revisar `php artisan route:list --path=api` y confirmar las cuatro rutas nuevas.

## 8. Frontend · capa de datos

- [x] Crear `lib/users.ts` con tipos, `PER_PAGE_OPTIONS`, `DEFAULT_PER_PAGE` y las cuatro llamadas.
- [x] Añadir a `lib/api.ts` `getValidationErrors`, `getErrorMessage` y `apiWrite` con reintento único en `419`.
- [x] Crear `lib/password.ts` con generación criptográfica, sin sesgo y con garantía de clases de caracteres.
- [x] Extender `lib/session.tsx` con `useSessionUpdater` sin romper `useSession`.
- [x] Eliminar `frontend/data/users.ts` y sus imports.
- [x] Confirmar que ningún componente conoce `snake_case` ni rutas de Laravel.

## 9. Frontend · estructura y cabecera

- [x] Convertir `/users` en Server Component que renderiza `UsersScreen`.
- [x] Crear `UsersScreen` con carga, `AbortController`, `requestId` y estados `loading`/`ready`/`error`.
- [x] Crear `UsersHeader` con el contador junto al subtítulo, singular/plural y botón «Nuevo usuario».
- [x] Añadir los iconos `plus` y `copy` a `Icon.tsx`.
- [x] Añadir los tokens que falten (`--brand-active`, `--brand-active-hover`, `--negative-strong`, `--on-action`, `--on-warning`) en `:root` y `[data-theme="dark"]`.
- [x] Usar `--brand-active` como foco de la UI nueva; la alineación global de `--focus` queda para la migración visual.
- [x] Crear `.button-action` con `--brand-active` y texto blanco; usarlo en «Nuevo usuario».
- [x] Añadir estilos de encabezado y comprobar el botón contra la paleta de `/demo`.
- [x] Comprobar el contador con `meta.total` y su estado de carga.

## 10. Frontend · tabla y paginación

- [x] Reescribir `UsersTable` como componente presentacional con `users`, `meta` y callbacks.
- [x] Adaptar `UserRow` a las acciones reales y a la fila propia.
- [x] Crear `UsersPagination` con rango, páginas, `aria-current` y selector 5/10/25/50/100.
- [x] Implementar la carga al cambiar de página y de tamaño; reiniciar a página 1 al cambiar el tamaño.
- [x] Limpiar la selección y la edición al paginar.
- [x] Implementar estados de vacío, error con «Reintentar» y sesión expirada.
- [x] Verificar que una página fuera de rango corrige a la última con datos.

## 11. Frontend · alta

- [x] Crear `UserCreateDialog` con `<dialog>` nativo, `showModal()` y foco inicial.
- [x] Maquetar nombre, correo y contraseña con etiquetas, ayudas y límites de 255.
- [x] Implementar «Generar», «Mostrar/Ocultar» y «Copiar».
- [x] Implementar validación local mínima y mapeo de errores por campo desde la API.
- [x] Implementar el envío pesimista con botón deshabilitado.
- [x] Implementar la vista de credenciales de un solo uso con copia de contraseña y de correo + contraseña.
- [x] Tras el alta, recargar la página 1, anunciar «Usuario creado.» y actualizar el contador.

## 12. Frontend · edición en línea

- [x] Reescribir `InlineEdit` con `draft`, `saving`, `error` y `onSubmit` asíncrono.
- [x] Persistir nombre y correo con `PATCH` y actualizar la fila con la respuesta.
- [x] Mantener el editor abierto y el valor escrito cuando la API devuelve `422`.
- [x] Cancelar con Escape sin petición.
- [x] Manejar `404` recargando la lista y anunciando que el usuario ya no existe.
- [x] Refrescar la sesión si el administrador edita su propio nombre o correo.

## 13. Frontend · detalle y contraseña

- [x] Añadir «Cambiar contraseña» al `UserDetailDialog`.
- [x] Crear `UserPasswordDialog` con generación, visibilidad, copia y validación.
- [x] Enviar `PATCH { password }` y anunciar «Contraseña actualizada.».
- [ ] Comprobar el flujo detalle → cambio de contraseña, el foco y el cierre con Escape.
- [x] Verificar que la contraseña anterior deja de funcionar.

## 14. Frontend · borrado

- [x] Crear `ConfirmDialog` reutilizable con botón de peligro, foco en «Cancelar» y estado pendiente.
- [x] Activar la papelera individual con confirmación y `DELETE` de un id.
- [x] Crear `UsersSelectionBar` con contador, «Borrar seleccionados» y «Cancelar selección».
- [x] Implementar el borrado múltiple con el mismo endpoint.
- [x] Deshabilitar la papelera de la cuenta propia con etiqueta accesible.
- [x] Reconciliar la página tras borrar y limpiar la selección.
- [x] Cerrar el detalle si el usuario mostrado se elimina.

## 15. Frontend · estilos, accesibilidad y responsive

- [x] Añadir estilos de selección, paginación, formularios, errores, credenciales y botón de peligro con tokens existentes.
- [x] Añadir `max-block-size`, scroll interno y `overscroll-behavior` a los diálogos.
- [x] Revisar `aria-live`, `aria-invalid`, `aria-describedby` y foco al primer error.
- [x] Revisar nombres accesibles de iconos y áreas de clic de 44 × 44 px.
- [x] Confirmar que la UI nueva no usa hex fuera de tokens y que el botón es azul, no verde.
- [ ] Comprobar el contraste del botón de alta y del botón de peligro en claro y oscuro.
- [ ] Comprobar 1440, 1024, 760 y 390 px en tema claro y oscuro.
- [ ] Comprobar navegación completa por teclado y con lector de pantalla.
- [x] Respetar `prefers-reduced-motion`.

## 16. Verificación final

- [x] `npm run lint`.
- [x] `npm run typecheck`.
- [x] `npm run build` (en este entorno con Node 26; el export se generó correctamente).
- [ ] Flujo completo manual contra la API local (alta, edición, contraseña, borrado individual y múltiple).
- [x] Confirmar que no se añadieron dependencias.
- [x] Confirmar que `frontend/data/users.ts` ya no existe y que no quedan referencias.
- [x] Revisar `git status` y que no se hayan tocado `frontend/samples/`, `spec_template/` ni `/demo`.
- [x] Actualizar `spec/README.md` y `spec/constitution/roadmap.md`.
- [x] Marcar este checklist y resumir el resultado.

## 17. Revisión 1 · correcciones de `prompt.md`

- [x] Añadir `PATCH` y `DELETE` a `allowed_methods` en `backend/config/cors.php` y documentar que el preflight bloqueaba el borrado.
- [x] Añadir un test de preflight CORS que comprueba `Access-Control-Allow-Methods` para `PATCH` y `DELETE`.
- [x] Alinear `.users-head` al fondo para bajar el botón «Nuevo usuario» en escritorio.
- [x] Quitar la edición en línea de `UserRow`, `UsersTable` y `UsersScreen`; la tabla queda de solo lectura.
- [x] Añadir edición de nombre y correo al `UserDetailDialog` con doble clic, Enter, `blur` y Escape.
- [x] Enviar `PATCH /api/v1/users/{id}` con `{field, value}` desde el modal mediante `updateUserField`.
- [x] Aceptar `{field, value}` en `UpdateUserRequest`, normalizarlo a `name`/`email` y mantener la validación y la unicidad.
- [x] Añadir tests de nombre/correo con `field`/`value`, `field` inválido y `value` ausente.
- [x] Actualizar `spec.md`, `plan.md` y este checklist con la revisión.
- [x] Verificar con Pint, PHPStan, `php artisan test --compact tests/Feature/Api/V1/Users`, lint, typecheck y build.
- [ ] Comprobar en navegador el borrado individual/múltiple y la edición desde el modal contra la API local.

## 18. Revisión 2 · correcciones de `prompt.md`

- [x] Añadir `deleted_at` a `users` y activar `SoftDeletes` en el modelo.
- [x] Sustituir el índice único global de `email` por uno parcial (SQLite/PostgreSQL) o una columna generada `active_email` (MySQL).
- [x] Ajustar `StoreUserRequest` y `UpdateUserRequest` para validar el correo único solo entre cuentas activas.
- [x] Hacer que `DELETE /api/v1/users` actualice `deleted_at` sin borrar la fila.
- [x] Actualizar tests de borrado, listado, login attempts y perfil para el soft delete.
- [x] Añadir tests de correo reutilizable y de exclusión de cuentas borradas.
- [x] Generar siempre la contraseña en `UserController@store` y prohibir `password` en el alta.
- [x] Crear `UserCredentialsNotification` y las vistas HTML/texto con el correo y la contraseña.
- [x] Devolver `email_sent` en el `201` y no devolver nunca la contraseña.
- [x] Quitar el campo de contraseña y los botones de generar/mostrar/copiar de `UserCreateDialog`.
- [x] Mostrar la confirmación de alta con el envío por correo y el aviso si falla.
- [x] Crear `UserToast` accesible, con autocierre y cierre manual.
- [x] Mostrar el toast tras borrar y para el resto de avisos de la pantalla.
- [x] Actualizar `spec.md`, `plan.md` y este checklist con la revisión.
- [x] Verificar migración en MySQL local, PHPUnit completo, Pint, PHPStan, lint, typecheck y build.
- [ ] Comprobar en navegador el toast, el alta con correo en Mailpit y el soft delete contra la API local.

## 19. Revisión 3 · animación del toast

- [x] Añadir transición de entrada desde opacidad 0 y 10 px por debajo de la posición final.
- [x] Añadir transición de salida hacia opacidad 0 y 10 px por debajo.
- [x] Autocierre a los 5 segundos y cierre anticipado con el botón «Cerrar aviso».
- [x] Evitar dobles cierres y respetar `prefers-reduced-motion`.
- [x] Actualizar spec, plan y checklist.
- [x] Verificar con lint, typecheck y build.
- [ ] Comprobar visualmente la animación en navegador, en claro y oscuro.
