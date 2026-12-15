<?php

namespace App\core;

/**
 * Envoltura mínima de oci8. Todas las consultas usan variables bind
 * (la versión anterior concatenaba valores en el SQL).
 */
final class Database
{
    /** @var resource */
    private $conn;

    private function __construct(string $user, string $pass, string $host)
    {
        $conn = @oci_connect($user, $pass, $host, Config::get('db.charset', 'UTF8'));
        if (!$conn) {
            $error = oci_error();
            throw new ApiException('Error conectando a la base de datos' . (Config::get('debug') ? ': ' . ($error['message'] ?? '') : ''), 500);
        }
        $this->conn = $conn;
    }

    public static function forEmpresa(string $empresa): self
    {
        $e = Config::empresa($empresa);
        return new self($e['userDB'], $e['passDB'], $e['hostBD']);
    }

    public static function oyg(): self
    {
        $c = Config::get('db.oyg');
        return new self($c['user'], $c['pass'], $c['host']);
    }

    /** Filas como arrays asociativos (claves en MAYÚSCULAS, strings recortados). */
    public function fetchAll(string $sql, array $binds = []): array
    {
        $stmt = $this->execute($sql, $binds, OCI_DEFAULT);
        $rows = [];
        while ($row = oci_fetch_array($stmt, OCI_ASSOC + OCI_RETURN_NULLS)) {
            $rows[] = array_map(fn($v) => is_string($v) ? trim($v) : $v, $row);
        }
        oci_free_statement($stmt);
        return $rows;
    }

    public function fetchOne(string $sql, array $binds = []): ?array
    {
        return $this->fetchAll($sql, $binds)[0] ?? null;
    }

    /**
     * Ejecuta un bloque PL/SQL sin commit. $outs: nombre => longitud de los parámetros OUT.
     * Devuelve los valores OUT.
     */
    public function call(string $plsql, array $binds, array $outs = []): array
    {
        $stmt = oci_parse($this->conn, $plsql);
        foreach ($binds as $name => $value) {
            $binds[$name] = $value === null ? '' : (string)$value;
            oci_bind_by_name($stmt, ':' . $name, $binds[$name]);
        }
        $result = [];
        foreach ($outs as $name => $length) {
            $result[$name] = '';
            oci_bind_by_name($stmt, ':' . $name, $result[$name], $length);
        }
        if (!@oci_execute($stmt, OCI_NO_AUTO_COMMIT)) {
            $error = oci_error($stmt)['message'] ?? 'Error desconocido';
            oci_free_statement($stmt);
            throw new ApiException(self::limpiarError($error), 500);
        }
        oci_free_statement($stmt);
        return array_map(fn($v) => is_string($v) ? trim($v) : $v, $result);
    }

    public function commit(): void
    {
        oci_commit($this->conn);
    }

    public function rollback(): void
    {
        oci_rollback($this->conn);
    }

    /** Ejecuta $fn dentro de una transacción: commit si termina, rollback si lanza excepción. */
    public function transaction(callable $fn): mixed
    {
        try {
            $result = $fn($this);
            $this->commit();
            return $result;
        } catch (\Throwable $e) {
            $this->rollback();
            throw $e;
        }
    }

    private function execute(string $sql, array $binds, int $mode)
    {
        $stmt = oci_parse($this->conn, $sql);
        foreach ($binds as $name => $value) {
            $binds[$name] = (string)$value;
            oci_bind_by_name($stmt, ':' . $name, $binds[$name]);
        }
        if (!@oci_execute($stmt, $mode)) {
            $error = oci_error($stmt)['message'] ?? 'Error desconocido';
            throw new ApiException(self::limpiarError($error), 500);
        }
        return $stmt;
    }

    /** "ORA-20001: Mensaje\nORA-06512: at ..." -> "Mensaje" (errores de negocio de los SP). */
    private static function limpiarError(string $error): string
    {
        // ORA-06550 (error de compilación PL/SQL) trae el motivo real en la línea PLS-xxxxx
        if (str_starts_with($error, 'ORA-06550') && preg_match('/PLS-\d+:[^\n]*/', $error, $m)) {
            return trim($m[0]);
        }
        $first = trim(strtok($error, "\n"));
        return preg_replace('/^ORA-\d+:\s*/', '', $first) ?: $first;
    }

    public function __destruct()
    {
        if ($this->conn) {
            oci_close($this->conn);
        }
    }
}
