<?php

/** @var \App\core\Router $router */

use App\controllers\ArticuloController;
use App\controllers\AuthController;
use App\controllers\CatalogoController;
use App\controllers\DocumentoController;
use App\controllers\GreController;
use App\controllers\GuiaController;
use App\controllers\ProveedorController;

// Autenticación (públicas)
$router->get('/empresas', [AuthController::class, 'empresas'], false);
$router->post('/auth/login', [AuthController::class, 'login'], false);
$router->get('/auth/me', [AuthController::class, 'me']);

// Guías de remisión ({tipo}: T = remitente, V = transportista)
$router->get('/series', [GuiaController::class, 'series']);
$router->get('/guias', [GuiaController::class, 'index']);
$router->post('/guias', [GuiaController::class, 'store']);
$router->get('/guias/{tipo}/{numguia}', [GuiaController::class, 'show']);
$router->put('/guias/{tipo}/{numguia}', [GuiaController::class, 'update']);

// Envío a SUNAT (OSE): generar XML firmado, enviar y consultar ticket
$router->post('/guias/{tipo}/{numguia}/xml', [GreController::class, 'generarXml']);
$router->post('/guias/{tipo}/{numguia}/envio', [GreController::class, 'enviar']);
$router->post('/guias/{tipo}/{numguia}/ticket', [GreController::class, 'consultarTicket']);

// Entidades (proveedores / clientes / transportistas) y conductores
$router->get('/proveedores', [ProveedorController::class, 'index']);
$router->post('/proveedores', [ProveedorController::class, 'store']);
$router->get('/proveedores/{codigo}/direccion', [ProveedorController::class, 'direccion']);
$router->get('/choferes', [ProveedorController::class, 'choferes']);

// Artículos (sugerencias al escribir los bienes)
$router->get('/articulos', [ArticuloController::class, 'index']);

// Catálogos del formulario (tipos de transporte y documento, motivos, documentos relacionados)
$router->get('/catalogos', [CatalogoController::class, 'index']);

// Consulta DNI / RUC
$router->get('/documentos/{numero}', [DocumentoController::class, 'show']);
