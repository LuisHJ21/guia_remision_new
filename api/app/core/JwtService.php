<?php

namespace App\core;

/** JWT HS256 sin dependencias. Reemplaza a $_SESSION de la versión anterior. */
final class JwtService
{
    public static function encode(array $payload, ?int $ttl = null): string
    {
        $now = time();
        $payload += ['iat' => $now, 'exp' => $now + ($ttl ?? (int)Config::get('jwt.ttl', 43200))];

        $segments = [
            self::b64(json_encode(['alg' => 'HS256', 'typ' => 'JWT'])),
            self::b64(json_encode($payload, JSON_UNESCAPED_UNICODE)),
        ];
        $segments[] = self::b64(hash_hmac('sha256', implode('.', $segments), self::secret(), true));

        return implode('.', $segments);
    }

    public static function decode(string $token): array
    {
        $parts = explode('.', $token);
        if (count($parts) !== 3) {
            throw new ApiException('Token inválido', 401);
        }
        [$header, $payload, $signature] = $parts;

        $expected = self::b64(hash_hmac('sha256', "$header.$payload", self::secret(), true));
        if (!hash_equals($expected, $signature)) {
            throw new ApiException('Token inválido', 401);
        }

        $data = json_decode(self::unb64($payload), true);
        if (!is_array($data) || ($data['exp'] ?? 0) < time()) {
            throw new ApiException('La sesión ha caducado, vuelva a iniciar sesión', 401);
        }
        return $data;
    }

    private static function secret(): string
    {
        return (string)Config::get('jwt.secret');
    }

    private static function b64(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private static function unb64(string $data): string
    {
        return (string)base64_decode(strtr($data, '-_', '+/'));
    }
}
