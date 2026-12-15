<?php

namespace App\core;

final class Request
{
    /** Datos que agregan los middleware (ej. 'user' del JWT). */
    public array $attributes = [];

    public function __construct(
        public readonly string $method,
        public readonly string $path,
        public readonly array $query,
        public readonly array $body,
        public readonly array $headers
    ) {
    }

    public static function fromGlobals(): self
    {
        $uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

        // Quita el directorio donde está publicado index.php (ej. /guia_remision/api)
        $base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');
        if ($base !== '' && str_starts_with($uri, $base)) {
            $uri = substr($uri, strlen($base));
        }
        $uri = '/' . trim(preg_replace('#^/index\.php#', '', $uri), '/');

        $raw = file_get_contents('php://input');
        $body = $raw !== '' ? json_decode($raw, true) : [];
        if ($raw !== '' && !is_array($body)) {
            throw new ApiException('El cuerpo de la solicitud no es JSON válido', 400);
        }

        $headers = [];
        foreach ($_SERVER as $key => $value) {
            if (str_starts_with($key, 'HTTP_')) {
                $headers[strtolower(str_replace('_', '-', substr($key, 5)))] = $value;
            }
        }
        // Apache/IIS a veces entregan Authorization en otra variable
        $headers['authorization'] ??= $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';

        return new self(
            strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET'),
            $uri,
            $_GET,
            $body ?: [],
            $headers
        );
    }

    public function input(string $key, mixed $default = null): mixed
    {
        return $this->body[$key] ?? $default;
    }

    public function header(string $name): string
    {
        return (string)($this->headers[strtolower($name)] ?? '');
    }

    /** Usuario autenticado (lo coloca AuthMiddleware). */
    public function user(): array
    {
        return $this->attributes['user'] ?? throw new ApiException('No autenticado', 401);
    }
}
