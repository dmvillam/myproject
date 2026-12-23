# Mailpit

## Qué es

[Mailpit](https://mailpit.axllent.org/) es un servidor SMTP local con interfaz web que captura todos los correos que envía la aplicación en desarrollo, sin enviarlos a Internet. Sirve para probar en local la recuperación de contraseña, las invitaciones y cualquier otro correo del backend.

## Dónde conseguirlo

- Descarga el binario de Windows desde [sus releases](https://github.com/axllent/mailpit/releases).
- O instálalo con Scoop: `scoop install mailpit`.

Normalmente se instala en `C:\mailpit\mailpit.exe`.

## Cómo iniciarlo

Abre una terminal y ejecuta (déjala abierta mientras lo uses):

```powershell
C:\mailpit\mailpit.exe
```

Una vez iniciado:

- **Interfaz web:** `http://localhost:8025` — aquí se ven los correos capturados.
- **SMTP:** `127.0.0.1:1025` — es el puerto al que apunta Laravel.

## Configuración en `backend/.env`

El backend debe apuntar al SMTP de Mailpit. Valores de ejemplo (los usados en local):

```dotenv
MAIL_MAILER=smtp
MAIL_HOST=127.0.0.1
MAIL_PORT=1025
MAIL_USERNAME=null
MAIL_PASSWORD=null
MAIL_ENCRYPTION=null
MAIL_FROM_ADDRESS="no-reply@my.project"
MAIL_FROM_NAME="${APP_NAME}"
```

Después de cambiar cualquier valor, limpia la caché de configuración:

```bash
php artisan config:clear
```

`MAIL_MAILER=log` sigue siendo el valor por defecto de `.env.example`. Mailpit es solo para el entorno local; en producción se usará un proveedor real (SES, Postmark, Resend o Mailgun) con SPF/DKIM/DMARC.
