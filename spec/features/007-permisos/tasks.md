# Tareas · 007 Permisos por rol y módulos dinámicos

> **Estado:** implementada. Backend y frontend completados; Pint, PHPStan, 257 tests, lint, typecheck y build en verde. El checklist conserva pendientes de verificación manual en navegador (1440, 1024, 760 y 390 px; claro y oscuro; teclado y lector de pantalla).
>
> Referencias: [`spec.md`](./spec.md) y [`plan.md`](./plan.md).

## 1. Alcance y decisiones

- [x] Crear la carpeta `spec/features/007-permisos/` y sus documentos.
- [x] Confirmar `permissions` + pivote `permission_role` como modelo muchos a muchos.
- [x] Confirmar que los permisos se aplican en UI y API.
- [x] Confirmar «Ver» con «Editar» dentro en la tabla de roles.
- [x] Confirmar que el rol Administrador tiene permisos fijos y no editables.
- [x] Confirmar módulos sembrados y barra lateral dinámica, con Dashboard fijo.
- [x] Confirmar columna `icon` en `modules`.
- [x] Confirmar `permissions` en `/api/v1/me` y en el login.
- [x] Confirmar panel de acceso denegado sin redirección.
- [x] Confirmar que solo un Administrador asigna o retira el rol Administrador.
- [x] Confirmar que esta feature no implementa CRUD de módulos ni de cabeceras.
- [x] Confirmar que «Operador» en `prompt.md` es el rol `Operario` existente.
- [x] Confirmar `permissions` con `id`, `label` y `enable`, sin claves foráneas a módulos ni cabeceras.
- [x] Confirmar `permission_role` con `id` propio.
- [x] Confirmar `enable = 0` como no asignable y con limpieza de asignaciones existentes.
- [x] Confirmar que el Administrador solo recibe permisos con `enable = 1`.
- [x] Confirmar `config/permissions.php` con la lista `disabled` y el comando `permissions:sync`.
- [ ] Revisar y aprobar el alcance completo de `spec.md` antes de implementar.

## 2. Backend · migraciones y modelos

- [ ] Crear la migración `create_modules_table` con `name`, `description`, `parent_id`, `order_id`, `relative_href`, `icon`, `key`, timestamps e índices (incluido único `(parent_id, key)`).
- [ ] Insertar `Sistema` (1, `system`), `Usuarios` (2, `users`) y `Roles` (3, `roles`) en la migración con sus `order_id`, href e iconos.
- [ ] Crear la migración `create_permission_headers_table` con `name` único, `description` y `key` única.
- [ ] Insertar las cabeceras `Visible` (1, `visible`), `Crear` (2, `create`), `Editar` (3, `update`) y `Borrar` (4, `delete`) con sus descripciones.
- [ ] Crear la migración `create_permissions_table` con `label` única, `enable` booleano por defecto `true` y sin claves foráneas.
- [ ] Insertar las 8 etiquetas de módulos accionables × cabeceras con `enable = 1`.
- [ ] Crear la migración `create_permission_role_table` con `id`, `role_id`, `permission_id`, único `(role_id, permission_id)` y `cascadeOnDelete`.
- [ ] Insertar los permisos habilitados del rol 1 y `system.users.visible` del rol 2 con guardas de existencia.
- [ ] Revisar que los `down()` eliminan las tablas en orden inverso.
- [ ] Crear el modelo `Module` con `HasFactory`, `fillable` (incluida `key`), relaciones y `path()`.
- [ ] Crear el modelo `PermissionHeader` con `key` en `fillable` y constantes de ids.
- [ ] Crear el modelo `Permission` con `label`, `enable` (cast booleano) y `roles()`; sin relaciones de módulo ni cabecera.
- [ ] Comprobar que `Module::path()` devuelve `system`, `system.users` y `system.roles`.
- [ ] Comprobar que `permissions.label` contiene `system.users.visible`, `system.roles.delete`, etc.
- [ ] Añadir `Role::permissions()` con la tabla `permission_role`.
- [ ] Añadir `User::effectivePermissions()` y `User::hasPermission()`.
- [ ] Ejecutar `php artisan migrate` en local y comprobar tablas, filas e índices.

## 3. Backend · factories y seeders

- [ ] Crear `config/permissions.php` con `disabled => []`.
- [ ] Crear `App\Services\PermissionCatalog` con `sync()`: upsert por `label`, borrado de obsoletas, limpieza de `permission_role` para `enable = 0` y DTO `PermissionSyncResult`.
- [ ] Crear el comando `permissions:sync` y comprobar el resumen de creados, actualizados, eliminados y retirados.
- [ ] Crear `ModuleFactory` y `PermissionFactory`; `PermissionFactory` usa `label` y `enable`.
- [ ] Añadir a `UserFactory` el estado `administrator()`.
- [ ] Crear `ModuleSeeder` idempotente con ids 1–3 y claves `system`, `users` y `roles`.
- [ ] Crear `PermissionHeaderSeeder` idempotente con ids 1–4 y claves `visible`, `create`, `update` y `delete`.
- [ ] Crear `PermissionSeeder` que llame a `PermissionCatalog::sync()`.
- [ ] Crear `RolePermissionSeeder`: todos los permisos habilitados al rol 1 y `system.users.visible` al rol 2.
- [ ] Ordenar `DatabaseSeeder`: roles → módulos → cabeceras → permisos/sync → asignaciones → usuarios.
- [ ] Ejecutar los seeders dos veces y comprobar que no duplican ni revierten renombrados.
- [ ] Comprobar que un módulo nuevo recibe sus 4 permisos al ejecutar `PermissionSeeder`.
- [ ] Comprobar que una etiqueta en `disabled` queda con `enable = 0`, se retira de los roles y vuelve al quitarla de la lista.

## 4. Backend · servicio y sesión

- [ ] Crear `App\Services\UserPermissions` con `keysFor()` y `allows()`.
- [ ] Implementar el atajo del rol Administrador sobre todas las etiquetas con `enable = 1`.
- [ ] Cachear las claves por usuario dentro de la petición.
- [ ] Añadir `permissions` a `UserResource`.
- [ ] Comprobar que `/api/v1/me` devuelve las 8 etiquetas habilitadas para Administrador por defecto (`system.users.*`, `system.roles.*`), 1 para Operario (`system.users.visible`) y `[]` sin rol.
- [ ] Comprobar que un permiso con `enable = 0` no aparece en `/me` ni para el Administrador.
- [ ] Comprobar que `POST /api/v1/login` devuelve la misma forma.
- [ ] Mantener `UserAccountResource` sin `permissions`.

## 5. Backend · catálogo de módulos y opciones

- [ ] Crear `ModuleResource` con `key` propia y `path` completa.
- [ ] Crear `ModuleController@index` ordenado por `order_id` y `id`.
- [ ] Registrar `GET /api/v1/modules` con `auth:sanctum`.
- [ ] Crear `RoleOptionResource` con `id` y `name`.
- [ ] Crear `RoleController@options` excluyendo el rol 1 para actores no Administradores.
- [ ] Registrar `GET /api/v1/roles/options` antes de `/roles/{role}`.
- [ ] Exigir `system.users.visible` en `/roles/options`.

## 6. Backend · permisos de rol

- [ ] Crear `RolePermissionController@show`.
- [ ] Devolver `role`, `modules`, `headers`, `permissions` y `disabled`.
- [ ] Para el rol 1, devolver todas las etiquetas habilitadas como efectivas.
- [ ] Crear `UpdateRolePermissionsRequest` con validación de array, strings, existencia y `enable = 1`.
- [ ] Deduplicar y normalizar las etiquetas antes de sincronizar.
- [ ] Crear `RolePermissionController@update` con transacción y `lockForUpdate`.
- [ ] Devolver la matriz actualizada con el mismo cuerpo que `show`.
- [ ] Devolver `422` con `errors.role` al intentar modificar el rol 1.
- [ ] Devolver `422` con «El permiso indicado no está disponible.» para una etiqueta con `enable = 0`.
- [ ] Verificar `403` sin `system.roles.update` y `404` con rol inexistente.

## 7. Backend · middleware y autorización

- [ ] Crear `App\Http\Middleware\EnsureModulePermission`.
- [ ] Implementar los mensajes de `403` por acción.
- [ ] Registrar el alias `permission` en `bootstrap/app.php`.
- [ ] Aplicar `permission:system.users.visible|create|update|delete` a las rutas de usuarios.
- [ ] Aplicar `permission:system.roles.visible|create|update|delete` a las rutas de roles.
- [ ] Aplicar `permission:system.roles.update` a `GET/PUT /roles/{id}/permissions`.
- [ ] Comprobar que el middleware falla cerrado con claves desconocidas o mal formadas.
- [ ] Crear `App\Services\AdministratorGuard` con las reglas de escalada y borrado de Administrador.
- [ ] Llamar a `AdministratorGuard` en el alta, la edición y el borrado de usuarios.
- [ ] Bloquear `DELETE /roles/1` con `422` y `errors.role`.
- [ ] Comprobar que el rol 1 se puede renombrar y editar su descripción.

## 8. Backend · tests

- [ ] Crear `ListModulesTest` con `401`, orden, `key` propia, `path` completa e `icon`.
- [ ] Crear `RolePermissionsTest` con `GET`, `PUT`, validación, `disabled`, `403`, `404` y rol 1.
- [ ] Crear `ModulePermissionTest` con la matriz de endpoints y roles.
- [ ] Crear `AdminEscalationTest` con alta, edición, borrado y rol 1.
- [ ] Crear `PermissionCatalogTest` con sync, etiquetas nuevas, obsoletas, `enable`, limpieza de asignaciones e idempotencia.
- [ ] Crear `SeedersTest` con conteos, `label`/`enable`, asignaciones e idempotencia.
- [ ] Actualizar `MeTest` y `LoginTest` con `permissions`.
- [ ] Añadir `actingAsAdministrator()` y `actingAsOperator()` a `TestCase`.
- [ ] Actualizar los tests de usuarios de 004 para actuar con un rol autorizado.
- [ ] Actualizar los tests de roles de 006 para actuar con un rol autorizado.
- [ ] Ejecutar las suites acotadas y después `composer run test`.

## 9. Frontend · capa de datos y sesión

- [ ] Añadir `permissions` a `AuthUser` en `lib/auth.ts`.
- [ ] Añadir `can()` y `useCan()` al contexto de sesión.
- [ ] Crear `lib/modules.ts` con tipos (`key` y `path`), `listModules()` y `buildNavigation()`.
- [ ] Crear `lib/permissions.ts` con tipos (`RolePermissions.disabled`), `permissionKey(modulePath, headerKey)`, `getRolePermissions()` y `updateRolePermissions()`.
- [ ] Añadir `RoleOption` y `listRoleOptions()` a `lib/roles.ts`.
- [ ] Ajustar `getRolePermissions()` y `updateRolePermissions()` a los tipos del contrato.
- [ ] Comprobar que los tipos no usan `any` ni casts forzados.

## 10. Frontend · barra lateral dinámica

- [ ] Eliminar la lista hardcodeada `SYSTEM_ITEMS` de `AppSidebar`.
- [ ] Cargar `GET /api/v1/modules` con `AbortController` al montar.
- [ ] Añadir estados de carga, error y reintento.
- [ ] Construir grupos e hijos desde `modules` con `buildNavigation`.
- [ ] Filtrar grupos e hijos por `can(<module.path>.visible)`.
- [ ] Ocultar grupos sin hijos visibles.
- [ ] Mantener Dashboard fijo y accesible.
- [ ] Generalizar el estado abierto/cerrado a varios grupos.
- [ ] Abrir automáticamente el grupo de la ruta activa.
- [ ] Mantener `aria-expanded`, `aria-controls`, `aria-current` y el cierre móvil.
- [ ] Usar `module.icon` con respaldo `layers`.
- [ ] Comprobar que no queda ningún módulo hardcodeado.

## 11. Frontend · pantalla de roles

- [ ] Comprobar `system.roles.visible` y renderizar `AccessDeniedPanel` sin peticiones.
- [ ] Tratar un `403` de la carga como acceso denegado.
- [ ] Mostrar «Nuevo rol» solo con `system.roles.create`.
- [ ] Añadir «Ver» (ojo) a `RoleRow` para todos los roles visibles.
- [ ] Añadir «Permisos» (candado) solo con `system.roles.update`.
- [ ] Añadir «Borrar» (papelera) solo con `system.roles.delete`.
- [ ] Implementar el tooltip «Hay X usuarios con este rol» en hover y foco.
- [ ] Implementar el tooltip «El rol Administrador no se puede borrar.».
- [ ] Usar `aria-disabled` y `aria-describedby` en el botón bloqueado.
- [ ] Crear `RoleViewDialog` con nombre, descripción, usuarios, alta y actualización.
- [ ] Añadir «Editar» dentro del detalle solo con `system.roles.update`.
- [ ] Reutilizar `RoleDialog` para crear y editar.
- [ ] Crear `RolePermissionsDialog` con carga, error y reintento.
- [ ] Renderizar la matriz módulo × cabecera con checkboxes etiquetados y claves `system.<módulo>.<cabecera>`.
- [ ] Mostrar desmarcadas, deshabilitadas y con «No aplica» las celdas de `disabled`.
- [ ] Mostrar la matriz del Administrador con las habilitadas marcadas y las deshabilitadas vacías, sin guardar.
- [ ] Guardar con `PUT`, deshabilitar mientras guarda y anunciar «Permisos actualizados.».
- [ ] Tratar `422`, `403`, `404`, `401` y `419` en el modal, incluido el error de permiso no disponible.
- [ ] Refrescar `/me` si se guardan permisos del propio rol.
- [ ] Mantener el toast y `ConfirmDialog` existentes.

## 12. Frontend · pantalla de usuarios

- [ ] Comprobar `system.users.visible` y renderizar `AccessDeniedPanel` sin peticiones.
- [ ] Tratar un `403` de la carga como acceso denegado.
- [ ] Mostrar «Nuevo usuario» solo con `system.users.create`.
- [ ] Cargar `/roles/options` solo si se puede crear o editar.
- [ ] Usar las opciones filtradas en alta y detalle.
- [ ] Ocultar selector editable, edición en línea y contraseña sin `system.users.update`.
- [ ] Mostrar el rol de una cuenta Administrador en solo lectura para actores no Administradores.
- [ ] Añadir el modo `readOnly` y la nota «Solo lectura» al detalle.
- [ ] Ocultar checkboxes, selección y borrado sin `system.users.delete`.
- [ ] Mantener la tabla y los diálogos si falla `/roles/options`.
- [ ] Refrescar `/me` tras cambiar el propio rol.
- [ ] Tratar el `403` de escalada al intentar borrar o cambiar el rol de un Administrador.

## 13. Frontend · acceso denegado y estados

- [ ] Crear `AccessDeniedPanel` con título, explicación y enlace al inicio.
- [ ] Reutilizarlo en `/users` y `/roles`.
- [ ] No redirigir ni hacer peticiones de datos al mostrar el panel.
- [ ] Mantener los estados de carga, vacío, error y sesión expirada existentes.
- [ ] Diferenciar `403` de error genérico en las pantallas.
- [ ] Comprobar que el panel funciona en claro y oscuro.

## 14. Frontend · estilos, accesibilidad y responsive

- [ ] Añadir estilos de `.access-denied` con tokens.
- [ ] Añadir estilos de `.role-actions` y áreas de 44 × 44 px.
- [ ] Añadir el tooltip CSS con `--surface`, `--line`, `--ink` y `--shadow`.
- [ ] Añadir estilos de la matriz de permisos, de la nota del Administrador y de las celdas con `enable = 0` («No aplica»).
- [ ] Convertir la matriz en tarjetas por módulo a 760 px.
- [ ] Comprobar que la matriz no desborda a 390 px.
- [ ] Revisar `caption`, `th scope`, etiquetas de checkbox y `aria-describedby`.
- [ ] Revisar el foco del tooltip y del botón `aria-disabled`.
- [ ] Revisar el foco inicial y el retorno en los diálogos.
- [ ] Revisar `aria-live` en guardado, alta, edición y borrado.
- [ ] Respetar `prefers-reduced-motion`.
- [ ] Confirmar contraste en claro y oscuro.
- [ ] Confirmar que no hay hex fuera de tokens.
- [ ] Comprobar 1440, 1024, 760 y 390 px.
- [ ] Comprobar la navegación completa por teclado y con lector de pantalla.

## 15. Verificación final

- [ ] `vendor/bin/pint --dirty --format agent`.
- [ ] `composer run types:check`.
- [ ] `php artisan test --compact tests/Feature/Api/V1/Modules`.
- [ ] `php artisan test --compact tests/Feature/Api/V1/Permissions`.
- [ ] `php artisan test --compact tests/Feature/Api/V1/Users`.
- [ ] `php artisan test --compact tests/Feature/Api/V1/Roles`.
- [ ] `php artisan test --compact tests/Feature/Api/V1/Auth`.
- [ ] `composer run test`.
- [ ] `php artisan route:list --path=api` con las rutas y middleware esperados.
- [ ] `npm run lint`.
- [ ] `npm run typecheck`.
- [ ] `npm run build` (en este entorno con Node 26; el proyecto recomienda Node 22 LTS).
- [ ] Flujo manual Administrador: barra, roles, ver, editar, permisos y borrado.
- [ ] Flujo manual Operario: barra solo con Usuarios, acceso denegado a Roles y `403`.
- [ ] Comprobar en base de datos `modules.key` (`system`, `users`, `roles`), `permission_headers.key` (`visible`, `create`, `update`, `delete`), `permissions.label` (`system.users.*` / `system.roles.*`) y `permissions.enable`.
- [ ] Ejecutar `php artisan permissions:sync` dos veces y comprobar que no duplica ni elimina etiquetas válidas.
- [ ] Añadir una etiqueta a `config('permissions.disabled')`, sincronizar y comprobar `enable = 0`, la limpieza de `permission_role` y la celda «No aplica».
- [ ] Matriz de Operario: Usuarios · Visible; guardar y comprobar `system.users.visible` en base de datos.
- [ ] Matriz de Administrador: habilitadas marcadas y deshabilitadas vacías, sin guardar; `PUT` forzado `422`.
- [ ] `PUT` con etiqueta deshabilitada devuelve `422` con «El permiso indicado no está disponible.».
- [ ] Tooltip de borrado con usuarios y con el rol 1.
- [ ] Usuarios como Operario: sin alta, sin selección y detalle de solo lectura.
- [ ] Escalada a Administrador bloqueada en UI y API.
- [ ] Cambio del propio rol y de los permisos propios refresca `/me`.
- [ ] Comprobar que no se añadieron dependencias.
- [ ] Revisar `git status` y que no se hayan tocado `frontend/samples/`, `spec_template/` ni `/demo`.
- [ ] Actualizar `spec/README.md` y `spec/constitution/roadmap.md` al terminar.
- [ ] Añadir la nota de cambio de contrato a las specs de 004 y 006.
- [ ] Marcar este checklist y resumir el resultado.

## 16. Pendientes de confirmar antes de implementar

- [ ] Confirmar que el rol Administrador se puede renombrar (solo se bloquean sus permisos y su borrado).
- [x] Confirmar las claves `visible`, `create`, `update` y `delete` para las cabeceras y la composición `system.users.visible`; el ejemplo `visibility`/`edit` de `prompt.md` queda descartado.
- [x] Confirmar columnas `key` en `modules` y `permission_headers`, con clave propia por segmento y ruta completa en el permiso.
- [x] Confirmar `permissions` con `id`, `label` y `enable`, y `permission_role` con `id`.
- [x] Confirmar `config/permissions.php` como origen de `enable` y `permissions:sync` como regeneración.
- [x] Confirmar que `enable = 0` no se asigna a nadie (tampoco al Administrador) y limpia asignaciones existentes.
- [ ] Confirmar que un actor no Administrador con `system.users.update` puede editar nombre, correo y contraseña de una cuenta Administrador, pero no su rol.
- [ ] Confirmar que un actor con `system.roles.update` puede modificar toda la matriz de un rol no Administrador, aunque no tenga esos permisos.
- [ ] Confirmar que los cambios de permisos no revocan sesiones y se aplican al recargar.
- [ ] Confirmar que las cabeceras de permiso no tendrán CRUD en esta feature.
- [ ] Confirmar que las claves de módulos y cabeceras no se editan desde el panel.
