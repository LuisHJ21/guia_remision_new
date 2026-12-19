<?php

namespace App\models;

use App\core\ApiException;
use App\core\Config;
use App\core\Database;
use App\core\Firma;
use Greenter\XMLSecLibs\Sunat\SignedXml;

/** Generación, firma y envío de la GRE al OSE (migrado de greModel.php). */
final class GreModel
{
    /** Ruta del .zip de la guía. La calcula el servidor (antes llegaba desde el navegador). */
    public static function rutaZip(string $empresa, string $numguia, string $tipo): string
    {
        $dir = Config::get('paths.xml') . '/' . strtoupper($empresa) . '/' . $tipo;
        if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
            throw new ApiException('No se pudo crear la carpeta de XML', 500);
        }
        $ruc = Config::empresa($empresa)['ruc'];
        $codigo = $tipo === 'T' ? '09' : '31';

        return "$dir/$ruc-$codigo-$tipo" . self::numeroOchoDigitos($numguia) . '.zip';
    }

    /** "001-123" -> "001-00000123" (formato de nombre de archivo SUNAT). */
    public static function numeroOchoDigitos(string $numguia): string
    {
        $partes = explode('-', trim($numguia), 2);
        if (count($partes) !== 2) {
            return trim($numguia);
        }
        return $partes[0] . '-' . str_pad($partes[1], 8, '0', STR_PAD_LEFT);
    }

    /** Nombre que SUNAT exige según el contenido del XML: RUC-tipo-serie-correlativo. */
    public static function nombreSegunXml(\SimpleXMLElement $doc): string
    {
        $doc->registerXPathNamespace('cbc', 'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2');
        $doc->registerXPathNamespace('cac', 'urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2');
        $valor = fn(string $ruta) => (string)($doc->xpath($ruta)[0] ?? '');

        return $valor('/*/cac:DespatchSupplierParty/cac:Party/cac:PartyIdentification/cbc:ID')
            . '-' . $valor('/*/cbc:DespatchAdviceTypeCode')
            . '-' . $valor('/*/cbc:ID');
    }

    /** Ejecuta el SP que arma el XML, lo firma y comprime. Devuelve la ruta del zip. */
    public static function generarXml(string $empresa, string $numguia, string $tipo): string
    {
        $procedimiento = $tipo === 'T' ? 'xml_guia_rem_remitente' : 'xml_guia_rem_transportista';
        $db = Database::forEmpresa($empresa);

        $xml = $db->transaction(function (Database $db) use ($procedimiento, $numguia) {
            $db->call("begin $procedimiento(:tipodoc, :nroguia); end;", ['tipodoc' => 'PA', 'nroguia' => $numguia]);
            $filas = $db->fetchAll('select * from tt_exp_xml_file t');
            // Segunda columna = fragmento del XML (igual que la versión anterior)
            return implode('', array_map(fn($f) => (string)(array_values($f)[1] ?? ''), $filas));
        });

        if (trim($xml) === '') {
            throw new ApiException('El procedimiento no devolvió el XML de la guía', 500);
        }

        $zip = self::rutaZip($empresa, $numguia, $tipo);
        $rutaXml = substr($zip, 0, -4) . '.xml';

        $doc = @simplexml_load_string($xml);
        if ($doc === false) {
            throw new ApiException('El XML generado por la base de datos no es válido', 500);
        }
        // SUNAT rechaza el envío si el nombre del archivo no coincide con el contenido
        $nombre = basename($zip, '.zip');
        $nombreXml = self::nombreSegunXml($doc);
        if ($nombreXml !== $nombre) {
            throw new ApiException("El XML generado corresponde a $nombreXml, pero la guía es $nombre", 500);
        }
        $doc->asXML($rutaXml);

        // Firma
        $cert = Firma::pem($empresa);
        try {
            $signer = new SignedXml();
            $signer->setCertificate($cert);
            file_put_contents($rutaXml, $signer->signFromFile($rutaXml));
        } catch (\Throwable $e) {
            throw new ApiException('Error al firmar el XML: ' . $e->getMessage(), 500);
        }

        // Comprimir
        $archivo = new \ZipArchive();
        if ($archivo->open($zip, \ZipArchive::CREATE | \ZipArchive::OVERWRITE) !== true) {
            throw new ApiException('Error al comprimir el XML', 500);
        }
        $archivo->addFile($rutaXml, basename($rutaXml));
        $archivo->close();

        return $zip;
    }

    /** POST del zip al OSE. Devuelve [status, json]. */
    public static function enviar(string $empresa, string $rutaZip): array
    {
        if (!is_file($rutaZip)) {
            throw new ApiException('Primero genere el XML de la guía', 409);
        }
        $nombre = basename($rutaZip);
        $payload = json_encode(['archivo' => [
            'nomArchivo' => $nombre,
            'arcGreZip' => base64_encode(file_get_contents($rutaZip)),
            'hashZip' => hash_file('sha256', $rutaZip),
        ]]);

        $url = Config::get('gre.api_url') . '/' . substr($nombre, 0, -4);
        return self::http('POST', $url, $payload, self::token($empresa));
    }

    /** Consulta el estado de un ticket. Devuelve [status, json]. */
    public static function consultarTicket(string $empresa, string $ticket): array
    {
        $url = Config::get('gre.api_url') . '/envios/' . rawurlencode($ticket);
        return self::http('GET', $url, null, self::token($empresa));
    }

    /** Guarda el CDR (R-<archivo>.zip) y devuelve la URL del QR (cbc:DocumentDescription). */
    public static function guardarCdr(string $rutaZip, string $cdrBase64): string
    {
        $rutaCdr = dirname($rutaZip) . '/R-' . basename($rutaZip);
        file_put_contents($rutaCdr, base64_decode($cdrBase64));

        $zip = new \ZipArchive();
        if ($zip->open($rutaCdr) !== true) {
            return '';
        }
        $xml = $zip->getFromIndex(0) ?: '';
        $zip->close();

        try {
            $doc = new \SimpleXMLElement($xml);
            $doc->registerXPathNamespace('cbc', 'urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2');
            return (string)($doc->xpath('//cbc:DocumentDescription')[0] ?? '');
        } catch (\Throwable) {
            return '';
        }
    }

    private static function token(string $empresa): string
    {
        $c = Config::get('gre');
        $e = Config::empresa($empresa);
        // Producción: credenciales de cada empresa. Desarrollo: siempre las de prueba de Nubefact.
        $cred = Config::get('env') === 'production'
            ? ['client_id' => $e['client_id'], 'client_secret' => $e['client_secret'], 'usuario' => $e['usuariosol'], 'clave' => $e['clavesol']]
            : $c['prueba'];
        [$status, $json] = self::http('POST', str_replace('{client_id}', $cred['client_id'], $c['token_url']), http_build_query([
            'grant_type' => 'password',
            'scope' => $c['scope'],
            'client_id' => $cred['client_id'],
            'client_secret' => $cred['client_secret'],
            'username' => $e['ruc'] . $cred['usuario'],
            'password' => $cred['clave'],
        ]), null, 'application/x-www-form-urlencoded');

        if (empty($json['access_token'])) {
            throw new ApiException('No se pudo obtener el token del OSE (HTTP ' . $status . ')', 502);
        }
        return $json['access_token'];
    }

    private static function http(string $method, string $url, ?string $body, ?string $token, string $type = 'application/json'): array
    {
        $headers = ["Content-Type: $type"];
        if ($token) {
            $headers[] = "Authorization: Bearer $token";
        }
        $curl = curl_init($url);
        curl_setopt_array($curl, [
            CURLOPT_CUSTOMREQUEST => $method,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_TIMEOUT => 60,
            // shortcut: la versión anterior desactivaba la verificación SSL; activarla cuando el servidor tenga el bundle de CA
            CURLOPT_SSL_VERIFYHOST => 0,
            CURLOPT_SSL_VERIFYPEER => false,
        ]);
        if ($body !== null) {
            curl_setopt($curl, CURLOPT_POSTFIELDS, $body);
        }
        $raw = curl_exec($curl);
        if ($raw === false) {
            $error = curl_error($curl);
            curl_close($curl);
            throw new ApiException('Error de comunicación con el OSE: ' . $error, 502);
        }
        $status = curl_getinfo($curl, CURLINFO_HTTP_CODE);
        curl_close($curl);

        return [$status, json_decode($raw, true) ?: []];
    }
}
