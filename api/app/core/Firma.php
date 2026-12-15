<?php

namespace App\core;

/**
 * Certificado digital de una empresa como texto PEM (certificados + clave privada), listo para firmar.
 * Busca en storage/firmas/<EMPRESA>.pfx (o .p12), con la clave en <EMPRESA>_FIRMA_CLAVE, y si no hay, <EMPRESA>.pem.
 */
final class Firma
{
    public static function pem(string $empresa, ?string $dir = null): string
    {
        $codigo = strtoupper($empresa);
        $base = ($dir ?? Config::get('paths.firmas')) . '/' . $codigo;

        foreach (['.pfx', '.p12'] as $ext) {
            if (is_file($base . $ext)) {
                return self::desdePfx((string)file_get_contents($base . $ext), Env::get("{$codigo}_FIRMA_CLAVE"));
            }
        }
        if (is_file($base . '.pem')) {
            return (string)file_get_contents($base . '.pem');
        }
        throw new ApiException('No se encontró el certificado digital de la empresa (.pfx o .pem)', 500);
    }

    public static function desdePfx(string $pfx, string $clave): string
    {
        if (!openssl_pkcs12_read($pfx, $partes, $clave)) {
            $error = '';
            while ($e = openssl_error_string()) {
                $error .= $e;
            }
            // OpenSSL 3 rechaza los .pfx antiguos (RC2-40/3DES) que entregan algunas certificadoras
            $legado = str_contains($error, 'unsupported') ? ' El archivo usa un cifrado antiguo: conviértalo con "openssl pkcs12 -legacy" o use .pem.' : '';
            throw new ApiException('No se pudo abrir el certificado .pfx: clave incorrecta o archivo dañado.' . $legado, 500);
        }
        if (openssl_x509_parse($partes['cert'])['validTo_time_t'] < time()) {
            throw new ApiException('El certificado digital de la empresa está vencido', 500);
        }
        return $partes['cert'] . implode('', $partes['extracerts'] ?? []) . $partes['pkey'];
    }
}
