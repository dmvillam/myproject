# Tareas · 006 Sistema, roles y asignación de usuarios

> **Estado:** especificada, sin implementar. Solo se han creado los documentos de la feature; no se ha tocado código de la aplicación.
>
> Referencias: [`spec.md`](./spec.md) y [`plan.md`](./plan.md).

## 1. Alcance y decisiones

- [x] Crear la carpeta `spec/features/006-roles/` y sus documentos.
- [x] Confirmar que esta feature asigna rol a los usuarios.
- [x] Confirmar que borrar un rol con usuarios activos se bloquea con `422`.
- [x] Confirmar que el rol tiene nombre y descripción.
- [x] Confirmar el selector de rol obligatorio en el alta de usuario.
- [x] Confirmar el selector de rol en el modal de detalle con `{field:"role_id", value:"<id>"}`.
- [ ] Confirmar que el alta permite elegir cualquier rol y que preselecciona Operario si existe.
- [ ] Confirmar que el detalle permite cambiar el rol de cualquier cuenta, incluida la propia.
- [ ] Revisar y aprobar el alcance completo de `spec.md` antes de implementar.
- [ ] Confirmar la numeración 006 y el nombre `006-roles`.
- [ ] Confirmar el tratamiento del rol por defecto si se borra el rol id 2 (el alta no preselecciona Operario y `CreateNewUser` queda con `role_id = null`).
- [ ] Confirmar que no se protegen los roles iniciales de forma especial.
- [ ] Confirmar que el rol real no se muestra todavía en la barra superior ni en `/api/v1/me`.

## 2. Backend · modelo y migraciones

- [ ] Crear el modelo `App\Models\Role` con `HasFactory`, `fillable` y relación `users()`.
- [ ] Crear la migración `create_roles_table` con `name` único, `description` nullable y timestamps.
- [ ] Insertar los roles base `Administrador` (id 1) y `Operario` (id 2) en la migración.
- [ ] Crear la migración `add_role_id_to_users_table` con la clave foránea nullable y `nullOnDelete`.
- [ ] Hacer backfill: usuario id 1 → rol 1; resto → rol 2, incluidas filas con borrado lógico.
- [ ] Añadir `role_id` al `#[Fillable]` y `@property` de `User`.
- [ ] Añadir la relación `role(): BelongsTo` en `User`.
- [ ] Revisar que el `down()` de ambas migraciones deja la base como estaba.
- [ ] Ejecutar `php artisan migrate` en local y comprobar la tabla y los datos.

## 3. Backend · factory y seeders

- [ ] Crear `RoleFactory` con nombre único y descripción opcional.
- [ ] Añadir a `UserFactory` el estado `withRole(Role $role)` sin cambiar el comportamiento por defecto.
- [ ] Crear `RoleSeeder` idempotente con `insertOrIgnore` e ids explícitos 1 y 2.
- [ ] Invocar `RoleSeeder` desde `DatabaseSeeder` antes de los seeders de usuarios.
- [ ] Asignar `Administrador` en `AdminUserSeeder`.
- [ ] Asignar `Operario` en `DemoUsersSeeder`.
- [ ] Asignar `Operario` en `CreateNewUser` de Fortify si el rol existe.
- [ ] Ejecutar el seeder dos veces y comprobar que no duplica ni pisa nombres editados.

## 4. Backend · API de roles

- [ ] Crear `App\Http\Resources\RoleResource` con `id`, `name`, `description`, `users_count`, `created_at` y `updated_at`.
- [ ] Confirmar que `GET /roles` no acepta parámetros ni paginación; no se crea `ListRolesRequest`.
- [ ] Crear `StoreRoleRequest` con nombre obligatorio, descripción opcional y mensajes en español.
- [ ] Crear `UpdateRoleRequest` con las mismas reglas para `PUT` y exclusión del rol propio en la unicidad.
- [ ] Implementar la comprobación de nombre único sin distinguir mayúsculas en `after()`.
- [ ] Implementar `RoleController@index` con orden `id` ascendente y `withCount('users')`.
- [ ] Implementar `RoleController@store` con respuesta `201` y `users_count = 0`.
- [ ] Implementar `RoleController@show` con `{role}` y `404` propio.
- [ ] Implementar `RoleController@update` con reemplazo completo y `description` ausente → `null`.
- [ ] Implementar `RoleController@destroy` en transacción, con bloqueo si hay usuarios activos y `204`.
- [ ] Registrar las cinco rutas bajo `auth:sanctum` con `->missing()` para el `404`.
- [ ] Añadir `PUT` a `allowed_methods` en `backend/config/cors.php`.
- [ ] Añadir un test de preflight CORS que compruebe `PUT` en `Access-Control-Allow-Methods`.
- [ ] Revisar que las rutas existentes de `/login`, `/me`, `/logout` y `/users` no cambian.
- [ ] Ejecutar `php artisan route:list --path=api` y confirmar las cinco rutas.

## 5. Backend · contrato de usuarios

- [ ] Añadir `role_id` obligatorio, entero y existente a `StoreUserRequest`.
- [ ] Asignar `role_id` en `UserController@store` y cargar la relación `role` antes de responder.
- [ ] Añadir `role` a `UserAccountResource`.
- [ ] Cargar `role` con `with('role')` en `UserController@index`.
- [ ] Añadir `role_id` a las reglas de `UpdateUserRequest` y normalizar `{ field: "role_id", value: "<id>" }`.
- [ ] Permitir `role_id` directo en la edición y actualizar el mensaje de `field` a «name, email o role_id».
- [ ] Actualizar `UserController@update` para guardar `role_id` y cargar `role` en la respuesta.
- [ ] Confirmar que el cambio de rol no rota `remember_token` ni revoca sesiones.
- [ ] Mantener el envío de credenciales y `email_sent` en el alta.
- [ ] Actualizar el contrato documentado y los ejemplos de `/api/v1/users`.

## 6. Backend · tests

- [ ] Añadir `ListRolesTest`: `401`, `200`, roles base, orden, `users_count`, descripción, fechas ISO y ausencia de paginación.
- [ ] Añadir `CreateRoleTest`: `401`, `201`, normalización, descripción opcional/nula, nombre vacío/no textual/> 100/duplicado exacto/duplicado con mayúsculas, descripción no textual/> 255 y `users_count` 0.
- [ ] Añadir `ShowRoleTest`: `401`, `200` y `404`.
- [ ] Añadir `UpdateRoleTest`: `401`, `404`, nombre y descripción, descripción nula/ausente, normalización, todas las validaciones, duplicado propio/ajeno, campos internos y preflight CORS de `PUT`.
- [ ] Añadir `DeleteRoleTest`: `401`, `204`, desaparición de la fila, `404`, bloqueo con usuario activo `422`, usuario con borrado lógico, doble borrado y ausencia de `deleted_at`.
- [ ] Añadir `RoleSeederTest`: dos roles, idempotencia, ids 1 y 2 y nombre editado intacto.
- [ ] Añadir `UserRoleAssignmentTest`: administrador local, 35 demo, alta con el rol enviado, rol inexistente `422`, registro de Fortify con Operario y estado `withRole`.
- [ ] Actualizar `ListUsersTest`: cada usuario incluye `role` (`id` y `name`) o `null`.
- [ ] Actualizar `CreateUserTest`: `role_id` obligatorio, entero y existente; respuesta con `role`; el alta sin rol falla `422`.
- [ ] Actualizar `UpdateUserTest`: `{field:"role_id", value:"<id>"}`, `role_id` directo, rol inexistente, valor no numérico, mismo rol y respuesta con `role`.
- [ ] Actualizar cualquier test que consuma `UserAccountResource` por el nuevo campo `role`.
- [ ] Comprobar manualmente el backfill de la migración en una base con usuarios previos.
- [ ] Ejecutar `php artisan test --compact tests/Feature/Api/V1/Roles`.
- [ ] Ejecutar `php artisan test --compact tests/Feature/Api/V1/Users`.
- [ ] Ejecutar la suite completa y corregir cualquier regresión en usuarios, login o recuperación.

## 7. Backend · cierre

- [ ] Ejecutar `vendor/bin/pint --dirty --format agent`.
- [ ] Ejecutar `composer run types:check`.
- [ ] Ejecutar `composer run test`.
- [ ] Revisar `php artisan route:list --path=api`.
- [ ] Confirmar que no se añadieron dependencias de Composer.
- [ ] Confirmar que `PATCH` sigue permitido en CORS además de `PUT`.

## 8. Frontend · capa de datos

- [ ] Crear `lib/roles.ts` con los tipos `Role` y `RoleInput`.
- [ ] Implementar `listRoles`, `getRole`, `createRole`, `updateRole` y `deleteRole`.
- [ ] Convertir `snake_case` a `camelCase` solo en `lib/roles.ts`.
- [ ] Reutilizar `apiFetch` y `apiWrite` sin duplicar el manejo de CSRF y `419`.
- [ ] Añadir `role` a `DirectoryUser` y `ApiUser` en `lib/users.ts`.
- [ ] Añadir `roleId` a `CreateUserInput` y enviarlo como `role_id` en `createUser`.
- [ ] Ampliar `EditableUserField` con `role_id` y permitir `updateUserField(id, "role_id", value)`.
- [ ] Confirmar que ningún componente conoce rutas de Laravel ni `snake_case`.
- [ ] Confirmar que no se usan datos simulados de `frontend/data/`.

## 9. Frontend · barra lateral

- [ ] Cambiar `AppSidebar` para renderizar «Dashboard» y «Sistema».
- [ ] Implementar «Sistema» como botón con `aria-expanded` y `aria-controls`, no como enlace.
- [ ] Añadir el submenú «Usuarios» (`/users`) y «Roles» (`/roles`).
- [ ] Abrir el submenú automáticamente cuando la ruta sea `/users` o `/roles`.
- [ ] Marcar el enlace activo con `aria-current="page"` y la sección activa visualmente.
- [ ] Mantener el cierre de la barra lateral móvil al elegir un enlace.
- [ ] Añadir el icono `edit` a `Icon.tsx` para el botón de edición.
- [ ] Comprobar la navegación por teclado y el foco visible.

## 10. Frontend · pantalla de roles

- [ ] Crear `app/(app)/(shell)/roles/page.tsx` como Server Component con metadatos «Roles».
- [ ] Crear `RolesScreen` con carga, `AbortController`, estados `loading`/`ready`/`error` y sesión expirada.
- [ ] Crear `RolesHeader` con título, subtítulo, contador y botón «Nuevo rol».
- [ ] Crear `RolesTable` reutilizando las clases de tabla existentes y sin checkboxes ni paginación.
- [ ] Crear `RoleRow` con nombre, descripción, usuarios, alta, editar y borrar.
- [ ] Deshabilitar el borrado cuando `usersCount > 0` con etiqueta accesible.
- [ ] Implementar el estado vacío «No hay roles todavía.» con botón de alta.
- [ ] Implementar el error de carga con «Reintentar».
- [ ] Implementar la sesión expirada con enlace a `/login?next=%2Froles`.
- [ ] Recargar la lista tras cada mutación y mantener el orden de la API.

## 11. Frontend · usuarios con rol

- [ ] Añadir a `UsersScreen` el estado `roles`, `rolesState` y `rolesError`.
- [ ] Cargar `GET /api/v1/roles` al montar, en paralelo con los usuarios y con `AbortController`.
- [ ] Tratar `401` del catálogo como sesión expirada y permitir reintentar un error sin bloquear la tabla.
- [ ] Pasar roles, estado, error y `retryRoles` a `UserCreateDialog` y `UserDetailDialog`.
- [ ] Crear `RoleSelect` reutilizable con etiqueta, opción vacía, carga, error, reintento y `aria-invalid`.
- [ ] Añadir el selector de rol obligatorio a `UserCreateDialog`.
- [ ] Preseleccionar `Operario` si existe; si no, dejar el selector vacío.
- [ ] Enviar `roleId` numérico en el alta y mostrar `errors.role_id` bajo el campo.
- [ ] Añadir la fila «Rol» con `RoleSelect` a `UserDetailDialog`.
- [ ] Mostrar el rol actual o «Sin rol» y deshabilitar el selector mientras guarda o mientras el catálogo no está listo.
- [ ] Enviar `PATCH` con `{field:"role_id", value:"<id>"}` al cambiar el selector.
- [ ] En error, volver al rol anterior, mostrar el mensaje y no cerrar el modal.
- [ ] Actualizar la fila y el `detailUser` con el `role` devuelto por la API.
- [ ] Anunciar «Rol actualizado.» y añadir el caso al toast existente.
- [ ] Mantener los tratamientos de `401`, `404` y `419` de la pantalla de usuarios.

## 12. Frontend · alta, edición y borrado de roles

- [ ] Crear `RoleDialog` con `<dialog>` nativo, `showModal()` y foco inicial.
- [ ] Añadir campos nombre (máximo 100) y descripción (máximo 255) con etiquetas y ayudas.
- [ ] Precargar los valores en modo edición.
- [ ] Implementar `POST` y `PUT` con estado `saving` y botones deshabilitados.
- [ ] Mostrar errores por campo, `aria-invalid`, `aria-describedby` y foco al primer error.
- [ ] Cerrar con Escape y devolver el foco al disparador.
- [ ] Reutilizar `ConfirmDialog` para el borrado individual.
- [ ] Mostrar el `422` de rol en uso dentro del diálogo sin cerrarlo.
- [ ] Manejar `404` recargando la lista y anunciando que el rol ya no existe.
- [ ] Manejar `419` con el reintento único de `apiWrite`.
- [ ] Mostrar el toast y la región `aria-live` tras alta, edición y borrado.

## 13. Frontend · componentes compartidos

- [ ] Mover `ConfirmDialog` a `components/ui/ConfirmDialog.tsx`.
- [ ] Mover `UserToast` a `components/ui/Toast.tsx` y exportar `Toast`.
- [ ] Actualizar los imports de `UsersScreen` y de cualquier otro consumidor.
- [ ] Confirmar que el comportamiento del toast y del diálogo no cambia.
- [ ] Confirmar que no hay componentes duplicados para roles.

## 14. Frontend · estilos, accesibilidad y responsive

- [ ] Añadir estilos del botón desplegable, chevron y submenú con tokens existentes.
- [ ] Añadir estilos de la tabla de roles y de la descripción vacía.
- [ ] Añadir estilos `role-select` para los selectores de alta y detalle reutilizando los campos de formulario.
- [ ] Extender los selectores responsive de `.users-table` a `.roles-table`.
- [ ] Aplicar el ancho completo al botón «Nuevo rol» a 520 px.
- [ ] Comprobar que los selectores de rol no desbordan a 390 px.
- [ ] Revisar `aria-live`, `aria-invalid`, `aria-describedby` y foco al primer error.
- [ ] Revisar nombres accesibles y áreas de clic de 44 × 44 px.
- [ ] Confirmar contraste en claro y oscuro.
- [ ] Confirmar que no hay hex fuera de tokens.
- [ ] Respetar `prefers-reduced-motion` en chevron y transiciones.
- [ ] Comprobar 1440, 1024, 760 y 390 px.
- [ ] Comprobar navegación completa por teclado y con lector de pantalla.

## 15. Verificación final

- [ ] `npm run lint`.
- [ ] `npm run typecheck`.
- [ ] `npm run build` con Node 22 LTS.
- [ ] Flujo completo manual contra la API local: listar, crear, editar, borrar y bloqueo por usuarios.
- [ ] Comprobar el preflight CORS de `PUT` no bloquea la edición y que `PATCH` sigue permitido.
- [ ] Comprobar el backfill del usuario id 1 y del resto.
- [ ] Comprobar que el alta de usuario exige rol, preselecciona Operario y envía `role_id`.
- [ ] Comprobar que el detalle cambia el rol con `{field:"role_id", value:"<id>"}` y muestra el toast.
- [ ] Comprobar el `422` de rol inexistente y la reversión del selector.
- [ ] Comprobar que un fallo de `/api/v1/roles` no bloquea la tabla de usuarios y permite reintentar.
- [ ] Comprobar que no se añadieron dependencias.
- [ ] Revisar `git status` y que no se hayan tocado `frontend/samples/`, `spec_template/` ni `/demo`.
- [ ] Actualizar `spec/README.md` y `spec/constitution/roadmap.md` al terminar.
- [ ] Marcar este checklist y resumir el resultado.
