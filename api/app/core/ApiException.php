<?php

namespace App\core;

/**
 * Error controlado de la API. $errors permite devolver errores por campo
 * (ej. ['nplaca' => 'Placa inválida']) para que el frontend los marque.
 */
class ApiException extends \Exception
{
    public function __construct(
        string $message,
        private int $status = 400,
        private array $errors = []
    ) {
        parent::__construct($message);
    }

    public function getStatus(): int
    {
        return $this->status;
    }

    public function getErrors(): array
    {
        return $this->errors;
    }
}
