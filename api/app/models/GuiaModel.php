<?php

namespace App\models;

use App\core\Database;

final class GuiaModel
{
    /** Series de guía electrónica asignadas al usuario. */
    public static function series(string $empresa, string $usuario): array
    {
        return Database::forEmpresa($empresa)->fetchAll(
            "select trim(t.tipo_doc) tipo_doc, trim(t.nro_serie) nro_serie,trim(t.prefijo_doc) prefijo_doc
               from doc_tipo_usuario t
              where trim(t.cod_usr) = trim(:usr)
                and trim(t.tipo_doc) = (select trim(l.doc_gr) from logparam l)",
            ['usr' => $usuario]
        );
    }

    /** Historial de guías del usuario por tipo (T remitente, V transportista). */
    public static function listar(string $empresa, string $usuario, string $tipo): array
    {
        return Database::forEmpresa($empresa)->fetchAll(
            "select trim(g.nro_guia) nro_guia, g.tipo_guia,
                    to_char(g.fec_registro, 'YYYY-MM-DD HH24:MI') fec_registro,
                    to_char(g.fec_emision, 'YYYY-MM-DD HH24:MI') fec_emision,
                    nvl(trim(g.flag_enviado), '0') flag_enviado,
                    trim(g.ticket_respuesta) ticket,
                    g.motivo_traslado, g.destinatario
               from guia g
              where trim(g.cod_usr) = trim(:usr) and g.tipo_guia = :tipo and g.flag_estado = '1'
              order by g.fec_registro desc",
            ['usr' => $usuario, 'tipo' => $tipo]
        );
    }

    /** Cabecera + artículos de una guía. Columnas tal como están en la BD. */
    public static function buscar(string $empresa, string $numguia, string $tipo): ?array
    {
        $db = Database::forEmpresa($empresa);

        // Corrige joins de la versión anterior (filtraba p2/p3 con p.flag_estado
        // y armaba el doc. del transportista con el tipo de doc. del destinatario).
        $sql =
            "select trim(g.nro_guia) nro_guia, g.tipo_guia,
                    to_char(g.fec_emision, 'YYYY-MM-DD\"T\"HH24:MI') fec_emision,
                    g.motivo_traslado, g.descripcion_motvo_otros, g.tipo_transporte,
                    g.cliente, p3.tipo_doc_ident tipo_doc_cliente, trim(p3.ruc) ruc_cliente, p3.nom_proveedor nom_cliente,
                    p.proveedor cod_destinatario, g.tipo_doc_desti, trim(g.ruc_destinatario) ruc_destinatario, g.destinatario,
                    g.tipo_doc, g.nro_doc, g.nro_ruc_doc_relacionado,
                    to_char(g.fec_inicio_traslado, 'YYYY-MM-DD') fec_inicio_traslado,
                    to_char(g.fech_ent_bie_transp, 'YYYY-MM-DD') fec_entrega,
                    g.peso_bruto_aprox, g.cod_puerto, g.nro_contenedor, g.precinto1,
                    g.prov_transp, p2.tipo_doc_ident tipo_doc_transp, trim(p2.ruc) ruc_transp, p2.nom_proveedor nom_transp,
                    g.marca_vehiculo, g.nro_placa, g.cert_insc_mtc, g.nro_placa_carreta, g.mtc_carreta,
                    g.tipo_doc_rtps, g.nro_doc_chofe, g.nro_brevete, g.nom_chofer, g.apell_chofer,
                    g.cod_ubigeo, g.direccion_partida, g.cod_ubigeo2, g.destino, g.obs,
                    nvl(trim(g.flag_enviado), '0') flag_enviado, trim(g.ticket_respuesta) ticket, g.qr_url
               from guia g
               left join proveedor p on trim(g.ruc_destinatario) = trim(p.ruc) and p.flag_estado = '1'
               left join proveedor p2 on g.prov_transp = p2.proveedor and p2.flag_estado = '1'
               left join proveedor p3 on g.cliente = p3.proveedor and p3.flag_estado = '1'
              where trim(g.nro_guia) = trim(:numguia) and g.tipo_guia = :tipo
              fetch first 1 rows only";
        $binds = ['numguia' => $numguia, 'tipo' => $tipo];
        $guia = $db->fetchOne($sql, $binds);

        if (!$guia) {
            return null;
        }

        $guia['ARTICULOS'] = $db->fetchAll(
            "select * from guia_remision_item_detalle gd
              where trim(gd.nro_gui) = trim(:numguia) and gd.tipo_guia = :tipo
              order by gd.nro_item",
            ['numguia' => $numguia, 'tipo' => $tipo]
        );

        return $guia;
    }

    /**
     * Guarda (o actualiza) cabecera y detalle en una sola transacción.
     * La versión anterior hacía commit por cada artículo y podía dejar guías incompletas.
     * Devuelve el número de guía.
     */
    public static function guardar(string $empresa, string $usuario, array $d, bool $nueva): string
    {
        $db = Database::forEmpresa($empresa);

        return $db->transaction(function (Database $db) use ($d, $usuario, $nueva) {
            $binds = self::bindsCabecera($d);

            if ($nueva) {
                // Sin prefijo no se envía as_prefijo: sirve también para los usp que aún no lo tienen
                $prefijo = ($d['prefijoguia'] ?? '') !== '' ? ['prefijo' => $d['prefijoguia']] : [];
                $out = $db->call(
                    'begin usp_save_guia_rem(:serie,:motivo_tras,:cliente,:destinatario,:nom_chofer,:apell_chofer,:brevete,:placa,:dir_destino,:t_doc_rel,:num_doc_rel,:ruc_doc_rel,:usr,:tran_prov,:obs,:fec_traslado,:mtc,:t_doc_chofer,:num_doc_chofer,:ubigeo_p,:ubigeo_d,:puerto,:contenedor,:precinto,:t_doc_destinatario,:ruc_destinatario,:tipo_transp,:dir_partida,:desc_motivo,:tipo_guia,:fec_emision,:pesobruto,:placa_carr,:mtc_carr,:marca_vehiculo,:fec_entrega,' . ($prefijo ? 'as_prefijo=>:prefijo,' : '') . 'out_numguia=>:resp_guia); end;',
                    $binds + ['serie' => $d['serieguia'], 'usr' => $usuario] + $prefijo,
                    ['resp_guia' => 16]
                );
                $numguia = $out['resp_guia'];
               
            } else {
                $db->call(
                    'begin usp_update_guia_rem(:numguia,:motivo_tras,:cliente,:destinatario,:nom_chofer,:apell_chofer,:brevete,:placa,:dir_destino,:t_doc_rel,:num_doc_rel,:ruc_doc_rel,:tran_prov,:obs,:fec_traslado,:mtc,:t_doc_chofer,:num_doc_chofer,:ubigeo_p,:ubigeo_d,:puerto,:contenedor,:precinto,:t_doc_destinatario,:ruc_destinatario,:tipo_transp,:dir_partida,:desc_motivo,:fec_emision,:pesobruto,:placa_carr,:mtc_carr,:marca_vehiculo,:fec_entrega,:tipo_guia); end;',
                    $binds + ['numguia' => $d['numguia']]
                );
                $numguia = $d['numguia'];
            }

            foreach (array_values($d['articulos']) as $i => $art) {
                // DAM/DS: "serie/numero" -> serie y número por separado
                [$serieDam, $numDam] = array_pad(explode('/', (string)($art['dam'] ?? ''), 2), 2, '');

                $db->call(
                    'begin usp_save_guia_det(:nroguia,:codart,:cant,:umedida,:umedida2,:descr,:serdam,:numdam,:bultos,:nitem,:tipoguia); end;',
                    [
                        'nroguia' => trim($numguia),
                        'codart' => $art['codigo'],
                        'cant' => $art['cantidad'],
                        'umedida' => $art['unidad'],
                        'umedida2' => $art['unidad2'] ?? '',
                        'descr' => $art['descripcion'],
                        'serdam' => $serieDam,
                        'numdam' => $numDam,
                        'bultos' => $art['bultositem'],
                        'nitem' => $i + 1,
                        'tipoguia' => $d['tipoguia'],
                    ]
                );
            }

            return trim($numguia);
        });
    }

    /** Parámetros comunes de usp_save_guia_rem / usp_update_guia_rem. */
    private static function bindsCabecera(array $d): array
    {
        // Compra (02) y recojo de bienes transformados (07): la BD guarda partida/llegada invertidas
        // respecto al formulario (comportamiento heredado que el SP de XML espera).
        $invertir = in_array($d['codmotivo'], ['02', '07'], true);

        // Guía remitente: cliente = cliente; guía transportista: cliente = remitente
        $cliente = $d['tipoguia'] === 'T' ? ($d['codcliente'] ?? '') : ($d['codrem'] ?? '');
        $codTransp = ($d['codtransp'] ?? '') !== '' ? $d['codtransp'] : ($d['tipoguia'] === 'V' ? 'E0000000' : '');

        return [
            'motivo_tras' => $d['codmotivo'],
            'cliente' => $cliente,
            'destinatario' => $d['nomdesti'],
            'nom_chofer' => $d['nomchofer'] ?? '',
            'apell_chofer' => $d['apechofer'] ?? '',
            'brevete' => $d['brevete'] ?? '',
            'placa' => $d['nplaca'] ?? '',
            'dir_destino' => $invertir ? $d['dirpartida'] : $d['dirllegada'],
            't_doc_rel' => $d['tdocrel'] ?? '',
            'num_doc_rel' => $d['ndocrel'] ?? '',
            'ruc_doc_rel' => $d['rucrel'] ?? '',
            'tran_prov' => $codTransp,
            'obs' => $d['obs'] ?? '',
            'fec_traslado' => $d['fechtraslado'],
            'mtc' => $d['mtc'] ?? '',
            't_doc_chofer' => $d['tipodocchofer'] ?? '',
            'num_doc_chofer' => $d['docchofer'] ?? '',
            'ubigeo_p' => $invertir ? $d['codubigeof'] : $d['codubigeop'],
            'ubigeo_d' => $invertir ? $d['codubigeop'] : $d['codubigeof'],
            'puerto' => $d['codpuerto'] ?? '',
            'contenedor' => $d['ncontenedor'] ?? '',
            'precinto' => $d['nprecinto'] ?? '',
            't_doc_destinatario' => $d['tipodocdesti'],
            'ruc_destinatario' => $d['nrodesti'],
            'tipo_transp' => $d['codtrans'] ?? '',
            'dir_partida' => $invertir ? $d['dirllegada'] : $d['dirpartida'],
            'desc_motivo' => $d['descmotivo'] ?? '',
            'tipo_guia' => $d['tipoguia'],
            'fec_emision' => str_replace('T', ' ', $d['fecregistro']),
            'pesobruto' => $d['pesobrutot'],
            'placa_carr' => $d['nplaca2'] ?? '',
            'mtc_carr' => $d['mtc2'] ?? '',
            'marca_vehiculo' => $d['mvehiculo'] ?? '',
            'fec_entrega' => $d['fechentrega'] ?? '',
        ];
    }

    public static function guardarTicket(string $empresa, string $numguia, string $tipo, string $ticket): void
    {
        $db = Database::forEmpresa($empresa);
        $db->transaction(fn(Database $db) => $db->call(
            'begin usp_save_ticket_guia(:numguia,:tipo,:ticket); end;',
            ['numguia' => $numguia, 'tipo' => $tipo, 'ticket' => $ticket]
        ));
    }

    public static function guardarQr(string $empresa, string $numguia, string $tipo, string $url): void
    {
        $db = Database::forEmpresa($empresa);
        $db->transaction(fn(Database $db) => $db->call(
            'begin usp_save_urlqr_guia(:numguia,:tipo,:urlqr); end;',
            ['numguia' => $numguia, 'tipo' => $tipo, 'urlqr' => $url]
        ));
    }

    public static function marcarEnviada(string $empresa, string $numguia, string $tipo): void
    {
        $db = Database::forEmpresa($empresa);
        $db->transaction(fn(Database $db) => $db->call(
            'begin usp_upd_estado_envio_guia(:num_guia,:tipo); end;',
            ['num_guia' => $numguia, 'tipo' => $tipo]
        ));
    }

    /** Descripción de un código de error SUNAT (tabla guia_errores). */
    public static function descripcionError(string $empresa, string $codigo): string
    {
        $row = Database::forEmpresa($empresa)->fetchOne(
            'select t.descripcion from guia_errores t where t.cod_error = :cod',
            ['cod' => $codigo]
        );
        return $row['DESCRIPCION'] ?? '';
    }
}
