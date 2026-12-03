# Tareas · 006 Sistema, roles y asignación de usuarios

> **Estado:** implementada. Backend, frontend y tests completados; Pint, PHPStan, 192 tests de PHPUnit, lint, typecheck y build en verde. Queda pendiente la comprobación visual manual en navegador (1440, 1024, 760 y 390 px; claro y oscuro; teclado y lector de pantalla).
>
> Referencias: [`spec.md`](./spec.md) y [`plan.md`](./plan.md).

## 1. Alcance y decisiones

- [x] Crear la carpeta `spec/features/006-roles/` y sus documentos.
- [x] Confirmar que esta feature asigna rol a los usuarios.
- [x] Confirmar que borrar un rol con usuarios activos se bloquea con `422`.
- [x] Confirmar que el rol tiene nombre y descripción.
- [x] Confirmar el selector de rol obligatorio en el alta de usuario.
- [x] Confirmar el selector de rol en el modal de detalle con `{field:"role_id", value:"<id>"}`.
- [x] Confirmar que el alta permite elegir cualquier rol y que preselecciona Operario si existe.
- [x] Confirmar que el detalle permite cambiar el rol de cualquier cuenta, incluida la propia.
- [x] Revisar y aprobar el alcance completo de `spec.md` antes de implementar.
- [x] Confirmar la numeración 006 y el nombre `006-roles`.
- [ ] Confirmar el tratamiento del rol por defecto si se borra el rol id 2 (el alta no preselecciona Operario y `CreateNewUser` queda con `role_id = null`).
- [ ] Confirmar que no se protegen los roles iniciales de forma especial.
- [x] Incluir el rol real en `/api/v1/me` y en la barra superior.

## 2. Backend · modelo y migraciones

- [x] Crear el modelo `App\Models\Role` con `HasFactory`, `fillable` y relación `users()`.
- [x] Crear la migración `create_roles_table` con `name` único, `description` nullable y timestamps.
- [x] Insertar los roles base `Administrador` (id 1) y `Operario` (id 2) en la migración.
- [x] Crear la migración `add_role_id_to_users_table` con la clave foránea nullable y `nullOnDelete`.
- [x] Recrear en SQLite el índice parcial de correo tras la reconstrucción de `users`.
- [x] Hacer backfill: usuario id 1 → rol 1; resto → rol 2, incluidas filas con borrado lógico.
- [x] Añadir `role_id` al `#[Fillable]` y `@property` de `User`.
- [x] Añadir la relación `role(): BelongsTo` en `User`.
- [x] Revisar que el `down()` de ambas migraciones deja la base como estaba.
- [x] Ejecutar `php artisan migrate` en local y comprobar la tabla y los datos.

## 3. Backend · factory y seeders

- [x] Crear `RoleFactory` con nombre único y descripción opcional.
- [x] Añadir a `UserFactory` el estado `withRole(Role $role)` sin cambiar el comportamiento por defecto.
- [x] Crear `RoleSeeder` idempotente con `insertOrIgnore` e ids explícitos 1 y 2.
- [x] Invocar `RoleSeeder` desde `DatabaseSeeder` antes de los seeders de usuarios.
- [x] Asignar `Administrador` en `AdminUserSeeder`.
- [x] Asignar `Operario` en `DemoUsersSeeder`.
- [x] Asignar `Operario` en `CreateNewUser` de Fortify si el rol existe.
- [x] Ejecutar el seeder dos veces y comprobar que no duplica ni pisa nombres editados.

## 4. Backend · API de roles

- [x] Crear `App\Http\Resources\RoleResource` con `id`, `name`, `description`, `users_count`, `created_at` y `updated_at`.
- [x] Confirmar que `GET /roles` no acepta parámetros ni paginación; no se crea `ListRolesRequest`.
- [x] Crear `StoreRoleRequest` con nombre obligatorio, descripción opcional y mensajes en español.
- [x] Crear `UpdateRoleRequest` con las mismas reglas para `PUT` y exclusión del rol propio en la unicidad.
- [x] Implementar la comprobación de nombre único sin distinguir mayúsculas en `after()`.
- [x] Implementar `RoleController@index` con orden `id` ascendente y `withCount('users')`.
- [x] Implementar `RoleController@store` con respuesta `201` y `users_count = 0`.
- [x] Implementar `RoleController@show` con `{role}` y `404` propio.
- [x] Implementar `RoleController@update` con reemplazo completo y `description` ausente → `null`.
- [x] Implementar `RoleController@destroy` en transacción, con bloqueo si hay usuarios activos y `204`.
- [x] Registrar las cinco rutas bajo `auth:sanctum` con `->missing()` para el `404`.
- [x] Añadir `PUT` a `allowed_methods` en `backend/config/cors.php`.
- [x] Añadir un test de preflight CORS que compruebe `PUT` en `Access-Control-Allow-Methods`.
- [x] Revisar que las rutas existentes de `/login`, `/me`, `/logout` y `/users` no cambian.
- [x] Ejecutar `php artisan route:list --path=api` y confirmar las cinco rutas.

## 5. Backend · contrato de usuarios

- [x] Añadir `role_id` obligatorio, entero y existente a `StoreUserRequest`.
- [x] Asignar `role_id` en `UserController@store` y cargar la relación `role` antes de responder.
- [x] Añadir `role` a `UserAccountResource`.
- [x] Cargar `role` con `with('role')` en `UserController@index`.
- [x] Añadir `role_id` a las reglas de `UpdateUserRequest` y normalizar `{ field: "role_id", value: "<id>" }`.
- [x] Permitir `role_id` directo en la edición y actualizar el mensaje de `field` a «name, email o role_id».
- [x] Actualizar `UserController@update` para guardar `role_id` y cargar `role` en la respuesta.
- [x] Confirmar que el cambio de rol no rota `remember_token` ni revoca sesiones.
- [x] Mantener el envío de credenciales y `email_sent` en el alta.
- [x] Añadir `role` a `UserResource` y cargar la relación en login y `/me`.
- [x] Actualizar el contrato documentado y los ejemplos de `/api/v1/users` y `/api/v1/me`.

## 6. Backend · tests

- [x] Añadir `ListRolesTest`: `401`, `200`, roles base, orden, `users_count`, descripción, fechas ISO y ausencia de paginación.
- [x] Añadir `CreateRoleTest`: `401`, `201`, normalización, descripción opcional/nula, nombre vacío/no textual/> 100/duplicado exacto/duplicado con mayúsculas, descripción no textual/> 255 y `users_count` 0.
- [x] Añadir `ShowRoleTest`: `401`, `200` y `404`.
- [x] Añadir `UpdateRoleTest`: `401`, `404`, nombre y descripción, descripción nula/ausente, normalización, todas las validaciones, duplicado propio/ajeno, campos internos y preflight CORS de `PUT`.
- [x] Añadir `DeleteRoleTest`: `401`, `204`, desaparición de la fila, `404`, bloqueo con usuario activo `422`, usuario con borrado lógico, doble borrado y ausencia de `deleted_at`.
- [x] Añadir `RoleSeederTest`: dos roles, idempotencia, ids 1 y 2 y nombre editado intacto.
- [x] Añadir `UserRoleAssignmentTest`: administrador local, 35 demo, alta con el rol enviado, rol inexistente `422`, registro de Fortify con Operario y estado `withRole`.
- [x] Actualizar `ListUsersTest`: cada usuario incluye `role` (`id` y `name`) o `null`.
- [x] Actualizar `CreateUserTest`: `role_id` obligatorio, entero y existente; respuesta con `role`; el alta sin rol falla `422`.
- [x] Actualizar `UpdateUserTest`: `{field:"role_id", value:"<id>"}`, `role_id` directo, rol inexistente, valor no numérico, mismo rol y respuesta con `role`.
- [x] Actualizar cualquier test que consuma `UserAccountResource` por el nuevo campo `role`.
- [x] Actualizar `MeTest` y `LoginTest` para comprobar `role`.
- [x] Actualizar `RegistrationTest` para comprobar que Fortify asigna Operario.
- [x] Comprobar manualmente el backfill de la migración en una base con usuarios previos.
- [x] Ejecutar `php artisan test --compact tests/Feature/Api/V1/Roles`.
- [x] Ejecutar `php artisan test --compact tests/Feature/Api/V1/Users`.
- [x] Ejecutar la suite completa y corregir cualquier regresión en usuarios, login o recuperación.

## 7. Backend · cierre

- [x] Ejecutar `vendor/bin/pint --dirty --format agent`.
- [x] Ejecutar `composer run types:check`.
- [x] Ejecutar `composer run test`.
- [x] Revisar `php artisan route:list --path=api`.
- [x] Confirmar que no se añadieron dependencias de Composer.
- [x] Confirmar que `PATCH` sigue permitido en CORS además de `PUT`.

## 8. Frontend · capa de datos

- [x] Crear `lib/roles.ts` con los tipos `Role` y `RoleInput`.
- [x] Implementar `listRoles`, `getRole`, `createRole`, `updateRole` y `deleteRole`.
- [x] Convertir `snake_case` a `camelCase` solo en `lib/roles.ts`.
- [x] Reutilizar `apiFetch` y `apiWrite` sin duplicar el manejo de CSRF y `419`.
- [x] Añadir `role` a `DirectoryUser` y `ApiUser` en `lib/users.ts`.
- [x] Añadir `roleId` a `CreateUserInput` y enviarlo como `role_id` en `createUser`.
- [x] Ampliar `EditableUserField` con `role_id` y permitir `updateUserField(id, "role_id", value)`.
- [x] Añadir `role` a `AuthUser` en `lib/auth.ts`.
- [x] Confirmar que ningún componente conoce rutas de Laravel ni `snake_case`.
- [x] Confirmar que no se usan datos simulados de `frontend/data/`.

## 9. Frontend · barra lateral

- [x] Cambiar `AppSidebar` para renderizar «Dashboard» y «Sistema».
- [x] Implementar «Sistema» como botón con `aria-expanded` y `aria-controls`, no como enlace.
- [x] Añadir el submenú «Usuarios» (`/users`) y «Roles» (`/roles`).
- [x] Abrir el submenú automáticamente cuando la ruta sea `/users` o `/roles`.
- [x] Marcar el enlace activo con `aria-current="page"` y la sección activa visualmente.
- [x] Mantener el cierre de la barra lateral móvil al elegir un enlace.
- [x] Añadir el icono `edit` a `Icon.tsx` para el botón de edición.
- [x] Comprobar la navegación por teclado y el foco visible.

## 10. Frontend · pantalla de roles

- [x] Crear `app/(app)/(shell)/roles/page.tsx` como Server Component con metadatos «Roles».
- [x] Crear `RolesScreen` con carga, `AbortController`, estados `loading`/`ready`/`error` y sesión expirada.
- [x] Crear `RolesHeader` con título, subtítulo, contador y botón «Nuevo rol».
- [x] Crear `RolesTable` reutilizando las clases de tabla existentes y sin checkboxes ni paginación.
- [x] Crear `RoleRow` con nombre, descripción, usuarios, alta, editar y borrar.
- [x] Deshabilitar el borrado cuando `usersCount > 0` con etiqueta accesible.
- [x] Implementar el estado vacío «No hay roles todavía.» con botón de alta.
- [x] Implementar el error de carga con «Reintentar».
- [x] Implementar la sesión expirada con enlace a `/login?next=%2Froles`.
- [x] Recargar la lista tras cada mutación y mantener el orden de la API.

## 11. Frontend · usuarios con rol

- [x] Añadir a `UsersScreen` el estado `roles`, `rolesState` y `rolesError`.
- [x] Cargar `GET /api/v1/roles` al montar, en paralelo con los usuarios y con `AbortController`.
- [x] Tratar `401` del catálogo como sesión expirada y permitir reintentar un error sin bloquear la tabla.
- [x] Pasar roles, estado, error y `retryRoles` a `UserCreateDialog` y `UserDetailDialog`.
- [x] Crear `RoleSelect` reutilizable con etiqueta, opción vacía, carga, error, reintento y `aria-invalid`.
- [x] Añadir el selector de rol obligatorio a `UserCreateDialog`.
- [x] Preseleccionar `Operario` si existe; si no, dejar el selector vacío.
- [x] Enviar `roleId` numérico en el alta y mostrar `errors.role_id` bajo el campo.
- [x] Añadir la fila «Rol» con `RoleSelect` a `UserDetailDialog`.
- [x] Mostrar el rol actual o «Sin rol» y deshabilitar el selector mientras guarda o mientras el catálogo no está listo.
- [x] Enviar `PATCH` con `{field:"role_id", value:"<id>"}` al cambiar el selector.
- [x] En error, volver al rol anterior, mostrar el mensaje y no cerrar el modal.
- [x] Actualizar la fila y el `detailUser` con el `role` devuelto por la API.
- [x] Anunciar «Rol actualizado.» y añadir el caso al toast existente.
- [x] Mantener los tratamientos de `401`, `404` y `419` de la pantalla de usuarios.
- [x] Añadir la columna «Rol» a `UsersTable` entre correo y estado.
- [x] Pintar el nombre del rol o «Sin rol» en cada `UserRow` con `data-label="Rol"`.
- [x] Mostrar `role.name` en `UserMenu` y actualizar la sesión si el usuario cambia su propio rol.

## 12. Frontend · alta, edición y borrado de roles

- [x] Crear `RoleDialog` con `<dialog>` nativo, `showModal()` y foco inicial.
- [x] Añadir campos nombre (máximo 100) y descripción (máximo 255) con etiquetas y ayudas.
- [x] Precargar los valores en modo edición.
- [x] Implementar `POST` y `PUT` con estado `saving` y botones deshabilitados.
- [x] Mostrar errores por campo, `aria-invalid`, `aria-describedby` y foco al primer error.
- [x] Cerrar con Escape y devolver el foco al disparador.
- [x] Reutilizar `ConfirmDialog` para el borrado individual.
- [x] Mostrar el `422` de rol en uso dentro del diálogo sin cerrarlo.
- [x] Manejar `404` recargando la lista y anunciando que el rol ya no existe.
- [x] Manejar `419` con el reintento único de `apiWrite`.
- [x] Mostrar el toast y la región `aria-live` tras alta, edición y borrado.

## 13. Frontend · componentes compartidos

- [x] Mover `ConfirmDialog` a `components/ui/ConfirmDialog.tsx`.
- [x] Mover `UserToast` a `components/ui/Toast.tsx` y exportar `Toast`.
- [x] Actualizar los imports de `UsersScreen` y de cualquier otro consumidor.
- [x] Confirmar que el comportamiento del toast y del diálogo no cambia.
- [x] Confirmar que no hay componentes duplicados para roles.

## 14. Frontend · estilos, accesibilidad y responsive

- [x] Añadir estilos del botón desplegable, chevron y submenú con tokens existentes.
- [x] Añadir estilos de la tabla de roles y de la descripción vacía.
- [x] Añadir estilos de la columna «Rol» y la insignia neutra de usuario.
- [x] Añadir estilos `role-select` para los selectores de alta y detalle reutilizando los campos de formulario.
- [x] Extender los selectores responsive de `.users-table` a `.roles-table`.
- [x] Aplicar el ancho completo al botón «Nuevo rol» a 520 px.
- [ ] Comprobar visualmente que los selectores de rol no desbordan a 390 px.
- [x] Revisar `aria-live`, `aria-invalid`, `aria-describedby` y foco al primer error.
- [x] Revisar nombres accesibles y áreas de clic de 44 × 44 px.
- [ ] Confirmar contraste en claro y oscuro.
- [x] Confirmar que no hay hex fuera de tokens.
- [x] Respetar `prefers-reduced-motion` en chevron y transiciones.
- [ ] Comprobar 1440, 1024, 760 y 390 px.
- [ ] Comprobar navegación completa por teclado y con lector de pantalla.

## 15. Verificación final

- [x] `npm run lint`.
- [x] `npm run typecheck`.
- [x] `npm run build` (en este entorno con Node 26; el proyecto recomienda Node 22 LTS).
- [ ] Flujo completo manual en navegador contra la API local: listar, crear, editar, borrar y bloqueo por usuarios.
- [x] Comprobar el preflight CORS de `PUT` no bloquea la edición y que `PATCH` sigue permitido.
- [x] Comprobar el backfill del usuario id 1 y del resto.
- [ ] Comprobar en navegador que el alta de usuario exige rol, preselecciona Operario y envía `role_id`.
- [ ] Comprobar en navegador que el detalle cambia el rol con `{field:"role_id", value:"<id>"}` y muestra el toast.
- [ ] Comprobar en navegador que la columna «Rol» de la tabla refleja el cambio sin recargar.
- [x] Comprobar el `422` de rol inexistente y la reversión del selector con tests.
- [ ] Comprobar en navegador que un fallo de `/api/v1/roles` no bloquea la tabla de usuarios y permite reintentar.
- [x] Comprobar que no se añadieron dependencias.
- [x] Revisar `git status` y que no se hayan tocado `frontend/samples/`, `spec_template/` ni `/demo`.
- [x] Actualizar `spec/README.md` y `spec/constitution/roadmap.md` al terminar.
- [x] Marcar este checklist y resumir el resultado.
