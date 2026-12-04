# 009 · Establecimiento de contraseña por invitación

> **Estado:** implementada y revisada por 010. Backend con invitación por token, `POST /password-set`, reseteo exclusivo de root y notificaciones; frontend con `/password-set`, alta por invitación y botón de contraseña solo para root. Verificada con Pint, PHPStan, 256 tests, lint, typecheck y build. Pendiente la comprobación manual con Mailpit y navegador.
>
> **Modificada por 010:** el alta deja `email_verified_at = null` y el usuario nace Pendiente; solo `/password-set` lo activa y verifica. Ver [`../010-estados-usuario/spec.md`](../010-estados-usuario/spec.md).
>
> **Decisión:** es una feature nueva, no una corrección de 004/005. Añade un flujo público de establecimiento de contraseña, una pantalla nueva y cambia la autorización del restablecimiento manual. Modifica 004 (alta y edición de usuarios), 005 (tokens y pantalla de contraseña) y 008 (excepción de root).

## Problema

Hoy, al crear un usuario desde `/users`, el backend genera una contraseña y se la envía por correo. El administrador no la ve, pero la contraseña existe desde el primer momento y el usuario no participa en su elección. Además, cualquier usuario con `system.users.update` puede abrir el diálogo de cambio de contraseña y establecer una nueva.

El cambio busca que el usuario sea el único que define su contraseña inicial y que solo `root` pueda restablecerla manualmente.

## Objetivo

- Crear cuentas sin contraseña conocida por el administrador.
- Enviar al nuevo usuario un enlace de invitación para establecer su contraseña en `/password-set`.
- Retirar el cambio de contraseña de la edición de usuarios para todos los roles salvo `root`.
- Mantener el flujo de recuperación de 005 como vía de respaldo si la invitación caduca.

## Alcance

### Incluido

- `POST /api/v1/users` deja de enviar credenciales y envía una invitación para establecer contraseña.
- Nueva pantalla pública `/password-set`, con la misma estructura visual que `/reset-password`.
- `POST /api/v1/password-set` público para consumir el token de invitación.
- Nueva notificación `UserInvitationNotification` con enlace a `/password-set`.
- Contraseña interna aleatoria no revelada para que la cuenta no pueda iniciar sesión hasta que el usuario establezca la suya.
- `PATCH /api/v1/users/{id}` acepta `password` solo para `root`.
- Nuevo aviso por correo cuando `root` restablece una contraseña, con la contraseña escrita por root.
- Invalidación de tokens pendientes cuando root restablece una contraseña.
- Ocultar «Cambiar contraseña» del detalle de usuario a todos los roles salvo `root`.
- Copia nueva en el alta: «Enviaremos un correo para que establezca su contraseña».
- Tests de creación, invitación, `/password-set`, root y permisos.
- Accesibilidad y responsive reutilizando `auth.module.css`.

### Fuera de alcance

- Un endpoint para reenviar invitaciones desde `/users`; si el enlace caduca, se usa `/forgot-password`.
- Tabla nueva de invitaciones con estados o auditoría. Se reutiliza `password_reset_tokens`.
- Cambio de contraseña por el propio usuario con sesión iniciada; sigue siendo una tarea futura.
- 2FA, passkeys, verificación de correo o bloqueo de cuentas.
- Envío en cola o proveedor de correo distinto de `MAIL_*`.
- Historial de quién restableció una contraseña.
- Que `Administrador` (rol 3) pueda restablecer contraseñas; solo `root`.

## Decisiones cerradas

- **D-1 · Feature nueva:** se documenta en 009 porque añade superficie pública, token y cambios de contrato; no se reescribe 004/005.
- **D-2 · Token:** se reutiliza el broker de Laravel y la tabla `password_reset_tokens`. El token se guarda hasheado, caduca a los 60 minutos y es de un solo uso. No se crea una tabla nueva.
- **D-3 · Pantalla:** `/password-set?token=...&email=...` es pública, `noindex` y `no-referrer`, con el mismo layout de `(auth)` y los mismos campos que `/reset-password`.
- **D-4 · Alta:** cualquier usuario con `system.users.create` crea la cuenta sin enviar contraseña. El backend genera una contraseña interna aleatoria no revelada, marca `email_verified_at` como hoy y envía la invitación.
- **D-5 · Respuesta del alta:** se mantiene `{ "user": {...}, "email_sent": boolean }`; `email_sent` ahora significa «invitación enviada». No se devuelve ni se registra la contraseña interna.
- **D-6 · Invitación:** el correo incluye el botón «Establecer contraseña» y el enlace de respaldo, sin contraseña. Asunto: «Establece tu contraseña».
- **D-7 · Consumo:** `POST /password-set` valida token, correo, contraseña y confirmación; al completar, rota `remember_token`, revoca sesiones de base de datos y elimina el token.
- **D-8 · Respaldo:** si la invitación caduca o el usuario la pierde, puede usar `/forgot-password`; el enlace de 005 abre `/reset-password` y permite fijar la contraseña. No se añade reenvío de invitación.
- **D-9 · Root:** solo `root` puede enviar `password` en `PATCH /users/{id}`. El resto recibe `403` con «Solo el rol root puede restablecer contraseñas.».
- **D-10 · Aviso de root:** al restablecer, se envía al usuario un correo con la contraseña escrita por root. Se acepta el riesgo de enviar una contraseña en claro por correo porque es una herramienta de soporte/testing.
- **D-11 · Invalidación:** un restablecimiento de root elimina los tokens de invitación/reset pendientes del correo; el enlace anterior deja de funcionar.
- **D-12 · Fallo de correo:** si la invitación o el aviso de root no se pueden enviar, la operación de datos se mantiene y la respuesta indica `email_sent: false`. El frontend lo advierte.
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

- Sin `password`, mismo contrato de 004 para `name`, `email` y `role_id`.
- Con `password`:
  - `root`: acepta `{password}` (mínimo 8, máximo 255), actualiza, rota `remember_token`, revoca sesiones del usuario, invalida tokens pendientes y envía `UserPasswordResetNotification` con la contraseña.
  - Cualquier otro rol: `403` con «Solo el rol root puede restablecer contraseñas.».
- Respuesta con `password` incluye `email_sent: boolean`; el resto de respuestas mantiene `{ "user": {...} }`.

### `POST /api/v1/reset-password`

Sin cambios funcionales. Sigue siendo la vía de recuperación de 005 y comparte broker con la invitación.

## Correos

### Invitación

- **Clase:** `App\Notifications\UserInvitationNotification`.
- **Asunto:** «Establece tu contraseña».
- **Enlace:** `{FRONTEND_URL}/password-set?token=...&email=...`.
- **Contenido:** saludo, explicación de que la cuenta fue creada, botón «Establecer contraseña», caducidad de 60 minutos, aviso de un solo uso y enlace de respaldo.
- **No incluye contraseña.**

### Restablecimiento por root

- **Clase:** `App\Notifications\UserPasswordResetNotification`.
- **Asunto:** «Tu contraseña ha sido actualizada».
- **Contenido:** saludo, contraseña escrita por root, aviso de que puede cambiarla desde la recuperación, recomendación de iniciar sesión y cambiar la contraseña.
- **Incluye contraseña en claro.** Es una excepción de soporte/testing documentada en seguridad.

## Frontend

- `app/(auth)/password-set/page.tsx`: título «Establece tu contraseña», subtítulo y `Suspense`.
- `app/(auth)/password-set/SetPasswordForm.tsx`: reutiliza la estructura de `ResetPasswordForm`: correo de solo lectura, contraseña, confirmación, mostrar/ocultar, errores, éxito y enlace inválido.
- `lib/password-set.ts`: `setPassword({token,email,password,passwordConfirmation})`.
- `UserCreateDialog`: elimina las referencias a credenciales; indica que se enviará una invitación y muestra el resultado `email_sent`.
- `UserDetailDialog` / `UsersScreen`: «Cambiar contraseña» solo visible si la sesión es `root`.
- `UserPasswordDialog`: copia «Restablecer contraseña», aviso de que se enviará por correo y que solo root puede hacerlo.
- No se añaden colores, dependencias ni patrones visuales nuevos.

## Seguridad

- **SEC-1:** `/password-set` es público, exige CSRF y aplica límite de 10/min.
- **SEC-2:** el token se guarda hasheado; caduca a los 60 minutos y se invalida al usarse.
- **SEC-3:** una nueva invitación o solicitud de reset reemplaza el token anterior; un reset de root elimina los tokens pendientes.
- **SEC-4:** la contraseña interna del alta se genera con `Str::password` y nunca se muestra, registra ni devuelve.
- **SEC-5:** el enlace de invitación no contiene contraseña.
- **SEC-6:** solo `root` puede restablecer contraseñas; la comprobación se hace en la API, no solo en la UI.
- **SEC-7:** el correo de root incluye una contraseña en claro; se acepta como herramienta de soporte/testing y se documenta.
- **SEC-8:** los errores de token/correo no permiten enumerar cuentas.
- **SEC-9:** el token no se guarda en `localStorage`/`sessionStorage` y se elimina de la URL visible al terminar.
- **SEC-10:** tras establecer o restablecer se rotan `remember_token` y se revocan sesiones de base de datos.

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
7. Un usuario no root con `system.users.update` no ve el botón de cambio de contraseña y la API rechaza `password` con `403`.
8. `root` puede restablecer la contraseña desde el detalle, se envía el correo con la contraseña y el usuario puede iniciar sesión con ella.
9. Un restablecimiento de root invalida enlaces de invitación/reset pendientes.
10. Si el correo de invitación o de root falla, la operación de datos se mantiene y `email_sent: false` se comunica en la UI.
11. `/password-set` mantiene la estructura visual de `/reset-password` y pasa las comprobaciones de accesibilidad y responsive.
12. Pint, PHPStan, tests, lint, typecheck y build pasan.

## Impacto en features existentes

- **004:** cambia el significado del alta (invitación en vez de credenciales), retira el cambio de contraseña general y añade la excepción root.
- **005:** comparte broker y añade `/password-set`, pero `/reset-password` y `/forgot-password` no cambian de comportamiento.
- **008:** concreta la excepción de root para restablecer contraseñas; el rol `Administrador` no puede hacerlo.

## Supuestos

- Se acepta reutilizar `password_reset_tokens` en lugar de crear una tabla de invitaciones.
- Si el enlace de invitación caduca, el usuario usa la recuperación de 005; no se implementa reenvío de invitación en esta feature.
- La cuenta se marca como verificada al crearla, como en 004.
- La contraseña interna aleatoria es suficiente para impedir el primer acceso hasta establecer la definitiva.
- El correo con la contraseña de root es una excepción aceptada para soporte/testing.
