<?php

namespace App\models;

use App\core\Config;
use App\core\Database;

final class ProveedorModel
{
    /** Busca entidades con RUC o extranjeras por nombre o número de documento. */
    public static function buscar(string $empresa, string $texto): array
    {
        $rows = Database::forEmpresa($empresa)->fetchAll(
            "select p.proveedor, p.nom_proveedor, trim(p.ruc) ruc, p.tipo_doc_ident, p.flag_nac_ext
               from proveedor p
              where p.flag_estado = '1'
                and (p.tipo_doc_ident = '6' or p.flag_nac_ext = 'E')
                and (upper(p.nom_proveedor) like '%' || :q || '%' or p.nro_doc_ident like '%' || :q || '%')
              fetch first 50 rows only",
            ['q' => mb_strtoupper($texto, 'UTF-8')]
        );

        return array_map(fn($r) => [
            'codigo' => $r['PROVEEDOR'],
            'tipoDoc' => (string)$r['TIPO_DOC_IDENT'],
            'nroDoc' => (string)$r['RUC'],
            'nombre' => str_replace('"', '', (string)$r['NOM_PROVEEDOR']),
            'extranjero' => $r['FLAG_NAC_EXT'] === 'E',
        ], $rows);
    }

    public static function existePorDocumento(string $empresa, string $nroDoc): ?string
    {
        $row = Database::forEmpresa($empresa)->fetchOne(
            "select p.nom_proveedor from proveedor p
              where trim(p.nro_doc_ident) = trim(:doc) and p.flag_estado = '1'
              fetch first 1 rows only",
            ['doc' => $nroDoc]
        );
        return $row['NOM_PROVEEDOR'] ?? null;
    }

    public static function guardar(string $empresa, string $usuario, array $d): void
    {
        $db = Database::forEmpresa($empresa);
        $db->transaction(fn(Database $db) => $db->call(
            'begin usp_save_prov_gre(:nombre,:tipo_doc,:nro_doc,:tipo_prov,:usr); end;',
            [
                'nombre' => $d['nombre'],
                'tipo_doc' => $d['tipoDoc'],
                'nro_doc' => $d['nroDoc'],
                'tipo_prov' => $d['tipoProveedor'],
                'usr' => $usuario,
            ]
        ));
    }

    public static function direccion(string $empresa, string $codigo): ?array
    {
        $row = Database::forEmpresa($empresa)->fetchOne(
            "select t.dir_direccion, t.cod_distr_ubigeo from direcciones t
              where t.codigo = :cod and t.flag_uso = '1'
              fetch first 1 rows only",
            ['cod' => $codigo]
        );
        return $row ? ['direccion' => (string)$row['DIR_DIRECCION'], 'ubigeo' => (string)$row['COD_DISTR_UBIGEO']] : null;
    }

    /** Conductores activos del maestro. */
    public static function choferes(): array
    {
        // Empresas fuera del grupo no tienen el maestro de conductores: el conductor se digita a mano
        if (!Config::get('db.choferes.host')) {
            return [];
        }
        $rows = Database::choferes()->fetchAll(
            "select m.tipo_doc_ident_rtps, m.nro_doc_ident_rtps,
                    trim(m.apel_paterno || ' ' || m.apel_materno) apellidos,
                    trim(m.nombre1 || ' ' || m.nombre2) nombres, m.nro_brevete
               from transportesoyg.maestro m
              where m.flag_estado = '1' and m.fec_cese is null
              order by apellidos"
        );

        return array_values(array_filter(array_map(fn($r) => [
            // El maestro usa códigos RTPS con cero a la izquierda ("01"); SUNAT usa catálogo 06 ("1")
            'tipoDoc' => ltrim((string)$r['TIPO_DOC_IDENT_RTPS'], '0') ?: '0',
            // DNI guardado con ceros extra a la izquierda (ej. 002946105) -> 8 dígitos
            'nroDoc' => self::normalizarDni((string)$r['TIPO_DOC_IDENT_RTPS'], (string)$r['NRO_DOC_IDENT_RTPS']),
            'apellidos' => (string)$r['APELLIDOS'],
            'nombres' => (string)$r['NOMBRES'],
            'brevete' => (string)$r['NRO_BREVETE'],
        ], $rows), fn($c) => $c['nroDoc'] !== ''));
    }

    public static function normalizarDni(string $tipo, string $nro): string
    {
        return ltrim($tipo, '0') === '1' && preg_match('/^0+(\d{8})$/', $nro, $m) ? $m[1] : $nro;
    }
}
