<?php

use App\core\Env;

/*
 * Conexiones Oracle (oci8).
 * Cada empresa usa sus credenciales de config/.env (ver config/empresas.php); 'choferes' es la conexión
 * fija usada para el maestro de conductores.
 */

return [
    'charset' => 'UTF8',
    'choferes' => [
        'host' => Env::get('CHOFERES_DB_HOST'),
        'user' => Env::get('CHOFERES_DB_USER'),
        'pass' => Env::get('CHOFERES_DB_PASS'),
    ],
];
