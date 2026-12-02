Hola, {{ $name }}.

Recibimos una solicitud para restablecer la contraseña de tu cuenta.

Abre este enlace para establecer una nueva contraseña:
{{ $url }}

El enlace caduca en {{ $expiresInMinutes }} minutos y solo puede usarse una vez.
Si no solicitaste este cambio, ignora este correo; tu contraseña no cambiará.

{{ config('app.name') }}
