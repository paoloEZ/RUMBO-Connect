# Identidad, permisos y custodia

Perfil propuesto para el diseño v0.1.0. En E2 el emisor y los actores son sintéticos. El contrato OpenAPI usa una credencial bearer personal de laboratorio. La cookie web descrita abajo es candidata para la interfaz integrada. DEC-08 debe fijar el mecanismo definitivo al integrar identidad institucional.

| Credencial o evidencia | Emisor y consumidor | Comprobación y ciclo de vida |
|---|---|---|
| Sesión web integrada propuesta | Backend de acceso y navegador | Cookie segura, HttpOnly, restricción de sitio, protección CSRF en cambios de estado y origen permitido. Rotar al autenticar o cambiar privilegios, invalidar al salir. Aplicar MFA institucional a otorgantes y administradores en el diseño de integración. |
| Aserción de identidad para Connect | Emisor de confianza → backend de Connect | Verificar firma con algoritmo permitido y clave vigente, emisor, audiencia exacta, organización, sujeto y tiempos. Rechazar claves desconocidas. En intercambio de un solo uso, consumir identificador una sola vez. El rol recibido se limita por los permisos locales. |
| Credencial de entrega de eventos | Servicio de integración → receptor CRM simulado | Identidad de servicio y audiencia de ese receptor, alcance de entrega, transporte TLS. Revalidar organización para el recurso. Rotar con breve solapamiento de claves y revocar la comprometida. |
| Secreto de aplicación y token de Meta | Almacén institucional → adaptador backend | Separación por entorno, referencia opaca en configuración, acceso restringido y rotación con propietario. Verificar firma de callback sobre bytes originales antes de confiar en el contenido. Un desafío de suscripción superado no autentica posteriores entregas. |
| Acceso de medios y TURN | Servicio autorizado → participante de la llamada | Emitir credenciales efímeras restringidas al uso necesario. No persistir SDP, candidatos ICE, tokens ni URL de descarga en historial. |
| Permiso del destinatario | Plataforma de WhatsApp → adaptador de voz | Comprobar ámbito línea/destinatario, estado y vigencia según capacidad demostrada. Registrar procedencia y resultado. Conservar por separado las decisiones de marketing y de captura. |
| Concesión de línea | Autoridad de Connect → motor de autorización | Asociar organización, persona, línea, acciones, inicio y fin. Consultar cada operación, incluso desde otra pestaña. El vencimiento preserva solo los controles previstos para la llamada en curso y su cierre. |

## Decisión en servidor

1. Validar credencial y obtener organización y actor del contexto verificado. Acotar la consulta por organización antes de revelar la existencia del recurso.
2. Resolver línea y acción solicitada. Verificar usuario activo, concesión, vigencia, estado de llamada y propietario según el comando. Para salidas, verificar permiso del destinatario y capacidad de línea. Para lecturas de archivos, añadir política vigente, finalidad y alcance de lectura.
3. En una aceptación concurrente, reevaluar estado y concesión al asignar propietario. Guardar la transición y entrega pendiente de forma atómica. El perdedor recibe un resultado determinista y su interfaz detiene el timbrado.
4. Auditar resultado, actor opaco, línea, acción, hora y correlación. Limitar intentos por usuario, servicio y organización. Separar auditoría restringida de métricas agregadas; aplicar censura también a trazas de error y registros de proxies.

## Finalidad y acceso

El historial mínimo contiene referencia de llamada, dirección, resultado, tiempos y operador de atención cuando corresponde. Mostrarlo exige permiso de consulta de la ficha y la organización. Para el piloto aprobado con captura apagada, la aplicación desactiva ambas solicitudes, conserva el historial mínimo y muestra el estado de captura. No genera sustitutos de audio o texto. El acceso a la ficha nunca concede por sí solo reproducción, descarga, exportación o eliminación de evidencias.

Mientras DEC-04 esté pendiente, no hay plazo institucional de conservación de audio ni roles autorizados para descargarlo. Antes de habilitar captura, documentar autoridad, finalidad, aviso/alternativa, menores, destinatarios, residencia, conservación por tipo, copias y derecho de acceso o retiro. Ante revocación, bloquear nuevos accesos, invalidar enlaces propios vigentes en la medida permitida por el mecanismo elegido y auditar la decisión. Preferir entrega mediada por backend si la institución exige revocación inmediata. Un objeto descargado previamente queda fuera del control técnico de ese enlace.

El procedimiento de borrado marca el artefacto pendiente, elimina la copia primaria y derivadas, registra resultado mínimo y verifica que una restauración reprocese las marcas de supresión. Si existe una obligación de preservación aprobada, documentar excepción, autoridad, plazo y acceso reducido. Ensayar antes de E5 con objetos enteramente ficticios.

## Controles de aceptación

| Ensayo | Observación exigida |
|---|---|
| Token vencido, audiencia incorrecta o clave revocada | Rechazo verificable sin datos de la ficha. |
| Credencial válida de otra organización o concesión para línea diferente | Ningún dato de llamada o archivo y ninguna notificación de timbrado. |
| Sale un operador con llamada activa, expira su concesión o se desactiva su usuario | Probar los tres casos por separado. DEC-05 debe dar respuesta a cierre voluntario y baja urgente. La expiración natural cumple P02. |
| Reenvío por fallo de red con mismo identificador y diferente contenido | Registrar conflicto sin ejecutar una segunda acción. |
| Se abre el historial con captura apagada o sin alcance de lectura | Historial mínimo disponible según autorización y ausencia de contenido o enlaces de archivo. |
| Rotación de claves o caída del emisor | Medir ventana de validez y recuperación. No aceptar un emisor nuevo por simple disponibilidad de red. |
