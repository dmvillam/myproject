Hola, {{ $name }}.

Se ha creado una cuenta para ti en {{ config('app.name') }}.

Correo: {{ $email }}
Contraseña: {{ $password }}

Inicia sesión aquí:
{{ $loginUrl }}

Por seguridad, cambia esta contraseña después de iniciar sesión.
Si no esperabas esta cuenta, ignora este correo.

{{ config('app.name') }}
