<?php

namespace App\core;

final class Router
{
    /** @var array<int, array{method:string, regex:string, handler:array, auth:bool}> */
    private array $routes = [];

    public function get(string $path, array $handler, bool $auth = true): void
    {
        $this->add('GET', $path, $handler, $auth);
    }

    public function post(string $path, array $handler, bool $auth = true): void
    {
        $this->add('POST', $path, $handler, $auth);
    }

    public function put(string $path, array $handler, bool $auth = true): void
    {
        $this->add('PUT', $path, $handler, $auth);
    }

    private function add(string $method, string $path, array $handler, bool $auth): void
    {
        // /guias/{tipo}/{numguia} -> #^/guias/(?P<tipo>[^/]+)/(?P<numguia>[^/]+)$#
        $regex = '#^' . preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', $path) . '$#';
        $this->routes[] = compact('method', 'regex', 'handler', 'auth');
    }

    /**
     * Ejecuta la ruta que coincide. $authenticate se llama antes del controlador
     * en las rutas protegidas.
     */
    public function dispatch(Request $request, callable $authenticate): mixed
    {
        $pathMatched = false;

        foreach ($this->routes as $route) {
            if (!preg_match($route['regex'], $request->path, $matches)) {
                continue;
            }
            $pathMatched = true;
            if ($route['method'] !== $request->method) {
                continue;
            }

            if ($route['auth']) {
                $authenticate($request);
            }

            $params = array_map('urldecode', array_filter($matches, 'is_string', ARRAY_FILTER_USE_KEY));
            [$class, $method] = $route['handler'];

            return (new $class())->$method($request, ...array_values($params));
        }

        throw new ApiException($pathMatched ? 'Método no permitido' : 'Ruta no encontrada', $pathMatched ? 405 : 404);
    }
}
