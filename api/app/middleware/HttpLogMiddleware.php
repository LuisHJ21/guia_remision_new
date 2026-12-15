<?php

namespace App\middleware;

use App\core\Config;
use App\core\Request;

/** Registra cada solicitud HTTP en logs/http-YYYY-MM-DD.log */
final class HttpLogMiddleware
{
    public static function log(Request $request, int $status, float $start, ?string $error = null): void
    {
        $user = $request->attributes['user']['sub'] ?? '-';
        $empresa = $request->attributes['user']['empresa'] ?? '-';
        $line = sprintf(
            "[%s] %s %s %d %dms env=%s user=%s empresa=%s ip=%s%s\n",
            date('Y-m-d H:i:s'),
            $request->method,
            $request->path,
            $status,
            (int)((microtime(true) - $start) * 1000),
            Config::get('env'),
            $user,
            $empresa,
            $_SERVER['REMOTE_ADDR'] ?? '-',
            $error ? ' error="' . str_replace(["\n", '"'], [' ', "'"], $error) . '"' : ''
        );

        $dir = Config::get('paths.logs');
        @file_put_contents($dir . '/http-' . date('Y-m-d') . '.log', $line, FILE_APPEND | LOCK_EX);
    }
}
