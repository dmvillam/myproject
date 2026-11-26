<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Retención de la auditoría de accesos
    |--------------------------------------------------------------------------
    |
    | Días que se conservan las filas de `login_attempts` antes de que la
    | purga programada las elimine. Si el valor falta o no es un entero
    | mayor o igual que 1, se usa el valor por defecto de 90 días.
    |
    */

    'retention_days' => env('LOGIN_ATTEMPTS_RETENTION_DAYS', 90),

];
