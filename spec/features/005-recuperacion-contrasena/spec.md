# 005 · Recuperación de contraseña

> **Estado:** implementada. Endpoints, notificación, vistas de correo, purga, pantallas públicas y tests completados. Queda pendiente la comprobación manual del flujo con Mailpit y la revisión visual en navegador.
>
> Depende de 004 para reutilizar `RevokeUserSessions`, los helpers de escritura con reintento `419` y el tratamiento de errores de validación. Si 005 se ejecuta antes que 004, esos elementos se crean aquí.
>
> **Modificada por 009:** se añade `/password-set` para el primer establecimiento de contraseña y se comparte el broker/tokens con este flujo. `/forgot-password` y `/reset-password` mantienen su comportamiento. Ver [`../009-establecimiento-contrasena/spec.md`](../009-establecimiento-contrasena/spec.md).

## Problema

Un usuario que olvida su contraseña no puede recuperarla. Hoy solo un administrador autenticado puede cambiarla (feature 004) o el equipo técnico puede tocarla en base de datos. La feature 001 dejó la recuperación explícitamente fuera de alcance.

Fortify tiene `resetPasswords` activado, pero esas rutas y pantallas son las del starter kit Inertia: no están conectadas a la API ni al panel, y el enlace del correo apunta a una ruta de Laravel, no al frontend. El envío de correo ya funciona en local con Mailpit, pero no hay ningún flujo de producto que lo use.

## Objetivo

Permitir que cualquier usuario recupere el acceso por sí mismo: solicita un enlace por correo desde `/forgot-password`, abre `/reset-password` desde el enlace, define una contraseña nueva y vuelve a iniciar sesión. El enlace caduca, es de un solo uso, no revela si el correo existe y revoca las sesiones persistentes del usuario.

## Alcance

### Incluido

- `POST /api/v1/forgot-password` público, con límite de peticiones y respuesta genérica.
- `POST /api/v1/reset-password` público, con validación de token, contraseña y confirmación.
- Notificación `ResetPasswordNotification` en español, con enlace absoluto a `FRONTEND_URL/reset-password`.
- Vista HTML y versión de texto del correo, con la paleta de `/demo` aplicada en hex inline.
- Sustitución del envío por defecto de Laravel mediante `User::sendPasswordResetNotification`.
- Caducidad de 60 minutos y throttle de 60 segundos del broker, ya configurados en `config/auth.php`.
- Límites de peticiones: 5/min por correo + IP en forgot y 10/min por IP en reset.
- Revocación de todas las sesiones del usuario y rotación de `remember_token` al completar el reset.
- Comando `password-reset:prune` y purga diaria de tokens con más de 24 horas.
- Pantallas públicas `/forgot-password` y `/reset-password` en `frontend/`.
- Enlace «¿Olvidaste tu contraseña?» en `/login`.
- Estado de enlace inválido o caducado con acceso directo a solicitar otro.
- Tests de backend para todos los códigos y mensajes de error.
- Documentación de Mailpit y de `FRONTEND_URL` en `README.md`.
- Verificación manual del flujo completo con Mailpit.

### Fuera de alcance

- Invitaciones o establecimiento de contraseña para cuentas creadas desde el panel. 004 mantiene la contraseña de un solo uso; la invitación será otra feature.
- Verificación de correo y reenvío de la verificación.
- 2FA, passkeys y códigos de recuperación.
- Cambio de contraseña con la sesión iniciada (feature 004).
- Aviso por correo de «tu contraseña ha cambiado» u otras notificaciones de seguridad.
- Desbloqueo de cuentas, preguntas de seguridad o CAPTCHA.
- Auto-login después del reset: siempre se vuelve a `/login`.
- Redirección a una ruta protegida concreta después del reset (`next` queda fuera).
- Traducción completa de la aplicación: solo se añaden los textos de este flujo en español.
- Instalación o configuración de Mailpit como parte del código; se documenta en el README.
- Proveedor de correo de producción (SES, Postmark, Resend, Mailgun) y DNS (SPF/DKIM/DMARC).
- Tabla de auditoría de solicitudes de reset, panel de rate limits o métricas.
- Rediseño de `/login` más allá del enlace de recuperación.
- Pantallas Inertia del starter kit.

## Decisiones cerradas

- **D-1 · Endpoints públicos:** ambos viven fuera de `auth:sanctum`; exigen CSRF porque la API es stateful para el frontend.
- **D-2 · Sin enumeración:** `forgot-password` devuelve `200` con el mismo mensaje exista o no el correo. No se distingue usuario inexistente, enlace enviado o throttle del broker. Si el transporte de correo falla, la respuesta sigue siendo el mismo `200`; el fallo se registra para el equipo sin incluir el token.
- **D-3 · Enlace al frontend:** el correo apunta a `FRONTEND_URL/reset-password?token=...&email=...`, no a una ruta de Laravel ni a Inertia.
- **D-4 · Notificación propia:** `App\Notifications\ResetPasswordNotification` sustituye a la de Laravel para controlar idioma, marca y URL. El correo se envía de forma síncrona; la cola queda para una mejora posterior.
- **D-5 · Caducidad y throttle:** 60 minutos y 60 segundos, los valores actuales de `config/auth.php`. Los límites de ruta son 5/min (forgot) y 10/min (reset).
- **D-6 · Sin auto-login:** tras el reset se muestra el éxito y se enlaza a `/login`; el usuario introduce la contraseña nueva.
- **D-7 · Revocación:** al cambiar la contraseña se rotan `remember_token` y se borran las filas de `sessions` del usuario con el driver `database`; con otros drivers solo se rota el token.
- **D-8 · Política de contraseña:** mínimo 8, máximo 255 y confirmación, igual que el alta de 004. Endurecer la política global es una tarea aparte.
- **D-9 · Sin pre-validación de token:** no hay endpoint `GET` para comprobar el enlace. El formulario envía y el `422` decide entre error de campo y estado de enlace inválido.
- **D-10 · Pantalla de autenticación fija:** `/forgot-password` y `/reset-password` mantienen el tratamiento claro de `/login` (foto + tarjeta blanca) en ambos temas. Es una superficie de marca fija; el resto del panel sigue con claro/oscuro. Excepción consciente a la regla general de temas.
- **D-11 · Paleta:** los botones nuevos usan `--brand-active` (`#3866cc`) con texto blanco y hover `--brand-active-hover` (`#3560bf`); los enlaces usan `--brand-active` o `--brand`. El correo usa hex inline de la paleta porque los clientes de correo no admiten variables CSS.
- **D-12 · Purga:** los tokens con más de 24 horas se eliminan a diario. El token válido dura 60 minutos; la purga solo limpia residuos.
- **D-13 · Login:** solo se añade el enlace de recuperación en la fila de opciones; no se rediseña la pantalla.

## Rutas

| Ruta | Contenido | Protección |
| --- | --- | --- |
| `/forgot-password` | Formulario para solicitar el enlace | Pública, `noindex` |
| `/reset-password?token=…&email=…` | Formulario de contraseña nueva | Pública, `noindex`, `no-referrer` |
| `/login` | Añade el enlace «¿Olvidaste tu contraseña?» | Pública |
| `/`, `/users`, `/old` | Sin cambios | Sesión (`AuthGuard`) |

Las tres pantallas de autenticación comparten el layout del grupo `(auth)`. El grupo `(app)` sigue protegido y no cambia.

## Requisitos funcionales

- **FR-1 · Solicitud:** `/forgot-password` pide un correo y envía `POST /api/v1/forgot-password` con `{email}`.
- **FR-2 · Respuesta genérica:** tanto si el correo existe como si no, la pantalla muestra «Si el correo está registrado, recibirás un enlace para restablecer la contraseña.» No se muestra ningún dato del usuario.
- **FR-3 · Validación del correo:** correo vacío, formato inválido o más de 255 caracteres muestran el error junto al campo y no envían la petición.
- **FR-4 · Correo real:** si el usuario existe, recibe un correo con asunto «Restablece tu contraseña», saludo con su nombre, un botón «Establecer nueva contraseña», la caducidad y el aviso de ignorarlo si no lo solicitó.
- **FR-5 · Enlace:** el botón y el enlace de respaldo apuntan a `{FRONTEND_URL}/reset-password?token={token}&email={email}` con ambos valores URL-encoded.
- **FR-6 · Enlace inválido:** si faltan `token` o `email` en la URL, la pantalla muestra «El enlace no es válido o ha caducado.» y un botón «Solicitar otro enlace» que lleva a `/forgot-password`.
- **FR-7 · Formulario de reset:** muestra el correo de la URL en solo lectura, una contraseña nueva, su confirmación y los botones mostrar/ocultar. Envía `{token, email, password, password_confirmation}`.
- **FR-8 · Validación del reset:** contraseña vacía, menor de 8, mayor de 255 o confirmación distinta se muestran junto al campo correspondiente; el enlace no se pierde.
- **FR-9 · Token inválido, caducado o usado:** el `422` con error de token o correo cambia la pantalla al estado de enlace inválido, sin revelar si el correo existe.
- **FR-10 · Éxito:** un `200` muestra «Contraseña actualizada. Inicia sesión con tu nueva contraseña.» con un enlace a `/login`; no inicia sesión automáticamente.
- **FR-11 · Sesiones:** tras el reset, la contraseña anterior deja de funcionar, la nueva funciona y las sesiones persistentes del usuario quedan revocadas.
- **FR-12 · Rate limit:** un `429` muestra «Demasiadas solicitudes. Espera un minuto e inténtalo de nuevo.» y el botón se rehabilita cuando termina la espera. Nunca se bloquea la pantalla de forma permanente.
- **FR-13 · CSRF:** si una escritura devuelve `419`, se renueva el token y se reintenta una sola vez. Si vuelve a fallar, se muestra un error que pide recargar.
- **FR-14 · Red:** un fallo de red o `5xx` muestra un mensaje claro y permite reintentar sin perder lo escrito.
- **FR-15 · Carga:** mientras se envía, el botón se deshabilita, el formulario expone `aria-busy="true"` y no se duplican peticiones.
- **FR-16 · Enlace desde login:** `/login` muestra «¿Olvidaste tu contraseña?» junto a «Mantener la sesión iniciada» y navega a `/forgot-password`. El `next` actual no se propaga al flujo de recuperación; tras el reset se vuelve a `/login` sin destino adicional.
- **FR-17 · Vuelta:** las pantallas de olvido, reset y éxito enlazan de vuelta a `/login`.
- **FR-18 · Sin sesión:** las tres pantallas son accesibles sin sesión; `AuthGuard` no interviene.
- **FR-19 · Sin datos sensibles:** el token no se guarda en `localStorage` ni `sessionStorage`, no se registra en logs y no se incluye en la respuesta de la API. Tras el éxito se limpia de la URL visible.
- **FR-20 · Referrer:** la pantalla de reset declara `no-referrer` para que el token no viaje a recursos externos (la foto de fondo es remota).

## Contrato de API

### `POST /api/v1/forgot-password`

Público. Requiere CSRF. Límite: 5 peticiones por minuto por correo + IP.

```json
{ "email": "usuario@my.project" }
```

Respuesta `200` (siempre la misma exista o no el correo):

```json
{
  "message": "Si el correo está registrado, recibirás un enlace para restablecer la contraseña."
}
```

- El correo se normaliza con `trim` y minúsculas.
- No se devuelve token, nombre, id ni ningún dato del usuario.
- Si el broker está en throttle (60 s) o el usuario no existe, la respuesta sigue siendo `200` con el mismo cuerpo.
- Si el envío del correo lanza una excepción, se registra para el equipo y se devuelve el mismo `200`; no se expone el fallo ni se incluye el token en el registro.

### `POST /api/v1/reset-password`

Público. Requiere CSRF. Límite: 10 peticiones por minuto por IP.

```json
{
  "token": "token-en-claro-del-enlace",
  "email": "usuario@my.project",
  "password": "NuevaClave123",
  "password_confirmation": "NuevaClave123"
}
```

Respuesta `200`:

```json
{
  "message": "Contraseña actualizada. Inicia sesión con tu nueva contraseña."
}
```

### Matriz de errores

| Situación | Código | Clave | Mensaje |
| --- | --- | --- | --- |
| Correo ausente | `422` | `email` | `El correo es obligatorio.` |
| Correo inválido o > 255 | `422` | `email` | `El correo no tiene un formato válido.` |
| Token ausente | `422` | `token` | `El enlace no es válido. Solicita uno nuevo.` |
| Token inválido, caducado, usado o correo inexistente | `422` | `token` | `El enlace no es válido o ha caducado. Solicita uno nuevo.` |
| Contraseña ausente | `422` | `password` | `Escribe una contraseña nueva.` |
| Contraseña < 8 | `422` | `password` | `La contraseña debe tener al menos 8 caracteres.` |
| Contraseña > 255 | `422` | `password` | `La contraseña no puede superar los 255 caracteres.` |
| Confirmación distinta | `422` | `password` | `Las contraseñas no coinciden.` |
| Demasiadas solicitudes | `429` | — | `Demasiadas solicitudes. Espera un minuto e inténtalo de nuevo.` + `Retry-After` |

Forma estándar de validación:

```json
{
  "message": "El enlace no es válido o ha caducado. Solicita uno nuevo.",
  "errors": {
    "token": ["El enlace no es válido o ha caducado. Solicita uno nuevo."]
  }
}
```

Reglas:

- Los mensajes se definen en los Form Requests (`messages()`), sin traducir toda la aplicación.
- Un correo inexistente en el reset devuelve el mismo `422` de token que uno inválido: no se puede enumerar usuarios.
- `429` lo produce el middleware `throttle`; incluye `Retry-After`.

## Modelo de datos

No hay migraciones nuevas. Se usa `password_reset_tokens`:

| Campo | Tipo | Uso |
| --- | --- | --- |
| `email` | string, PK | Correo del usuario que solicita el enlace. |
| `token` | string | Hash del token en claro; nunca se guarda el token original. |
| `created_at` | timestamp | Momento de creación y base para la caducidad. |

Reglas:

- El broker de Laravel crea un único token por correo: una nueva solicitud reemplaza el anterior y el enlace viejo deja de valer.
- El token se borra al completar el reset.
- La purga diaria elimina filas con `created_at` anterior a 24 horas.
- No se guardan IP, User-Agent ni histórico de solicitudes.
- No se crea una tabla de auditoría de resets.

## Correo

- **Clase:** `App\Notifications\ResetPasswordNotification`.
- **Asunto:** «Restablece tu contraseña».
- **Remitente:** `MAIL_FROM_ADDRESS` / `MAIL_FROM_NAME`.
- **Contenido:**
  - Saludo: «Hola, {nombre}.».
  - «Recibimos una solicitud para restablecer la contraseña de tu cuenta.».
  - Botón «Establecer nueva contraseña».
  - «El enlace caduca en 60 minutos y solo puede usarse una vez.».
  - «Si no solicitaste este cambio, ignora este correo; tu contraseña no cambiará.».
  - URL de respaldo visible.
- **Formato:** HTML y texto plano. Tabla HTML compatible con clientes de correo; estilos inline.
- **Paleta:** lienzo `#f4f7fa`, tarjeta `#ffffff`, texto `#1d2630`, secundario `#5b6b79`, botón `#3866cc` con blanco (5.33:1), borde `#f1f1f1`.
- **Sin dependencias:** no se publica ni se añade un tema de correo; se usan las vistas propias.
- **Envío:** síncrono, sin cola. Con `MAIL_MAILER=log` se escribe en el log; con Mailpit se ve en `http://localhost:8025`.
- **Nombre visible:** el pie usa `APP_NAME` y el remitente `MAIL_FROM_NAME`. Si la marca del panel es distinta (`Northstar`), se alinean esas variables en `.env` o se añade una variable de marca al backend en una tarea de branding.

## Frontend

### Estructura

```
frontend/app/(auth)/
├── layout.tsx                 ← shell compartido: foto, marca y tarjeta
├── auth.module.css            ← movido desde app/login/login.module.css
├── login/
│   ├── page.tsx               ← movido; contenido del login
│   └── LoginForm.tsx          ← movido; añade el enlace de recuperación
├── forgot-password/
│   ├── page.tsx
│   └── ForgotPasswordForm.tsx
└── reset-password/
    ├── page.tsx
    └── ResetPasswordForm.tsx
```

- Las URLs no cambian: `/login`, `/forgot-password`, `/reset-password`.
- El grupo `(auth)` es público; el `(app)` sigue protegido.
- El layout usa `env.brand.name` y la marca SVG interna, no un nombre hardcodeado.
- `LoginForm` y el nuevo formulario comparten `auth.module.css`.
- El botón de los formularios nuevos usa `.submitAction` (paleta); el botón existente del login conserva su estilo actual.

### `/forgot-password`

- Formulario con correo, `autoComplete="email"`, `inputMode="email"` y validación local mínima.
- Envío con `ensureCsrfCookie()` + `POST /api/v1/forgot-password`.
- Éxito: mensaje genérico, `role="status"`, enlace a `/login` y botón «Probar con otro correo».
- `422`: error junto al campo. `429`: mensaje de espera. Red/`5xx`: error con reintento.
- `noindex`.

### `/reset-password`

- `useSearchParams()` dentro de un límite `<Suspense>` (export estático). Antes de implementar, revisar la guía de Next 16 instalada.
- Lee `token` y `email`; si falta alguno, estado de enlace inválido.
- Correo en solo lectura; contraseña y confirmación con mostrar/ocultar y `autoComplete="new-password"`.
- Envío con `ensureCsrfCookie()` + `POST /api/v1/reset-password`.
- `422` de token o correo → estado de enlace inválido; `422` de contraseña → error de campo; `429` → espera; red → reintento.
- Éxito: mensaje, enlace a `/login` y limpieza del token de la URL visible con `history.replaceState`.
- `noindex` y `referrer: "no-referrer"`.

### `/login`

- Añade `<Link href="/forgot-password">¿Olvidaste tu contraseña?</Link>` en la fila `.options` (a la derecha de «Mantener la sesión iniciada»).
- No cambia el resto del formulario ni el flujo de `next`.

### API

`frontend/lib/password-reset.ts`:

```ts
export type ResetPasswordInput = {
  token: string;
  email: string;
  password: string;
  passwordConfirmation: string;
};

export async function requestPasswordReset(email: string): Promise<string>;
export async function resetPassword(input: ResetPasswordInput): Promise<string>;
```

- Reutilizan `ensureCsrfCookie`, `apiFetch` y el reintento único en `419`.
- Devuelven el `message` de la API con un texto de respaldo.
- No guardan tokens en el navegador.

## Seguridad

- **SEC-1:** endpoints públicos con CSRF; no hay acceso a datos de otros usuarios.
- **SEC-2:** respuesta genérica en forgot; mismo `422` para token inválido y correo inexistente.
- **SEC-3:** token aleatorio de Laravel, almacenado con hash, caducidad de 60 minutos y un solo uso.
- **SEC-4:** una nueva solicitud invalida el token anterior.
- **SEC-5:** límites 5/min (forgot) y 10/min (reset); `Retry-After` en `429`.
- **SEC-6:** contraseña con el cast `hashed`; nunca se devuelve ni se registra.
- **SEC-7:** al resetear se rota `remember_token` y se revocan las sesiones de base de datos del usuario.
- **SEC-8:** el token no se registra en logs, no se guarda en almacenamiento del navegador y se elimina de la URL visible al terminar.
- **SEC-9:** `no-referrer` en la pantalla de reset para que el token no viaje a la imagen de fondo ni a terceros.
- **SEC-10:** el enlace se construye con `FRONTEND_URL` configurado y valores URL-encoded; no se acepta una URL de destino del usuario.
- **SEC-11:** no hay redirección abierta: el destino tras el reset es siempre `/login`.
- **SEC-12:** los errores no exponen si el correo existe, ni el hash, ni detalles de la base de datos.
- **SEC-13:** la purga diaria elimina los tokens con más de 24 horas de antigüedad; en la práctica, un token residual desaparece en la siguiente ejecución diaria.
- **SEC-14:** en producción el enlace usa HTTPS y el proveedor de correo debe tener SPF/DKIM/DMARC; Mailpit es solo local.

## Requisitos de accesibilidad

- **ACC-1:** cada campo tiene `<label>` asociado; los errores usan `aria-invalid` y `aria-describedby`.
- **ACC-2:** el foco va al primer campo con error; el estado de enlace inválido recibe el foco o lo recibe su enlace principal.
- **ACC-3:** los mensajes de éxito y error se anuncian con `role="status"` o `role="alert"` sin duplicados.
- **ACC-4:** los botones de mostrar/ocultar contraseña tienen nombre accesible y `aria-pressed`.
- **ACC-5:** el formulario expone `aria-busy` durante el envío y deshabilita el botón.
- **ACC-6:** contraste suficiente en tarjeta clara, botón azul y enlaces; foco visible.
- **ACC-7:** navegación completa por teclado y respeto a `prefers-reduced-motion`.

## Responsive

- **VIS-1:** la tarjeta se centra y mantiene el ancho máximo del login en 1440 px.
- **VIS-2:** a 390 px la tarjeta ocupa el ancho disponible con margen, sin scroll horizontal y con botones de al menos 44 px de alto.
- **VIS-3:** el enlace de recuperación y el checkbox se apilan si no caben en una línea.
- **VIS-4:** la foto de fondo se mantiene cubriendo la pantalla; si no carga, el color de respaldo mantiene el contraste.
- **VIS-5:** la superficie de autenticación es clara en ambos temas (D-10); el resto del panel no cambia.

## Criterios de aceptación

1. `/forgot-password` y `/reset-password` son accesibles sin sesión y no aparecen en la navegación del panel.
2. Un correo existente recibe en Mailpit el correo con el enlace correcto; uno inexistente obtiene la misma respuesta y no recibe nada.
3. El enlace abre `/reset-password` con el correo en solo lectura y el token en la URL.
4. Con token válido y contraseñas coincidentes, la contraseña cambia, la anterior deja de funcionar y la nueva permite iniciar sesión.
5. Tras el reset, `remember_token` cambia y las sesiones del usuario quedan revocadas.
6. Un token caducado, ya usado o manipulado muestra el estado de enlace inválido y el acceso a solicitar otro.
7. Contraseña corta, vacía, mayor de 255 o confirmación distinta muestran el mensaje exacto y no pierden el token.
8. El sexto intento de forgot en un minuto y el undécimo de reset devuelven `429` con `Retry-After`.
9. La respuesta de forgot no contiene token, id, nombre ni indicios de existencia del correo.
10. El correo y la pantalla usan la paleta de `/demo`; el botón de reset cumple 4.5:1 con texto blanco.
11. `/login` muestra el enlace «¿Olvidaste tu contraseña?» y el resto del login no cambia.
12. La pantalla de reset no filtra el token por `Referer` y lo elimina de la URL visible al terminar.
13. La purga elimina tokens de más de 24 horas y conserva los recientes.
14. `vendor/bin/pint --dirty`, `composer run types:check` y los tests pasan.
15. `npm run lint`, `npm run typecheck` y `npm run build` pasan.
16. El flujo completo se verifica a 1440 y 390 px, con teclado y lector de pantalla, y con Mailpit.

## Supuestos y dependencias

- `FRONTEND_URL` apunta al origen real del frontend (`http://my.project` en el entorno local actual) y el enlace del correo lo usa tal cual.
- Mailpit está disponible en local; en producción se configurará un proveedor real.
- 004 se ejecuta antes y aporta `RevokeUserSessions`, `apiWrite` y `getValidationErrors`. Si no es así, 005 los crea.
- La política de contraseña es la misma que en 004 (mínimo 8). Endurecerla globalmente queda fuera.
- La superficie de autenticación clara en ambos temas es aceptable (D-10).
- No se necesita auditoría de solicitudes de reset para esta feature.
- El correo se envía de forma síncrona; si el proveedor tarda, se valorará pasar a cola.
