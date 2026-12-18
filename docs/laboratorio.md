# Laboratorio local de E2

## Stack provisional

Node.js 24.11.0, npm 11.7.0 para el flujo local comprobado y SQLite mediante `node:sqlite`. El servidor HTTP y el ejecutor de pruebas vienen con Node. Un archivo SQLite permite confirmar la recepción y su proyección en una sola transacción, con restricciones de unicidad y sin instalar una base de datos aparte. `package-lock.json` fija Ajv, ajv-formats, Swagger Parser y sus dependencias transitivas. Node 24.11.0 emite un aviso experimental para SQLite.

El código del laboratorio vive en `laboratorio/`, los contratos y fixtures en `contratos/` y el estado local en `datos/`, excluido de Git. Esta elección cubre C-003a, C-003b, C-003c y las pruebas simuladas de C-006a y C-007a. Las decisiones de medios y alojamiento corresponden a DEC-09.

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

Para arrancar el receptor con reloj fijo en UTC, genera una clave aleatoria y un bearer de servicio sintético. El proceso hijo hereda la clave y el reloj. Ejecuta desde PowerShell en la raíz del repositorio:

```powershell
$env:CRM_RELOJ_UTC = '2027-01-01T10:03:00Z'
$env:LAB_IDENTIDAD_CLAVE = node laboratorio/acceso/emitir.js clave
$token = node laboratorio/acceso/emitir.js servicio connect-org-a
Start-Process powershell.exe -WorkingDirectory (Get-Location).Path -ArgumentList '-NoExit', '-Command', 'npm.cmd start'
```

Por defecto escucha en `127.0.0.1:8200` y guarda el estado en `datos/crm-simulado.sqlite`. `CRM_DB` permite elegir otro archivo para repetir una prueba desde cero. Sin `CRM_RELOJ_UTC`, el acuse usa el reloj del sistema. Las pruebas inyectan y avanzan el reloj en memoria.

Cuando la ventana del receptor indique que está escuchando, envía la llamada terminada dos veces desde la terminal en la que generaste el bearer:

```powershell
$uri = 'http://127.0.0.1:8200/v1/integraciones/connect/eventos'
$cabeceras = @{
  Authorization = "Bearer $token"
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
$env:CRM_RELOJ_UTC = '2027-01-01T10:03:00Z'
$env:LAB_IDENTIDAD_CLAVE = docker run --rm rumbo-crm-e2:local node laboratorio/acceso/emitir.js clave
$token = docker run --rm -e LAB_IDENTIDAD_CLAVE -e CRM_RELOJ_UTC rumbo-crm-e2:local node laboratorio/acceso/emitir.js servicio connect-org-a
docker volume create rumbo-crm-e2-datos
docker run -d --rm --name rumbo-crm-e2 -p 127.0.0.1:8200:8200 --mount type=volume,source=rumbo-crm-e2-datos,target=/app/datos -e LAB_IDENTIDAD_CLAVE -e CRM_RELOJ_UTC rumbo-crm-e2:local
docker logs rumbo-crm-e2
```

Cuando el receptor esté escuchando, repite el envío de PowerShell contra el mismo puerto. Usa `docker stop rumbo-crm-e2` al concluir. El volumen conserva el estado al detener el contenedor. Si ya usaste ese volumen, el evento anterior seguirá registrado.

## Comportamiento del receptor

- `org-a` posee `linea-a` y cuenta con `agente-a` en central y `agente-sede` en sede. `agente-b`, de `org-b`, queda fuera de la línea de prueba. `connect-org-a` y `connect-org-b` son los sujetos de servicio del laboratorio. Publica el puerto solo en loopback.
- El receptor valida identidad, organización, línea y operador cuando el evento lo identifica. Después de validar el cuerpo y sus invariantes, persiste el evento y su proyección en una transacción. Repite el acuse original con estado de duplicado para cuerpos equivalentes, aunque cambie el orden de propiedades JSON, y devuelve 409 para la reutilización incompatible de un identificador o una clave.
- La vista `historial` conserva una fila por llamada terminal. Las proyecciones preservan la secuencia más reciente por organización, origen, tipo y agregado, y el historial indica huecos de secuencia. La ventana de mensajería queda en una proyección separada. Las restantes variantes v1 se conservan como metadatos de eventos, sin ejecutar acciones de cierre, captura o permiso de proveedor.
- La evidencia local cubre la terminación, la repetición y el aislamiento del receptor. La aceptación completa de E01 y P01 se registra en sus tareas posteriores según el [backlog](diseno/implementacion.md).

## Identidad, permisos y auditoría del laboratorio

El emisor local de C-003b genera credenciales `lab1` con HMAC-SHA-256 y una vigencia de 15 minutos. El receptor comprueba la firma, emisor, audiencia, sujeto, organización, alcance y vigencia antes de procesar una entrega o recuperar un acuse. Usa una clave generada para tu sesión de laboratorio. DEC-08 sigue abierto para identidad institucional.

El comando `node laboratorio/acceso/emitir.js operador agente-a` emite una identidad personal con una audiencia diferente de la del receptor. El módulo de autorización aplica concesiones por actor, organización, línea, acción y vigencia. Ambas personas de `org-a` pueden aceptar en el escenario. Solo central tiene permiso para solicitar una salida. P04 comprueba un permiso de destinatario simulado que vence a las 10:05 UTC, cinco minutos antes de la concesión del escenario automatizado.

Las decisiones de acceso autorizadas y denegadas se guardan en SQLite en `auditoria_acceso` con hora UTC, acción, resultado, correlación generada por el servidor y los identificadores verificados disponibles. El receptor devuelve la correlación de auditoría en la cabecera de respuesta `X-Correlation-ID`. La auditoría excluye el bearer, el cuerpo, el destinatario y las referencias de ámbito sin verificar. Para reproducir P01/P04 sin iniciar servicios ejecuta `node --test laboratorio/acceso/acceso.test.js`.

## Voz simulada y ensayo X08

C-006a implementa `GET /v1/operadores/me/ofertas`, la reserva de salida con `POST /v1/llamadas`, la consulta por identificador y los comandos de aceptación, finalización y cierre. La presencia se configura en el arnés. Solo se crean candidaturas para operadores presentes, libres y con concesión de aceptación vigente. Una asignación retira la oferta de ambas instantáneas y conserva las candidaturas originales para responder 409 al otro operador autorizado.

El servidor lee el reloj dentro de la transacción de aceptación. El titular conserva la consulta y la finalización de su llamada cuando vence naturalmente la concesión original, siempre con una credencial personal vigente. El adaptador sintético confirma la conexión en el ensayo y el fin en el comando de finalización. Un cierre se admite durante el intervalo de cinco minutos contados desde el fin, con el límite superior excluido. Al intentar un control fuera de plazo, se registra el vencimiento del cierre pendiente. Ese intervalo corresponde al laboratorio y queda sujeto a DEC-05 para la integración institucional.

En la base de voz, `auditoria_operacion` enlaza el resultado HTTP y la decisión de acceso de `auditoria_acceso` por `correlacion_id`. Indica si la decisión se basó en el permiso residual. Ambas filas se guardan en la misma transacción que la asignación, el cierre o el comando idempotente. Una falla de persistencia revierte la operación.

Reproduce X08 con `node --test laboratorio/voz/x08.test.js`. P01 cubre organización, línea e identidad. E02 incluye tres carreras por HTTP, con una victoria forzada para cada perfil y una carrera libre, verificando un único titular, conflicto 409 y retiro de ofertas. P02 cubre el fin por el titular tras vencer la concesión, la denegación de una nueva salida y los límites del cierre. La evidencia es simulada. La variante externa está pendiente.

Para inspeccionar manualmente una oferta de central y sede, arranca la API de voz en el puerto 8100. Elige una base nueva para cada ensayo y espera el mensaje de arranque antes de consultar. La base conserva las decisiones del ensayo. Cada arranque emite concesiones nuevas.

```powershell
Remove-Item Env:CRM_RELOJ_UTC -ErrorAction SilentlyContinue
$env:LAB_IDENTIDAD_CLAVE = node laboratorio/acceso/emitir.js clave
$env:VOZ_OFERTA_INICIAL = '1'
$env:VOZ_SEDE_HABILITADA = '1'
$env:VOZ_DB = "datos/voz-x08-$([guid]::NewGuid().ToString('N')).sqlite"
Start-Process powershell.exe -WorkingDirectory (Get-Location).Path -ArgumentList '-NoExit', '-Command', 'npm.cmd run start:voz'
```

```powershell
$central = node laboratorio/acceso/emitir.js operador agente-a
$sede = node laboratorio/acceso/emitir.js operador agente-sede
$uri = 'http://127.0.0.1:8100/v1/operadores/me/ofertas'
Invoke-RestMethod -Uri $uri -Headers @{ Authorization = "Bearer $central" }
Invoke-RestMethod -Uri $uri -Headers @{ Authorization = "Bearer $sede" }
```

En Docker, `docker run --rm rumbo-crm-e2:local npm test` ejecuta el mismo ensayo con reloj controlable.

## Recuperación del receptor y ensayo E01

Desde la raíz, ejecuta los casos del receptor en PowerShell o Docker Desktop:

```powershell
node --test laboratorio/crm/receptor.test.js laboratorio/crm/recuperacion.test.js
docker build -t rumbo-crm-e2:local .
docker run --rm rumbo-crm-e2:local node --test laboratorio/crm/receptor.test.js laboratorio/crm/recuperacion.test.js
```

Las pruebas usan el contrato v1, reloj UTC controlado, captura apagada y bases SQLite temporales. El reintento conserva el evento y la clave de entrega.

| Escenario | Observación comprobada |
| --- | --- |
| X07 · Fin antes de inicio y conexión | Después de recibir las secuencias 3, 2 y 1, quedan tres eventos distintos y una interacción final. El indicador de secuencias pendientes pasa de 1 a 0. Se conserva el titular y se rechaza una actualización posterior que quiera reabrir la llamada. |
| E01 · Ventana separada | La vista `ventanas_aplicables_simuladas` cuenta la última proyección por agregado si la evidencia es aplicable y simulada. Una llamada, una entrega duplicada y un evento anterior fuera de orden dejan el conteo igual. La vista describe evidencia y el reloj determina su vigencia. |
| X07 · Caída tras confirmar SQLite | El consumidor de prueba sale después del `COMMIT` y antes de enviar el acuse HTTP. Al iniciar otro proceso con el mismo archivo, el mismo envío devuelve 200 con la fecha de recepción original. Se conservan un evento, una clave y una interacción de historial. |
| X10 · Almacenamiento no disponible | Una falla inyectada al escribir la proyección devuelve 503 y revierte evento, clave y proyección. Retirada la falla, el reintento devuelve 202 y la siguiente repetición devuelve 200. El historial de llamada conserva una fila y la ventana queda registrada por separado. |

El ensayo cubre el receptor simulado y la recuperación del mismo archivo después de reiniciar. La entrega del adaptador corresponde a C-007b y la restauración desde una copia se mide por separado en R02.

## X11 simulado · Historial con captura apagada

El ensayo levanta la API de voz y el receptor CRM en loopback con un reloj UTC controlado y bases SQLite separadas. Crea una llamada sintética, la acepta por HTTP, confirma la conexión en el motor simulado, la finaliza y registra el cierre por HTTP. El arnés entrega cinco instantáneas del motor al receptor mediante eventos v1, con el identificador original de la llamada y una clave de entrega estable por evento.

La prueba verifica que el historial esté vacío antes del fin y conserve una actividad después de finalizar, cerrar y repetir el último evento. Comprueba que la actividad corresponda a la última proyección, con el mismo identificador, titular y contacto sintético, resultado técnico completado y cierre completado. Comprueba también que `captura.audio` y `captura.transcripcion` sean falsos en todas las instantáneas y que el receptor solo haya registrado eventos de llamada. El reenvío debe devolver 200 con el instante de recepción original.

```powershell
node --test laboratorio/voz/x11.test.js
docker build -t rumbo-crm-e2:local .
docker run --rm rumbo-crm-e2:local node --test laboratorio/voz/x11.test.js
```

Este ensayo aporta evidencia de DEC-03 en la variante simulada de X11. La entrega se realiza desde el arnés local. El adaptador de entrega y reconciliación corresponde a C-007b y la variante externa se verifica por separado.
