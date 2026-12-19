<?php

/*
 * Pruebas sin dependencias: php tests/run.php
 * Cubren lo que no necesita Oracle: validaciones SUNAT, JWT, router y cifrado.
 */

require __DIR__ . '/../vendor/autoload.php';

use App\core\ApiException;
use App\core\Cifrado;
use App\core\Config;
use App\core\JwtService;
use App\core\Request;
use App\core\Router;
use App\models\GreModel;
use App\validators\GuiaValidator;

Config::load(['jwt' => ['secret' => 'test', 'ttl' => 60], 'empresas' => ['DEMO' => ['ruc' => '20525512267']]]);

$fallos = 0;
function check(string $nombre, bool $ok): void
{
    global $fallos;
    echo ($ok ? "  ok   " : "  FALLA ") . $nombre . PHP_EOL;
    $fallos += $ok ? 0 : 1;
}

$ruc = '20525512267';
$ahora = new DateTimeImmutable('2026-12-10 10:00');
$v = new GuiaValidator($ruc, $ahora);

$base = [
    'tipoguia' => 'T', 'serieguia' => 'T001', 'numguia' => '',
    'fecregistro' => '2026-12-10T09:30', 'codmotivo' => '01', 'codtrans' => '02', 'descmotivo' => '',
    'tipodocdesti' => '6', 'nrodesti' => '20100070970', 'nomdesti' => 'CLIENTE SAC',
    'docrel' => false, 'fechtraslado' => '2026-12-10', 'fechentrega' => '',
    'pesobrutot' => '120.5', 'pesobrutom' => 'KGM',
    'nplaca' => 'ABC123', 'tipodocchofer' => '1', 'docchofer' => '12345678', 'brevete' => 'Q12345678',
    'nomchofer' => 'JUAN', 'apechofer' => 'PEREZ',
    'codubigeop' => '200501', 'dirpartida' => 'AV LOS DIAMANTES 1', 'codubigeof' => '150101', 'dirllegada' => 'JR LIMA 123',
    'articulos' => [['codigo' => 'P1', 'descripcion' => 'PESCADO', 'cantidad' => '100', 'unidad' => 'KG', 'unidad2' => 'CAJ', 'bultositem' => '10', 'dam' => '']],
];

echo "GuiaValidator\n";
check('guía privada completa es válida', $v->validate($base) === []);

$e = $v->validate(['codmotivo' => '13', 'descmotivo' => ''] + $base);
check('motivo 13 exige descripción', isset($e['descmotivo']));

$publica = ['codtrans' => '01', 'codmotivo' => '04', 'nrodesti' => $ruc, 'nplaca' => '', 'brevete' => '', 'docchofer' => ''] + $base;
$e = $v->validate($publica);
check('público exige transportista', isset($e['ructrans']));
check('público no exige placa ni conductor', !isset($e['nplaca']) && !isset($e['brevete']));
check('público + motivo ≠ venta exige fecha de entrega', isset($e['fechentrega']));
$e = $v->validate(['ructrans' => $ruc, 'tipodoctrans' => '6', 'fechentrega' => '2026-12-10'] + $publica);
check('transportista distinto al remitente', isset($e['ructrans']));
$e = $v->validate(['ructrans' => '20100070970', 'tipodoctrans' => '6', 'fechentrega' => '2026-12-10'] + $publica);
check('público válido', $e === []);

check('motivo 04 exige destinatario = empresa', isset($v->validate(['codmotivo' => '04'] + $base)['nrodesti']));
check('venta no permite destinatario = empresa', isset($v->validate(['nrodesti' => $ruc] + $base)['nrodesti']));

check('RUC con dígito verificador inválido', isset($v->validate(['nrodesti' => '20525512268'] + $base)['nrodesti']));
check('fecha emisión futura', isset($v->validate(['fecregistro' => '2026-12-11T09:00'] + $base)['fecregistro']));
check('traslado antes de emisión', isset($v->validate(['fechtraslado' => '2026-12-09'] + $base)['fechtraslado']));
check('placa con guion inválida', isset($v->validate(['nplaca' => 'ABC-123'] + $base)['nplaca']));
check('licencia corta inválida', isset($v->validate(['brevete' => 'Q123'] + $base)['brevete']));
check('partida = llegada', isset($v->validate(['codubigeof' => '200501', 'dirllegada' => 'AV LOS DIAMANTES 1'] + $base)['dirllegada']));
check('contenedor ISO 6346', isset($v->validate(['codpuerto' => 'PAI', 'ncontenedor' => 'ABC12'] + $base)['ncontenedor']));
check('sin artículos', isset($v->validate(['articulos' => []] + $base)['articulos']));
$cod = fn($c) => isset($v->validate(['articulos' => [['codigo' => $c] + $base['articulos'][0]]] + $base)['articulos.0.codigo']);
check('código del bien: hasta 12 caracteres', !$cod('123456789012') && $cod('1234567890123') && $cod(''));

$expo = ['codmotivo' => '09', 'tipodocdesti' => '0', 'nrodesti' => 'US12345', 'articulos' => [['dam' => '1/123-2026-40-123456'] + $base['articulos'][0]]] + $base;
$e = $v->validate($expo);
check('exportación exige doc. relacionado 50/52', isset($e['tdocrel']));
check('exportación acepta destinatario extranjero', !isset($e['nrodesti']));
check('DAM régimen 40 (exportación) válido', !isset($e['articulos.0.dam']));
$e = $v->validate(['docrel' => true, 'tdocrel' => '50', 'ndocrel' => '118-2026-40-1234', 'rucrel' => '20525512267'] + $expo);
check('exportación con DAM válida', $e === []);
$e = $v->validate(['articulos' => [['dam' => ''] + $base['articulos'][0]]] + $expo);
check('exportación exige DAM por ítem', isset($e['articulos.0.dam']));
check('DAM con formato inválido', isset($v->validate(['articulos' => [['dam' => '123'] + $base['articulos'][0]]] + $base)['articulos.0.dam']));

$transp = ['tipoguia' => 'V', 'codmotivo' => 'VV', 'codtrans' => '', 'tipodocrem' => '6', 'nrorem' => '20100070970'] + $base;
$e = $v->validate(['docrel' => true, 'tdocrel' => '50', 'ndocrel' => '046-2026-40-56126', 'rucrel' => ''] + $expo);
check('DAM sin RUC emisor es válida', !isset($e['rucrel']));
check('factura exige RUC emisor', isset($v->validate(['docrel' => true, 'tdocrel' => '01', 'ndocrel' => 'F001-1', 'rucrel' => ''] + $base)['rucrel']));
check('público no valida conductor opcional', !isset($v->validate(['docchofer' => '002946105'] + $publica)['docchofer']));
check('DNI con ceros extra se normaliza', App\models\ProveedorModel::normalizarDni('01', '002946105') === '02946105');
check('guía transportista válida', $v->validate($transp) === []);
check('guía transportista exige conductor', isset($v->validate(['brevete' => ''] + $transp)['brevete']));
check('guía transportista exige remitente', isset($v->validate(['nrorem' => ''] + $transp)['nrorem']));

echo "Otros\n";
check('RUC válido', GuiaValidator::rucValido('20525512267') && GuiaValidator::rucValido('20100070970'));
check('número de guía a 8 dígitos', GreModel::numeroOchoDigitos('001-123') === '001-00000123');
check('número de guía con prefijo', GreModel::numeroOchoDigitos('EX1-00000001') === 'EX1-00000001');
$gre = simplexml_load_string('<DespatchAdvice xmlns="urn:oasis:names:specification:ubl:schema:xsd:DespatchAdvice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"><cbc:ID>TEX1-00000001</cbc:ID><cbc:DespatchAdviceTypeCode>09</cbc:DespatchAdviceTypeCode><cac:DespatchSupplierParty><cac:Party><cac:PartyIdentification><cbc:ID>20525512267</cbc:ID></cac:PartyIdentification></cac:Party></cac:DespatchSupplierParty></DespatchAdvice>');
check('nombre del archivo según el XML', GreModel::nombreSegunXml($gre) === '20525512267-09-TEX1-00000001');
check('nombre según un XML sin datos no coincide con ninguna guía', GreModel::nombreSegunXml(new SimpleXMLElement('<a/>')) === '--');

$token = JwtService::encode(['sub' => 'u1', 'empresa' => 'DEMO']);
check('JWT ida y vuelta', JwtService::decode($token)['sub'] === 'u1');
try {
    JwtService::decode($token . 'x');
    check('JWT alterado rechazado', false);
} catch (ApiException $e) {
    check('JWT alterado rechazado', $e->getStatus() === 401);
}

final class DummyController
{
    public function show(Request $r, string $tipo, string $num): array
    {
        return [$tipo, $num];
    }
}
$router = new Router();
$router->get('/guias/{tipo}/{numguia}', [DummyController::class, 'show'], false);
$res = $router->dispatch(new Request('GET', '/guias/T/001-00000123', [], [], []), fn() => null);
check('router extrae parámetros', $res === ['T', '001-00000123']);

check('cifrado: cadena vacía', Cifrado::desencriptar('') === '');

// Configuración: .env y validación al arrancar
$tmp = tempnam(sys_get_temp_dir(), 'env');
file_put_contents($tmp, "# comentario\nPRUEBA_A=\"con espacio\"\nPRUEBA_B=sin_comillas\n");
App\core\Env::load($tmp);
unlink($tmp);
check('env: lee valores con y sin comillas', App\core\Env::get('PRUEBA_A') === 'con espacio' && App\core\Env::get('PRUEBA_B') === 'sin_comillas');

$emp = ['ruc' => '20525512267', 'razon' => 'X SAC', 'nombre' => 'X', 'direccion' => 'Av. 1', 'hostBD' => 'h', 'userDB' => 'u', 'passDB' => 'p'];
$cfg = ['env' => 'development', 'empresas' => ['X' => $emp], 'db' => ['choferes' => ['host' => 'h', 'user' => 'u', 'pass' => 'p']],
    'gre' => ['client_id' => 'test-1', 'usuario' => 'MODDATOS', 'token_url' => 'https://gre-test.x', 'api_url' => 'https://gre-test.x'],
    'jwt' => ['secret' => 'cambie-esta-clave', 'ttl' => 43200], 'debug' => false];
check('config: válida en development', App\core\ConfigCheck::problemas($cfg) === []);
$mal = $cfg; $mal['empresas']['X']['passDB'] = ''; $mal['empresas']['X']['ruc'] = '123';
check('config: detecta clave de BD y RUC faltantes', count(App\core\ConfigCheck::problemas($mal)) === 2);
check('config: production rechaza credenciales de prueba', count(App\core\ConfigCheck::problemas(['env' => 'production'] + $cfg)) === 3);
$ok = ['env' => 'production', 'empresas' => ['X' => $emp + ['client_id' => 'c1', 'client_secret' => 's1', 'usuariosol' => 'U1', 'clavesol' => 'k1']], 'gre' => ['token_url' => 'https://gre.x', 'api_url' => 'https://gre.x'], 'jwt' => ['secret' => str_repeat('k', 40), 'ttl' => 3600]] + $cfg;
check('config: JWT_TTL fuera de rango', count(App\core\ConfigCheck::problemas(['jwt' => ['secret' => 'x', 'ttl' => 0]] + $cfg)) === 1);
check('config: production válida con credenciales reales', App\core\ConfigCheck::problemas($ok) === []);
check('config: development rechaza URLs reales del OSE', count(App\core\ConfigCheck::problemas(['env' => 'development'] + $ok)) === 2);
$sinChoferes = $cfg; $sinChoferes['db']['choferes'] = ['host' => '', 'user' => '', 'pass' => ''];
check('config: maestro de conductores opcional', App\core\ConfigCheck::problemas($sinChoferes) === []);
$sinChoferes['db']['choferes']['host'] = 'h';
check('config: maestro de conductores incompleto', count(App\core\ConfigCheck::problemas($sinChoferes)) === 2);

$lim = new ReflectionMethod(App\core\Database::class, 'limpiarError');
check('bd: ORA-06550 muestra el motivo PLS', $lim->invoke(null, "ORA-06550: line 1, column 7:\nPLS-00306: wrong number or types of arguments in call to 'USP_UPDATE_GUIA_REM'\nORA-06550: line 1, column 7:") === "PLS-00306: wrong number or types of arguments in call to 'USP_UPDATE_GUIA_REM'");
$ser = [['NRO_SERIE' => '1', 'PREFIJO_DOC' => null], ['NRO_SERIE' => '3', 'PREFIJO_DOC' => 'TP']];
$asig = fn($s, $p, $t = 'T') => App\controllers\GuiaController::serieAsignada($ser, ['tipoguia' => $t, 'serieguia' => $s, 'prefijoguia' => $p]);
check('serie: acepta las asignadas, con y sin prefijo', $asig('1', '') && $asig('3', 'TP'));
check('serie: prefijo T no vale en transportista, sin prefijo sí', !$asig('3', 'TP', 'V') && $asig('1', '', 'V'));
check('serie: rechaza prefijo o serie ajenos', !$asig('1', 'TP') && !$asig('3', '') && !$asig('9', ''));
check('bd: error de negocio sin prefijo ORA', $lim->invoke(null, "ORA-20001: Guía ya enviada\nORA-06512: at line 1") === 'Guía ya enviada');
check('artículos: menos de 3 letras no consulta la BD', (new App\controllers\ArticuloController())->index(new Request('GET', '/articulos', ['search' => ' ab '], [], [])) === []);
$cat = ['tiposTransporte' => [1], 'tiposDoc' => [1], 'motivos' => [1], 'docRelacionados' => [1], 'unidades' => [1], 'puertos' => [1], 'ubigeos' => [1]];
check('catálogos: completos no avisan', App\controllers\CatalogoController::vacios($cat) === []);
check('catálogos: detecta los que no tienen datos', App\controllers\CatalogoController::vacios(['motivos' => [], 'docRelacionados' => []] + $cat) === ['Motivos de traslado', 'Documentos relacionados']);
// Firma: certificado .pfx de prueba generado al vuelo (desechable)
$cnf = tempnam(sys_get_temp_dir(), 'cnf');
file_put_contents($cnf, "[req]\ndistinguished_name=dn\n[dn]\n");
$o = ['config' => $cnf, 'private_key_bits' => 2048];
$key = openssl_pkey_new($o);
$x509 = openssl_csr_sign(openssl_csr_new(['commonName' => 'PRUEBA'], $key, $o), null, $key, 30, $o);
openssl_pkcs12_export($x509, $pfx, $key, 'clave123');
$dir = sys_get_temp_dir() . '/firmas_' . bin2hex(random_bytes(4));
mkdir($dir);
file_put_contents("$dir/DEMO.pfx", $pfx);
putenv('DEMO_FIRMA_CLAVE=clave123');
$pem = App\core\Firma::pem('demo', $dir);
check('firma: lee .pfx con su clave', str_contains($pem, 'BEGIN CERTIFICATE') && str_contains($pem, 'PRIVATE KEY'));
$signer = new Greenter\XMLSecLibs\Sunat\SignedXml();
$signer->setCertificate($pem);
$xmlFirmado = $signer->signXml('<?xml version="1.0" encoding="UTF-8"?><DespatchAdvice xmlns="urn:oasis:names:specification:ubl:schema:xsd:DespatchAdvice-2" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"><ext:UBLExtensions><ext:UBLExtension><ext:ExtensionContent/></ext:UBLExtension></ext:UBLExtensions><ID>T001-1</ID></DespatchAdvice>');
check('firma: el XML firmado con .pfx se verifica', str_contains($xmlFirmado, 'SignatureValue') && (new Greenter\XMLSecLibs\Sunat\SignedXml())->verifyXml($xmlFirmado));
putenv('DEMO_FIRMA_CLAVE=otra');
try { App\core\Firma::pem('DEMO', $dir); $msg = ''; } catch (ApiException $e) { $msg = $e->getMessage(); }
check('firma: clave incorrecta da mensaje claro', str_contains($msg, 'clave incorrecta'));
unlink("$dir/DEMO.pfx"); rmdir($dir); unlink($cnf);
echo $fallos ? "\n$fallos prueba(s) fallaron\n" : "\nTodas las pruebas pasaron\n";
exit($fallos ? 1 : 0);
