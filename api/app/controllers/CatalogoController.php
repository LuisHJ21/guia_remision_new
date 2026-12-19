<?php

namespace App\controllers;

use App\core\Request;
use App\models\CatalogoModel;

final class CatalogoController
{
    private const NOMBRES = [
        'tiposTransporte' => 'Tipos de transporte',
        'tiposDoc' => 'Tipos de documento de identidad',
        'motivos' => 'Motivos de traslado',
        'docRelacionados' => 'Documentos relacionados',
        'unidades' => 'Unidades de medida',
        'puertos' => 'Puertos',
        'ubigeos' => 'Ubigeos',
    ];

    public function index(Request $request): array
    {
        $catalogos = CatalogoModel::todos($request->user()['empresa']);
        return $catalogos + ['vacios' => self::vacios($catalogos)];
    }

    /** @return string[] nombres de los catálogos sin datos */
    public static function vacios(array $catalogos): array
    {
        return array_values(array_filter(self::NOMBRES, fn($k) => empty($catalogos[$k]), ARRAY_FILTER_USE_KEY));
    }
}
