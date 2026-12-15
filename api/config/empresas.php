<?php

use App\core\Env;

/*
 * Empresas del grupo. Aquí solo van datos públicos; las credenciales se leen de config/.env
 * con el prefijo del código: FISHOLG_DB_HOST, FISHOLG_DB_USER, FISHOLG_DB_PASS y las del OSE (FISHOLG_CLIENT_ID, _CLIENT_SECRET, _USUARIO_SOL, _CLAVE_SOL).
 * Para agregar una empresa: una entrada aquí, sus claves en .env y su logo en web/public/logos/<CODIGO>.png.
 */

$publicas = [
    'FISHOLG' => [
        'ruc' => '20525512267',
        'razon' => 'REFRIGERADOS FISHOLG & HIJOS S.A.C.',
        'nombre' => 'FISHOLG',
        'direccion' => 'AV. LOS DIAMANTES MZA. C LOTE 02 ZONA INDUSTRIAL II PAITA PAITA PIURA',
    ],
    'DORADO' => [
        'ruc' => '20610156305',
        'razon' => 'DORADO FISH S.A.C',
        'nombre' => 'DORADO FISH',
        'direccion' => 'Jr. Zepita Segundo Piso Nro. 257 PAITA PAITA PIURA',
    ],
    'FRIOFRIAS' => [
        'ruc' => '20484232131',
        'razon' => 'FRIOFRIAS S.A.C',
        'nombre' => 'FRIOFRIAS',
        'direccion' => 'AV. LOS DIAMANTES MZ C LOTE 01 ZONA INDUSTRIAL II PAITA PAITA PIURA',
    ],
    'TRANSPORTESOYG' => [
        'ruc' => '20600461690',
        'razon' => 'TRANSPORTES OYG S.A.C',
        'nombre' => 'TRANSPORTES OYG',
        'direccion' => 'COM COMUNAL JESUS DE NAZARETH MZA. M8 LOTE. 8 PIURA - PAITA - PAITA',
    ],
    'VELEZ' => [
        'ruc' => '20610080627',
        'razon' => 'PESQUERA VELEZ E.I.R.L',
        'nombre' => 'PESQUERA VELEZ',
        'direccion' => 'COM COMUNAL JESUS DE NAZARETH MZA. M8 LOTE. 8 PIURA - PAITA - PAITA',
    ],
];

$empresas = [];
foreach ($publicas as $codigo => $datos) {
    $empresas[$codigo] = $datos + [
        'usuariosol' => Env::get("{$codigo}_USUARIO_SOL"),
        'clavesol' => Env::get("{$codigo}_CLAVE_SOL"),
        'client_id' => Env::get("{$codigo}_CLIENT_ID"),
        'client_secret' => Env::get("{$codigo}_CLIENT_SECRET"),
        'hostBD' => Env::get("{$codigo}_DB_HOST"),
        'userDB' => Env::get("{$codigo}_DB_USER"),
        'passDB' => Env::get("{$codigo}_DB_PASS"),
    ];
}
return $empresas;
