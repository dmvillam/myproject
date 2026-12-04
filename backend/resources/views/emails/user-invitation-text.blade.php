Hola, {{ $name }}.

Se ha creado una cuenta para ti en {{ config('app.name') }}. Para empezar, establece tu contraseña desde este enlace:

{{ $url }}

El enlace caduca en {{ $expiresInMinutes }} minutos y solo puede usarse una vez.

Si no esperabas esta cuenta, ignora este correo.

{{ config('app.name') }}
