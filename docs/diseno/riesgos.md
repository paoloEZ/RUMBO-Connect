# Riesgos y responsables

| Riesgo y señal observable | Efecto | Respuesta y condición de reanudación |
|---|---|---|
| El número disponible está en coexistencia o carece de habilitación de voz. | Prueba externa bloqueada. | Administrador Meta verifica modo y elegibilidad de un activo de prueba separado. Continuar pruebas del contrato local. |
| Configurar el callback sobre los activos de la demo interrumpiría la mensajería existente. | Pérdida o doble procesamiento de eventos. | Integración identifica propietario por app y tipo de evento antes de habilitar tráfico. Evidencia de independencia en E2. |
| HTTP funciona pero se pierde audio en NAT, red móvil o red restringida. | Llamada aparentemente atendida sin audio útil. | Redes mide voz en dos sentidos, ruta ICE y pérdidas. Repetir con relay o topología candidata y registrar coste. |
| Dos funcionarios aceptan la misma oferta. | Dos intentos de respuesta, historial duplicado. | Backend reserva llamada y operador en transacción. QA prueba concurrencia, vencimiento entre oferta y aceptación y retiro del timbrado. |
| El CRM temporalmente no acepta eventos o no reconoce el contacto. | Historial incompleto o asociado a otra persona. | Integración conserva eventos pendientes, restringe el ámbito de identidad y reconcilia sin inferir teléfono. |
| Política de captura ausente, resultado parcial o enlace vencido. | Exposición o archivo incompleto. | Responsable de datos mantiene captura apagada, valida aviso y retención antes de habilitar, marca estados por artefacto. |
| El gasto o la concurrencia exceden lo autorizado. | Interrupción operativa o coste sin techo. | Finanzas y Sistemas miden consumo, detienen pruebas al umbral acordado y revisan antes de ampliar. |
| Una sede depende del acceso móvil actual o su historial. | Interrupción durante transición real. | Responsable de sede documenta custodio, ventana, vía de atención temporal y recuperación probada antes de E5. |
| El calendario de Connect compite por recursos del CRM. | Riesgo para la demo o campaña vigente. | Producto aísla E2 y asigna capacidad independiente. DEC-07 gobierna fechas de E5. |
