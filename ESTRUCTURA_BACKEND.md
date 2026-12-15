## Árbol del backend

```text
API/
├── index.php
├── web.config
├── composer.json
├── composer.lock
├── README.md
├── app/
│   ├── controllers/
│   ├── core/
│   ├── middleware/
│   ├── models/
│   └── routes/
├── config/
├── logs/
├── tests/
└── vendor/
```

| Componente                             | Responsabilidad                                                                                            |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `index.php`                            | Carga la configuración, construye la solicitud y el enrutador, registra las rutas y ejecuta el middleware. |
| `app/routes/web.php`                   | Registra las rutas HTTP y sus métodos de controlador.                                                      |
| `app/controllers/`                     |
| `app/models/`                          |
| `app/core/`                            | Implementa `Request`, `Router`, `Database`, `JwtService`, `Cifrado` y `ApiException`.                      |
| `app/middleware/HttpLogMiddleware.php` | Registra las solicitudes HTTP.                                                                             |
| `config/`                              | Contiene `config.php` y `db.php`.                                                                          |
| `logs/`                                | Directorio de registros.                                                                                   |
| `tests/`                               | Contiene pruebas y archivos de apoyo para HTTP, JWT, respuestas heredadas, migración y Oracle.             |
| `vendor/`                              | Contiene las dependencias instaladas mediante Composer.                                                    |
