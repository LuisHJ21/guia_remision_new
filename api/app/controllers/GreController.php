<?php

namespace App\controllers;

use App\core\ApiException;
use App\core\Request;
use App\models\GreModel;
use App\models\GuiaModel;

/** Envío de la GRE a SUNAT vía OSE: XML firmado -> envío (ticket) -> consulta del ticket. */
final class GreController
{
    public function generarXml(Request $request, string $tipo, string $numguia): array
    {
        $u = $request->user();
        $tipo = GuiaController::tipo($tipo);
        $this->noEnviada($u['empresa'], $numguia, $tipo);

        GreModel::generarXml($u['empresa'], $numguia, $tipo);
        return ['mensaje' => 'XML generado y firmado correctamente'];
    }

    public function enviar(Request $request, string $tipo, string $numguia): array
    {
        $u = $request->user();
        $tipo = GuiaController::tipo($tipo);
        $this->noEnviada($u['empresa'], $numguia, $tipo);

        [$status, $json] = GreModel::enviar($u['empresa'], GreModel::rutaZip($u['empresa'], $numguia, $tipo));
        if ($status !== 200 || empty($json['numTicket'])) {
            throw new ApiException(self::errorOse($status, $json), 502);
        }

        // Se guarda de inmediato para poder consultarlo luego aunque se cierre la ventana
        GuiaModel::guardarTicket($u['empresa'], $numguia, $tipo, $json['numTicket']);
        return ['ticket' => $json['numTicket']];
    }

    public function consultarTicket(Request $request, string $tipo, string $numguia): array
    {
        $u = $request->user();
        $tipo = GuiaController::tipo($tipo);
        $empresa = $u['empresa'];
        $ticket = trim((string)$request->input('ticket', ''));
        if ($ticket === '') {
            throw new ApiException('Ticket requerido', 422, ['ticket' => 'Ticket requerido']);
        }

        [$status, $json] = GreModel::consultarTicket($empresa, $ticket);
        if ($status !== 200) {
            throw new ApiException(self::errorOse($status, $json), 502);
        }

        $zip = GreModel::rutaZip($empresa, $numguia, $tipo);
        $codigo = (string)($json['codRespuesta'] ?? '');

        if ($codigo === '98') {
            GuiaModel::guardarTicket($empresa, $numguia, $tipo, $ticket);
            return ['estado' => 'proceso', 'codigo' => $codigo, 'mensaje' => 'El envío sigue en proceso en SUNAT. Consulte el ticket en unos minutos.'];
        }

        if ($codigo === '0') {
            GuiaModel::marcarEnviada($empresa, $numguia, $tipo);
            GuiaModel::guardarTicket($empresa, $numguia, $tipo, $ticket);
            $qr = GreModel::guardarCdr($zip, (string)($json['arcCdr'] ?? ''));
            if ($qr !== '') {
                GuiaModel::guardarQr($empresa, $numguia, $tipo, $qr);
            }
            return ['estado' => 'aceptado', 'codigo' => $codigo, 'mensaje' => 'Guía aceptada por SUNAT. Se generó el CDR.'];
        }

        if ($codigo === '99') {
            $numError = (string)($json['error']['numError'] ?? '');
            $detalle = [
                'numError' => $numError,
                'descripcion' => GuiaModel::descripcionError($empresa, $numError),
                'detalle' => (string)($json['error']['desError'] ?? ''),
                'cdr' => ($json['indCdrGenerado'] ?? '') === '1',
            ];

            // Ticket vacío: la guía queda editable para corregir y reenviar
            GuiaModel::guardarTicket($empresa, $numguia, $tipo, '');

            if ($numError === '1033') {
                GuiaModel::marcarEnviada($empresa, $numguia, $tipo);
                return ['estado' => 'duplicado', 'codigo' => $codigo, 'mensaje' => 'Este documento ya había sido enviado a SUNAT.', 'error' => $detalle];
            }
            if ($detalle['cdr']) {
                GreModel::guardarCdr($zip, (string)($json['arcCdr'] ?? ''));
            }
            return ['estado' => 'rechazado', 'codigo' => $codigo, 'mensaje' => 'SUNAT rechazó la guía.', 'error' => $detalle];
        }

        throw new ApiException('Respuesta no reconocida del OSE (código ' . $codigo . ')', 502);
    }

    private function noEnviada(string $empresa, string $numguia, string $tipo): void
    {
        $guia = GuiaModel::buscar($empresa, $numguia, $tipo);
        if (!$guia) {
            throw new ApiException('Guía no encontrada', 404);
        }
        if ($guia['FLAG_ENVIADO'] === '1') {
            throw new ApiException('La guía ya fue aceptada por SUNAT', 409);
        }
    }

    private static function errorOse(int $status, array $json): string
    {
        if ($status === 422 || isset($json['msg'])) {
            return trim(($json['msg'] ?? 'Error de validación del OSE') . ' ' . ($json['exc'] ?? $json['exec'] ?? ''));
        }
        return "Error del OSE (HTTP $status)";
    }
}
