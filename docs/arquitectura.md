# Arquitectura propuesta y decisiones

Estado de todas las ADR: propuestas pendientes de revisión. No son código implementado.

## ADR-001 · Servicio independiente e integración con Rumbo

Rumbo mantiene estudiantes/interesados, oportunidades y tareas. Conecta mantiene líneas, concesiones de acceso, sesiones, colas y evidencias de comunicaciones. Ningún servicio modifica tablas del otro. Evento versionado con organización, línea, llamada, correlación y tipo. Idempotencia por ID externo y tipo; reintentos con cola y reconciliación de eventos fuera de orden. Considerar BSUID: teléfono no siempre disponible.

## ADR-002 · WebRTC + Graph para la primera prueba

El backend custodia token Meta, verifica firma de webhooks y señala acciones vía Graph. El cliente usa WebRTC; evaluar servicio de medios y TURN. Un túnel HTTPS no transporta automáticamente todos los medios. SIP es alternativa a evaluar, no segundo camino implementado en paralelo. Probar grabación/transcripción en la modalidad elegida.

## ADR-003 · Identidad y permiso temporal

Para piloto integrado, Rumbo autentica; Conecta valida autorización firmada con vida corta, emisor, audiencia, organización y alcance. Definir claves, rotación y revocación. Consultar concesión vigente en cada operación sensible. No copiar cookies entre dominios ni usar token Meta en navegador. Futuro uso independiente requiere identidad propia o proveedor compartido.

Entidad propuesta `concesion_linea`: persona, organización, línea, acciones, inicio, vencimiento, otorgante, revocación y motivo. La sesión de llamada guarda la concesión que permitió iniciarla. Un vencimiento bloquea nuevas operaciones y preserva controles mínimos de la llamada activa y cierre acotado. Revocación urgente es una acción distinta con política explícita. Límites atómicos para evitar doble aceptación de llamada y carreras de revocación.

## ADR-004 · Captura y datos

La política institucional habilita por llamada audio/transcripción y aviso. Descargar resultados con reintentos, almacenar privados y emitir referencias al CRM. No pasar URLs Meta ni tokens al usuario. Acceso mediante backend con autorización o URL propia corta. Registrar integridad, retención, borrado y auditoría sin contenido sensible. La grabación no implica transcripción; cada función tiene eventos y configuración propios.

## ADR-005 · Transición por línea

Inventario con modo actual y objetivo. Calling API no se presupone compatible con conservar Business app. Una migración requiere ventana, respaldo permitido, atención alternativa y validación de recuperación. No prometer importar todo el historial ni regresar instantáneamente. La recuperación del número y su titularidad siguen siendo necesarias aunque no exista teléfono encendido para operar la API.

## Decisiones abiertas antes de código

- Stack de medios, hosting y política de TURN tras prueba de red.
- Rol que concede acceso; acciones concedibles y duración de cierre.
- Retención y aprobación de grabación/transcripción.
- Contrato de autenticación y revocación entre servicios.
- Qué parte de mensajería pertenece a Conecta y cómo evitar doble webhook o doble envío durante transición.
- Marca definitiva, licencia y propiedad intelectual. El repositorio ya está confirmado. Consultar el [registro vigente](diseno/decisiones.md).
