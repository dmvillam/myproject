# Tareas · 008 Root y rol Administrador

> **Estado:** implementada. Checklist de verificación automática completado; queda la comprobación visual manual.

## 1. Datos

- [x] Renombrar el rol 1 a `root` mediante migración.
- [x] Crear el rol `Administrador` (id 3).
- [x] Asignar al rol 3 todos los permisos habilitados.
- [x] Actualizar `RoleSeeder`, `RolePermissionSeeder` y `AdminUserSeeder`.
- [x] Asignar root al usuario id 1 y mantener al resto como Operario.
- [x] Definir `ROOT_ID`, `OPERATOR_ID` y `ADMINISTRATOR_ID`.

## 2. Autorización

- [x] Crear `RootGuard` y retirar `AdministratorGuard`.
- [x] Proteger la asignación de root y Administrador.
- [x] Proteger el cambio de rol de cuentas root y administradoras.
- [x] Proteger el borrado de cuentas root y administradoras.
- [x] Restringir a root la edición y el borrado del rol Administrador.
- [x] Restringir a root la matriz de permisos de Administrador.
- [x] Mantener la matriz de root en solo lectura y su borrado bloqueado.
- [x] Excluir root y Administrador de `/roles/options` para actores no root.
- [x] Actualizar mensajes de error.

## 3. Frontend

- [x] Añadir constantes de ids de rol.
- [x] Ocultar acciones de Administrador a actores no root.
- [x] Bloquear el rol de cuentas root/administradoras en el detalle.
- [x] Actualizar notas y tooltips de root.
- [x] Mantener la matriz de root en solo lectura.

## 4. Tests y verificación

- [x] Actualizar tests de roles, permisos, autenticación y usuarios.
- [x] Añadir tests de root y Administrador.
- [x] Pint.
- [x] PHPStan.
- [x] `php artisan test --compact` (257 tests).
- [x] `npm run lint`.
- [x] `npm run typecheck`.
- [x] `npm run build`.
- [ ] Comprobación visual manual en navegador (1440, 1024, 760 y 390 px; claro y oscuro; teclado y lector de pantalla).
