<?php

namespace App\controllers;

use App\core\ApiException;
use App\core\Config;
use App\core\Request;
use App\models\GuiaModel;
use App\validators\GuiaValidator;

final class GuiaController
{
    public function series(Request $request): array
    {
        $u = $request->user();
        $series = GuiaModel::series($u['empresa'], $u['sub']);

        $aviso = null;
        if (!$series) {
            $aviso = 'Usted no tiene series asignadas para emitir guías de remisión electrónicas.';
        } elseif ($series[0]['TIPO_DOC'] !== 'GRE') {
            $aviso = 'Aún no se establece el tipo de documento para guías electrónicas. Comuníquese con TI y contabilidad.';
        }

        return [
            'series' => array_map(fn($s) => ['serie' => $s['NRO_SERIE'], 'prefijo' => $s['PREFIJO_DOC'] ?? ''], $series),
            'aviso' => $aviso,
        ];
    }

    public function index(Request $request): array
    {
        $u = $request->user();
        $tipo = self::tipo((string)($request->query['tipo'] ?? 'T'));

        return array_map(fn($r) => [
            'numguia' => $r['NRO_GUIA'],
            'tipo' => $r['TIPO_GUIA'],
            'fechaRegistro' => $r['FEC_REGISTRO'],
            'fechaEmision' => $r['FEC_EMISION'],
            'enviado' => $r['FLAG_ENVIADO'] === '1',
            'ticket' => $r['TICKET'] ?? '',
            'motivo' => $r['MOTIVO_TRASLADO'],
            'destinatario' => $r['DESTINATARIO'],
        ], GuiaModel::listar($u['empresa'], $u['sub'], $tipo));
    }

    public function show(Request $request, string $tipo, string $numguia): array
    {
        $u = $request->user();
        $g = GuiaModel::buscar($u['empresa'], $numguia, self::tipo($tipo));
        if (!$g) {
            throw new ApiException('Guía no encontrada', 404);
        }
        return self::aFormulario($g);
    }

    public function store(Request $request): array
    {
        return $this->guardar($request, null);
    }

    public function update(Request $request, string $tipo, string $numguia): array
    {
        return $this->guardar($request, ['tipo' => self::tipo($tipo), 'numguia' => $numguia]);
    }

    private function guardar(Request $request, ?array $existente): array
    {
        $u = $request->user();
        $d = self::normalizar($request->body);

        if ($existente) {
            $d['tipoguia'] = $existente['tipo'];
            $d['numguia'] = $existente['numguia'];

            $actual = GuiaModel::buscar($u['empresa'], $existente['numguia'], $existente['tipo']);
            if (!$actual) {
                throw new ApiException('Guía no encontrada', 404);
            }
            if ($actual['FLAG_ENVIADO'] === '1' || ($actual['TICKET'] ?? '') !== '') {
                throw new ApiException('La guía ya fue enviada a SUNAT y no puede modificarse', 409);
            }
        } else {
            $d['numguia'] = '';
        }
        if ($d['tipoguia'] === 'V') {
            $d['codmotivo'] = 'VV'; // la guía transportista no tiene motivo de traslado
        }

        $ruc = Config::empresa($u['empresa'])['ruc'];
        $errors = (new GuiaValidator($ruc))->validate($d);
        if ($errors) {
            throw new ApiException('Revise los campos marcados', 422, $errors);
        }

        if (!$existente && !self::serieAsignada(GuiaModel::series($u['empresa'], $u['sub']), $d)) {
            throw new ApiException('Revise los campos marcados', 422, ['serieguia' => 'La serie no está asignada a su usuario para este tipo de guía. Selecciónela otra vez']);
        }

        $numguia = GuiaModel::guardar($u['empresa'], $u['sub'], $d, $existente === null);
        if ($numguia === '') {
            throw new ApiException('La base de datos no devolvió el número de guía', 500);
        }

        return ['numguia' => $numguia, 'tipo' => $d['tipoguia']];
    }

    /** La serie y el prefijo llegan del navegador: deben ser una de las series del usuario y no del otro tipo de guía (T/V). */
    public static function serieAsignada(array $series, array $d): bool
    {
        if (str_starts_with($d['prefijoguia'] ?? '', $d['tipoguia'] === 'T' ? 'V' : 'T')) {
            return false;
        }
        foreach ($series as $s) {
            if ($s['NRO_SERIE'] === $d['serieguia'] && ($s['PREFIJO_DOC'] ?? '') === ($d['prefijoguia'] ?? '')) {
                return true;
            }
        }
        return false;
    }

    /** Recorta, pasa a mayúsculas y limpia campos que no aplican según el formulario. */
    private static function normalizar(array $body): array
    {
        $upper = fn($v) => is_string($v) ? mb_strtoupper(trim($v), 'UTF-8') : $v;

        $d = array_map($upper, array_filter($body, fn($v) => !is_array($v)));
        $d['tipoguia'] = $d['tipoguia'] ?? 'T';
        $d['docrel'] = !empty($body['docrel']);
        if (!$d['docrel']) {
            $d['tdocrel'] = $d['ndocrel'] = $d['rucrel'] = '';
        }
        if (($d['codmotivo'] ?? '') !== '13') {
            $d['descmotivo'] = '';
        }
        if (!(($d['codtrans'] ?? '') === '01' && ($d['codmotivo'] ?? '') !== '01')) {
            $d['fechentrega'] = '';
        }
        // La fecha viene de <input type="datetime-local">; puede incluir segundos
        $d['fecregistro'] = substr((string)($d['fecregistro'] ?? ''), 0, 16);

        $d['articulos'] = [];
        foreach (array_values((array)($body['articulos'] ?? [])) as $a) {
            if (is_array($a)) {
                $d['articulos'][] = array_map($upper, $a);
            }
        }
        return $d;
    }

    /** Fila de BD -> mismo formato que envía el formulario (deshace la inversión de compra/recojo). */
    private static function aFormulario(array $g): array
    {
        $invertir = in_array($g['MOTIVO_TRASLADO'], ['02', '07'], true);
        $v = fn(string $k) => (string)($g[$k] ?? '');
        $esV = $g['TIPO_GUIA'] === 'V';

        return [
            'form' => [
                'tipoguia' => $v('TIPO_GUIA'),
                'numguia' => $v('NRO_GUIA'),
                'serieguia' => explode('-', $v('NRO_GUIA'))[0],
                'fecregistro' => $v('FEC_EMISION'),
                'codmotivo' => $v('MOTIVO_TRASLADO'),
                'descmotivo' => $v('DESCRIPCION_MOTVO_OTROS'),
                'codtrans' => $v('TIPO_TRANSPORTE'),

                'codcliente' => $esV ? '' : $v('CLIENTE'),
                'tipodoccliente' => $esV ? '' : $v('TIPO_DOC_CLIENTE'),
                'nrocliente' => $esV ? '' : $v('RUC_CLIENTE'),
                'nomcliente' => $esV ? '' : $v('NOM_CLIENTE'),

                // Guía transportista: el remitente se guarda en CLIENTE
                'codrem' => $esV ? $v('CLIENTE') : '',
                'tipodocrem' => $esV ? $v('TIPO_DOC_CLIENTE') : '',
                'nrorem' => $esV ? $v('RUC_CLIENTE') : '',
                'nomrem' => $esV ? $v('NOM_CLIENTE') : '',

                'coddesti' => $v('COD_DESTINATARIO'),
                'tipodocdesti' => $v('TIPO_DOC_DESTI'),
                'nrodesti' => $v('RUC_DESTINATARIO'),
                'nomdesti' => $v('DESTINATARIO'),

                'docrel' => $v('TIPO_DOC') !== '',
                'tdocrel' => $v('TIPO_DOC'),
                'ndocrel' => $v('NRO_DOC'),
                'rucrel' => $v('NRO_RUC_DOC_RELACIONADO'),

                'fechtraslado' => $v('FEC_INICIO_TRASLADO'),
                'fechentrega' => $v('FEC_ENTREGA'),
                'pesobrutot' => $v('PESO_BRUTO_APROX'),
                'pesobrutom' => 'KGM',
                'codpuerto' => $v('COD_PUERTO'),
                'ncontenedor' => $v('NRO_CONTENEDOR'),
                'nprecinto' => $v('PRECINTO1'),

                'codtransp' => $esV ? '' : $v('PROV_TRANSP'),
                'tipodoctrans' => $v('TIPO_DOC_TRANSP'),
                'ructrans' => $v('RUC_TRANSP'),
                'nomtrans' => $v('NOM_TRANSP'),
                'mvehiculo' => $v('MARCA_VEHICULO'),
                'nplaca' => $v('NRO_PLACA'),
                'mtc' => $v('CERT_INSC_MTC'),
                'nplaca2' => $v('NRO_PLACA_CARRETA'),
                'mtc2' => $v('MTC_CARRETA'),

                'tipodocchofer' => $v('TIPO_DOC_RTPS'),
                'docchofer' => $v('NRO_DOC_CHOFE'),
                'brevete' => $v('NRO_BREVETE'),
                'nomchofer' => $v('NOM_CHOFER'),
                'apechofer' => $v('APELL_CHOFER'),

                'codubigeop' => $invertir ? $v('COD_UBIGEO2') : $v('COD_UBIGEO'),
                'dirpartida' => $invertir ? $v('DESTINO') : $v('DIRECCION_PARTIDA'),
                'codubigeof' => $invertir ? $v('COD_UBIGEO') : $v('COD_UBIGEO2'),
                'dirllegada' => $invertir ? $v('DIRECCION_PARTIDA') : $v('DESTINO'),
                'obs' => $v('OBS'),

                'articulos' => array_map(fn($a) => [
                    'nroItem' => (string)($a['NRO_ITEM'] ?? ''),
                    'codigo' => (string)($a['COD_ART'] ?? ''),
                    'descripcion' => (string)($a['DESCRIPCION'] ?? ''),
                    'cantidad' => (string)($a['CANTIDAD'] ?? ''),
                    'unidad' => (string)($a['UNM'] ?? ''),
                    'unidad2' => (string)($a['UNM2'] ?? ''),
                    'bultositem' => (string)($a['CANTIDAD_BULT_X_ITEM'] ?? ''),
                    'dam' => ($a['SERIE_DAM_O_DS'] ?? '') !== '' && ($a['NUM_DAM_O_DS'] ?? '') !== ''
                        ? $a['SERIE_DAM_O_DS'] . '/' . $a['NUM_DAM_O_DS'] : '',
                    'bd' => true,
                ], $g['ARTICULOS']),
            ],
            'enviado' => $v('FLAG_ENVIADO') === '1',
            'ticket' => $v('TICKET'),
            'qrUrl' => $v('QR_URL'),
        ];
    }

    public static function tipo(string $tipo): string
    {
        $tipo = strtoupper($tipo);
        if (!in_array($tipo, ['T', 'V'], true)) {
            throw new ApiException('Tipo de guía inválido (T o V)', 400);
        }
        return $tipo;
    }
}
