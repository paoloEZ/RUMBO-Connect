# Trazabilidad funcional y técnica

Cada fila vincula historias de [la especificación](funcional.md) con reglas, datos o transición del [dominio](dominio.md), operación del [contrato](../../contratos/), prueba y tarea del [backlog](implementacion.md). Las operaciones internas y políticas posteriores se identifican como tales para que el implementador delimite el primer simulador.

| HU-C | RN-C | Dato o transición | Operación o efecto verificable | Ensayo / tarea |
|---|---|---|---|---|
| 01, 03 | 01–04 | Actor, línea y concesión vigente | listarLineas, iniciarLlamada | P01 / C-003b |
| 02 | 01–04 | Concesión concedida con vencimiento | concederLinea y consultarConcesion | P01/P02 / C-006 |
| 04 | 05, 09–11 | Permiso del destinatario y salida reservada | consultarPermisoMeta, solicitarPermisoMeta, iniciarLlamada | P04, X03/X04 / C-004 |
| 05 | 05, 08, 10 | Oferta central o central+sede, propietario único | listarOfertasPropias, aceptarLlamada, rechazarOferta | E02, X08 / C-002 y C-006a en E2. C-006 repite la prueba en E3 |
| 06 | 05, 17, 21 | Sesión de medios y estado terminal | enviarOfertaMedios, obtenerRespuestaMedios, finalizarLlamada | V01, R01 / C-005 |
| 07, 08 | 06–07 | Expiración natural, cierre residual y revocación urgente | revocarConcesion, finalizarLlamada, registrarCierre | P02, X08 / C-006a en E2. P02/P03 / C-006 en E3 |
| 09, 10 | 10–13, 16 | Cierre, referencia de contacto y ventana con causa | registrarCierre y recibirEventoConnect, recibirEventoCRM | E01, X07 / C-007a y C-007b |
| 11 | 02, 14, 19 | Política de captura por llamada y evidencia de aviso | iniciarLlamada con audio y transcripción en falso, o prueba autorizada de captura | X11, D01 / C-008a |
| 12, 13 | 14–15, 20, 22 | Acceso a artefacto y revisión humana del texto | consultarArtefacto y descargarArtefacto; revisión de sugerencias posterior y condicional | D01/D03 / C-008b |
| 14 | 05, 17 | Presencia, preferencia y ocupación por llamada | cambiarDisponibilidad y lista de candidatos | V02 / C-009 |
| 15 | 07, 10, 16 | Reconciliación de reservas y entregas pendientes | Repetición y acuse de evento, restauración de persistencia | E01, R01/R02 / C-007a y C-009 |
| 16, 17 | 01, 14, 19–20 | Registro de auditoría, supresión y marca contra restauración | Auditoría y borrado internos, consulta posterior denegada | D03/D04, R02 / C-008b y C-009 |
| 18 | 18 | Modo de línea y acta de transición | Procedimiento operativo con responsable y contingencia | O01 / C-010a–c |

Para revisar permisos, usar también [identidad y privacidad](identidad-y-privacidad.md). Antes de ampliar el contrato, comprobar si la nueva capacidad pertenece al laboratorio, a la integración futura o al piloto institucional.
