# 009 · Establecimiento de contraseña por invitación

> **Estado:** implementada y revisada por 010. Backend con invitación por token, `POST /password-set` y notificaciones; frontend con `/password-set` y alta por invitación. Verificada con Pint, PHPStan, 257 tests, lint, typecheck y build. Pendiente la comprobación manual con Mailpit y navegador.
>
> **Modificada por 010:** el alta deja `email_verified_at = null` y el usuario nace Pendiente; solo `/password-set` lo activa y verifica. Ver [`../010-estados-usuario/spec.md`](../010-estados-usuario/spec.md).
>
> **Corrección posterior:** root ya no puede escribir ni enviar contraseñas. El botón del detalle se sustituye por «Reenviar solicitud», que regenera el token y reenvía la misma invitación de `/password-set`. Se elimina `UserPasswordResetNotification` y el soporte de `password` en `PATCH /users/{id}`.
>
> **Corrección de UI:** el toast global usa un popover manual para entrar en la capa superior del navegador y mostrarse por encima del backdrop de los diálogos. Usa una sombra reforzada (`--shadow-toast`) para resaltar. «Reenviar solicitud» solo aparece en cuentas Pendientes.
>
> **Decisión:** es una feature nueva, no una corrección de 004/005. Añade un flujo público de establecimiento de contraseña, una pantalla nueva y el reenvío de invitaciones desde root. Modifica 004 (alta y edición de usuarios), 005 (tokens y pantalla de contraseña) y 008 (excepción de root).

## Problema

Hoy, al crear un usuario desde `/users`, el backend genera una contraseña y se la envía por correo. El administrador no la ve, pero la contraseña existe desde el primer momento y el usuario no participa en su elección. Además, cualquier usuario con `system.users.update` puede abrir el diálogo de cambio de contraseña y establecer una nueva.

El cambio busca que el usuario sea el único que define su contraseña inicial y que `root` pueda reenviar la invitación cuando sea necesario, sin escribir contraseñas.

## Objetivo

- Crear cuentas sin contraseña conocida por el administrador.
- Enviar al nuevo usuario un enlace de invitación para establecer su contraseña en `/password-set`.
- Retirar el cambio de contraseña de la edición de usuarios para todos los roles.
- Sustituir el antiguo botón de contraseña de root por «Reenviar solicitud».
- Mantener el flujo de recuperación de 005 como vía de respaldo si la invitación caduca.

## Alcance

### Incluido

- `POST /api/v1/users` deja de enviar credenciales y envía una invitación para establecer contraseña.
- Nueva pantalla pública `/password-set`, con la misma estructura visual que `/reset-password`.
- `POST /api/v1/password-set` público para consumir el token de invitación.
- Nueva notificación `UserInvitationNotification` con enlace a `/password-set`.
- Contraseña interna aleatoria no revelada para que la cuenta no pueda iniciar sesión hasta que el usuario establezca la suya.
- `PATCH /api/v1/users/{id}` deja de aceptar `password`; el campo responde `422`.
- Nuevo `POST /api/v1/users/{id}/invitation` para que root reenvíe la invitación.
- El reenvío regenera el token y no cambia el estado ni la verificación del usuario.
- Mostrar «Reenviar solicitud» en el detalle solo para root.
- Copia nueva en el alta: «Enviaremos un correo para que establezca su contraseña».
- Tests de creación, invitación, `/password-set`, root y permisos.
- Accesibilidad y responsive reutilizando `auth.module.css`.

### Fuera de alcance

- Un endpoint para reenviar invitaciones desde `/users`; si el enlace caduca, se usa `/forgot-password`.
- Tabla nueva de invitaciones con estados o auditoría. Se reutiliza `password_reset_tokens`.
- Cambio de contraseña por el propio usuario con sesión iniciada; sigue siendo una tarea futura.
- 2FA, passkeys, verificación de correo o bloqueo de cuentas.
- Envío en cola o proveedor de correo distinto de `MAIL_*`.
- Historial de quién reenvió una invitación o auditoría de envíos.
- Que `Administrador` (rol 3) pueda reenviar invitaciones; solo `root`.

## Decisiones cerradas

- **D-1 · Feature nueva:** se documenta en 009 porque añade superficie pública, token y cambios de contrato; no se reescribe 004/005.
- **D-2 · Token:** se reutiliza el broker de Laravel y la tabla `password_reset_tokens`. El token se guarda hasheado, caduca a los 60 minutos y es de un solo uso. No se crea una tabla nueva.
- **D-3 · Pantalla:** `/password-set?token=...&email=...` es pública, `noindex` y `no-referrer`, con el mismo layout de `(auth)` y los mismos campos que `/reset-password`.
- **D-4 · Alta:** cualquier usuario con `system.users.create` crea la cuenta sin enviar contraseña. El backend genera una contraseña interna aleatoria no revelada, marca `email_verified_at` como hoy y envía la invitación.
- **D-5 · Respuesta del alta:** se mantiene `{ "user": {...}, "email_sent": boolean }`; `email_sent` ahora significa «invitación enviada». No se devuelve ni se registra la contraseña interna.
- **D-6 · Invitación:** el correo incluye el botón «Establecer contraseña» y el enlace de respaldo, sin contraseña. Asunto: «Establece tu contraseña».
- **D-7 · Consumo:** `POST /password-set` valida token, correo, contraseña y confirmación; al completar, rota `remember_token`, revoca sesiones de base de datos y elimina el token.
- **D-8 · Respaldo:** si la invitación caduca o el usuario la pierde, root puede reenviarla desde el detalle. El usuario también puede usar `/forgot-password`; el enlace de 005 abre `/reset-password` y permite fijar la contraseña, sin activar la cuenta.
- **D-9 · Reenvío:** solo `root` puede llamar a `POST /users/{id}/invitation`. El resto recibe `403` con «Solo el rol root puede reenviar invitaciones.».
- **D-10 · Sin contraseña manual:** `password` queda prohibida en `PATCH /users/{id}` para todos los roles. El detalle de usuario solo ofrece «Reenviar solicitud».
- **D-11 · Reenvío:** el endpoint regenera el token con el broker y envía `UserInvitationNotification`; no modifica `email_verified_at` ni el estado.
- **D-12 · Fallo de correo:** si la invitación no se puede enviar, el token se mantiene y la respuesta indica `email_sent: false`. El frontend lo advierte.
- **D-13 · Sin cambio de tema:** `/password-set` usa la superficie de autenticación clara en ambos temas, igual que 005.

## Contrato de API

### `POST /api/v1/users`

Requiere `auth:sanctum` y `system.users.create`.

```json
{
  "name": "Ana Ruiz",
  "email": "ana.ruiz@my.project",
  "role_id": 2
}
```

- `password` sigue prohibida en el alta.
- El backend genera una contraseña interna aleatoria no revelada para que la cuenta no pueda iniciar sesión hasta completar la invitación.
- Si el correo de invitación falla, responde `201` con `email_sent: false` y la cuenta queda creada.
- Respuesta `201`:

```json
{
  "user": {
    "id": 36,
    "name": "Ana Ruiz",
    "email": "ana.ruiz@my.project",
    "email_verified": true,
    "role": { "id": 2, "name": "Operario" }
  },
  "email_sent": true
}
```

### `POST /api/v1/password-set`

Público, CSRF, límite 10 peticiones/minuto por IP (mismo limitador que reset).

```json
{
  "token": "token-del-enlace",
  "email": "ana.ruiz@my.project",
  "password": "NuevaClave123",
  "password_confirmation": "NuevaClave123"
}
```

Respuesta `200`:

```json
{
  "message": "Contraseña establecida. Inicia sesión con tu nueva contraseña."
}
```

Errores:

| Situación | Código | Clave | Mensaje |
| --- | --- | --- | --- |
| Token ausente | `422` | `token` | `El enlace no es válido. Solicita uno nuevo.` |
| Token inválido, caducado, usado o correo inexistente | `422` | `token` | `El enlace no es válido o ha caducado. Solicita uno nuevo.` |
| Contraseña ausente | `422` | `password` | `Escribe una contraseña nueva.` |
| Contraseña < 8 | `422` | `password` | `La contraseña debe tener al menos 8 caracteres.` |
| Contraseña > 255 | `422` | `password` | `La contraseña no puede superar los 255 caracteres.` |
| Confirmación distinta | `422` | `password` | `Las contraseñas no coinciden.` |
| Demasiadas solicitudes | `429` | — | `Demasiadas solicitudes. Espera un minuto e inténtalo de nuevo.` |

- No revela si el correo existe.
- No inicia sesión automáticamente.
- Al completar, elimina el token y revoca sesiones persistentes.

### `PATCH /api/v1/users/{user}`

- Mismo contrato de 004 para `name`, `email` y `role_id`.
- `password` está prohibida para todos los roles y responde `422` con «La contraseña se gestiona desde la invitación del usuario.».
- La respuesta es siempre `{ "user": {...} }`.

### `POST /api/v1/users/{user}/invitation`

Requiere `system.users.update`; solo root puede ejecutarlo.

- Regenera el token del broker y reenvía `UserInvitationNotification`.
- No cambia `email_verified_at` ni el estado.
- Un enlace anterior deja de valer.
- Respuesta `200`:

```json
{
  "message": "Solicitud reenviada.",
  "email_sent": true
}
```

- `403` si el actor no es root, con «Solo el rol root puede reenviar invitaciones.».
- `404` si el usuario no existe.

### `POST /api/v1/reset-password`

Sin cambios funcionales. Sigue siendo la vía de recuperación de 005 y comparte broker con la invitación.

## Correos

### Invitación

- **Clase:** `App\Notifications\UserInvitationNotification`.
- **Asunto:** «Establece tu contraseña».
- **Enlace:** `{FRONTEND_URL}/password-set?token=...&email=...`.
- **Contenido:** saludo, explicación de que la cuenta fue creada, botón «Establecer contraseña», caducidad de 60 minutos, aviso de un solo uso y enlace de respaldo.
- **No incluye contraseña.**

### Reenvío

- Usa la misma `UserInvitationNotification` de la invitación; no hay un correo de contraseña escrita.
- Root puede reenviar la solicitud desde el detalle del usuario.
- El correo no incluye contraseña.

## Frontend

- `app/(auth)/password-set/page.tsx`: título «Establece tu contraseña», subtítulo y `Suspense`.
- `app/(auth)/password-set/SetPasswordForm.tsx`: reutiliza la estructura de `ResetPasswordForm`: correo de solo lectura, contraseña, confirmación, mostrar/ocultar, errores, éxito y enlace inválido.
- `lib/password-set.ts`: `setPassword({token,email,password,passwordConfirmation})`.
- `UserCreateDialog`: elimina las referencias a credenciales; indica que se enviará una invitación y muestra el resultado `email_sent`.
- `UserDetailDialog` / `UsersScreen`: «Reenviar solicitud» solo visible si la sesión es `root` y el usuario está en estado Pendiente. Al activarse desaparece.
- El botón llama a `POST /users/{id}/invitation`, muestra «Enviando…», deshabilita mientras envía y avisa del resultado.
- No se añaden colores, dependencias ni patrones visuales nuevos.

## Seguridad

- **SEC-1:** `/password-set` es público, exige CSRF y aplica límite de 10/min.
- **SEC-2:** el token se guarda hasheado; caduca a los 60 minutos y se invalida al usarse.
- **SEC-3:** una nueva invitación o solicitud de reset reemplaza el token anterior; el reenvío invalida el enlace previo.
- **SEC-4:** la contraseña interna del alta se genera con `Str::password` y nunca se muestra, registra ni devuelve.
- **SEC-5:** el enlace de invitación no contiene contraseña.
- **SEC-6:** solo `root` puede reenviar invitaciones; la comprobación se hace en la API, no solo en la UI.
- **SEC-7:** no se envía ninguna contraseña en claro por correo; el reenvío usa la invitación.
- **SEC-8:** los errores de token/correo no permiten enumerar cuentas.
- **SEC-9:** el token no se guarda en `localStorage`/`sessionStorage` y se elimina de la URL visible al terminar.
- **SEC-10:** tras establecer la contraseña se rota `remember_token` y se revocan sesiones de base de datos.

## Accesibilidad y responsive

- Cada campo con `<label>`, `aria-invalid` y `aria-describedby`.
- Foco al primer error; estado de enlace inválido con enlace a recuperación.
- `aria-busy` y botón deshabilitado durante el envío.
- Mostrar/ocultar con `aria-pressed`.
- `/password-set` reutiliza `auth.module.css`, con 1440 y 390 px comprobados.
- `prefers-reduced-motion` respetado.

## Criterios de aceptación

1. Crear un usuario desde `/users` no envía contraseña; envía una invitación a `/password-set` y la respuesta no contiene contraseña.
2. El nuevo usuario no puede iniciar sesión con una contraseña conocida por el administrador.
3. El enlace de invitación abre `/password-set` con correo de solo lectura y token.
4. Con token válido y contraseñas coincidentes, el usuario establece su contraseña y puede iniciar sesión.
5. Un token inválido, caducado o usado muestra el estado de enlace inválido y la vía a `/forgot-password`.
6. El token de invitación es de un solo uso y las sesiones persistentes se revocan al establecer la contraseña.
7. Ningún rol puede enviar `password` en `PATCH /users/{id}`; la API responde `422`.
8. `root` ve «Reenviar solicitud» en el detalle y el usuario recibe una nueva invitación; el enlace anterior deja de funcionar.
9. El reenvío no cambia el estado ni `email_verified_at` del usuario.
10. Si el correo de reenvío falla, la operación se mantiene y `email_sent: false` se comunica en la UI.
11. `/password-set` mantiene la estructura visual de `/reset-password` y pasa las comprobaciones de accesibilidad y responsive.
12. Pint, PHPStan, tests, lint, typecheck y build pasan.

## Impacto en features existentes

- **004:** cambia el significado del alta (invitación en vez de credenciales) y retira el cambio de contraseña de la edición.
- **005:** comparte broker y añade `/password-set`, pero `/reset-password` y `/forgot-password` no cambian de comportamiento.
- **008:** root puede reenviar invitaciones; `Administrador` y el resto no. Root ya no escribe contraseñas.

## Supuestos

- Se acepta reutilizar `password_reset_tokens` en lugar de crear una tabla de invitaciones.
- Si el enlace de invitación caduca, root puede reenviar la solicitud desde el detalle o el usuario puede usar la recuperación de 005.
- La cuenta se crea sin verificar y en estado Pendiente, según 010.
- La contraseña interna aleatoria es suficiente para impedir el primer acceso hasta establecer la definitiva.
- No se envía ninguna contraseña por correo; el reenvío usa la invitación.
