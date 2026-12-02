<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Restablece tu contraseña</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: #f4f7fa; color: #1d2630; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f7fa; padding: 32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #ffffff; border: 1px solid #f1f1f1; border-radius: 10px;">
            <tr>
              <td style="padding: 32px;">
                <p style="margin: 0 0 16px; font-size: 16px; line-height: 1.5;">
                  Hola, {{ $name }}.
                </p>

                <p style="margin: 0 0 16px; color: #5b6b79; font-size: 14px; line-height: 1.6;">
                  Recibimos una solicitud para restablecer la contraseña de tu cuenta.
                </p>

                <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 24px 0;">
                  <tr>
                    <td align="center" style="border-radius: 6px; background-color: #3866cc;">
                      <a href="{{ $url }}" style="display: inline-block; padding: 12px 20px; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none;">
                        Establecer nueva contraseña
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin: 0 0 12px; color: #5b6b79; font-size: 14px; line-height: 1.6;">
                  El enlace caduca en {{ $expiresInMinutes }} minutos y solo puede usarse una vez.
                </p>

                <p style="margin: 0 0 24px; color: #5b6b79; font-size: 14px; line-height: 1.6;">
                  Si no solicitaste este cambio, ignora este correo; tu contraseña no cambiará.
                </p>

                <p style="margin: 0; color: #5b6b79; font-size: 12px; line-height: 1.6; overflow-wrap: anywhere;">
                  Si el botón no funciona, copia y pega este enlace en tu navegador:<br />
                  {{ $url }}
                </p>
              </td>
            </tr>
          </table>

          <p style="margin: 16px 0 0; color: #5b6b79; font-size: 12px;">
            {{ config('app.name') }}
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>
