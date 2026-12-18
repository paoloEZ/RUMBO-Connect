# Registro de decisiones · 11 de diciembre de 2026

**Aprobado por producto.** Repositorio independiente RUMBO-Connect, publicado con identidad institucional anónima. Informe v0.2 como documento rector. D0–D6 en rama documental. E2 aislada del CRM mediante simulación. Congelamiento y demostración del CRM protegidos. La concesión temporal habilita la línea desde la cuenta personal, con comprobación en servidor. Al vencer naturalmente durante una llamada, el operador puede terminarla y registrar el cierre. Las credenciales Meta quedan bajo custodia del servidor.

Las ADR-001 a ADR-005 en [arquitectura](../arquitectura.md) describen alternativas y consecuencias. La aprobación del diseño autoriza especificarlas. La tabla distingue las decisiones de la demo y las que requieren aprobación independiente.

| ID | Decisión y recomendación para evaluar | Quién resuelve y cuándo | Alternativa / consecuencia si se aplaza |
|---|---|---|---|
| DEC-01 | CRM propietario de mensajes, Connect propietario de voz. Definir distribución de webhook y único escritor de cada evento. | Sistemas CRM y Connect, antes de integración real | Centralizar el ingreso en un distribuidor institucional. E2 usa receptor simulado. |
| DEC-02 · aprobada para demo | Solo central cuando la sede carece de sesión habilitada. Con sesión habilitada de sede para esa línea, avisar simultáneamente a central y sede. Una única aceptación atómica determina el responsable. | Producto, 11/12/2026 | Alcance de voz entrante. Retirar el aviso a los demás y verificar dos aceptaciones concurrentes. Revisar expansión tras la demo. |
| DEC-03 · aprobada | Se permite un piloto de voz con historial y captura apagada. Registrar resultado y seguimiento sin registrar audio ni transcripción. | Producto, 11/12/2026 | Una falla de captura se documenta y no impide por sí sola avanzar. Habilitarla posteriormente requiere DEC-04 y pruebas específicas. |
| DEC-04 | Política por finalidad, destinatarios, aviso, menores, descargas, caducidad, destrucción y respaldo. | Autoridad de datos y Dirección antes de capturar | Mantener captura desactivada. Los 24 meses sugeridos para mensajes no fijan retención de voz. |
| DEC-05 | Definir otorgante, alcance de cierre, duración, revocación urgente, desconexión y baja. Evaluar terminar llamada o transferir a supervisor autorizado. | Seguridad y Operación antes de integrar permisos reales | En laboratorio simular ambas políticas. Denegar nuevas acciones y auditar en todo caso. |
| DEC-06 | Confirmar dueño de app, activo de prueba, titularidad, elegibilidad, capacidad y tope de gasto. | Sistemas, administrador Meta y Finanzas antes de tráfico externo | Trabajar solo con escenarios locales mientras falte acta. |
| DEC-07 | Confirmar si cierre de inscripciones condiciona E5 y acordar criterios y fecha de transición. | Dirección CRM y Telemarketing antes de E5 | Mantener operación actual y E2 en laboratorio. |
| DEC-08 | Emisor confiable y revocación entre servicios. Probar credenciales limitadas por audiencia y alcance. | Seguridad y Sistemas antes de integración con identidad real | Proveedor de identidad común o intercambio de credencial de un solo uso. Simular en E2. |
| DEC-09 | Elegir ruta de medios, alojamiento y TURN según conectividad y coste observados. | Arquitectura y Sistemas al cierre de E2 | Probar alternativa SIP o servidor de medios solo ante un fallo identificable o beneficio medible. |
| DEC-10 | Confirmar licencia y marca definitiva para distribución. | Titular del proyecto antes de reutilización comercial | Conservar marca provisional y registrar decisión antes de distribuir. |

Para cambiar un estado, registrar fecha, rol que aprueba, alternativa elegida, alcance, evidencia publicable y documentos afectados. Las aprobaciones privadas se referencian por identificador de acta. Los secretos y las actas con datos personales se custodian fuera del repositorio.

## Elección técnica provisional del laboratorio · 15 de diciembre de 2026

Implementación eligió Node.js 24.11.0 y SQLite para C-003a, con Ajv y Swagger Parser para C-003c. SQLite permite persistir evento y proyección atómicamente en un archivo local. Node incluye HTTP, SQLite y un ejecutor de pruebas, lo que reduce la instalación en Windows. Las versiones, la justificación y los comandos están en la [guía del laboratorio](../laboratorio.md). DEC-09 sigue pendiente de los ensayos de medios.

El 18 de diciembre de 2026, C-003b añadió un emisor local con credenciales sintéticas HMAC y audiencias separadas. La política de prueba distingue la concesión del operador del permiso simulado del destinatario. Esta elección permite controlar su vencimiento con un reloj de prueba y auditar decisiones sin guardar credenciales. La decisión institucional DEC-08 sigue pendiente.

Para C-006a se aplicó el perfil de laboratorio de DOM-05. El cierre vence cinco minutos después del fin confirmado por el adaptador sintético. La revalidación y la asignación se ejecutan dentro de una transacción SQLite, con la decisión y su resultado en auditoría. El plazo institucional sigue sujeto a DEC-05.

Para C-007a se prueba el límite de persistencia del receptor en dos puntos. Un fallo previo al `COMMIT` revierte evento, clave y proyección. Una caída posterior al `COMMIT` permite reconocer el reenvío como duplicado tras abrir el mismo archivo. Los fallos se inyectan en pruebas locales. El conteo de ventanas usa una vista de evidencia aplicable simulada separada del historial de llamadas.

X11 en su variante simulada comprueba DEC-03 con captura apagada. El arnés entrega al receptor las instantáneas del motor local mediante el contrato v1 y coteja una actividad de historial tras repetir el evento. El adaptador de C-007b y las decisiones institucionales sobre captura se conservan como trabajo posterior.
