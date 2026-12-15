<?php

namespace App\middleware;

use App\core\ApiException;
use App\core\JwtService;
use App\core\Request;

/** Valida el header Authorization: Bearer <jwt> y coloca el usuario en la solicitud. */
final class AuthMiddleware
{
    public static function handle(Request $request): void
    {
        if (!preg_match('/^Bearer\s+(.+)$/i', $request->header('authorization'), $m)) {
            throw new ApiException('No autenticado', 401);
        }
        $request->attributes['user'] = JwtService::decode($m[1]);
    }
}
