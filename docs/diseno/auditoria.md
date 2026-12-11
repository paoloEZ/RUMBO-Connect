# Línea base de diseño · revisión 1

Corte de auditoría del 10 de diciembre de 2026. El 11 de diciembre el responsable de producto aprobó preparar D0–D6 y diseñar E2 aislada con un CRM simulado. La revisión estática comprende los documentos versionados de Connect (incluido el informe v0.2), instrucciones, especificaciones, código y migración del CRM. No se accedió a cuentas institucionales. Los artefactos externos de visión y wireframes del CRM no pudieron inspeccionarse. Los resultados históricos de pruebas de otros autores requieren reproducción en su respectiva etapa.

| Referencia inmutable | Alcance observado |
|---|---|
| [Connect 2fa655f370c48b84b5c505b70c02a7326b30e03d](https://github.com/paoloEZ/RUMBO-Connect/tree/2fa655f370c48b84b5c505b70c02a7326b30e03d) | 26 archivos iniciales. Informe v0.2, marca, diagramas de flujo, permisos y esfuerzo, plan, A01–A14 y matriz de aceptación. Sin servicio ejecutable. |
| [CRM d6a434e7a7cbcec6b33cbaabc31f5fb7aef7c79b](https://github.com/paoloEZ/CRM-RUMBO/tree/d6a434e7a7cbcec6b33cbaabc31f5fb7aef7c79b) | En main, backend FastAPI con salud y autenticación, frontend React y esquema PostgreSQL v1.6 en migración 0001. |
| [CRM #14, f3871cb175994be6ef01484129bf96daa029c8d0](https://github.com/paoloEZ/CRM-RUMBO/tree/f3871cb175994be6ef01484129bf96daa029c8d0) | Desarrollo aparte: desafío, firma de webhook de mensajería y prueba de conexión. |
| [CRM #16, bfbe7eb97f0152e1e47cccda714a178f768c0626](https://github.com/paoloEZ/CRM-RUMBO/tree/bfbe7eb97f0152e1e47cccda714a178f768c0626) | Recepción y persistencia de mensajes, identidad y deduplicación sobre el trabajo anterior. Las PR no constituyen capacidad disponible en el commit de main. |

## Identidad comprobada en el CRM

1. La interfaz envía las credenciales al backend. La contraseña se compara mediante Argon2id. El backend emite la cookie rumbo_sesion firmada con HMAC-SHA256, HttpOnly, SameSite=Lax y Secure en producción.
2. Cada petición protegida valida firma y caducidad, vuelve a consultar al usuario y aplica su estado y rol. El token contiene usuario, rol, vencimiento y versión. La vigencia es 12 horas con renovación al alcanzar la mitad.
3. El cierre borra la cookie del navegador. El modelo actual carece de una sesión persistente revocable por identificador y de audiencia/alcances de línea para Connect. Una respuesta 401 devuelve la interfaz a estado anónimo. Diseñar la continuidad de voz independientemente de la sesión de navegación.
4. La configuración del servidor custodia los secretos de firma. La propuesta requiere que el backend de Connect custodie por separado los secretos Meta y la autenticación entre servicios. La firma del CRM no se reutiliza para autorizar llamadas.

Fuentes del commit CRM indicado: `backend/app/main.py`, `backend/app/nucleo/autenticacion.py`, `backend/app/nucleo/tokens.py` y `backend/migraciones/sql/0001_esquema_inicial.sql`.

## Diferencias que afectan al diseño

| Fuente del CRM | Hecho o regla | Resolución propuesta para Connect |
|---|---|---|
| AGENTS y backend | El árbol descrito incluye componentes de mensajería de PR. | Fijar commit por prueba. Mantener un único receptor responsable por tipo de evento. |
| Especificación HU-36, HU-40/RN-45 | Administrar líneas y registrar manualmente una gestión de llamada. | Representar ejecución, resultado y correlación externa. Conservar procedencia de cada registro. |
| RN-80/81 y RN-08 | Atención por sede, desborde opcional y reasignación de chats por desconexión. | Política de voz separada. Un corte de presencia no transfiere una llamada establecida. |
| RN-19, RN-16 y RN-34 | Coexistencia app/API, ventana basada en último mensaje entrante y consentimiento de campañas. | Inventariar modo por línea. Registrar por separado evento de ventana por llamada, permiso para llamar y consentimiento de campañas. |
| Modelo lógico y migración | 43 tablas y 4 vistas. Usuario-sede carece de vigencia. Campo de gestión manual y metadatos de archivo insuficientes para voz. | Modelo propio y referencias opacas. BSUID puede existir sin teléfono. Verificar organización y línea al resolver una identidad. |
| Diseño IA §3 y visión | El diseño más reciente sitúa IA en backend. Transcribir notas de voz no prueba captura de llamadas. | Diferenciar artefactos. Presupuestar captura, transcripción y mensajería por separado. |
| Experiencia | Bandeja, ficha e identidad visual documentadas. Parte de la referencia editable es externa. | Mantener wireframes locales accesibles, navegación por teclado y controles de audio por rol. |
| Backlog y visión | El resumen del backlog difiere de su tabla. Congelamiento 14/12 y demo 16/12/2026. La visión prevé migración operativa después del cierre de inscripciones, hacia fines de febrero de 2027. | Conciliar con el generador del CRM y producto cuando corresponda. E2 usa su propio simulador. DEC-07 rige el paso al piloto. |

No hay evidencia operativa para afirmar capacidad de doce líneas, seis conversaciones de voz simultáneas, captura íntegra, coste por contacto ni habilitación de Calling API en la cuenta. La estimación E0–E6 de 196–308 horas es preliminar y excluye esperas externas. La revisión de E2 debe registrar las desviaciones que afecten al costo o al calendario.
