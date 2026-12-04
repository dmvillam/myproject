# 010 · Estados de usuario y activación por invitación

> **Estado:** implementada. Añade estados Activo/Pendiente/Inactivo, activa la cuenta al establecer la contraseña y permite inhabilitar usuarios desde el detalle. Verificada con Pint, PHPStan, 256 tests, lint, typecheck y build. Pendiente la comprobación visual en navegador.
>
> **Modifica a 009:** el alta deja `email_verified_at` en `null` y el usuario nace Pendiente; solo `/password-set` lo activa. Modifica también 004, 008 y el login.

## Problema

009 dejó el alta con invitación, pero seguía marcando `email_verified_at` al crear la cuenta y no existía un estado explícito de cuenta. No se podía mostrar «Pendiente» de forma fiable ni inhabilitar usuarios sin borrarlos.

## Decisiones

- **D-1 · Catálogo:** tabla `user_statuses` con `id`, `label` y `description`; `UserStatus` con `ACTIVE_ID = 1`, `PENDING_ID = 2`, `INACTIVE_ID = 3`.
- **D-2 · Semilla:** `Activo` («Permite al usuario ingresar al sistema»), `Pendiente` («El usuario debe comprobar su correo y establecer su contraseña») e `Inactivo` («El usuario ha sido inhabilitado por un administrador»).
- **D-3 · Usuarios:** `users.status_id` nullable con FK a `user_statuses`; las cuentas existentes se rellenan como Activo. Las cuentas nuevas se crean Pendiente y con `email_verified_at = null`.
- **D-4 · Activación:** solo `POST /password-set` marca `email_verified_at = now()` y deja el estado Activo. `/reset-password` y el restablecimiento de root no activan ni verifican.
- **D-5 · Login:** solo usuarios Activo pueden iniciar sesión. Pendiente responde `403` con «Debes establecer tu contraseña desde el enlace que enviamos a tu correo.»; Inactivo, `403` con «Tu cuenta está inactiva. Contacta con un administrador.».
- **D-6 · Toggle:** `PATCH /api/v1/users/{user}/status` con `{active: boolean}` exige `system.users.update`.
  - `active=false` → Inactivo y revoca sesiones.
  - `active=true` → Activo si `email_verified_at` no es nulo; Pendiente si es nulo.
- **D-7 · Root:** el usuario con rol root no se puede inhabilitar. La API devuelve `403`; la UI deshabilita el switch con explicación.
- **D-8 · Listado:** el estado se muestra con su etiqueta y un tooltip nativo con la descripción. Activo/Pendiente/Inactivo tienen estilos propios.
- **D-9 · Detalle:** el estado incluye un switch accesible (`role="switch"`) dentro del modal. Pendiente se muestra encendido; Inactivo, apagado; Activo, encendido.
- **D-10 · Permisos:** cualquier usuario con `system.users.update` puede cambiar el estado de cuentas no root, incluido el rol Administrador. Root sigue protegido.

## Contrato de API

### `PATCH /api/v1/users/{user}/status`

```json
{ "active": false }
```

Respuesta `200`:

```json
{
  "user": {
    "id": 12,
    "email_verified": false,
    "status": {
      "id": 3,
      "label": "Inactivo",
      "description": "El usuario ha sido inhabilitado por un administrador"
    }
  }
}
```

- `active` obligatorio y booleano.
- `404` si el usuario no existe.
- `403` sin `system.users.update`.
- `403` con «El usuario root no se puede inhabilitar.» si el objetivo es root.
- La desactivación revoca las sesiones de base de datos del usuario.

### Login

- Activo: flujo normal.
- Pendiente: `403`; no se crea sesión.
- Inactivo: `403`; no se crea sesión.
- El intento se registra como fallido.

## Modelo de datos

```text
user_statuses
├── id          bigint unsigned, PK
├── label       string(50), unique
└── description string(255), nullable

users
└── status_id   bigint unsigned, nullable, FK user_statuses, restrictOnDelete
```

- Sin timestamps en `user_statuses`.
- Migración de datos: los usuarios existentes pasan a Activo.
- `User` tiene `status()` y `status_id`; el valor por defecto del modelo es Pendiente.

## Frontend

- `DirectoryUser` incluye `status: { id, label, description } | null`.
- `UserRow` muestra `status.label` con clases `is-verified`, `is-pending` o `is-inactive`; el hover usa la descripción del estado.
- `UserDetailDialog` incluye el switch; estado Pendiente se pinta encendido. Al apagarlo se envía Inactivo; al encenderlo, Activo si hay verificación y Pendiente si no.
- El switch está deshabilitado para cuentas root y sin `users.update`.
- `UsersScreen` actualiza fila y detalle tras cambiar el estado y muestra un aviso.
- No se añaden dependencias ni tokens nuevos.

## Criterios de aceptación

1. Existen `user_statuses` con los tres registros y textos indicados.
2. Las cuentas existentes quedan Activo; las nuevas se crean Pendiente y sin verificar.
3. `/password-set` marca `email_verified_at` y deja Activo.
4. `/reset-password` y el reset de root no cambian el estado ni verifican.
5. Pendiente e Inactivo no pueden iniciar sesión; Activo sí.
6. El listado muestra el estado y su descripción al pasar el cursor.
7. El detalle permite alternar Activo/Inactivo con el switch; Pendiente se muestra encendido.
8. Reactivar una cuenta inactiva sin verificar la deja Pendiente.
9. Root no se puede inhabilitar ni por API ni desde la UI.
10. Un usuario sin `system.users.update` no puede cambiar estados.
11. Pint, PHPStan, 256 tests, lint, typecheck y build pasan.

## Impacto

- **004:** el estado de usuario y el toggle se añaden al listado y al detalle.
- **008:** root queda protegido frente a la inhabilitación.
- **009:** el alta queda Pendiente y solo `/password-set` activa.
