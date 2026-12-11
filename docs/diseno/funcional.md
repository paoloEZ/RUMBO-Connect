# Especificación funcional de RUMBO Connect

Versión documental: 0.1. Estado: diseño propuesto, sin funcionalidades de producción implementadas ni pruebas de voz ejecutadas. La autorización para elaborar D0–D6 no aprueba automáticamente las decisiones de producto, seguridad o costo. Este documento amplía [la arquitectura inicial](../arquitectura.md), [los requisitos institucionales](../requisitos.md) y [la aceptación](../aceptacion.md).

## 1. Propósito y límites

Connect administrará el acceso institucional a comunicaciones de WhatsApp mediante cuentas personales. El objetivo es que un operador autorizado pueda atender desde una línea sin recibir tokens de Meta, PIN ni la cuenta de otro funcionario. Las líneas se conectan al servicio; los operadores reciben permisos para acciones concretas. Una cuenta Connect no equivale a un dispositivo vinculado de WhatsApp Business.

La primera implementación será una prueba técnica E2 con una línea de prueba, dos agentes, identidades ficticias y voz entrante y saliente. Su resultado determina la viabilidad del camino de medios; este diseño no garantiza elegibilidad de una cuenta, país, número, modalidad, captura de audio o compatibilidad con Business app. Los criterios de aceptación son objetivos por verificar.

El alcance previsto posterior comprende alrededor de doce líneas y hasta seis funcionarios concurrentes, sujeto al inventario A02 y a la prueba de concurrencia E4. Estos números son hipótesis operativas, no límites publicados por Meta ni compromiso de seis llamadas simultáneas en una sola línea. El límite por línea, cuenta y proveedor debe medirse y documentarse.

Quedan fuera de E2: migrar números reales, campañas masivas, llamadas telefónicas convencionales/PSTN, aplicación móvil nativa, venta multiempresa, bots de voz, transferencias telefónicas avanzadas, conferencias, marcadores predictivos y transcripción automática obligatoria. No se requieren doce teléfonos encendidos para atender mediante el CRM; sí se requiere mantener la titularidad y recuperación institucional de los números conforme al procedimiento de alta elegido. E2 debe verificar sus requisitos concretos.

El CRM conserva contactos, leads, seguimiento comercial e inscripción. Connect conserva la operación de voz y sus permisos. La frontera de mensajería sigue pendiente en DEC-01. No se ejecutará simultáneamente una acción de envío en ambos sistemas ni se compartirán tablas de negocio.

Decisiones de producto aprobadas durante el diseño: **DEC-02, para la demostración de voz**, ofrece la llamada solo a central cuando no hay sesión habilitada de sede; cuando una persona de sede mantiene una sesión activa y autorizada para esa línea, timbra simultáneamente en central y sede. El primer operador que acepta obtiene propiedad mediante una operación atómica y las demás ofertas dejan de sonar. **DEC-03** permite un piloto de voz con historial de llamadas y captura apagada; no exige grabación ni transcripción para avanzar. Estas decisiones no autorizan migraciones reales ni cambian el enrutamiento de mensajería del CRM.

## 2. Fuentes y precedencia

- Documento rector: [Informe ejecutivo v0.2](../informe/Rumbo-Conecta_Informe-ejecutivo_v0.2.pdf).
- CRM auditado: commit `d6a434e7a7cbcec6b33cbaabc31f5fb7aef7c79b`. Las referencias RN/HU sin prefijo C corresponden a esa versión, no a una supuesta integración disponible.
- Fuentes CRM: `docs/01-especificacion-funcional/especificacion-funcional.md`, `docs/02-modelo-de-datos/modelo-de-datos-logico.md`, `docs/02-modelo-de-datos/anexo-diccionario-de-datos.md`, `docs/03-diseno-ia/diseno-ia.md`, `docs/04-experiencia/experiencia-y-pantallas.md` y `docs/05-backlog-demo/backlog-y-guion.md`.
- Las decisiones aceptadas del registro de decisiones prevalecen sobre opciones pendientes. [Dominio y máquinas](dominio.md) establece los identificadores técnicos; las etiquetas de interfaz de este documento no son nombres de eventos externos.
- Ante una contradicción, registrar la diferencia y resolverla antes de implementar la funcionalidad afectada. No reinterpretar silenciosamente una regla del CRM.

## 3. Actores y capacidades propuestas

Los perfiles son conjuntos de capacidades, no una jerarquía donde administrar infraestructura concede acceso automático al contenido. La asignación final requiere DEC-04 y DEC-08.

| Actor | Necesidad | Capacidad propuesta | Exclusiones relevantes |
|---|---|---|---|
| Operador central | Atender y dar seguimiento | Ver líneas y contactos autorizados; atender/iniciar llamadas; cerrar su gestión | No otorga permisos; no exporta audio por defecto |
| Operador de sede | Intervenir temporalmente | Mismas acciones expresamente concedidas, por línea y vigencia | No obtiene acceso a todas las líneas por pertenecer a una sede |
| Supervisor operativo | Organizar atención | Consultar cola autorizada; otorgar/revocar concesiones dentro de su ámbito; revisar resultados | No escucha ni descarga grabaciones por el solo rol |
| Administrador técnico | Operar servicio | Configurar integración, salud técnica y recuperación | No consulta contenido ni se concede acceso operativo a sí mismo |
| Responsable de datos | Aplicar política aprobada | Gestionar retención, bloqueo y solicitudes sobre evidencia | No modifica retrospectivamente auditoría |
| Integración CRM | Asociar actividad | Resolver referencias de contacto y recibir eventos autorizados | No escribe directamente en la base Connect |
| Prospecto | Consultar y controlar su participación | Aceptar o rechazar llamada; ejercer baja y opciones de captura según política | No necesita cuenta CRM |

Una misma persona puede tener más de una capacidad si existe aprobación explícita y trazabilidad. La separación se mantiene en cada operación del servidor.

## 4. Historias verificables

Los casos usan únicamente organizaciones, líneas, usuarios y contactos ficticios. `ORG-A`, `LINEA-A` y `LINEA-B` son etiquetas internas; no deben convertirse en números reales del repositorio. “Denegado” significa que el backend no ejecuta el efecto y deja la evidencia de seguridad mínima, no simplemente que el botón desaparece.

| ID / prioridad | Historia y resultado | Criterios de aceptación y prueba mínima |
|---|---|---|
| HU-C01 / E2 | Como operador, ingreso con mi cuenta y veo mi contexto autorizado | Una identidad válida recibe únicamente organización, capacidades y líneas autorizadas. Identidad vencida, audiencia incorrecta o cuenta deshabilitada no inicia operaciones. Probar acceso directo al recurso de otra organización y línea, sin depender de la navegación. DEC-08 debe definir el mecanismo de identidad. |
| HU-C02 / E3 | Como supervisor autorizado, concedo acceso temporal a una línea | Selecciono persona, línea, acciones, inicio, vencimiento y motivo. El servidor valida mi facultad, registra otorgante y versión; no permite ampliar mi ámbito. Probar intervalo inválido, usuario deshabilitado, doble envío y concesión entre organizaciones. La duración de una hora es un caso de uso, no un máximo aprobado. |
| HU-C03 / E2–E3 | Como operador, selecciono la línea antes de llamar | Veo nombre de línea, estado técnico y acciones disponibles. No se utiliza una línea anterior oculta. Concesión vencida o línea deshabilitada deniega el inicio incluso con pantalla desactualizada. Probar cambio de línea entre prevalidación e inicio. E2 utiliza autorizaciones de laboratorio; E3 valida el ciclo completo temporal. |
| HU-C04 / E2 | Como operador, inicio una llamada WhatsApp autorizada | Se resuelve el destinatario admitido por la modalidad probada; se comprueban acceso, capacidad y permiso del destinatario exigible por Meta. Una confirmación de solicitud no se muestra como audio conectado. Probar permiso ausente, caducado o revocado, rechazo del proveedor, repetición del mismo comando y pérdida de respuesta HTTP. No crear dos llamadas por reintentar. |
| HU-C05 / E2 | Como operador, recibo una llamada en una línea autorizada | Aplicar DEC-02: sin sesión habilitada de sede, solo central; con sesión activa de sede autorizada para esa línea, central y sede reciben oferta simultánea. La oferta muestra línea y contexto mínimo; aceptar reserva un único dueño y retira las demás ofertas. Probar aceptación simultánea central/sede, desconexión o vencimiento de la sede antes de aceptar, cancelación remota y ausencia de elegibles. |
| HU-C06 / E2 | Como operador, controlo una llamada activa | Veo estado real del medio, duración conectada y controles de micrófono/salida/fin soportados por E2. No se ofrecen espera, transferencia o grabación si no se han validado. Probar audio unidireccional, dispositivo desconectado y terminación remota. El estado final se reconcilia con la autoridad técnica; no se inventa éxito. |
| HU-C07 / E3 | Como operador, termino una llamada aunque venza mi permiso durante ella | Vencimiento natural bloquea nuevas llamadas y aceptación de otras; conserva solo el contexto, controles mínimos y cierre de la llamada ya activa. Probar vencimiento antes del inicio, entre reserva y conexión y durante audio. No se renueva la concesión implícitamente. Duración y acciones de cierre dependen de DEC-05. |
| HU-C08 / E3 | Como supervisor, revoco acceso con motivo | La revocación bloquea nuevas operaciones de forma efectiva en servidor. El tratamiento de una llamada activa distingue revocación ordinaria y emergencia y depende de DEC-05. Probar carrera entre aceptar y revocar, interfaz desconectada y comando con autorización antigua. La UI informa el resultado aplicado, no promete corte si aún no se confirmó. |
| HU-C09 / E3 | Como operador, cierro la atención y dejo seguimiento | Registro resultado, propósito y nota autorizada; el sistema asocia llamada, línea y actor sin duplicar la actividad. “No contesta” no equivale a fallo técnico. “Inscrito” no cambia la inscripción oficial (CRM RN-41/RN-45). Probar doble guardado, guardado sin acceso a otra llamada y CRM temporalmente caído. |
| HU-C10 / E3 | Como operador, veo la llamada en el historial del contacto del CRM | El historial distingue llamada real de gestión manual y muestra referencia Connect, dirección, línea, estado, duración disponible y resultado. Reprocesar el evento conserva una única actividad. Probar duplicados, eventos invertidos, contacto fusionado, identidad sin teléfono y evento sin asociación resuelta. La ausencia de respuesta del CRM se muestra como sincronización pendiente. |
| HU-C11 / E3 condicionado | Como responsable de datos, habilito captura conforme a una política aprobada | Audio, transcripción y resumen son capacidades distintas. DEC-03 aprueba el piloto con historial y captura apagada; no son puertas obligatorias de voz. Su activación posterior exige política DEC-04 y viabilidad técnica E2. Se registra versión de política y evidencia del aviso/consentimiento requerido. Probar negativa, ausencia de evidencia y política que prohíbe captura: no debe comenzar. |
| HU-C12 / E3 condicionado | Como usuario expresamente autorizado, consulto evidencia de una llamada | El backend comprueba acceso a audio y transcripción por separado; no entrega URLs Meta ni credenciales. Muestra evidencia pendiente, parcial, fallida o eliminada sin sustituirla por contenido inventado. Probar URL caducada, organización ajena, permiso revocado y descarga directa. Una transcripción no es automáticamente una nota confirmada. |
| HU-C13 / E3 condicionado | Como operador, reviso una transcripción o resumen antes de usarlo | Se distingue texto automático de corrección humana; los campos confirmados por una persona no se sobrescriben. El resumen no inicia acciones, campañas ni cambios de etapa. Probar transcripción con instrucciones maliciosas, datos ambiguos y audio incompleto. Aplicar CRM RN-32 y las restricciones del proveedor de IA elegido. |
| HU-C14 / E4 | Como supervisor, observo disponibilidad y capacidad | Diferencio estado de cuenta, presencia técnica, disponibilidad declarada y ocupación en llamada/cierre. No se asigna otra llamada a un operador ya reservado u ocupado si el límite aprobado es uno. Probar dos pestañas del mismo usuario, pérdida de heartbeat y seis sesiones concurrentes. La cuota de chats no se reutiliza como cuota de voz. |
| HU-C15 / E4 | Como equipo de soporte, recupero una incidencia sin duplicar llamadas ni exponer datos | Un reinicio reconstruye estado mediante eventos y reconciliación; el cliente no interpreta la reconexión como llamada nueva. La pérdida de medios se informa honestamente. Probar caída de red, eventos atrasados, restauración y proveedor inaccesible; conservar correlación y auditoría sin contenido personal. |
| HU-C16 / E3–E4 | Como responsable, verifico qué acceso y acciones ocurrieron | Consulto actor, organización, línea interna, concesión, acción, resultado y correlación según mi ámbito. Probar denegación, revocación y vencimiento; impedir alteración retroactiva. Los logs generales no incluyen teléfonos, nombres, tokens, transcripciones ni audio. |
| HU-C17 / E4 condicionado | Como responsable de datos, ejecuto retención y borrado | Según política aprobada, elimino archivos y derivados afectados, preservando solo metadatos mínimos permitidos. Probar reintento, objetos huérfanos, acceso posterior, copias de respaldo y referencias CRM. La tarea informa comprobado, pendiente o fallido; no declara borrado completo por eliminar una sola fila. |
| HU-C18 / E5 | Como responsable operativo, autorizo una transición por línea | El inventario registra modo actual/objetivo, custodio, aprobación, ventana y contingencia; cada lote exige evidencia. Probar checklist incompleto: se bloquea la migración. No prometer reversión inmediata ni historial completo. Respetar DEC-07 y A01–A14. |

## 5. Reglas de negocio Connect

| ID | Regla y consecuencia verificable |
|---|---|
| RN-C01 | Autorización en servidor por identidad activa, organización, línea, acción, vigencia y estado del recurso, en cada operación sensible. La UI solo explica el resultado. No existe permiso por conocer un ID. |
| RN-C02 | Separar autenticación, concesión interna de línea, permiso de llamada del destinatario según Meta, consentimiento promocional y autorización de captura. Ninguno implica los demás. Conservar fuente, alcance y vigencia de cada evidencia aplicable. |
| RN-C03 | Una concesión temporal no entrega token Meta, PIN, sesión Business app ni dispositivo vinculado. Los clientes reciben únicamente la sesión de aplicación y credenciales efímeras del transporte cuando correspondan al diseño validado. |
| RN-C04 | Organización y línea forman parte del ámbito de cada comando y evento; el servidor las deriva/valida frente al recurso. No confiar en una organización enviada por el navegador. Separación lógica no significa producto multiempresa comercial aprobado. |
| RN-C05 | Un inicio/aceptación exige reserva atómica de operador y llamada y límites de línea verificados. Propuesta inicial: una llamada de voz activa por operador; confirmar la capacidad operativa como extensión de DEC-02. Nunca derivar capacidad de voz del número de dispositivos vinculados. |
| RN-C06 | Vencimiento natural no interrumpe la conversación conectada; prohíbe nuevos efectos ajenos a ella y conserva un contexto mínimo de finalización. La política de renovación, preconexión y cierre queda explícita en DEC-05 y en la máquina de estados. |
| RN-C07 | Revocación urgente, vencimiento natural, cierre de sesión y pérdida de red son eventos distintos. No imponer la misma transición a todos. DEC-05 define quién puede cortar una llamada y cómo se informa. |
| RN-C08 | Para la demostración de voz, DEC-02 aprobada: sin sesión de sede activa habilitada para la línea se ofrece solo a central; con ella se ofrece simultáneamente a central y sede. Cada candidato debe ser elegible; el primer aceptante gana de forma atómica y los demás dejan de sonar. Sesión abierta sin concesión vigente no habilita sede. No modifica CRM RN-80/81 ni aprueba automáticamente reglas de continuidad, horario o mensajería. |
| RN-C09 | Solicitar permiso Meta, recibir autorización y establecer la llamada son pasos separados. La interfaz usa los estados y vigencia observados por la integración, sin fijar en código ventanas o cuotas no respaldadas por evidencia vigente. Si la elegibilidad es desconocida se informa y no se presume permiso. |
| RN-C10 | Cada intento lógico lleva idempotencia y correlación. Duplicados/reintentos no duplican llamada, aceptación, captura, gestión ni actividad CRM. Los eventos fuera de orden no degradan un estado final confirmado a uno anterior. |
| RN-C11 | La existencia de un contacto no implica un teléfono disponible. Resolver identidad por referencias opacas y datos permitidos por la modalidad validada; no fabricar teléfono a partir de BSUID. Ante identidad insuficiente, impedir inicio y ofrecer corrección autorizada. |
| RN-C12 | El historial comercial debe diferenciar gestión manual y llamada originada en Connect, vinculadas por ID estable si representan la misma acción. Un resultado comercial no altera por sí solo estados técnicos, inscripción, consentimiento ni atribución original del lead. |
| RN-C13 | La ventana de mensajería, plantillas y baja promocional del CRM continúan aplicando. Abrir una llamada no se considera automáticamente apertura de ventana de mensajes. No usar mensajes de servicio como autorización de campaña o de llamada. |
| RN-C14 | Captura no equivale a transcripción, y transcripción no equivale a resumen ni a consentimiento. Cada función tiene permiso, estado, finalidad, retención y error propios. No mostrar “grabación íntegra” sin evidencia suficiente de integridad. |
| RN-C15 | Cualquier extracción automática produce sugerencias separadas de datos confirmados; el texto del prospecto es contenido no confiable, nunca instrucciones del sistema. No enviar datos reales a capas gratuitas de IA que no estén aprobadas para ese tratamiento. |
| RN-C16 | Ante caída CRM, Connect mantiene su operación autorizada solo si existe contexto suficiente y la política de identidad permite validarlo; encola sincronización idempotente. No afirma que la ficha fue actualizada hasta recibir confirmación. Una caída de la autoridad de acceso no concede permisos por defecto. |
| RN-C17 | Las métricas distinguen intento, ofrecida, contestada, conectada con medio, duración, fallo técnico, rechazo/no respuesta y cierre comercial. Excluir duplicados; separar origen app, CRM manual y Connect para no inflar RN-82. |
| RN-C18 | Nunca migrar una línea por aprobación documental. Requerir requisitos institucionales, elegibilidad probada, ventana, soporte y contingencia. La visión CRM impide migrar operación real antes del cierre de inscripciones a fines de febrero de 2027; cualquier excepción exige DEC-07. E2 con laboratorio no es esa migración. |
| RN-C19 | Información sensible y evidencias reales permanecen en almacenamiento institucional restringido. El repositorio público solo contiene datos sintéticos, contratos y resultados anonimizados. |
| RN-C20 | Grabación, acceso histórico, descarga y exportación requieren capacidades explícitas. Una concesión para llamar no implica poder consultar llamadas anteriores de la línea ni conservar acceso después del cierre. |
| RN-C21 | Una transferencia operativa de responsabilidad no implica transferencia de audio. Hasta validar técnicamente esta capacidad, cerrar y acordar una nueva llamada es un flujo distinto, sujeto a nuevos controles; nunca prometer continuidad transparente. |
| RN-C22 | La desactivación de IA solo desactiva automatismos IA. No elimina validaciones Meta, consentimiento promocional, trazabilidad ni controles de acceso. |

## 6. Flujos de referencia

### F-C01 · Saliente previa consulta por mensaje

1. El operador abre el contacto autorizado en el CRM y selecciona línea visible.
2. El CRM abre Connect con referencia de contexto y una identidad validable; no transmite credenciales Meta.
3. Connect comprueba concesión, capacidad y elegibilidad del destinatario. Si falta permiso Meta, muestra el proceso que la integración validada admite. El mensaje previo del prospecto no se interpreta como el permiso técnico sin evidencia.
4. El destinatario otorga o deniega ese permiso conforme al mecanismo Meta; se guarda su estado y procedencia. El operador solicita llamar solo cuando procede.
5. El servidor reserva y realiza un único inicio. El destinatario contesta o no contesta; aceptar el permiso previo no equivale a contestar la llamada.
6. Con audio establecido, el operador atiende. Si su permiso interno vence, termina esa conversación con controles mínimos.
7. Finaliza, registra resultado y seguimiento. Connect publica actividad idempotente; CRM confirma o queda pendiente. El operador no necesita repetir el inicio para corregir una nota.

### F-C02 · Entrante y disputa de aceptación

1. La integración autentica el evento y determina línea/organización; deduplica.
2. La política de ruta calcula candidatos autorizados, disponibles y con capacidad. Sin sesión de sede activa habilitada para esa línea, ofrece solo a central. Con una sesión de sede habilitada, ofrece simultáneamente a los elegibles de central y sede, según DEC-02 aprobada para la demostración.
3. La llamada se ofrece con contexto mínimo. Al aceptar se verifica de nuevo la concesión y se realiza una reserva atómica.
4. Solo el ganador obtiene el control operativo. Los demás dejan de sonar y ven “Atendida por otro operador” sin crear una segunda sesión de medios. La autorización se comprueba al aceptar aunque fuese válida al generar la oferta.
5. Si no existe agente, se registra no atendida y una tarea de seguimiento según política aprobada. No se promete buzón ni desvío telefónico que no estén validados.

### F-C03 · Acceso temporal a una sede

1. El supervisor autorizado identifica la persona, línea y acciones, explica motivo y periodo.
2. El servidor crea la concesión auditada; la persona accede con su propia cuenta.
3. La interfaz muestra vencimiento y capacidad efectiva, incluyendo restricciones de historial y archivos.
4. Al vencer se retiran las acciones nuevas; la llamada activa y su cierre siguen RN-C06. El siguiente acceso requiere otra concesión autorizada, no una renovación silenciosa.

### F-C04 · Evidencia opcional

1. Política aprobada determina si se permite audio, transcripción, resumen y quién puede consultarlos.
2. Se obtiene y registra el aviso/consentimiento requerido antes de capturar, mediante un procedimiento probado. La UI no inventa una locución automática.
3. Captura y procesamiento avanzan por estados independientes. Resultado parcial o fallo conserva su condición.
4. CRM recibe referencias autorizadas, no una URL de proveedor reutilizable. La corrección humana no borra la procedencia automática.
5. Retención y borrado se aplican también a derivados y referencias; quedan evidencias de ejecución sin conservar el contenido eliminado.

## 7. Requisitos no funcionales y puertas

| Aspecto | Objetivo / restricción | Verificación requerida |
|---|---|---|
| Aislamiento CRM | No tocar migración 0001 ni código/esquema congelado; integración por contratos | Revisión de diff y prueba de contrato con simulador antes de integrar CRM |
| Voz E2 | V01: 20 entrantes y 20 salientes controladas; ≥19/20 con audio bidireccional en cada dirección, fallas clasificadas | Evidencia por intento y red, sin completar métricas con estimaciones |
| Concurrencia E4 | V02: seis agentes/llamadas durante 20 minutos; verificar distribución por líneas | No confundir seis usuarios autenticados con seis medios concurrentes |
| Webhooks | Acuse rápido y procesamiento pesado fuera del receptor; CRM RNF-01 tiene objetivo <2 s | Definir presupuesto Connect en contrato, medir duplicados, reintentos y saturación |
| Experiencia | Base escritorio 1366×768; navegación por teclado y estados accesibles | Recorrido de llamada, permiso vencido y cierre con teclado y lector de pantalla |
| Privacidad | Sin PII/secreto en logs; almacenamiento privado; retenciones independientes | Revisión de muestras sintéticas, denegaciones de acceso y borrado |
| Disponibilidad | El 99% en horario laboral del CRM es objetivo documentado, no SLA heredado de voz | Aprobar SLO Connect después de E2; medir dependencia Meta/red/medios |
| Recuperación | Copia, restauración y reconciliación sin resucitar permisos revocados | R02 con tiempos reales; definir RPO/RTO después de ensayo y presupuesto |
| Calendario | Congelamiento CRM 14 y demo 16 de diciembre de 2026; migración real condicionada a DEC-07 | Backlog independiente y bloqueo explícito de tareas que requieran cambios CRM |

La retención propuesta de mensajes de 24 meses en CRM RNF-06 no autoriza conservar audio o transcripciones por ese plazo. La copia diaria con siete días del CRM RNF-07 tampoco sustituye un diseño de respaldo de medios. DEC-04 debe establecer plazos, acceso, finalidad, menores y tratamiento de copias antes de captura real.

## 8. Conciliación y decisiones bloqueantes

| Decisión | Brecha comprobada | Criterio de cierre |
|---|---|---|
| DEC-01 · Titularidad mensajería | CRM implementa/proyecta recepción y envío; Connect independiente podría duplicarlos | Un propietario por comando/evento, plan de transición por línea y contrato; preservar RN-16, RN-17, RN-19, RN-34 |
| DEC-02 · Ruta | CRM RN-80/81 prioriza sede y continuidad; la demostración de voz tiene una política aprobada distinta | Aprobado: solo central sin sesión de sede habilitada; central+sede simultáneas si existe, primera aceptación atómica. Pendiente: conciliación chat, continuidad, horario, excepciones y capacidad |
| DEC-03 · Captura | CRM IA contempla audio de mensajes como futuro; no voz transcrita | Aprobado: piloto de voz con historial y captura apagada. Habilitar captura más adelante requiere finalidad, política DEC-04 y evidencia técnica |
| DEC-04 · Acceso/retención | CRM permite lectura amplia de conversaciones; acceso por línea puede restringirla | Matriz histórica y actual, archivos, exportación, menores, plazos y borrado aprobados |
| DEC-05 · Revocación/cierre | CRM heartbeat/cuota chat no define llamada activa ni cierre temporal | Semántica por causa, permiso mínimo posterior y duración; pruebas de carrera |
| DEC-06 · Activos/costo | Elegibilidad, titularidad, cuenta y presupuesto no demostrados | A02–A05/A09, prueba con línea de laboratorio y techo de gasto aprobado |
| DEC-07 · Calendario | E5/E6 no pueden inferirse de horas estimadas; visión CRM pospone operación real | Fecha y condiciones de piloto real aprobadas sin vulnerar congelamiento/migración |
| DEC-08 · Identidad | Cuenta CRM no equivale a federación disponible | Contrato de identidad, claves, revocación, sesiones y funcionamiento independiente; simulador E2 si corresponde |

También deben reconciliarse RN-47 (“todo dato nuevo nace en CRM”) con Connect como origen técnico; HU-40/RN-45 manuales con actividad real idempotente; RN-82 con métricas de voz; y las cuotas/estados de chat con disponibilidad de voz. Estos son cambios documentales e integración futura, nunca cambios silenciosos al esquema congelado.

## 9. Definición de terminado documental

Cada historia debe vincularse al backlog, a una regla, al contrato o máquina relevante y a una prueba con resultado observable. No se acepta “funciona en interfaz” como prueba de autorización. Antes de E2 deben estar resueltos los bloqueantes de la prueba o aislados mediante simuladores explícitos; la validación simulada no acredita capacidades Meta. Antes de E5 deben cerrarse las decisiones operativas y de privacidad aplicables. Ninguna casilla de esta especificación representa una ejecución ya realizada.
