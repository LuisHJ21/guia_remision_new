<?php

declare(strict_types=1);

use App\core\ApiException;
use App\core\Config;
use App\core\ConfigCheck;
use App\core\Env;
use App\core\Request;
use App\core\Router;
use App\middleware\AuthMiddleware;
use App\middleware\HttpLogMiddleware;

// Servidor embebido de PHP: dejar pasar archivos estáticos, salvo carpetas internas y archivos ocultos (.env)
$ruta = (string)parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (PHP_SAPI === 'cli-server' && is_file(__DIR__ . $ruta)
    && !preg_match('#^/(app|config|logs|storage|tests|vendor)(/|$)|/\.#', $ruta)) {
    return false;
}

require __DIR__ . '/vendor/autoload.php';

// config/.env (opcional, ajustes del equipo y APP_ENV) gana sobre el perfil config/.env.<APP_ENV>
Env::load(__DIR__ . '/config/.env');
Env::load(__DIR__ . '/config/.env.' . (getenv('APP_ENV') ?: 'development'));
$config = require __DIR__ . '/config/config.php';
$config['db'] = require __DIR__ . '/config/db.php';
Config::load($config);

date_default_timezone_set(Config::get('timezone'));
ini_set('display_errors', '0');
ini_set('log_errors', '1');
ini_set('error_log', Config::get('paths.logs') . '/php_error.log');

// CORS
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = Config::get('cors_origins', []);
if ($origin && (in_array('*', $allowed, true) || in_array($origin, $allowed, true))) {
    header("Access-Control-Allow-Origin: $origin");
    header('Vary: Origin');
    header('Access-Control-Allow-Headers: Authorization, Content-Type');
    header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

header('Content-Type: application/json; charset=utf-8');

$start = microtime(true);
$status = 200;
$error = null;
$request = null;

try {
    if ($problemas = ConfigCheck::problemas($config)) {
        error_log('Configuración inválida: ' . implode('; ', $problemas));
        throw new ApiException('Configuración del servidor incompleta' . ($config['debug'] ? ': ' . implode('; ', $problemas) : ''), 503);
    }
    $request = Request::fromGlobals();
    $router = new Router();
    require __DIR__ . '/app/routes/web.php';

    $data = $router->dispatch($request, [AuthMiddleware::class, 'handle']);
    $body = ['ok' => true, 'data' => $data];
} catch (ApiException $e) {
    $status = $e->getStatus();
    $error = $e->getMessage();
    $body = ['ok' => false, 'message' => $e->getMessage(), 'errors' => (object)$e->getErrors()];
} catch (\Throwable $e) {
    $status = 500;
    $error = $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine();
    error_log($error);
    $body = [
        'ok' => false,
        'message' => Config::get('debug') ? $e->getMessage() : 'Error interno del servidor',
        'errors' => new stdClass(),
    ];
}

http_response_code($status);
echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

if ($request) {
    HttpLogMiddleware::log($request, $status, $start, $error);
}
