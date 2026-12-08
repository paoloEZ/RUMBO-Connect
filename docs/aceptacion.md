# Matriz de aceptación propuesta

Estos son objetivos, no pruebas ejecutadas. Acordar en E1 el entorno, muestras y evidencia.

| ID | Caso | Resultado esperado |
|---|---|---|
| V01 | 20 llamadas entrantes y 20 salientes controladas | ≥19/20 en cada dirección con audio bidireccional; toda falla clasificada |
| V02 | Seis agentes/llamadas durante 20 minutos | Sin audio unidireccional atribuible al sistema |
| P01 | Usuario, organización o línea incorrectos | Operación denegada en backend |
| P02 | Permiso vence durante llamada | Continúa llamada; no inicia otra; cierre acotado |
| P03 | Revocación urgente | Conducta documentada y auditada, probada independientemente de vencimiento |
| P04 | Sin grant Meta válido donde sea requerido | No se inicia llamada saliente |
| E01 | Webhook duplicado, retrasado o fuera de orden | Historial consistente, sin duplicados; reconciliación verificable |
| E02 | Dos agentes aceptan a la vez | Un único propietario de llamada |
| D01 | Audio y transcripción activados | Aviso y resultados verificados por separado; calidad revisada |
| D02 | URL vencida / reinicio del proceso | Recuperación, reintento y copia íntegra |
| D03 | Usuario sin permiso de audio | No puede consultar ni descargar archivo |
| D04 | Vence retención | Borrado verificable y metadatos mínimos según política |
| R01 | Cambio Wi-Fi/datos y reconexión | Se observa pérdida/corte; no se anuncia grabación íntegra si está incompleta |
| R02 | Restauración de copia | Recupera datos y estado; procedimiento y tiempo medidos |
| O01 | Cinco días hábiles de piloto real | Acta Dirección/Sistemas antes de expandir |

Medir antes/después: tiempo para habilitar acceso, primera respuesta, llamadas atendidas, seguimiento completo, errores y costo por contacto atendido. No interpretar diferencias como causalidad sin considerar campaña y época. Nunca rellenar resultados con valores estimados.
