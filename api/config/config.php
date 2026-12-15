<?php

/*
 * Configuración general de la API.
 * Los valores sensibles pueden sobreescribirse con variables de entorno.
 */

return [
    'timezone' => 'America/Lima',

    // development | production. En production se exigen credenciales reales (ver ConfigCheck).
    'env' => getenv('APP_ENV') ?: 'development',

    // Mostrar detalle de errores internos en las respuestas (solo desarrollo)
    'debug' => getenv('APP_DEBUG') === '1',

    // Orígenes permitidos para CORS (frontend). '*' para permitir todos.
    'cors_origins' => array_filter(explode(',', getenv('CORS_ORIGINS') ?: 'http://localhost:5173')),

    'jwt' => [
        'secret' => getenv('JWT_SECRET') ?: 'cambie-esta-clave-en-produccion-guia-remision-2026',
        // Segundos de vigencia del token; por defecto 12 horas, igual que la sesión anterior
        'ttl' => (int)(getenv('JWT_TTL') ?: 43200),
    ],

    'paths' => [
        'xml' => __DIR__ . '/../storage/xml',       // XML/ZIP/CDR por empresa y tipo de guía
        'firmas' => __DIR__ . '/../storage/firmas', // certificados .pem por empresa
        'logs' => __DIR__ . '/../logs',
    ],

    // API GRE (OSE Nubefact). URLs comunes; las credenciales del OSE son por empresa (config/empresas.php).
    'gre' => [
        'token_url' => getenv('GRE_TOKEN_URL') ?: 'https://gre-test.nubefact.com/v1/clientessol/{client_id}/oauth2/token/',
        'api_url' => getenv('GRE_API_URL') ?: 'https://gre-test.nubefact.com/v1/contribuyente/gem/comprobantes',
        'scope' => 'https://api-cpe.sunat.gob.pe',
        'prueba' => [ // credenciales públicas de prueba de Nubefact (solo development)
            'client_id' => 'test-85e5b0ae-255c-4891-a595-0b98c65c9854',
            'client_secret' => 'test-Hty/M6QshYvPgItX2P0+Kw==',
            'usuario' => 'MODDATOS',
            'clave' => 'MODDATOS',
        ],
    ],

    // Consulta de DNI / RUC
    'apis_net_pe' => 'https://api.apis.net.pe/v1',

    'empresas' => require __DIR__ . '/empresas.php',
];
