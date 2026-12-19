<?php

namespace App\controllers;

use App\core\Request;
use App\models\ArticuloModel;

final class ArticuloController
{
    public function index(Request $request): array
    {
        $q = trim((string)($request->query['search'] ?? ''));
        if (mb_strlen($q) < 3) {
            return [];
        }
        return ArticuloModel::buscar($request->user()['empresa'], $q);
    }
}
