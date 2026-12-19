<?php

namespace App\models;

use App\core\Database;

final class ArticuloModel
{
    /** Busca artículos activos por descripción. */
    public static function buscar(string $empresa, string $texto): array
    {
        $rows = Database::forEmpresa($empresa)->fetchAll(
            "select t.cod_art as codigo, t.desc_art as descripcion
               from articulo t
              where t.flag_estado = '1'
                and upper(t.desc_art) like '%' || :q || '%'
              order by t.desc_art, t.cod_art
              fetch first 50 rows only",
            ['q' => mb_strtoupper($texto, 'UTF-8')]
        );

        return array_map(fn($r) => [
            'codigo' => $r['CODIGO'],
            'descripcion' => $r['DESCRIPCION'],
        ], $rows);
    }
}
