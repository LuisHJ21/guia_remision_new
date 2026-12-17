<?php

namespace App\models;

use App\core\Database;

final class UsuarioModel
{
    public static function buscarActivo(string $empresa, string $codUsr): ?array
    {
        return Database::forEmpresa($empresa)->fetchOne(
            "select cod_usr, nombre, clave from usuario where trim(cod_usr) = SUBSTR( :cod,1,6) and flag_estado = '1'",
            ['cod' => $codUsr]
        );
    }
}
