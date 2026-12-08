# Conciliación con CRM Rumbo

Base revisada: `d6a434e7a7cbcec6b33cbaabc31f5fb7aef7c79b`. Plan de cambios, sin modificación del CRM.

| Fuente | Regla actual / brecha | Propuesta |
|---|---|---|
| AGENTS/README | Mezcla estado y referencias de trabajo en revisión | Distinguir main, PR y futuro; enlazar contratos |
| Especificación RN-19 | Coexistencia app/API | Modalidad por línea; transición autorizada para llamadas |
| RN-80/81 | Equipo de sede primero y desborde opcional | Central primero con excepciones; requiere decisión operativa |
| HU-36 | Administración de líneas | Concesiones por persona, acción, línea y tiempo |
| HU-40 / RN-45 | Registro manual de llamada | Distinguir manual de llamada real con ID externo y estados |
| RN-16 y RN-34 | Ventana/plantillas y consentimiento | Mantener; permiso de llamada es concepto separado |
| Modelo/esquema | v1.6 congelada en migración 0001 | Diseñar entidades propias y referencias; migración nueva |
| Diseño IA | Asistencia y audio de mensajes | Separar transcripción de llamada, resumen e IA de respuesta |
| Experiencia | Bandeja y ficha | Selector de línea, cola, permiso, llamada activa y cierre |
| Backlog/demo | Fechas comprometidas | Conecta aparte; usar generador/plantilla para cambiar backlog CRM |
| Guías | Conexión mensajería | Añadir voz, migración, recuperación y soporte |

PR 1: alcance y reglas. PR 2: contratos, datos, seguridad y UI. PR 3: backlog y operación. Implementación posterior por etapa con pruebas en Docker cuando corresponda. No editar archivos generados manualmente ni declarar como hecha una tarea cuyo PR no se integró.

Resolver con Dirección la diferencia entre ocho operadores organizados por parejas en la documentación y hasta seis concurrentes según la operación descrita. Ocho sedes no equivale a doce líneas: construir el mapa de correspondencia.
