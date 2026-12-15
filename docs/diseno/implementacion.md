# Backlog de implementación y protocolo de aceptación

Cada fila se asigna a un rol responsable. El agente coordinador abre una rama por tarea, indica los criterios del [catálogo de aceptación](../aceptacion.md) y registra evidencia y revisión. P0 bloquea la prueba o la seguridad, P1 completa el piloto, P2 corresponde a expansión. Los identificadores C-001–010 provienen del [plan vigente](../plan.md). La tabla desglosa ese trabajo. Las dependencias son condiciones de entrada, no fechas prometidas.

| Tarea | Etapa / prioridad / rol | Depende de | Entrega verificable |
|---|---|---|---|
| C-001a | E0 / P0 / responsable Meta | A02–03 | Inventario privado de titularidad, modo, capacidad y recuperación; publicar solo alias sintéticos. |
| C-001b | E0 / P0 / Finanzas y Sistemas | C-001a, A04–05 | Autorizar activo de prueba y techo por proveedor. Registrar parada por gasto o indisponibilidad. |
| C-002 | E1 / P0 / Producto | DEC-02 | Tabla de asignación para central, sede habilitada y ausencia de operadores. Validar con Operación. |
| C-003a | E1 / P0 / Integración | contrato v1 en esta rama | Primera tarea local. Construir receptor CRM ficticio con reloj controlable, dos organizaciones, una línea de prueba y dos operadores. Verificar llamada terminada, duplicado sin duplicar historial y denegación entre organizaciones. Completar C-003c como parte de la entrega. |
| C-003c | E1 / P0 / Implementador de integración | contrato v1 en esta rama | Versionar un único comando local con herramientas y versiones fijadas. Validar ambos OpenAPI 3.1 y sus referencias, compilar las definiciones JSON Schema 2020-12 y ejecutar cada fixture del índice con su veredicto esperado. El comando debe funcionar desde un checkout limpio tras la instalación documentada, imprimir el resultado por caso y devolver código distinto de cero ante discrepancias. Ejecutarlo al revisar cambios en contratos o fixtures. |
| C-003b | E1 / P0 / Seguridad | C-003a | Emisor de prueba, permisos mínimos y auditoría. Probar P01 y P04 con expiración controlable. |
| C-004 | E2 / P0 / Integración Meta | C-001b, C-003b, A09 | Registrar señalización entrante/saliente, permiso del destinatario, rechazos y cierre con datos sanitizados. |
| C-005 | E2 / P0 / Voz y redes | C-004 | Comparar redes y rutas de medios. Grabar métricas agregadas y clasificar cada fallo de V01/R01. Proponer ADR con coste y reproducibilidad. |
| C-006a | E2 / P0 / Implementador de backend | C-003b, DEC-02. Para la variante externa de X08, C-004 y los controles de preparación de E2 | Usar identidad y concesiones sintéticas con reloj controlable. Verificar en servidor actor, organización, línea, acción y vigencia. Aplicar timbrado de central o central y sede según elegibilidad. Al aceptar concurrentemente, revalidar y asignar un único dueño de forma atómica, devolver conflicto al otro operador y retirar ofertas. Ensayar expiración durante llamada, controles mínimos del titular y cierre dentro de un plazo de laboratorio documentado, con nuevas operaciones bloqueadas. Evidencia X08 para P01/P02 y E02 en el alcance de laboratorio. |
| C-007a | E2 / P0 / Integración | C-003a | Someter receptor simulado a duplicados, desorden, caída y recuperación. Un único historial por llamada, E01. |
| C-008a | E2 / P1 / Voz y privacidad | C-004, DEC-03/04 para captura | Medir disponibilidad de resultados separados y recuperación de URL. Si falta autorización, registrar bloqueo de esta prueba y mantener captura apagada. |
| C-006 | E3 / P0 / Backend y seguridad | C-006a, DEC-05/08 | Completar el ciclo de concesiones temporales con otorgantes y ámbitos autorizados, identidad institucional, plazo de cierre aprobado y revocación urgente o baja de usuario. Repetir P01/P02 y E02 con ese modelo y validar P03. |
| C-007b | E3 / P1 / Integración | C-006, C-007a, DEC-01 | Adaptador autorizado de entrega y reconciliación. Confirmar identidad sin teléfono y registrar cierre con permisos. |
| C-008b | E3 / P1 / Privacidad y plataforma | C-008a, DEC-04 | Custodia privada, aviso y controles de lectura, eliminación y recuperación. Evidencia D01–04. |
| C-009 | E4 / P0 / QA y redes | C-005, C-006, C-007b y alcance de captura acordado | Repetir V01, ejecutar V02 con seis agentes por veinte minutos, R01/R02 y controles de acceso. Medir coste real del escenario. |
| C-010a | E5 / P0 / Dirección y soporte | C-009, DEC-07, A06–14 pertinentes | Aprobar o rechazar transición de una línea, ventana, responsable, contingencia y restauración. |
| C-010b | E5 / P1 / Operación | C-010a | Cinco días hábiles con incidencias, tiempos y seguimiento. Firmar acta O01. |
| C-010c | E6 / P2 / Dirección y plataforma | C-010b y acta por lote | Expandir 1 → 3 → 6 → 12 con nueva capacidad y cobertura confirmadas. Detener ante pérdida de llamadas, privacidad o gasto fuera de umbral aprobado. |

## Protocolo común de prueba

- Congelar versión del contrato, commit, reloj UTC, topología y modo de captura. Asignar identificador único al ensayo y al escenario. Usar alias como org-a/linea-a/agente-a dentro de las pruebas. El destinatario de una prueba externa requiere autorización separada.
- Por criterio anotar precondición, secuencia, resultado esperado, observado, denominador, responsable, hora, limitaciones, evidencia sanitizada y veredicto (aprobado, fallido, bloqueado o no ejecutado). Un ensayo simulado demuestra solo el comportamiento del componente simulado.
- Para E01 reproducir terminal antes de inicio, repetir el mismo evento y reiniciar el consumidor antes del acuse. Además de contar filas, comprobar propietario, estado final y que el contador de ventana solo avance con el evento aplicable. Para E02 aceptar en paralelo desde dos sesiones y verificar un único propietario, una respuesta de conflicto y auditoría.
- Para P02 avanzar el reloj durante la llamada. Comprobar que el titular la finalice, documente el cierre y reciba denegación al llamar de nuevo. Para P03 ensayar baja por seguridad y verificar la política acordada incluso tras reconectar.
- Para D03 cubrir operador de otra sede, otra organización, misma línea sin alcance, supervisor y enlace caducado. Para D04 vencer una política de prueba y restaurar copia aislada. Comprobar que el objeto borrado no vuelva a estar disponible.
- Para R02 interrumpir la entrega entre persistencia y acuse. Restaurar almacenamiento, reanudar reintentos y cotejar eventos pendientes y procesados. Registrar tiempo y pérdida observada. En O01 reportar llamadas elegibles, atendidas y fallidas por dirección junto a coste y casos con seguimiento completo.
- Dejar sin marcar los criterios que aún dependan de autorización, proveedor o infraestructura. El responsable firma el paso a la siguiente etapa con incidencias abiertas y condiciones de repetición.
