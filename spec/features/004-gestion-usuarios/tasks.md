# Tareas · 004 Gestión de usuarios

> **Estado:** planificada. Nada marcado hasta recibir la orden de ejecución.
>
> Referencias: [`spec.md`](./spec.md) y [`plan.md`](./plan.md).

## 1. Aprobaciones y decisiones

- [ ] Aprobar la numeración 004 y el nombre `004-gestion-usuarios`.
- [ ] Aprobar el contrato en plural con `PATCH` parcial (`D-1`).
- [ ] Aprobar la contraseña opcional generada por el backend y devuelta una sola vez (`D-2`).
- [ ] Aprobar el acceso para cualquier usuario autenticado como deuda temporal (`D-3`).
- [ ] Aprobar el cambio de contraseña desde el modal de detalle (`D-4`).
- [ ] Aprobar el alta de cuentas como verificadas (`D-7`).
- [ ] Confirmar el orden `id` descendente y la paginación por defecto de 10 (`D-6`, `D-9`).
- [ ] Confirmar la revocación de sesiones al cambiar contraseña (`D-11`).
- [ ] Confirmar que la contraseña de demostración `12345678` solo se usa en `local`/`testing`.
- [ ] Aprobar la paleta de `/demo` como paleta oficial (registrada en `AGENTS.md` y `spec/constitution/tech-stack.md`).

## 2. Backend · listado

- [ ] Crear `App\Http\Resources\UserAccountResource` con `id`, `name`, `email`, `email_verified`, `created_at`, `updated_at`.
- [ ] Crear `ListUsersRequest` con `page` y `per_page` validados y mensajes en español.
- [ ] Crear `Api\V1\UserController@index` con paginación y envoltorio `{users, meta}`.
- [ ] Registrar `GET /api/v1/users` bajo `auth:sanctum`.
- [ ] Añadir `ListUsersTest`: `401`, orden, página por defecto, `per_page` 25, valores inválidos, página fuera de rango, campos sensibles ausentes, fechas ISO y `email_verified`.
- [ ] Ejecutar `php artisan test --compact tests/Feature/Api/V1/Users/ListUsersTest.php`.

## 3. Backend · alta

- [ ] Crear `StoreUserRequest` con `name`, `email` y `password` opcional; normalización y mensajes.
- [ ] Implementar `UserController@store`: contraseña con `Str::password(16)` si falta, `email_verified_at` y respuesta `201`.
- [ ] Registrar `POST /api/v1/users`.
- [ ] Añadir `CreateUserTest`: `401`, alta con y sin contraseña, contraseña vacía, todas las validaciones, normalización, duplicado, hash, campos sensibles y login con la cuenta creada.
- [ ] Verificar que `password` nunca aparece en la respuesta salvo como `generated_password` en el `201`.

## 4. Backend · edición

- [ ] Crear `UpdateUserRequest` con campos opcionales, `Rule::unique()->ignore()` y `after()` para el cuerpo vacío.
- [ ] Crear `App\Actions\RevokeUserSessions` con guarda para el driver `database`.
- [ ] Implementar `UserController@update`: relleno parcial, `remember_token` y revocación al cambiar contraseña.
- [ ] Registrar `PATCH /api/v1/users/{user}` con `->missing()` para el `404` en español.
- [ ] Añadir `UpdateUserTest`: `401`, `404`, nombre, correo, duplicado, mismo correo, validaciones, contraseña, rotación de token, revocación de sesiones, `PATCH` vacío y campos sensibles.
- [ ] Comprobar que un cambio de nombre o correo no rota `remember_token`.

## 5. Backend · borrado

- [ ] Crear `DeleteUsersRequest` con `ids` y validaciones consolidadas bajo la clave `ids`.
- [ ] Implementar `UserController@destroy` en transacción con `lockForUpdate` y respuesta `{deleted}`.
- [ ] Registrar `DELETE /api/v1/users`.
- [ ] Añadir `DeleteUsersTest`: `401`, uno, varios, todos los errores de `ids`, autoborrado, todo o nada y `login_attempts` con `user_id = null`.
- [ ] Verificar que un `ids` inexistente no borra ninguna fila.

## 6. Backend · errores globales y seeder

- [ ] Renderizar `AuthenticationException` como `401 {"message":"No autenticado."}` solo en `api/*`.
- [ ] Confirmar que `/login`, `/me` y `/logout` mantienen su comportamiento y sus tests.
- [ ] Crear `DemoUsersSeeder` con 35 usuarios, correos `demoNN@my.project`, estados mixtos e idempotencia.
- [ ] Invocar `DemoUsersSeeder` desde `DatabaseSeeder` después de `AdminUserSeeder`.
- [ ] Añadir `DemoUsersSeederTest`: 35, idempotencia, administrador intacto, guarda de entorno, correos únicos y estados mixtos.
- [ ] Ejecutar `php artisan db:seed --class=DemoUsersSeeder` en local y comprobar 36 usuarios.

## 7. Backend · cierre

- [ ] Ejecutar `vendor/bin/pint --dirty --format agent`.
- [ ] Ejecutar `composer run types:check`.
- [ ] Ejecutar `php artisan test --compact tests/Feature/Api/V1/Users`.
- [ ] Ejecutar `composer run test`.
- [ ] Revisar `php artisan route:list --path=api` y confirmar las cuatro rutas nuevas.

## 8. Frontend · capa de datos

- [ ] Crear `lib/users.ts` con tipos, `PER_PAGE_OPTIONS`, `DEFAULT_PER_PAGE` y las cuatro llamadas.
- [ ] Añadir a `lib/api.ts` `getValidationErrors`, `getErrorMessage` y `apiWrite` con reintento único en `419`.
- [ ] Crear `lib/password.ts` con generación criptográfica, sin sesgo y con garantía de clases de caracteres.
- [ ] Extender `lib/session.tsx` con `useSessionUpdater` sin romper `useSession`.
- [ ] Eliminar `frontend/data/users.ts` y sus imports.
- [ ] Confirmar que ningún componente conoce `snake_case` ni rutas de Laravel.

## 9. Frontend · estructura y cabecera

- [ ] Convertir `/users` en Server Component que renderiza `UsersScreen`.
- [ ] Crear `UsersScreen` con carga, `AbortController`, `requestId` y estados `loading`/`ready`/`error`.
- [ ] Crear `UsersHeader` con el contador junto al subtítulo, singular/plural y botón «Nuevo usuario».
- [ ] Añadir los iconos `plus` y `copy` a `Icon.tsx`.
- [ ] Añadir los tokens que falten (`--brand-active`, `--brand-active-hover`, `--negative-strong`, `--on-action`, `--on-warning`) en `:root` y `[data-theme="dark"]`.
- [ ] Alinear `--focus` a azul (`#4680ff` claro, `#6ea8fe` oscuro) si sigue en verde.
- [ ] Crear `.button-action` con `--brand-active` y texto blanco; usarlo en «Nuevo usuario».
- [ ] Añadir estilos de encabezado y comprobar el botón contra la paleta de `/demo`.
- [ ] Comprobar el contador con `meta.total` y su estado de carga.

## 10. Frontend · tabla y paginación

- [ ] Reescribir `UsersTable` como componente presentacional con `users`, `meta` y callbacks.
- [ ] Adaptar `UserRow` a las acciones reales y a la fila propia.
- [ ] Crear `UsersPagination` con rango, páginas, `aria-current` y selector 5/10/25/50/100.
- [ ] Implementar la carga al cambiar de página y de tamaño; reiniciar a página 1 al cambiar el tamaño.
- [ ] Limpiar la selección y la edición al paginar.
- [ ] Implementar estados de vacío, error con «Reintentar» y sesión expirada.
- [ ] Verificar que una página fuera de rango corrige a la última con datos.

## 11. Frontend · alta

- [ ] Crear `UserCreateDialog` con `<dialog>` nativo, `showModal()` y foco inicial.
- [ ] Maquetar nombre, correo y contraseña con etiquetas, ayudas y límites de 255.
- [ ] Implementar «Generar», «Mostrar/Ocultar» y «Copiar».
- [ ] Implementar validación local mínima y mapeo de errores por campo desde la API.
- [ ] Implementar el envío pesimista con botón deshabilitado.
- [ ] Implementar la vista de credenciales de un solo uso con copia de contraseña y de correo + contraseña.
- [ ] Tras el alta, recargar la página 1, anunciar «Usuario creado.» y actualizar el contador.

## 12. Frontend · edición en línea

- [ ] Reescribir `InlineEdit` con `draft`, `saving`, `error` y `onSubmit` asíncrono.
- [ ] Persistir nombre y correo con `PATCH` y actualizar la fila con la respuesta.
- [ ] Mantener el editor abierto y el valor escrito cuando la API devuelve `422`.
- [ ] Cancelar con Escape sin petición.
- [ ] Manejar `404` recargando la lista y anunciando que el usuario ya no existe.
- [ ] Refrescar la sesión si el administrador edita su propio nombre o correo.

## 13. Frontend · detalle y contraseña

- [ ] Añadir «Cambiar contraseña» al `UserDetailDialog`.
- [ ] Crear `UserPasswordDialog` con generación, visibilidad, copia y validación.
- [ ] Enviar `PATCH { password }` y anunciar «Contraseña actualizada.».
- [ ] Comprobar el apilado de diálogos, el foco y el cierre con Escape.
- [ ] Verificar que la contraseña anterior deja de funcionar.

## 14. Frontend · borrado

- [ ] Crear `ConfirmDialog` reutilizable con botón de peligro, foco en «Cancelar» y estado pendiente.
- [ ] Activar la papelera individual con confirmación y `DELETE` de un id.
- [ ] Crear `UsersSelectionBar` con contador, «Borrar seleccionados» y «Cancelar selección».
- [ ] Implementar el borrado múltiple con el mismo endpoint.
- [ ] Deshabilitar la papelera de la cuenta propia con etiqueta accesible.
- [ ] Reconciliar la página tras borrar y limpiar la selección.
- [ ] Cerrar el detalle si el usuario mostrado se elimina.

## 15. Frontend · estilos, accesibilidad y responsive

- [ ] Añadir estilos de selección, paginación, formularios, errores, credenciales y botón de peligro con tokens existentes.
- [ ] Añadir `max-block-size`, scroll interno y `overscroll-behavior` a los diálogos.
- [ ] Revisar `aria-live`, `aria-invalid`, `aria-describedby` y foco al primer error.
- [ ] Revisar nombres accesibles de iconos y áreas de clic de 44 × 44 px.
- [ ] Confirmar que la UI nueva no usa hex fuera de tokens y que el botón es azul, no verde.
- [ ] Comprobar el contraste del botón de alta y del botón de peligro en claro y oscuro.
- [ ] Comprobar 1440, 1024, 760 y 390 px en tema claro y oscuro.
- [ ] Comprobar navegación completa por teclado y con lector de pantalla.
- [ ] Respetar `prefers-reduced-motion`.

## 16. Verificación final

- [ ] `npm run lint`.
- [ ] `npm run typecheck`.
- [ ] `npm run build` con Node 22 LTS.
- [ ] Flujo completo manual contra la API local (alta, edición, contraseña, borrado individual y múltiple).
- [ ] Confirmar que no se añadieron dependencias.
- [ ] Confirmar que `frontend/data/users.ts` ya no existe y que no quedan referencias.
- [ ] Revisar `git status` y que no se hayan tocado `frontend/samples/`, `spec_template/` ni `/demo`.
- [ ] Actualizar `spec/README.md` y `spec/constitution/roadmap.md`.
- [ ] Marcar este checklist y resumir el resultado.
