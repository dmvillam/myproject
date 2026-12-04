# 008 · Root y rol Administrador

> **Estado:** implementada. Separa el rol maestro `root` (id 1) del rol `Administrador` (id 3). Verificada con Pint, PHPStan, 257 tests, lint, typecheck y build. Pendiente la comprobación visual manual en navegador.
>
> **Modifica a 007:** el rol maestro deja de llamarse «Administrador» y pasa a ser `root`; se añade un rol «Administrador» normal con todos los permisos actuales.
>
> **Modificada por 009:** `root` puede reenviar la invitación para establecer contraseña desde el detalle; `Administrador` y el resto de roles no. Ver [`../009-establecimiento-contrasena/spec.md`](../009-establecimiento-contrasena/spec.md).
>
> **Modificada por 010:** el usuario root no se puede inhabilitar; su switch de estado está bloqueado. Ver [`../010-estados-usuario/spec.md`](../010-estados-usuario/spec.md).

## Problema

En 007 el rol id 1 era a la vez el rol maestro fijo y el rol llamado «Administrador». Eso impide tener un rol administrador editable que pueda quedarse atrás cuando se añadan permisos nuevos: el maestro debe conservar siempre todos los permisos habilitados, mientras que un administrador operativo puede tener un subconjunto.

## Decisiones

- **D-1 · Roles:** `root` (id 1), `Operario` (id 2) y `Administrador` (id 3). `root` es el rol maestro; `Administrador` es un rol normal creado con todos los permisos actuales.
- **D-2 · Root:** id 1, siempre recibe todas las etiquetas con `enable = 1`, no se puede borrar y su matriz es de solo lectura. Solo root puede renombrarlo y editar su descripción; la autorización usa el id, no el nombre.
- **D-3 · Administrador:** id 3, recibe todos los permisos habilitados en la siembra. En el futuro, los permisos nuevos no se le asignan automáticamente. Solo `root` puede asignarlo, retirarlo, editar su nombre/matriz y borrarlo.
- **D-4 · Usuarios:** el usuario id 1 (`admin@my.project`) conserva el rol maestro; el resto de usuarios de demostración siguen como `Operario`. No se asigna inicialmente ningún usuario a `Administrador`.
- **D-5 · Escalada:** solo `root` puede asignar o retirar `root` y `Administrador`, cambiar el rol de cuentas con esos roles y borrarlas. El resto recibe `403` con un mensaje específico.
- **D-6 · Selectores:** `GET /roles/options` excluye `root` y `Administrador` para cualquier actor que no sea `root`.
- **D-7 · UI:** las acciones de permisos/edición/borrado del rol `Administrador` solo aparecen para `root`. El detalle de una cuenta `root` o `Administrador` muestra el rol bloqueado para actores no root.
- **D-8 · Mensajes:** «Solo el rol root puede asignar el rol root.», «… el rol Administrador.», «… cambiar el rol de una cuenta root.», «… de una cuenta administradora.», «… borrar a una cuenta root.», «… administradora.» y «… gestionar el rol Administrador.».
- **D-9 · Datos:** una migración renombra el rol 1 a `root`, crea el rol 3 si falta y le asigna todos los permisos habilitados. `RoleSeeder` y `RolePermissionSeeder` repiten el catálogo de forma idempotente.

## Contrato de API

- `GET /api/v1/roles/options`: root recibe los tres roles; el resto solo `Operario`.
- `GET/PUT /api/v1/roles/3/permissions`: solo root; cualquier otro recibe `403` con «Solo el rol root puede gestionar el rol Administrador.».
- `GET/PUT /api/v1/roles/1/permissions`: `GET` devuelve la matriz de root; `PUT` sigue devolviendo `422` con «El rol root siempre tiene todos los permisos habilitados.».
- `PUT/DELETE /api/v1/roles/3`: solo root. Un no root recibe `403`; root puede editar o borrar el rol si no tiene usuarios.
- `DELETE /api/v1/roles/1`: `422` con «El rol root no se puede borrar.».
- `POST/PATCH/DELETE /api/v1/users`: las reglas de escalada de D-5 se aplican a `role_id` 1 y 3, y a cuentas que ya tengan esos roles.
- `/me` y login devuelven `role.name = root` para el usuario maestro y los permisos habituales.

## Requisitos funcionales

- **FR-1:** existen tres roles iniciales con ids 1, 2 y 3 y nombres `root`, `Operario` y `Administrador`.
- **FR-2:** root tiene todos los permisos habilitados y su matriz es de solo lectura.
- **FR-3:** Administrador tiene los 8 permisos actuales y su matriz es editable únicamente por root.
- **FR-4:** los permisos nuevos solo llegan a root automáticamente; Administrador conserva solo los asignados.
- **FR-5:** solo root puede gestionar las cuentas y el rol Administrador.
- **FR-6:** los selectores de rol de usuarios excluyen root y Administrador para actores no root.
- **FR-7:** la UI oculta acciones de Administrador a actores no root y bloquea el rol de cuentas root/Administrador.
- **FR-8:** los tests de 007 se actualizan y se añaden casos para root y Administrador.

## Criterios de aceptación

1. Tras migrar y sembrar, existen `root`, `Operario` y `Administrador` con ids 1, 2 y 3.
2. El usuario id 1 tiene rol root; los usuarios de demostración siguen como Operario.
3. root recibe las 8 etiquetas habilitadas y Administrador las 8 actuales; Operario solo `system.users.visible`.
4. Un actor no root no puede asignar root ni Administrador, cambiar el rol de esas cuentas ni borrarlas.
5. Un actor no root con `roles.update` no puede leer ni guardar la matriz de Administrador.
6. Un actor no root con `roles.update/delete` no puede renombrar ni borrar el rol Administrador.
7. root puede gestionar el rol Administrador y sus cuentas.
8. `DELETE /roles/1` devuelve `422`; `PUT /roles/1/permissions` devuelve `422`.
9. La UI muestra «Permisos»/«Borrar» del rol Administrador solo a root y bloquea el rol de cuentas root/Administrador.
10. Pint, PHPStan, tests, lint, typecheck y build pasan.
