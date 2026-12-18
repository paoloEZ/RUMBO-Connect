# Contrato v1 propuesto · laboratorio E2

[API Connect](openapi-connect.json) · [receptor de CRM simulado](openapi-crm-simulado.json) · [JSON Schema 2020-12](esquemas/componentes.schema.json) · [índice de fixtures](ejemplos/indice.json). OpenAPI 3.1 define cuerpos, respuestas, cabeceras y seguridad por operación. El CRM simulado escucha en `127.0.0.1:8200` con la configuración local por defecto. El host de Connect es de referencia. Ambos contratos están en revisión.

## Reproducir la interacción

1. El emisor CRM ficticio envía [contexto mínimo](ejemplos/01-contexto.json) a recibirEventoCRM. Comprobar emisor, audiencia y organización del sobre. Un contacto sin teléfono se resuelve por su referencia dentro de ese ámbito.
2. Connect procesa una entrada simulada. Cada sesión de operador consulta listarOfertasPropias. El laboratorio puede sondear esta instantánea periódicamente y descartar respuestas antiguas por orden de solicitud. La ruta de entrega en tiempo real se elegirá tras medir latencia. La lista solo incluye [ofertas vigentes](ejemplos/02-oferta.json) del operador autenticado. Cuando cambia la lista, detener el timbrado que ya no le corresponde.
3. Dos operadores elegibles envían [aceptación](ejemplos/03-aceptar.json) con la misma versión y claves de idempotencia propias. El primero que obtiene la reserva atómica controla la llamada. El otro recibe [conflicto 409](ejemplos/04-carrera.json). Un rechazo individual retira solo la candidatura de quien rechaza mientras haya candidatos vigentes.
4. Con captura apagada ambos indicadores quedan en falso. El receptor simulado persiste el [estado final](ejemplos/05-fin.json) y conserva una sola interacción de historial. Una [ventana aplicable](ejemplos/06-ventana.json) contiene instante, causa y procedencia separada. Reenviar el estado final idéntico da [acuse de duplicado](ejemplos/07-duplicado.json).
5. Para una [salida](ejemplos/08-salida.json), comprobar permiso del destinatario, capacidad y concesión antes de enviar al proveedor. Una respuesta de aceptación del comando solo confirma recepción. Medir audio y conexión con la guía E2.

## Entrega y errores

Usar TLS en cada conexión externa. Derivar el ámbito de la identidad autenticada. El simulador recibe un evento en POST /v1/integraciones/connect/eventos y Connect recibe eventos del simulador en POST /v1/integraciones/crm/eventos. Enviar Idempotency-Key estable de 16–128 caracteres por intención, por ejemplo `entrega-evt-llamada-00003`. Conservarla al reintentar. X-Correlation-ID permite seguir una interacción sin incluir datos de la ficha. Las credenciales de operador y de servicio tienen audiencias y alcances separados.

En el laboratorio, usa el [emisor local](../docs/laboratorio.md#identidad-permisos-y-auditoría-del-laboratorio) para las credenciales de servicio. El formato de la credencial institucional queda sujeto a DEC-08.

- Validar esquema y reglas entre campos antes de modificar estado. Verificar correspondencia de agregado con el recurso de datos y organización de la credencial con el sobre. Tiempo de fin posterior a inicio y conexión. Una ventana aplicable requiere causa válida y vencimiento consistente. En caso de contacto fusionado, comprobar destino antes de vincular.
- Detectar duplicados por organización, origen y evento_id con huella de cuerpo normalizado. Una intención repetida con contenido diferente devuelve 409 y se audita. Para comandos, incluir actor, ámbito y operación en la clave de deduplicación. Revalidar acceso actual incluso al repetir la respuesta.
- Registrar cambio local y evento pendiente juntos. Acusar 202 una vez persistidos el evento recibido y la proyección asociada (o su situación de conciliación). 200 identifica repetición idéntica. Un evento terminal puede llegar antes de la conexión. Conservar la versión más reciente y registrar huecos de secuencia para reconciliación sin duplicar el historial.
- Ante 429 respetar Retry-After cuando exista. Ante timeout o 5xx repetir con espera creciente limitada y la misma clave. Si el envío a Meta tiene resultado incierto, consultar o reconciliar antes de repetir una operación que pudiera originar otra llamada. Tras agotar reintentos, mantener evento recuperable con alerta y posibilidad de reenvío autorizado.
- Ante 401 renovar la identidad si corresponde. Ante 403 o 422 detener la repetición y corregir autorización o contrato. Una versión mayor desconocida se rechaza o aísla, preservando la evidencia para revisión. El [ejemplo con versión incompatible](ejemplos/09-version-invalida.json) debe fallar la validación.
- Un cambio incompatible de campos, significado o enumeraciones requiere una versión nueva en paralelo y fixtures para ambos consumidores. Los objetos v1 rechazan propiedades adicionales. Acordar ampliaciones con ambos consumidores antes de emitirlas.

Desde la raíz, ejecuta `npm.cmd ci` y `npm.cmd run validar:contratos` en PowerShell. El comando valida ambos OpenAPI, resuelve sus referencias locales y compara todos los fixtures con el veredicto dado en el índice. Consulta la [guía del laboratorio](../docs/laboratorio.md) para instalar las versiones fijadas o ejecutar el mismo comando en Docker.
