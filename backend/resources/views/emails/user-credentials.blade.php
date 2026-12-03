<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Tu cuenta está lista</title>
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
                  Se ha creado una cuenta para ti en {{ config('app.name') }}. Estos son tus datos de acceso:
                </p>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 24px 0; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #5b6b79; font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em;">
                      Correo
                    </td>
                    <td style="padding: 8px 0; font-size: 14px; text-align: right; overflow-wrap: anywhere;">
                      {{ $email }}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #5b6b79; font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em;">
                      Contraseña
                    </td>
                    <td style="padding: 8px 0; font-size: 14px; text-align: right;">
                      <code style="display: inline-block; padding: 4px 8px; border: 1px dashed #dbe0e5; border-radius: 6px; background-color: #f3f5f7; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;">
                        {{ $password }}
                      </code>
                    </td>
                  </tr>
                </table>

                <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 24px 0;">
                  <tr>
                    <td align="center" style="border-radius: 6px; background-color: #3866cc;">
                      <a href="{{ $loginUrl }}" style="display: inline-block; padding: 12px 20px; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none;">
                        Iniciar sesión
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin: 0 0 24px; color: #5b6b79; font-size: 14px; line-height: 1.6;">
                  Por seguridad, cambia esta contraseña después de iniciar sesión. Si no esperabas esta cuenta, ignora este correo.
                </p>

                <p style="margin: 0; color: #5b6b79; font-size: 12px; line-height: 1.6; overflow-wrap: anywhere;">
                  Si el botón no funciona, copia y pega este enlace en tu navegador:<br />
                  {{ $loginUrl }}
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
