# D2 · Dominio, datos y máquinas de estados

Versión de diseño 0.1.0 · 11 de diciembre de 2026. Estado: especificación propuesta para revisión; la autorización recibida permite diseñar D0–D6 y preparar E2 con CRM simulado. No aprueba despliegue, retención, roles institucionales ni capacidades reales de Meta. Los nombres físicos de tablas, motor de persistencia y librería de voz siguen siendo candidatos. Este documento define el dominio lógico; no modifica el esquema congelado del CRM.

## DOM-01 · Propiedad y fronteras

| Información | Autoridad | Copia permitida en el otro producto |
|---|---|---|
| Ficha, oportunidad, inscripción, tareas de seguimiento | CRM | Referencias opacas y contexto mínimo necesario |
| Línea, modo de operación, habilitación de voz, credencial de proveedor | Connect | Identificador público interno, etiqueta y estado operativo; nunca credenciales |
| Concesión de uso de línea, reserva de agente, llamada, controles de audio | Connect | Estado y referencias mediante eventos |
| Permiso técnico del destinatario y evidencia de ventana de mensajería | Adaptador Meta de Connect para líneas bajo su control | Estado con procedencia y vigencia; no equivale a consentimiento de campaña |
| Grabación, transcripción, política de acceso y retención | Connect | Metadatos y referencia autorizable; no contenido incrustado en eventos |
| Consentimiento de campaña y baja comercial | CRM | Decisión verificable cuando una operación lo requiera; nunca inferida por importación |

Una línea tiene un único propietario de las operaciones de comunicación en cada momento. Durante transición, una matriz por línea indicará quién recibe eventos y quién envía. DEC-01 debe resolver mensajería antes de integrar con el CRM real. E2 usa una línea de prueba y un adaptador simulado; no toma tráfico del CRM.

DEC-02 aprobado para demo: sin sesión habilitada de sede, la oferta se presenta solo a central. Con un funcionario de sede conectado y habilitado para esa línea, timbra simultáneamente para central y sede; el primero que acepta obtiene propiedad atómica y se cancela la oferta para los demás. La oferta conserva una lista de candidatos autorizados y su generación, no revela la llamada a toda la organización. No se considera aceptada por el mero clic local. DEC-03 aprobado: el piloto puede funcionar con historial de llamada y captura apagada; grabar/transcribir no es requisito para atender.

Los identificadores son cadenas opacas estables (1–128 caracteres ASCII de letras, cifras, guion, punto, dos puntos o guion bajo); no codifican teléfono ni nombre. Toda referencia incluye organización en el contexto autenticado. La organización existe como frontera lógica con una organización ficticia operativa y una segunda exclusivamente para pruebas negativas de aislamiento. Esto no declara implementado un producto comercial multiempresa.

## DOM-02 · Diccionario lógico

Tipos: `ID` identificador opaco, `Instante` RFC 3339 UTC, `Version` entero positivo, `Texto` con límite explícito, `RefSecreto` referencia de almacén de secretos. `?` significa opcional/nulo. Todas las entidades mutables incluyen `organizacion_id`, `creado_en`, `actualizado_en`, `version`. No reutilizar un ID borrado.

| Entidad / clave | Campos y relaciones | Restricciones y uso |
|---|---|---|
| Organización / `organizacion_id` | nombre interno ficticio en E2; política vigente | Límite de aislamiento, no dato confiable enviado por un navegador |
| Actor / `actor_id` | `emisor_identidad`, `sujeto_externo`, `estado` activo/inactivo, roles, referencias CRM? | Único por organización+emisor+sujeto; un ID numérico de CRM no identifica por sí solo a un actor Connect |
| Línea / `linea_id` | `etiqueta` ≤120, `sede_ref`?, `modo` prueba_api/api/coexistencia/pendiente, `estado` pendiente/habilitada/suspendida, `capacidad_voz_verificada`, `proveedor_cuenta_ref`, `proveedor_linea_ref`, `credencial_ref` | Único organización+proveedor+cuenta+línea; `credencial_ref` nunca sale de backend. `habilitada` no prueba voz: requiere evidencia por modalidad |
| Identidad de destinatario / `destinatario_ref` | proveedor, ámbito de negocio, BSUID?, teléfono E.164?, `verificada_en`?, `fuente` | Al menos un identificador permitido por proveedor. BSUID se interpreta dentro de su ámbito documentado; no cruzar negocios por coincidencia textual |
| Vínculo CRM / `vinculo_id` | `contacto_ref`, `destinatario_ref`, `estado` vigente/fusionado/revision, `version_crm`, `contacto_destino_ref`? | Único vínculo vigente por organización+instanciaCRM+contacto+destinatario. Fusión no reescribe evidencia histórica; nuevas llamadas usan referencia canónica |
| Concesión / `concesion_id` | `actor_id`, `linea_id`, `acciones[]`, `inicio_en`, `vence_en`, `otorgante_id`, `motivo` ≤500, `revocada_en`?, `revocacion_modo`?, `version` | Intervalo `[inicio, vence)`; inicio < vence; acciones explícitas. No extender una concesión vencida: crear otra. Prohibida autoasignación de privilegios |
| Reserva / `reserva_id` | actor, llamada, concesión, `vence_en`, estado vigente/consumida/liberada | A lo sumo una reserva/llamada que ocupe al actor en E2. Comparación atómica para aceptación simultánea |
| Permiso Meta / `permiso_meta_id` | línea, destinatario, `estado`, `vigencia` temporal/permanente/desconocida, `vence_en`?, `observado_en`, `fuente_evento_ref`, `verificacion` simulada/proveedor | Clave organización+línea+destinatario; permiso del receptor separado de concesión del funcionario. Estado desconocido no autoriza una salida |
| Solicitud de permiso / `solicitud_id` | línea, destinatario, actor, estado pendiente/enviada/fallida/resultado_desconocido, ID proveedor? | Verificar cuotas y reglas del adaptador; no prometer límites fijos. Un HTTP 202 local no implica permiso concedido |
| Llamada / `llamada_id` | dirección entrante/saliente, línea, destinatario, contacto CRM?, operador?, concesión?, estado, resultado técnico?, `proveedor_llamada_ref`?, correlación, timestamps, versión | ID proveedor único por organización+cuenta+línea. Estado de transporte separado del resultado comercial y de captura |
| Cierre / `cierre_id` | llamada, actor, estado pendiente/completado/vencido, resultado comercial?, nota? ≤2000, próximo contacto?, límite de cierre | Máximo uno vigente por llamada; `volver_a_contactar` exige próximo contacto. Notas son datos privados, nunca logs o eventos generales |
| Sesión de medios / `sesion_medios_id` | llamada, actor, conexión, generación, estado preparando/negociando/activa/degradada/cerrada, evidencia de red | SDP, candidatos ICE y credenciales TURN solo tránsito autorizado y memoria/almacenamiento efímero; no payload de auditoría ni Git |
| Preferencia y presencia / `operador_estado_id` | actor, preferencia disponible/pausa, conexión conectado/desconectado, latido, ocupación derivada | Estados independientes: estar conectado no significa disponible. Recargar navegador no libera automáticamente una llamada |
| Política de captura / `politica_id` | versión, finalidad, aviso, captura permitida, roles, retención, aprobador, estado propuesta/aprobada/revocada | Sin política aprobada para datos reales, captura real deshabilitada. E2 solo artefactos de prueba consentida según su puerta de validación |
| Artefacto / `artefacto_id` | llamada, tipo audio/transcripcion, estado, proveedor_media_ref?, ubicación privada?, hash?, tamaño?, mime?, `politica_id`, `eliminar_en`?, completitud completa/parcial/desconocida | Audio y texto son artefactos independientes. Nunca afirmar completo ante corte de red. URL Meta no es ubicación de largo plazo |
| Ventana de mensajería / `ventana_id` | línea, destinatario, fuente, inicio?, vencimiento?, evaluación, política de proveedor/version, evidencia | Separada de concesión y permiso de llamada. E2 empieza `pendiente_verificacion`; ninguna aplicación simulada habilita mensajes reales |
| Inbox / `entrada_id` | origen, evento ID, recibido, hash normalizado, resultado y error sanitizado | Único organización+origen+eventoID; duplicado idéntico no repite efecto; mismo ID con distinto contenido se rechaza |
| Outbox / `salida_id` | evento, agregado, versión agregado, estado pendiente/enviado/confirmado/cuarentena, intentos, próximo intento | Se confirma junto con cambio local de estado, usando transacción o garantía equivalente; nunca publicar antes de persistir estado |
| Auditoría / `auditoria_id` | actor/servicio, acción, entidad/ref, resultado, instante, correlación, política aplicada | Append-only lógico. Sin SDP, tokens, texto, teléfono ni audio. Datos de seguridad como IP requieren tratamiento y retención propios |

Índices lógicos mínimos: llamadas por organización+línea+estado; por contacto+fecha; concesiones por actor+línea+vigencia; artefactos por estado+eliminar_en; outbox por estado+próximo_intento; inbox por clave única; permiso por línea+destinatario. Consultas y autorización siempre acotan organización antes de resolver una referencia.

## DOM-03 · Invariantes verificables

- INV-01: una operación se autoriza por identidad autenticada, organización, acción, línea, vigencia y revocación. El rol visible en UI no basta.
- INV-02: un funcionario usa una cuenta individual; el cliente nunca recibe token Meta, PIN ni secreto de app. Credenciales efímeras de medios se limitan a su llamada.
- INV-03: antes de iniciar salida se comprueban permiso Meta aplicable, línea habilitada, presupuesto/reglas del proveedor y consentimiento comercial si la operación lo exige. No se sustituye un permiso técnico por texto de chat.
- INV-04: una llamada tiene un único agente controlador; aceptar o reservar utiliza versión esperada y operación atómica. Un actor no controla dos llamadas activas en E2.
- INV-05: el vencimiento natural impide nuevas llamadas/aceptaciones y conserva solo controles de la llamada ya iniciada y cierre acotado. No concede mensajes nuevos ni otras líneas.
- INV-06: fin terminal no se deshace por un webhook tardío. Solo se enriquecen metadatos o se marca conflicto para reconciliación.
- INV-07: ninguna transición local aceptada es prueba de audio establecido. `en_curso` exige evidencia del adaptador; E2 registrará también observación de audio bidireccional.
- INV-08: un evento repetido no duplica llamada, cierre ni entrada de historial. Un resultado incierto no se reintenta como nueva llamada.
- INV-09: registro de voz, resultado comercial y captura tienen ciclos independientes. Una grabación puede llegar después del cierre.
- INV-10: un archivo necesita política vigente y autorización propia en consulta y descarga; ocultar un enlace en UI no protege el recurso.
- INV-11: evento de ventana no renueva permiso de llamada ni consentimiento de campaña. Su procedencia debe pasar verificación antes de afectar RN-16 en el CRM.
- INV-12: fusión de contacto cambia enrutamiento futuro, mantiene evidencia histórica y no mezcla identidades de negocios distintos.

## DOM-04 · Máquina de llamadas

Vocabulario canónico de API: `reservada`, `iniciando`, `ofrecida`, `sonando`, `conectando`, `en_curso`, `finalizando`, `finalizada`, `fallida`. Terminales: finalizada/fallida. Un resultado técnico adicional distingue `completada`, `rechazada`, `no_contesta`, `cancelada`, `ocupado`, `error_proveedor`, `perdida_red`, `desconocido`.

| Origen | Disparador / condición | Destino | Efecto atómico / evidencia |
|---|---|---|---|
| inexistente | Salida autorizada y reserva adquirida | reservada | Crear llamada, conservar concesión y clave idempotente |
| reservada | Medios preparados y solicitud a proveedor pendiente | iniciando | Persistir intención antes de envío; plazo de reconciliación |
| reservada | Operador cancela antes de envío | finalizada | Resultado cancelada; liberar reserva |
| inexistente | Entrada autenticada del proveedor, línea reconocida | ofrecida | Crear llamada sin operador; iniciar política de oferta |
| ofrecida | Agente autorizado acepta y gana reserva | conectando | Guardar único controlador; perdedores reciben conflicto |
| ofrecida | Rechazo/fin/timeout confirmado | finalizada | Rechazada o no_contesta según evidencia |
| iniciando | Proveedor confirma aviso al destinatario | sonando | Actualizar instante de timbrado |
| iniciando o sonando | Destinatario acepta | conectando | Iniciar negociación confirmada; no asumir audio |
| conectando | Adaptador confirma conexión | en_curso | Registrar conexión; observar salud de medios por separado |
| cualquier no terminal | Operador/proveedor solicita terminar | finalizando | Conservar control hasta acuse o reconciliación |
| finalizando | Fin confirmado por proveedor | finalizada | Tiempo de fin, resultado, liberar medios y habilitar cierre |
| iniciando/sonando/conectando | Fin sin conexión confirmado | finalizada | Resultado específico; no fabricar duración hablada |
| reservada/iniciando/conectando/en_curso/finalizando | Fallo irreversible confirmado | fallida | Causa sanitizada y cierre según política |
| cualquier no terminal | Estado externo desconocido por pérdida de respuesta | mismo estado | Marcar `requiere_reconciliacion`; no originar otra llamada |
| terminal | Evento retrasado | mismo estado | Deduplicar/enriquecer; discrepancia a revisión |

La lista no autoriza saltos arbitrarios. Un webhook válido que omite estados intermedios puede avanzar a un estado posterior solo si el adaptador documenta la evidencia suficiente; registrar `transicion_reconciliada`. Antes de temporizar a fallida consultar estado externo cuando la API lo permita; en otro caso registrar resultado desconocido y bloquear una nueva llamada duplicada hasta resolución. No usar llegada HTTP como reloj de ocurrencia.

La pérdida de red de medios marca sesión `degradada`; no prueba fin de la llamada. El proceso de reconexión conserva `llamada_id` y aumenta generación de medios. Límites y temporizadores se proponen para laboratorio en la guía de contratos, no como política institucional.

## DOM-05 · Concesión y capacidad residual

Estado derivado en orden: si `revocada_en` existe → revocada; si ahora < inicio → programada; si ahora >= vence → vencida; en otro caso activa. La comprobación usa reloj del servidor, no tareas de limpieza diferidas.

La capacidad residual está vinculada a actor+llamada+concesión original; no es una concesión global. Permite consultar estado, renegociar medios de esa llamada, terminar y registrar un cierre dentro de plazo. Su emisión y revocación se auditan. Consultar otra ficha, escuchar grabaciones o iniciar chat exige autorización independiente.

DEC-05 mantiene pendiente el tratamiento institucional de logout, baja, revocación urgente y duración de cierre. Perfil seguro de laboratorio propuesto: revocación ordinaria bloquea acciones nuevas; emergencia solicita fin activo; cierre máximo cinco minutos después de fin. Estos valores no son aprobación de producción. Una concesión nueva no debe permitir recuperar una llamada de otro operador.

## DOM-06 · Permiso de Meta y ventana

Permiso de llamada: desconocido → solicitado → concedido/denegado; concedido → vencido/revocado; una solicitud nueva genera evidencia nueva sin borrar historial. `permanente` significa sin vencimiento temporal conocido, no irrevocable. Antes de salida, un estado local antiguo se contrasta con eventos/consulta del adaptador según su contrato validado. Restricciones y cuotas de Meta no se hardcodean como garantía.

Ventana de mensajería: evidencia recibida → pendiente_verificacion → aplicable/no_aplicable; aplicable vence por reloj. Fuentes candidatas: mensaje entrante, llamada entrante y llamada saliente aceptada. La documentación de Meta deberá fijar el momento exacto de inicio y efecto de cada fuente; la prueba E2 debe contrastar eventos observados. Una salida solicitada, timbrado o llamada rechazada no son prueba suficiente. Ninguna regla se cambia en CRM durante esta fase. En integración futura, la ventana efectiva nunca retrocede por un evento tardío: se recalcula a partir de evidencias válidas, con política versionada y revisión de revocaciones/correcciones.

## DOM-07 · Operadores, cierres y archivos

Presencia conectado/desconectado se calcula desde conexión y latidos; preferencia disponible/pausa es elegida por usuario; ocupación libre/reservado/en_llamada/en_cierre deriva de reservas y llamadas. Elegible = conectado + disponible + libre + concesión vigente de la línea + capacidad probada. Un navegador cerrado no autoriza a otro agente a tomar silenciosamente la llamada.

Cierre: pendiente → completado al guardar resultado validado; pendiente → vencido por plazo. Un cierre vencido requiere nueva autorización específica para corrección; no reabre la llamada. Transferencias y conferencias quedan fuera de E2 hasta decisión de alcance.

Artefacto: solicitado → procesando → disponible/parcial/fallido/no_disponible; disponible/parcial → eliminacion_pendiente → eliminado. Un evento de resultado tardío no resucita un archivo eliminado ni elude su política. Si vence la URL se solicita otra según contrato proveedor; si vence disponibilidad externa se registra no_disponible. `eliminar_en` no tiene valor institucional por defecto: captura real permanece bloqueada hasta aprobar DEC-04 y demostrar disponibilidad.

## DOM-08 · Persistencia, recuperación y validación

- Estados y outbox se guardan con garantía atómica; publicación es al menos una vez. El consumidor usa inbox, no confía en entrega exactamente una vez.
- `version` aumenta en cada cambio del agregado. Comandos concurrentes requieren versión esperada; respuesta de conflicto incluye versión actual, sin datos ajenos.
- Timestamps del proveedor, recepción, procesamiento y fin local se conservan separados. Rechazar instantes imposibles o ponerlos en cuarentena; nunca corregirlos silenciosamente usando la hora actual.
- Reconciliación detecta llamadas sin fin, reserva huérfana, resultado de captura pendiente y outbox no confirmado. No termina llamadas basándose únicamente en la pérdida del navegador.
- Pruebas mínimas: carreras de dos agentes; vencimiento durante conexión y conversación; doble fin; permiso revocado; contacto fusionado; webhook fuera de orden; misma clave/diferente cuerpo; reinicio después de envío externo; descarga tras revocación; evidencia de ventana simulada no usada en producción.

Contratos ejecutables de validación documental: [OpenAPI Connect](../../contratos/openapi-connect.json), [esquemas](../../contratos/esquemas/componentes.schema.json) y [guía](../../contratos/README.md). La validación de esquemas comprueba estructura, no las invariantes temporales ni la viabilidad de Meta.
