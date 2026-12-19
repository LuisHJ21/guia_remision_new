# Guías de Remisión Electrónicas (GRE)

Versión separada en dos proyectos:

- `api/` — backend PHP 8.2 (oci8, curl, zip). API JSON con JWT. Estructura según `ESTRUCTURA_BACKEND.md`.
- `web/` — frontend React 19 + Vite + TypeScript + Tailwind v4 + lucide-react + axios.

## Desarrollo

```powershell
cd api; composer install; php -S localhost:8000 index.php
```

```powershell
cd web; npm install; npm run dev
```

El frontend (http://localhost:5173) llama a `/api`, que Vite reenvía a `localhost:8000`.

Pruebas del backend (sin dependencias):

```powershell
php api/tests/run.php
```

## Variables de entorno (api)

| Variable | Uso |
|---|---|
| `JWT_SECRET` | Clave de firma de tokens. **Obligatoria en producción.** |
| `CORS_ORIGINS` | Orígenes permitidos, separados por coma (por defecto `http://localhost:5173`). |
| `APP_DEBUG` | `1` muestra el detalle de errores internos. |
| `<CODIGO>_CLIENT_ID`, `<CODIGO>_CLIENT_SECRET`, `<CODIGO>_USUARIO_SOL`, `<CODIGO>_CLAVE_SOL` | Credenciales del OSE de cada empresa (solo producción; en desarrollo se usan siempre las de prueba de Nubefact). |

Las conexiones Oracle de cada empresa están en `api/config/empresas.php`; la del maestro de conductores en `api/config/db.php`.

### Maestro de conductores

La lista de conductores sale de una BD propia del grupo. Para una empresa fuera del grupo:

- En `guia_remision/config.js` (o `web/public/config.js` antes del build) poner `listaConductores: false`: el buscador desaparece y el conductor se digita a mano. Se aplica al recargar, sin recompilar.
- Dejar vacías `CHOFERES_DB_HOST`, `CHOFERES_DB_USER` y `CHOFERES_DB_PASS`: la API arranca sin esa BD.

## Producción (IIS)

Se publica como **aplicación** de IIS con alias `guia_remision` (ruta base `/guia_remision`). El build ya apunta a `/guia_remision/` y llama a la API en `/guia_remision/api`. Si el alias cambia, cambiar `base` en `web/vite.config.ts`.

```
guia_remision/            <- contenido de web/dist (index.html, assets/, web.config...)
guia_remision/api/        <- contenido de api/ (con vendor/ y su web.config)
```

1. `cd web; npm run build` y copiar el contenido de `web/dist` a `guia_remision/`.
2. Copiar `api/` a `guia_remision/api/`. Su `web.config` envía todo a `index.php`, bloquea las carpetas internas y quita WebDAV (que bloquea PUT).
3. En el mapeo de PHP de IIS, los verbos permitidos deben incluir `PUT` (o "Todos los verbos").
4. Dar permiso de escritura a `api/logs` y `api/storage/xml`.
5. Copiar los certificados de cada empresa a `api/storage/firmas/`.
6. Definir `APP_ENV=production`, `JWT_SECRET` y `JWT_TTL` en las variables de FastCGI de IIS.

Requiere el módulo URL Rewrite de IIS. Al estar en el mismo sitio no hace falta `CORS_ORIGINS`.
## Flujo SUNAT

Guardar guía → Generar XML (SP en Oracle) → firmar y enviar ZIP al OSE (ticket) → consultar ticket (CDR + QR).
