<?php

namespace App\controllers;

use App\core\ApiException;
use App\core\Request;
use App\models\ProveedorModel;
use App\validators\GuiaValidator;

final class ProveedorController
{
    public const TIPOS_PROVEEDOR = ['01', '02', '03', '04', '05', '06'];

    public function index(Request $request): array
    {
        $q = trim((string)($request->query['search'] ?? ''));
        if (mb_strlen($q) < 3) {
            return [];
        }
        return ProveedorModel::buscar($request->user()['empresa'], $q);
    }

    public function direccion(Request $request, string $codigo): ?array
    {
        return ProveedorModel::direccion($request->user()['empresa'], $codigo);
    }

    public function choferes(Request $request): array
    {
        $request->user();
        return ProveedorModel::choferes();
    }

    public function store(Request $request): array
    {
        $u = $request->user();
        $d = [
            'tipoDoc' => trim((string)$request->input('tipoDoc', '')),
            'nroDoc' => strtoupper(trim((string)$request->input('nroDoc', ''))),
            'nombre' => mb_strtoupper(trim((string)$request->input('nombre', '')), 'UTF-8'),
            'tipoProveedor' => trim((string)$request->input('tipoProveedor', '')),
        ];

        $errors = [];
        if ($d['tipoDoc'] === '') {
            $errors['tipoDoc'] = 'Seleccione el tipo de documento';
        } elseif ($d['tipoDoc'] === '6' && !GuiaValidator::rucValido($d['nroDoc'])) {
            $errors['nroDoc'] = 'RUC inválido (11 dígitos)';
        } elseif ($d['tipoDoc'] === '1' && !preg_match('/^\d{8}$/', $d['nroDoc'])) {
            $errors['nroDoc'] = 'El DNI debe tener 8 dígitos';
        } elseif (!preg_match('/^[A-Z0-9\-]{1,15}$/', $d['nroDoc'])) {
            $errors['nroDoc'] = 'Número de documento inválido';
        }
        if (mb_strlen($d['nombre']) < 3) {
            $errors['nombre'] = 'Ingrese el nombre o razón social';
        }
        if (!in_array($d['tipoProveedor'], self::TIPOS_PROVEEDOR, true)) {
            $errors['tipoProveedor'] = 'Seleccione el tipo de entidad';
        }
        if ($errors) {
            throw new ApiException('Revise los campos marcados', 422, $errors);
        }

        if ($existente = ProveedorModel::existePorDocumento($u['empresa'], $d['nroDoc'])) {
            throw new ApiException("La entidad ya existe: $existente", 409, ['nroDoc' => 'Ya registrado']);
        }

        ProveedorModel::guardar($u['empresa'], $u['sub'], $d);

        // Devuelve la entidad creada para seleccionarla directamente en el formulario
        $creada = array_values(array_filter(
            ProveedorModel::buscar($u['empresa'], $d['nroDoc']),
            fn($p) => $p['nroDoc'] === $d['nroDoc']
        ))[0] ?? null;

        return ['mensaje' => 'Entidad registrada correctamente', 'entidad' => $creada];
    }
}
