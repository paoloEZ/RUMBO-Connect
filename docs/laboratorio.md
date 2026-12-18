# Laboratorio local de E2

## Stack provisional

Node.js 24.11.0, npm 11.7.0 para el flujo local comprobado y SQLite mediante `node:sqlite`. El servidor HTTP y el ejecutor de pruebas vienen con Node. Un archivo SQLite permite confirmar la recepción y su proyección en una sola transacción, con restricciones de unicidad y sin instalar una base de datos aparte. `package-lock.json` fija Ajv, ajv-formats, Swagger Parser y sus dependencias transitivas. Node 24.11.0 emite un aviso experimental para SQLite.

El código del laboratorio vive en `laboratorio/`, los contratos y fixtures en `contratos/` y el estado local en `datos/`, excluido de Git. Esta elección cubre C-003a y C-003c. Las decisiones de medios y alojamiento corresponden a DEC-09.

## Windows con PowerShell

Desde la raíz del checkout, con Node.js 24.11.0 y npm 11.7.0 disponibles en PATH, ejecuta los comandos en orden y verifica que cada uno termine con código cero. Se usa `npm.cmd` para evitar que PowerShell seleccione el script `npm.ps1`.

```powershell
node --version
npm.cmd --version
npm.cmd ci
npm.cmd run validar:contratos
npm.cmd test
```

El validador trabaja con archivos locales. Comprueba ambos OpenAPI 3.1 con resolución de referencias, compila todas las definiciones JSON Schema 2020-12 con validación de formatos y compara cada fixture con su veredicto esperado. El fixture 09 debe resultar inválido. Cualquier discrepancia devuelve un código distinto de cero.

Para arrancar el receptor con reloj fijo en UTC, ejecuta en una terminal de PowerShell:

```powershell
$env:CRM_RELOJ_UTC = '2027-01-01T10:03:00Z'
npm.cmd start
```

Por defecto escucha en `127.0.0.1:8200` y guarda el estado en `datos/crm-simulado.sqlite`. `CRM_DB` permite elegir otro archivo para repetir una prueba desde cero. Sin `CRM_RELOJ_UTC`, el acuse usa el reloj del sistema. Las pruebas inyectan y avanzan el reloj en memoria.

En otra terminal, desde la raíz, envía la llamada terminada dos veces:

```powershell
$uri = 'http://127.0.0.1:8200/v1/integraciones/connect/eventos'
$cabeceras = @{
  Authorization = 'Bearer lab-connect-org-a'
  'Idempotency-Key' = 'entrega-evt-llamada-00003'
  'X-Correlation-ID' = 'ensayo-local'
}
$evento = Get-Content -Raw -LiteralPath 'contratos/ejemplos/05-fin.json'
1..2 | ForEach-Object {
  $respuesta = Invoke-WebRequest -UseBasicParsing -Uri $uri -Method Post -Headers $cabeceras -ContentType 'application/json' -Body $evento
  [pscustomobject]@{ Estado = $respuesta.StatusCode; Acuse = $respuesta.Content }
}
```

Con una base nueva, espera 202 y después 200 con el mismo `recibido_en`. Con la misma base tras reiniciar, el primer envío también devuelve 200. Para inspeccionar el historial local con la ruta por defecto:

```powershell
node --input-type=module -e "import { DatabaseSync } from 'node:sqlite'; const db = new DatabaseSync('datos/crm-simulado.sqlite', {readOnly: true}); console.table(db.prepare('SELECT organizacion, llamada_id, secuencias_pendientes FROM historial').all()); db.close();"
```

## Docker Desktop

Usa contenedores Linux. La imagen fija el digest de Node.js 24.11.0 sobre Debian Bookworm e incluye npm 11.6.1. Desde PowerShell, construye la imagen, ejecuta las comprobaciones y crea un volumen nuevo para el escenario manual:

```powershell
docker build -t rumbo-crm-e2:local .
docker run --rm rumbo-crm-e2:local npm run validar:contratos
docker run --rm rumbo-crm-e2:local npm test
docker volume create rumbo-crm-e2-datos
docker run --rm --name rumbo-crm-e2 -p 127.0.0.1:8200:8200 --mount type=volume,source=rumbo-crm-e2-datos,target=/app/datos -e CRM_RELOJ_UTC=2027-01-01T10:03:00Z rumbo-crm-e2:local
```

Repite el envío de PowerShell contra el mismo puerto. El volumen conserva el estado cuando el contenedor termina. Si ya usaste ese volumen, el evento anterior seguirá registrado.

## Comportamiento del receptor

- `org-a` posee `linea-a` y cuenta con `agente-a`. `org-b` cuenta con `agente-b` y queda fuera de la línea de prueba. Las identidades fijas `lab-connect-org-a` y `lab-connect-org-b` representan servicios del laboratorio con ámbito de entrega al receptor. Los operadores no son credenciales de servicio. Publica el puerto solo en loopback.
- El receptor valida identidad, organización, línea y operador cuando el evento lo identifica. Después de validar el cuerpo y sus invariantes, persiste el evento y su proyección en una transacción. Repite el acuse original con estado de duplicado para cuerpos equivalentes, aunque cambie el orden de propiedades JSON, y devuelve 409 para la reutilización incompatible de un identificador o una clave.
- La vista `historial` conserva una fila por llamada terminal. Las proyecciones preservan la secuencia más reciente por organización, origen, tipo y agregado, y el historial indica huecos de secuencia. La ventana de mensajería queda en una proyección separada. Las restantes variantes v1 se conservan como metadatos de eventos, sin ejecutar acciones de cierre, captura o permiso de proveedor.
- La evidencia local cubre la terminación, la repetición y el aislamiento del receptor. La aceptación completa de E01 y P01 se registra en sus tareas posteriores según el [backlog](diseno/implementacion.md).
