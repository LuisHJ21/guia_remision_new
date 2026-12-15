<?php

namespace App\controllers;

use App\core\ApiException;
use App\core\Config;
use App\core\Request;
use App\models\ProveedorModel;

/** Consulta de DNI / RUC (apis.net.pe), verificando antes si ya existe en la BD. */
final class DocumentoController
{
    public function show(Request $request, string $numero): array
    {
        $u = $request->user();
        if (!preg_match('/^\d{8}$|^\d{11}$/', $numero)) {
            throw new ApiException('Ingrese un DNI (8 dígitos) o RUC (11 dígitos)', 422, ['nroDoc' => 'DNI u RUC inválido']);
        }

        if ($nombre = ProveedorModel::existePorDocumento($u['empresa'], $numero)) {
            return ['existe' => true, 'nombre' => $nombre, 'tipoDoc' => strlen($numero) === 11 ? '6' : '1'];
        }

        $tipo = strlen($numero) === 8 ? 'dni' : 'ruc';
        $curl = curl_init(Config::get('apis_net_pe') . "/$tipo?numero=$numero");
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 15,
            CURLOPT_SSL_VERIFYHOST => 0,
            CURLOPT_SSL_VERIFYPEER => false,
        ]);
        $raw = curl_exec($curl);
        $status = curl_getinfo($curl, CURLINFO_HTTP_CODE);
        curl_close($curl);

        $json = is_string($raw) ? json_decode($raw, true) : null;
        if ($status !== 200 || empty($json['nombre'])) {
            throw new ApiException('No se encontraron datos. Ingrese el nombre manualmente.', 404);
        }

        return [
            'existe' => false,
            'nombre' => (string)$json['nombre'],
            'tipoDoc' => (string)($json['tipoDocumento'] ?? ($tipo === 'ruc' ? '6' : '1')),
        ];
    }
}
