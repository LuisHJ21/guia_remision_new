<?php

namespace App\models;

use App\core\ApiException;
use App\core\Database;
use App\validators\GuiaValidator;

final class CatalogoModel
{
    /** Guías que admiten el documento según doc_tipo_pago_sunat.flag_gre. */
    private const TIPOS_GRE = ['1' => ['T'], '2' => ['V'], '3' => ['T', 'V']];

    /** Todos los catálogos del formulario de guía. */
    public static function todos(string $empresa): array
    {
        $db = Database::forEmpresa($empresa);
        // La tabla incluye motivos internos del ERP (10, 12, VV...) que no son válidos en la GRE
        $motivos = array_filter(
            self::lista($db, 'select t.motivo_traslado as id, t.descripcion as text
                                from motivo_traslado t
                               order by t.motivo_traslado'),
            fn($m) => in_array($m['id'], GuiaValidator::MOTIVOS, true)
        );

        return [
            'tiposTransporte' => self::lista($db, 'select t.tipo_transporte as id, t.descripcion as text
                                                     from tipo_transporte t
                                                    order by t.tipo_transporte'),
            'tiposDoc' => self::lista($db, 'select t.tipo_doc_rtps as id, t.desc_tipo_doc_rtps as text
                                              from rrhh_tipo_doc_rtps t
                                             where t.flag_estado = 1'),
            'motivos' => array_values($motivos),
            'docRelacionados' => self::lista($db, 'select t.cod_sunat as id, t.desc_doc_sunat as text, t.flag_gre
                                                     from doc_tipo_pago_sunat t
                                                    where t.flag_gre <> 0
                                                    order by t.desc_doc_sunat'),
            'unidades' => self::lista($db, "select t.cod_presentacion as id, t.nombre as text
                                              from presentacion_articulos t
                                             where t.estado = '1'
                                             order by t.cod_presentacion"),
            // Los puertos extranjeros no tienen código SUNAT (catálogo 63)
            'puertos' => self::lista($db, "select t.cod_puerto as id, t.descr_puerto as text
                                             from fl_puertos t
                                            where trim(t.cod_puerto) is not null
                                              and t.flag_estado = '1'
                                            order by t.descr_puerto"),
            'ubigeos' => self::lista($db, "select t.cod_distr as id,
                                                  trim(t.desc_distr) || ' - ' || trim(t.desc_prov) || ' - ' || trim(replace(t.desc_dpto, 'DEPARTAMENTO ')) as text
                                             from rrhh_ubigeo_rtps t
                                            order by t.cod_distr"),
        ];
    }

    /** Si la consulta falla (p. ej. falta una columna en esa empresa) el catálogo queda vacío y los demás siguen cargando. */
    private static function lista(Database $db, string $sql): array
    {
        try {
            $rows = $db->fetchAll($sql);
        } catch (ApiException $e) {
            error_log('Catálogo no disponible: ' . $e->getMessage() . ' @ ' . $sql);
            return [];
        }

        return array_map(fn($r) => ['id' => $r['ID'], 'text' => $r['TEXT']]
            + (isset($r['FLAG_GRE']) ? ['tipos' => self::TIPOS_GRE[$r['FLAG_GRE']] ?? []] : []), $rows);
    }
}
