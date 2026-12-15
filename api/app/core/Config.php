<?php

namespace App\core;

final class Config
{
    private static array $data = [];

    public static function load(array $config): void
    {
        self::$data = $config;
    }

    /** Lee un valor con notación de puntos: Config::get('jwt.secret') */
    public static function get(string $key, mixed $default = null): mixed
    {
        $value = self::$data;
        foreach (explode('.', $key) as $part) {
            if (!is_array($value) || !array_key_exists($part, $value)) {
                return $default;
            }
            $value = $value[$part];
        }
        return $value;
    }

    /** Datos de la empresa o excepción si no existe. */
    public static function empresa(string $codigo): array
    {
        $empresa = self::get('empresas.' . strtoupper($codigo));
        if (!$empresa) {
            throw new ApiException('Empresa no válida', 400);
        }
        return $empresa;
    }
}
