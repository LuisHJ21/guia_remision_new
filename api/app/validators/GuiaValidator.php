<?php

namespace App\validators;

/**
 * Reglas de validación de la Guía de Remisión Electrónica (GRE) según la
 * guía de elaboración SUNAT (Remitente 09 / Transportista 31).
 * Devuelve TODOS los errores a la vez: ['campo' => 'mensaje'].
 *
 * Correcciones respecto a la versión anterior:
 *  - Motivo 13 "Otros": la condición de descripción obligatoria tenía un error de precedencia.
 *  - Transportista (RUC) solo es obligatorio en transporte PÚBLICO; vehículo y conductor solo en PRIVADO
 *    (antes se exigían el transportista y la placa siempre).
 *  - DAM/DS: el patrón solo aceptaba régimen 10 (importación); ahora acepta 10/18 (importación) y 40/48 (exportación).
 *  - Importación/Exportación exigen documento relacionado DAM (50) o DS (52).
 *  - Se validan formatos: RUC (dígito verificador), DNI, placa, licencia, ubigeo, contenedor (ISO 6346).
 *  - Fecha de inicio de traslado no puede ser anterior a la fecha de emisión; la emisión no puede ser futura.
 *  - Punto de partida y llegada no pueden ser iguales.
 *  - Traslado entre establecimientos (04): el destinatario debe ser la propia empresa.
 */
final class GuiaValidator
{
    public const MOTIVOS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '13', '14', '17', '18'];

    private array $errors = [];

    public function __construct(private string $rucEmpresa, private ?\DateTimeImmutable $ahora = null)
    {
        $this->ahora ??= new \DateTimeImmutable();
    }

    public function validate(array $d): array
    {
        $this->errors = [];
        $tipo = $d['tipoguia'] ?? '';

        if (!in_array($tipo, ['T', 'V'], true)) {
            return ['tipoguia' => 'Tipo de guía inválido'];
        }

        $this->datosGuia($d, $tipo);
        $this->participantes($d, $tipo);
        $this->documentoRelacionado($d, $tipo);
        $this->traslado($d, $tipo);
        $this->transporte($d, $tipo);
        $this->puntos($d);
        $this->articulos($d);

        return $this->errors;
    }

    private function datosGuia(array $d, string $tipo): void
    {
        if (empty($d['numguia']) && empty($d['serieguia'])) {
            $this->error('serieguia', 'Seleccione la serie de la guía');
        }

        $emision = $this->fecha($d['fecregistro'] ?? '', 'Y-m-d\TH:i');
        if (!$emision) {
            $this->error('fecregistro', 'Ingrese una fecha de emisión válida');
        } elseif ($emision > $this->ahora->modify('+5 minutes')) {
            $this->error('fecregistro', 'La fecha de emisión no puede ser futura');
        }

        if ($tipo === 'T') {
            $motivo = $d['codmotivo'] ?? '';
            if (!in_array($motivo, self::MOTIVOS, true)) {
                $this->error('codmotivo', 'Seleccione el motivo de traslado');
            }
            if ($motivo === '13' && $this->vacio($d['descmotivo'] ?? '')) {
                $this->error('descmotivo', 'Describa el motivo de traslado (motivo "Otros")');
            }
            if (!in_array($d['codtrans'] ?? '', ['01', '02'], true)) {
                $this->error('codtrans', 'Seleccione la modalidad de transporte');
            }
        }
    }

    private function participantes(array $d, string $tipo): void
    {
        $motivo = $d['codmotivo'] ?? '';

        if ($tipo === 'V') {
            if ($this->vacio($d['tipodocrem'] ?? '') || $this->vacio($d['nrorem'] ?? '')) {
                $this->error('nrorem', 'Seleccione el remitente');
            } else {
                $this->documentoIdentidad('nrorem', $d['tipodocrem'], $d['nrorem']);
            }
        }

        if ($this->vacio($d['tipodocdesti'] ?? '') || $this->vacio($d['nrodesti'] ?? '')) {
            $this->error('nrodesti', $motivo === '02' || $motivo === '07' ? 'Seleccione el proveedor' : 'Seleccione el destinatario');
            return;
        }
        if ($this->vacio($d['nomdesti'] ?? '')) {
            $this->error('nomdesti', 'Ingrese el nombre o razón social del destinatario');
        }

        // Exportación: el destinatario puede ser extranjero (sin RUC)
        if ($motivo !== '09') {
            $this->documentoIdentidad('nrodesti', $d['tipodocdesti'], $d['nrodesti']);
        }

        if ($tipo === 'T' && $motivo === '04' && $d['nrodesti'] !== $this->rucEmpresa) {
            $this->error('nrodesti', 'En traslado entre establecimientos de la misma empresa el destinatario debe ser la propia empresa (RUC ' . $this->rucEmpresa . ')');
        }
        if ($tipo === 'T' && in_array($motivo, ['01', '03', '05', '06', '14', '17'], true) && $d['nrodesti'] === $this->rucEmpresa) {
            $this->error('nrodesti', 'Para este motivo el destinatario debe ser distinto al remitente');
        }
    }

    private function documentoRelacionado(array $d, string $tipo): void
    {
        $motivo = $d['codmotivo'] ?? '';
        $tieneDoc = !empty($d['docrel']);

        if ($tipo === 'T' && in_array($motivo, ['08', '09'], true)) {
            if (!$tieneDoc || !in_array($d['tdocrel'] ?? '', ['50', '52'], true)) {
                $this->error('tdocrel', 'Importación/Exportación requiere documento relacionado DAM (50) o DS (52)');
            }
        }

        if (!$tieneDoc) {
            return;
        }
        if ($this->vacio($d['tdocrel'] ?? '')) {
            $this->error('tdocrel', 'Seleccione el tipo de documento relacionado');
        }
        if ($this->vacio($d['ndocrel'] ?? '')) {
            $this->error('ndocrel', 'Ingrese el número del documento relacionado');
        } elseif (in_array($d['tdocrel'] ?? '', ['01', '03', '04', '09', '31'], true)
            && !preg_match('/^[A-Z0-9]{4}-\d{1,8}$/', $d['ndocrel'])) {
            $this->error('ndocrel', 'Formato serie-número (ej. F001-123)');
        }
        // DAM (50) y DS (52) los emite Aduanas: el RUC del emisor es opcional
        $rucOpcional = in_array($d['tdocrel'] ?? '', ['50', '52'], true);
        $rucrel = $d['rucrel'] ?? '';
        if (!($rucOpcional && $rucrel === '') && !self::rucValido($rucrel)) {
            $this->error('rucrel', $rucrel === '' ? 'Ingrese el RUC del emisor' : 'RUC del emisor inválido');
        }
    }

    private function traslado(array $d, string $tipo): void
    {
        $emision = $this->fecha($d['fecregistro'] ?? '', 'Y-m-d\TH:i');
        $traslado = $this->fecha($d['fechtraslado'] ?? '', 'Y-m-d');

        if (!$traslado) {
            $this->error('fechtraslado', 'Ingrese la fecha de inicio de traslado');
        } elseif ($emision && $traslado->format('Y-m-d') < $emision->format('Y-m-d')) {
            $this->error('fechtraslado', 'La fecha de traslado no puede ser anterior a la fecha de emisión');
        }

        // Fecha de entrega de bienes al transportista: transporte público y motivo distinto de venta
        if ($tipo === 'T' && ($d['codtrans'] ?? '') === '01' && ($d['codmotivo'] ?? '') !== '01') {
            $entrega = $this->fecha($d['fechentrega'] ?? '', 'Y-m-d');
            if (!$entrega) {
                $this->error('fechentrega', 'Ingrese la fecha de entrega de bienes al transportista');
            } elseif ($emision && $entrega->format('Y-m-d') < $emision->format('Y-m-d')) {
                $this->error('fechentrega', 'La fecha de entrega no puede ser anterior a la fecha de emisión');
            }
        }

        if (!is_numeric($d['pesobrutot'] ?? null) || (float)$d['pesobrutot'] <= 0) {
            $this->error('pesobrutot', 'El peso bruto total debe ser mayor a 0');
        } elseif (!preg_match('/^\d{1,12}(\.\d{1,10})?$/', (string)$d['pesobrutot'])) {
            $this->error('pesobrutot', 'Peso bruto: máximo 12 enteros y 10 decimales');
        }
        if (!in_array($d['pesobrutom'] ?? '', ['KGM', 'TNE'], true)) {
            $this->error('pesobrutom', 'Seleccione la unidad del peso bruto');
        }

        if (!$this->vacio($d['codpuerto'] ?? '') && $this->vacio($d['ncontenedor'] ?? '')) {
            $this->error('ncontenedor', 'Ingrese el número de contenedor');
        }
        if (!$this->vacio($d['ncontenedor'] ?? '') && !preg_match('/^[A-Z]{4}\d{7}$/', $d['ncontenedor'])) {
            $this->error('ncontenedor', 'Contenedor inválido: 4 letras y 7 dígitos (ej. MSCU1234567)');
        }
    }

    private function transporte(array $d, string $tipo): void
    {
        $publico = $tipo === 'T' && ($d['codtrans'] ?? '') === '01';

        if ($publico) {
            if ($this->vacio($d['ructrans'] ?? '')) {
                $this->error('ructrans', 'Seleccione la empresa de transporte');
            } elseif (!self::rucValido($d['ructrans']) || ($d['tipodoctrans'] ?? '6') !== '6') {
                $this->error('ructrans', 'El transportista debe tener RUC válido');
            } elseif ($d['ructrans'] === $this->rucEmpresa) {
                $this->error('ructrans', 'En transporte público el transportista debe ser distinto al remitente');
            }
        }

        // Placa: obligatoria en privado y en guía transportista; opcional en público (si se indica, se valida)
        $placaObligatoria = !$publico;
        foreach (['nplaca' => $placaObligatoria, 'nplaca2' => false] as $campo => $obligatorio) {
            $placa = $d[$campo] ?? '';
            if ($this->vacio($placa)) {
                if ($obligatorio) {
                    $this->error($campo, 'Ingrese la placa del vehículo');
                }
            } elseif (!preg_match('/^[A-Z0-9]{6,8}$/', $placa)) {
                $this->error($campo, 'Placa inválida: 6 a 8 letras/números, sin guiones');
            }
        }
        foreach (['mtc', 'mtc2'] as $campo) {
            if (!$this->vacio($d[$campo] ?? '') && !preg_match('/^[A-Z0-9]{1,20}$/', $d[$campo])) {
                $this->error($campo, 'Registro MTC: hasta 20 letras/números');
            }
        }

        // Conductor: obligatorio en transporte privado y en guía transportista (en público es opcional y no se valida)
        if (!$publico) {
            if ($this->vacio($d['tipodocchofer'] ?? '')) {
                $this->error('tipodocchofer', 'Seleccione el tipo de documento del conductor');
            }
            if ($this->vacio($d['docchofer'] ?? '')) {
                $this->error('docchofer', 'Ingrese el documento del conductor');
            } elseif (!$this->vacio($d['tipodocchofer'] ?? '')) {
                $this->documentoIdentidad('docchofer', $d['tipodocchofer'], $d['docchofer']);
            }
            if (!preg_match('/^[A-Z0-9]{9,10}$/', $d['brevete'] ?? '')) {
                $this->error('brevete', 'Licencia de conducir: 9 a 10 letras/números');
            }
            if ($this->vacio($d['nomchofer'] ?? '')) {
                $this->error('nomchofer', 'Ingrese los nombres del conductor');
            }
            if ($this->vacio($d['apechofer'] ?? '')) {
                $this->error('apechofer', 'Ingrese los apellidos del conductor');
            }
        }
    }

    private function puntos(array $d): void
    {
        foreach (['codubigeop' => 'partida', 'codubigeof' => 'llegada'] as $campo => $nombre) {
            if (!preg_match('/^\d{6}$/', $d[$campo] ?? '')) {
                $this->error($campo, "Seleccione el ubigeo de $nombre");
            }
        }
        foreach (['dirpartida' => 'partida', 'dirllegada' => 'llegada'] as $campo => $nombre) {
            $len = mb_strlen(trim($d[$campo] ?? ''));
            if ($len < 3 || $len > 500) {
                $this->error($campo, "Ingrese la dirección de $nombre (3 a 500 caracteres)");
            }
        }
        if (!isset($this->errors['dirllegada'], $this->errors['codubigeof'])
            && ($d['codubigeop'] ?? '') === ($d['codubigeof'] ?? '')
            && trim($d['dirpartida'] ?? '') !== ''
            && trim($d['dirpartida'] ?? '') === trim($d['dirllegada'] ?? '')) {
            $this->error('dirllegada', 'El punto de llegada no puede ser igual al punto de partida');
        }
    }

    private function articulos(array $d): void
    {
        $articulos = $d['articulos'] ?? [];
        if (!is_array($articulos) || count($articulos) === 0) {
            $this->error('articulos', 'Agregue al menos un bien a trasladar');
            return;
        }

        $requiereDam = ($d['tipoguia'] ?? '') === 'T' && in_array($d['codmotivo'] ?? '', ['08', '09'], true);

        foreach (array_values($articulos) as $i => $a) {
            $p = "articulos.$i.";
            if ($this->vacio($a['codigo'] ?? '')) {
                $this->error($p . 'codigo', 'Ingrese el código');
            } elseif (mb_strlen($a['codigo']) > 12) { // guia_remision_item_detalle.cod_art es CHAR(12)
                $this->error($p . 'codigo', 'El código admite hasta 12 caracteres');
            }
            if ($this->vacio($a['descripcion'] ?? '') || mb_strlen($a['descripcion']) > 500) {
                $this->error($p . 'descripcion', 'Ingrese la descripción');
            }
            if (!is_numeric($a['cantidad'] ?? null) || (float)$a['cantidad'] <= 0) {
                $this->error($p . 'cantidad', 'Cantidad mayor a 0');
            }
            if ($this->vacio($a['unidad'] ?? '') || ($a['unidad'] ?? '') === 'NA') {
                $this->error($p . 'unidad', 'Seleccione la unidad');
            }
            if (!is_numeric($a['bultositem'] ?? null) || (float)$a['bultositem'] <= 0) {
                $this->error($p . 'bultositem', 'Bultos mayor a 0');
            }

            $dam = trim($a['dam'] ?? '');
            if ($requiereDam && $dam === '') {
                $this->error($p . 'dam', 'Ingrese DAM o DS');
            } elseif ($dam !== '' && !preg_match('#^\d{1,4}/\d{3}-\d{4}-(10|18|40|48)-\d{6}$#', $dam)) {
                $this->error($p . 'dam', 'Formato: serie/aduana-año-régimen-número (ej. 1/123-2024-10-123456)');
            }
        }
    }

    // ---------------------------------------------------------------- helpers

    private function documentoIdentidad(string $campo, string $tipoDoc, string $numero): void
    {
        $ok = match ($tipoDoc) {
            '6' => self::rucValido($numero),
            '1' => (bool)preg_match('/^\d{8}$/', $numero),
            '4', '7' => (bool)preg_match('/^[A-Z0-9]{1,12}$/', $numero),
            default => (bool)preg_match('/^[A-Z0-9\-]{1,15}$/', $numero),
        };
        if (!$ok) {
            $this->error($campo, match ($tipoDoc) {
                '6' => 'RUC inválido',
                '1' => 'El DNI debe tener 8 dígitos',
                default => 'Número de documento inválido',
            });
        }
    }

    /** RUC: 11 dígitos, prefijo 10/15/16/17/20 y dígito verificador (módulo 11). */
    public static function rucValido(string $ruc): bool
    {
        if (!preg_match('/^(10|15|16|17|20)\d{9}$/', $ruc)) {
            return false;
        }
        $pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
        $suma = 0;
        for ($i = 0; $i < 10; $i++) {
            $suma += (int)$ruc[$i] * $pesos[$i];
        }
        $dv = 11 - ($suma % 11);
        $dv = $dv === 10 ? 0 : ($dv === 11 ? 1 : $dv);
        return $dv === (int)$ruc[10];
    }

    private function fecha(string $valor, string $formato): ?\DateTimeImmutable
    {
        $f = \DateTimeImmutable::createFromFormat('!' . $formato, $valor);
        return $f && $f->format($formato) === $valor ? $f : null;
    }

    private function vacio(mixed $v): bool
    {
        return trim((string)$v) === '';
    }

    private function error(string $campo, string $mensaje): void
    {
        $this->errors[$campo] ??= $mensaje;
    }
}
