<?php

use App\core\Env;

/*
 * Conexiones Oracle (oci8).
 * Cada empresa usa sus credenciales de config/.env (ver config/empresas.php); 'oyg' es la conexión
 * fija usada para el maestro de conductores (antes Conexion::conectOYG()).
 */

return [
    'charset' => 'UTF8',
    'oyg' => [
        'host' => Env::get('OYG_DB_HOST'),
        'user' => Env::get('OYG_DB_USER'),
        'pass' => Env::get('OYG_DB_PASS'),
    ],
];
