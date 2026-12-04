# Plan técnico · 008 Root y rol Administrador

> **Estado:** implementado. Base: [`spec.md`](./spec.md).

## Backend

- Migración `add_root_and_administrator_roles`:
  - renombra el rol 1 a `root`;
  - crea el rol 3 `Administrador` si no existe;
  - asigna al rol 3 todos los permisos habilitados.
- `Role`: constantes `ROOT_ID = 1`, `OPERATOR_ID = 2` y `ADMINISTRATOR_ID = 3`.
- `UserPermissions`: el atajo de permisos totales usa `ROOT_ID`.
- `RootGuard` sustituye a `AdministratorGuard`:
  - escalada de `root` y `Administrador`;
  - borrado de cuentas root/administradoras;
  - gestión del rol Administrador.
- `RoleController`:
  - `options` excluye root y Administrador para actores no root;
  - `update` y `destroy` exigen root para el rol Administrador;
  - solo root puede renombrar el rol root;
  - `destroy` bloquea root con `422`.
- `RolePermissionController`:
  - `show/update` exigen root para la matriz de Administrador;
  - la matriz de root sigue en solo lectura.
- `UserController` usa `RootGuard` en alta, edición y borrado.
- Seeders:
  - `RoleSeeder` crea root, Operario y Administrador;
  - `RolePermissionSeeder` asigna todo lo habilitado a root y Administrador, y `system.users.visible` a Operario;
  - `AdminUserSeeder` asigna root al usuario local.
- `UserFactory` ofrece estados `root()` y `administrator()`.
- Tests actualizados y nuevos para root, Administrador, opciones y escalada.

## Frontend

- Constantes `ROOT_ROLE_ID = 1` y `ADMINISTRATOR_ROLE_ID = 3` en `lib/roles.ts`.
- `RolesScreen` distingue root del resto y pasa `isRoot` a la tabla.
- `RoleRow`:
  - oculta Permisos/Borrar del rol Administrador a actores no root;
  - bloquea el borrado de root con el tooltip «El rol root no se puede borrar.».
- `RoleViewDialog` solo permite editar Administrador a root.
- `RolePermissionsDialog` solo es de solo lectura para root y muestra la nota de root.
- `UsersScreen` bloquea el rol de cuentas root y Administrador para actores no root.
- `UserDetailDialog` explica que solo root puede cambiar el rol de esa cuenta.

## Verificación

- Pint, PHPStan y `php artisan test --compact` (256 tests).
- `npm run lint`, `npm run typecheck` y `npm run build`.
- Comprobación manual: root ve y gestiona todo; Operario no ve roles; un rol con `roles.update` ve Administrador en la lista pero no puede abrir su matriz ni renombrarlo/borrarlo.
