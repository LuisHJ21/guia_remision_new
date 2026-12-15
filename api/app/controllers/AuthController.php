<?php

namespace App\controllers;

use App\core\ApiException;
use App\core\Cifrado;
use App\core\Config;
use App\core\JwtService;
use App\core\Request;
use App\models\UsuarioModel;

final class AuthController
{
    /** Lista de empresas para el login (sin datos sensibles). */
    public function empresas(Request $request): array
    {
        $lista = [];
        foreach (Config::get('empresas') as $codigo => $e) {
            $lista[] = ['codigo' => $codigo, 'nombre' => $e['nombre'], 'razon' => $e['razon']];
        }
        return $lista;
    }

    public function login(Request $request): array
    {
        $empresa = strtoupper(trim((string)$request->input('empresa', '')));
        $usuario = trim((string)$request->input('usuario', ''));
        $password = (string)$request->input('password', '');

        $errors = [];
        if ($empresa === '' || !Config::get("empresas.$empresa")) {
            $errors['empresa'] = 'Seleccione una empresa';
        }
        if ($usuario === '') {
            $errors['usuario'] = 'Ingrese su usuario';
        }
        if ($password === '') {
            $errors['password'] = 'Ingrese su contraseña';
        }
        if ($errors) {
            throw new ApiException('Complete los datos de acceso', 422, $errors);
        }

        // El ERP guarda el código de usuario en minúsculas, máximo 6 caracteres
        $nick = substr(strtolower($usuario), 0, 6);
        $row = UsuarioModel::buscarActivo($empresa, $nick);

        // Mismo mensaje para usuario inexistente y clave incorrecta (no revelar cuál falló)
        if (!$row || $password !== Cifrado::desencriptar((string)$row['CLAVE'])) {
            throw new ApiException('Usuario o contraseña incorrectos, o usuario desactivado', 401);
        }

        $user = [
            'sub' => $row['COD_USR'],
            'nombre' => $row['NOMBRE'],
            'empresa' => $empresa,
        ];

        return ['token' => JwtService::encode($user), 'user' => $this->perfil($user)];
    }

    public function me(Request $request): array
    {
        return $this->perfil($request->user());
    }

    private function perfil(array $user): array
    {
        $e = Config::empresa($user['empresa']);
        return [
            'id' => $user['sub'],
            'nombre' => $user['nombre'],
            // false = las guías van al entorno de prueba del OSE, no a SUNAT
            'produccion' => Config::get('env') === 'production',
            'empresa' => [
                'codigo' => $user['empresa'],
                'nombre' => $e['nombre'],
                'razon' => $e['razon'],
                'ruc' => $e['ruc'],
                'direccion' => $e['direccion'],
            ],
        ];
    }
}
