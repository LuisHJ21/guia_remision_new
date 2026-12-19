<?php

namespace App\core;

/** Revisa la configuración al arrancar para fallar de inmediato y no al emitir una guía. */
final class ConfigCheck
{
    /** @return string[] problemas encontrados (vacío = configuración válida) */
    public static function problemas(array $c): array
    {
        $p = [];
        $prod = ($c['env'] ?? '') === 'production';
        $ttl = (int)($c['jwt']['ttl'] ?? 0);
        if ($ttl < 300 || $ttl > 604800) {
            $p[] = 'JWT_TTL debe ser un número de segundos entre 300 (5 min) y 604800 (7 días)';
        }
        if (!in_array($c['env'] ?? '', ['development', 'production'], true)) {
            $p[] = "APP_ENV debe ser development o production";
        }

        foreach ($c['empresas'] ?? [] as $codigo => $e) {
            if (!preg_match('/^(10|15|16|17|20)\d{9}$/', (string)($e['ruc'] ?? ''))) {
                $p[] = "$codigo: RUC inválido";
            }
            foreach (['razon', 'nombre', 'direccion'] as $k) {
                if (trim((string)($e[$k] ?? '')) === '') {
                    $p[] = "$codigo: falta '$k' en config/empresas.php";
                }
            }
            foreach (['hostBD' => 'DB_HOST', 'userDB' => 'DB_USER', 'passDB' => 'DB_PASS'] as $k => $var) {
                if (($e[$k] ?? '') === '') {
                    $p[] = "$codigo: falta {$codigo}_{$var} en config/.env";
                }
            }
        }
        if (empty($c['empresas'])) {
            $p[] = 'No hay empresas configuradas';
        }
        // Maestro de conductores: opcional (empresas fuera del grupo no lo tienen), pero completo si se usa
        $choferes = array_filter($c['db']['choferes'] ?? []);
        foreach (['host' => 'CHOFERES_DB_HOST', 'user' => 'CHOFERES_DB_USER', 'pass' => 'CHOFERES_DB_PASS'] as $k => $var) {
            if ($choferes && ($c['db']['choferes'][$k] ?? '') === '') {
                $p[] = "falta $var en config/.env";
            }
        }

        $gre = $c['gre'] ?? [];
        if (!$prod) {
            // Desarrollo nunca debe enviar guías reales a SUNAT.
            foreach (['token_url' => 'GRE_TOKEN_URL', 'api_url' => 'GRE_API_URL'] as $k => $var) {
                if (!str_contains((string)($gre[$k] ?? ''), '-test.')) {
                    $p[] = "development: $var debe apuntar al entorno de prueba del OSE (-test.)";
                }
            }
        }
        if ($prod) {
            foreach ($c['empresas'] ?? [] as $codigo => $e) {
                $faltan = [];
                foreach (['client_id' => 'CLIENT_ID', 'client_secret' => 'CLIENT_SECRET', 'usuariosol' => 'USUARIO_SOL', 'clavesol' => 'CLAVE_SOL'] as $k => $var) {
                    $val = trim((string)($e[$k] ?? ''));
                    if ($val === '' || str_starts_with($val, 'test-') || $val === 'MODDATOS') {
                        $faltan[] = "{$codigo}_$var";
                    }
                }
                if ($faltan) {
                    $p[] = "production: $codigo sin credenciales reales del OSE (" . implode(', ', $faltan) . ')';
                }
            }
            if (str_contains((string)($gre['token_url'] ?? '') . ($gre['api_url'] ?? ''), '-test.')) {
                $p[] = 'production: GRE_TOKEN_URL y GRE_API_URL apuntan al entorno de prueba';
            }
            if (str_starts_with((string)($c['jwt']['secret'] ?? ''), 'cambie-esta-clave') || strlen((string)($c['jwt']['secret'] ?? '')) < 32) {
                $p[] = 'production: JWT_SECRET debe ser una clave propia de al menos 32 caracteres';
            }
            if (!empty($c['debug'])) {
                $p[] = 'production: APP_DEBUG debe ser 0';
            }
        }
        return $p;
    }
}
