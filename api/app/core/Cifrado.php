<?php

namespace App\core;

/** Descifrado de claves del ERP (migrado tal cual de config/funciones.php). */
final class Cifrado
{
    private const KEY = 'SigreEsUnaFilosofiaDeVidaSigreEsUnaFilosofiaDeVida';

    public static function desencriptar(string $encriptado): string
    {
        $olen = mb_strlen($encriptado);
        $klen = mb_strlen(self::KEY);
        $original = '';
        $kind = 0;

        for ($orig = 0; $orig < $olen; $orig += 3) {
            $ktemp = ord(substr(self::KEY, $kind, 1));
            $work = intval(substr($encriptado, $orig, 3)) - $ktemp;

            while ($work < 0) { // dar la vuelta a los valores superiores a 255
                $work += 255;
            }

            $original .= chr($work);
            $kind++;
            if ($kind > $klen) {
                $kind = 1;
            }
        }

        return $original;
    }
}
