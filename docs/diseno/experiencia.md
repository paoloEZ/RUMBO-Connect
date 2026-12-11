# Experiencia de operador y sistema de diseño

Versión documental: 0.1. Estado: propuesta revisable; wireframes de baja fidelidad, sin interfaz implementada. Incorpora DEC-02 aprobada para ruta de la demostración y DEC-03 aprobada para piloto con historial y captura apagada. Depende de [funcional](funcional.md), las demás decisiones y los resultados de E2. Las etiquetas visuales no sustituyen los estados canónicos de [dominio y máquinas](dominio.md).

## 1. Canal y principios

Se propone una aplicación web para escritorio como primer cliente. Reduce instalación y permite compartir el flujo con el CRM. E2 debe probar navegador, permisos de micrófono, dispositivos de audio, redes y medios; no se garantiza recepción fiable en segundo plano, pantalla bloqueada o móvil hasta medirla. La app móvil nativa y la instalación como PWA son evaluaciones posteriores, no dependencias del piloto.

Una sesión de usuario Connect no se presenta como dispositivo vinculado de WhatsApp. La interfaz habla de “Acceso a línea”, “Permiso para llamar” y “Captura de esta llamada” para evitar mezclar tres autorizaciones distintas. “En línea” por sí solo no demuestra que una persona pueda recibir voz.

La persona debe reconocer, antes de cualquier efecto, desde qué línea actúa, a quién llama, con qué permiso y si se capturará información. El flujo conserva la llamada mientras navega por el contacto, sin recargar ni desmontar su contexto de medios. Cambiar una ruta no debe parecer equivalente a terminar.

## 2. Inventario de pantallas

| ID | Pantalla / usuarios | Contenido y acciones | Historia |
|---|---|---|---|
| C01 | Acceso y contexto / todos | Identidad personal, organización autorizada, errores de acceso, reautenticación | HU-C01 |
| C02 | Puesto de atención / operadores | Línea, disponibilidad, permisos, cola y contexto del contacto | HU-C03, C05, C14 |
| C03 | Preparar saliente / operador | Destinatario, línea, permiso Meta, capacidad y captura opcional | HU-C04 |
| C04 | Llamada activa / operador | Estado de medios, controles, duración y aviso de vencimiento | HU-C06, C07 |
| C05 | Cierre / operador | Resultado, propósito, nota, seguimiento y sincronización CRM | HU-C09, C10 |
| C06 | Concesiones / supervisor | Persona, línea, acciones, tiempo, motivo, revocación | HU-C02, C08 |
| C07 | Historial y evidencia / autorizado | Actividad, audio/transcripción separados, procedencia y acceso | HU-C10–C13 |
| C08 | Operación / supervisor y soporte | Cola, ocupación, salud técnica y fallas sin contenido privado por defecto | HU-C14–C16 |
| C09 | Política y transición / responsable autorizado | Captura/retención y puertas por línea; sin credenciales en pantalla | HU-C17, C18 |

El CRM puede abrir C03/C07 desde la ficha con contexto autorizado. Connect también debe poder mostrar un error autónomo si ese contexto no puede validarse. En E2, usar contexto de laboratorio y simulador CRM; no presentar esa maqueta como integración real.

En el piloto aprobado, audio, transcripción y resumen permanecen apagados; C07 contiene historial y resultado sin esos archivos. C09 muestra la política vigente, pero no permite activar captura sin una aprobación posterior. La ausencia de grabación no bloquea ese piloto.

## 3. Wireframes

Los ejemplos contienen nombres de líneas ficticios, no sedes reales. Las notas entre corchetes son controles; los mensajes de estado deberán provenir del servidor o del medio observado.

### C02 · Puesto de atención, base 1366×768

```text
┌ RUMBO Connect ─ Organización de prueba ───────── Operador 01 ─ Cuenta ┐
│ Línea: [Línea A ▼]   Acceso hasta 15:00   [Ver alcance]               │
│ Disponibilidad: [Disponible ▼]  Voz: libre  Conexión: comprobando     │
├ Cola de voz ─────────────┬ Contacto / contexto ──────────────────────┤
│ Entrante · Línea A      │ Persona de prueba 01                      │
│ Esperando 00:12         │ Referencia CRM: contacto_demo_01           │
│ [Revisar y atender]     │ Historial autorizado y seguimiento        │
│                        │                                           │
│ Sin otras ofertas      │ [Preparar llamada] [Abrir ficha CRM]      │
├────────────────────────┴───────────────────────────────────────────┤
│ Actividad: Sincronización CRM disponible · [Ver incidencias propias]│
└────────────────────────────────────────────────────────────────────┘
```

No autoseleccionar silenciosamente la última línea al entrar desde otro contexto. Si solo existe una autorizada, puede preseleccionarse de forma visible. La cola no revela llamadas de líneas no autorizadas; el conteo global solo se habilita a quienes tengan capacidad de supervisión.

### C03 · Preparar llamada saliente

```text
┌ Preparar llamada WhatsApp ─────────────────────────────────────────┐
│ Persona de prueba 01 · Identidad apta para esta modalidad           │
│ Desde: [Línea A ▼]       Acceso interno: vigente hasta 15:00         │
│ Permiso del destinatario: pendiente de autorización                │
│ [Solicitar permiso]      [Actualizar estado]                       │
│ El permiso previo no equivale a contestar la llamada.              │
│                                                                    │
│ Captura de esta llamada: desactivada                               │
│ Si se habilita por política: mostrar audio y transcripción aparte. │
│                                                                    │
│ [Cancelar]               [Llamar · deshabilitado]                   │
│ Motivo: falta autorización del destinatario.                       │
└────────────────────────────────────────────────────────────────────┘
```

“Solicitar permiso” aparece solamente si el flujo técnico y las reglas de mensajería aplicables están validados. No es un envío automático arbitrario. Si no se permite solicitarlo desde esta pantalla, indicar el procedimiento aprobado y volver a consultar el estado; no crear botones ficticios.

Con permiso vigente, capacidad y acceso confirmados, el botón pasa a “Llamar desde Línea A”. Al pulsar muestra “Iniciando…”, evita dobles envíos y conserva correlación. Si la respuesta se pierde, ofrece “Comprobar estado”, no un segundo intento inmediato con nueva identidad.

### C04 · Oferta entrante y llamada activa

```text
┌ Llamada entrante · Línea A ────────────────────────────────────────┐
│ Persona de prueba 01 / Identidad sin asociación                    │
│ [Atender] [No atender esta oferta]                                 │
│ No atender no equivale a rechazar por todos los operadores.        │
└────────────────────────────────────────────────────────────────────┘

┌ Llamada activa · Línea A · Persona de prueba 01 ────────────────────┐
│ Audio conectado · 03:42   Micrófono: auricular USB                 │
│ Captura: desactivada                                                │
│                                                                    │
│ [Silenciar micrófono] [Dispositivo de audio] [Finalizar llamada]    │
│                                                                    │
│ Tu acceso venció. Puedes terminar esta llamada y completar su      │
│ cierre. No puedes iniciar ni atender otra llamada.                 │
└────────────────────────────────────────────────────────────────────┘
```

La política de “No atender esta oferta” debe distinguir dejar de ofrecer a una persona de rechazar definitivamente la llamada; si E2 no permite implementar esa distinción, no mostrar el control como disponible. Según DEC-02, sin sesión de sede habilitada solo timbra central. Si existe una sesión de sede activa y autorizada para esa línea, timbran central y sede simultáneamente. La primera aceptación válida gana atómicamente; todas las demás ofertas dejan de sonar y muestran “Atendida por otro operador”. Una sesión de sede que perdió vigencia no conserva derecho a aceptar por tener la oferta abierta.

El control de micrófono cambia su nombre y estado accesible (“Activar micrófono”, pulsado/no pulsado). No mostrar “en espera”, “transferir” o “grabar” hasta que existan política y prueba. Una desconexión muestra “Conexión de audio perdida; comprobando estado”; no mantener la etiqueta de audio conectado solo por un temporizador.

### C05 · Cierre y sincronización

```text
┌ Cerrar atención · Referencia de llamada …01 ────────────────────────┐
│ Línea A · Saliente · Conectada 04:12 · Finalizada                   │
│ Resultado: [Interesado ▼]     Propósito: [Seguimiento ▼]            │
│ Nota: [____________________________________________________]      │
│ Próximo contacto: [fecha/hora opcional según resultado]            │
│                                                                    │
│ [Guardar cierre]                                                   │
│ Guardado en Connect · Entrega al CRM pendiente                     │
│ Puedes consultar el estado sin repetir la llamada.                │
└────────────────────────────────────────────────────────────────────┘
```

El resultado técnico se presenta separado del comercial. “Sin respuesta” no se reemplaza automáticamente por “No interesado”. El resultado “Inscrito”, si se conserva por compatibilidad con RN-45, debe explicar que requiere confirmación mediante cruce del CRM. El campo próximo contacto se vuelve obligatorio cuando así lo exija la regla comercial adoptada. DEC-05 debe fijar el plazo y recuperación de un cierre incompleto después del vencimiento de acceso.

### C06 · Conceder acceso

```text
┌ Nuevo acceso temporal ────────────────────────────────────────────┐
│ Persona: [Operador sede de prueba ▼]    Línea: [Línea A ▼]          │
│ Acciones: [x] Llamar [x] Atender [ ] Consultar historial           │
│           [ ] Consultar audio [ ] Consultar transcripción         │
│ Inicio: [fecha/hora]    Vencimiento: [fecha/hora]                   │
│ Motivo: [__________________________________________________]      │
│                                                                    │
│ Resumen: esta persona podrá llamar y atender en Línea A durante    │
│ el periodo indicado. No recibirá credenciales de WhatsApp.         │
│ [Cancelar] [Conceder acceso]                                       │
└────────────────────────────────────────────────────────────────────┘
```

Las opciones visibles dependen de lo que el otorgante puede conceder. Las capacidades de archivos no se preseleccionan. Mostrar zona horaria explícita en fechas; almacenar instantes conforme al contrato. Una hora puede ser un atajo de formulario, condicionado a DEC-05, no una política universal.

La revocación abre un resumen con persona, línea, motivo, efectos y llamada activa conocida. “Revocar acceso” y “Interrumpir por emergencia” son acciones separadas; la segunda no se habilita hasta aprobar su política. Después de confirmar, mostrar pendiente/aplicada/error según respuesta real.

### C07 · Actividad y evidencia

```text
┌ Historial autorizado del contacto ────────────────────────────────┐
│ Llamada Connect · Línea A · Operador 01 · fecha/hora                │
│ Estado técnico: finalizada · Resultado comercial: interesado      │
│ Audio: no solicitado                                               │
│ Transcripción: no solicitada                                       │
│ Resumen: no solicitado                                             │
│ [Ver detalle autorizado]                                           │
│                                                                    │
│ Gestión manual CRM · llamada informada por operador               │
│ No es una llamada técnica observada por Connect.                  │
└────────────────────────────────────────────────────────────────────┘
```

Cuando exista evidencia aprobada, mostrar estados por recurso: pendiente, disponible, parcial, fallido, eliminado o acceso no autorizado. Ocultar detalles innecesarios de existencia cuando la política lo requiera. Una transcripción automática tiene etiqueta visible, marcas de segmentos inciertos cuando existan y acción de corrección con autor/fecha; nunca se presenta como cita comprobada del prospecto.

## 4. Estados y mensajes de interfaz

| Situación | Texto o tratamiento | Acción permitida |
|---|---|---|
| No hay concesión | “No tienes acceso a esta línea.” | Volver a líneas autorizadas; procedimiento de solicitud aprobado |
| Concesión programada | “El acceso comienza el …” | Consultar alcance, sin adelantar autorización por reloj local |
| Acceso próximo a vencer | Fecha y tiempo restante, sin bloquear audio | Continuar llamada; no renovarlo silenciosamente |
| Vencido sin llamada | “El acceso terminó.” | Cerrar contexto operativo; solicitar nueva concesión si procede |
| Vencido con llamada | Banner persistente de alcance limitado | Terminar y cerrar la llamada según DEC-05 |
| Permiso Meta desconocido | “No se pudo comprobar el permiso para llamar.” | Reconsultar o seguir procedimiento; no asumir autorización |
| Micrófono denegado | Instrucción breve para permiso del navegador | Reintentar comprobación; no anunciarse listo para voz |
| Otro operador aceptó | “La llamada ya fue atendida.” | Retirar oferta y liberar reserva local |
| Red interrumpida | Estado visible y aviso accesible sin repetición excesiva | Comprobar/reconectar conforme a la máquina; no duplicar inicio |
| CRM sin respuesta | “Guardado en Connect. Sincronización pendiente.” | Consultar estado o corregir cierre autorizado |
| Captura fallida/parcial | Indicar alcance real de evidencia | Atender según política y registrar fallo; no reconstruir audio ficticio |
| Cuenta deshabilitada | Explicar cierre de acceso y estado de llamada según política | No conceder continuidad genérica por token en caché |

Las alertas de voz y vencimiento no deben competir con avisos de chat ni anunciar el contador cada segundo. El reloj del navegador es orientativo; prevalece el instante confirmado por servidor. Un fallo incluye referencia técnica opaca para soporte, nunca token, teléfono ni cuerpo del webhook.

## 5. Sistema de diseño propuesto

La identidad visual debe mantener parentesco con CRM sin copiar artefactos externos como si fueran activos versionados. La documentación CRM describe Figtree, índigo `#3B37B0` y teal reservado a IA; el inventario de recursos locales y licencias debe confirmarse antes de empaquetar fuentes o logos. Los prototipos externos referidos por CRM no sustituyen wireframes y tokens del repositorio.

| Elemento | Propuesta verificable |
|---|---|
| Tipografía | Figtree si su distribución está aprobada; alternativa `system-ui`. Texto de cuerpo 16 px y secundario no menor de 14 px como propuesta Connect; no importar automáticamente el mínimo 13 px del CRM. |
| Espaciado | Escala 4, 8, 12, 16, 24 y 32 px. Separar acciones de llamada y acciones de ficha para reducir clics accidentales. |
| Color | Índigo como acción primaria; rojo para finalizar/emergencia; teal solo cuando denote IA. Estados siempre acompañados de texto/icono. Verificar contraste de cada combinación real. |
| Controles | Objetivo táctil propuesto de al menos 44×44 px; foco visible, nombre accesible y orden coherente. Evitar controles solo con iconos. |
| Panel persistente | Llamada y línea visibles al navegar. A 1366×768, acciones de fin/micrófono sin desplazamiento. En ancho menor, apilar contexto sin ocultar la llamada. |
| Tablas | Filtros y orden con etiquetas; filas operables por teclado; no revelar campos restringidos por un tooltip o exportación. |
| Mensajes | Lenguaje de operación: “Línea”, “Acceso”, “Llamada”, “Cierre”. Los estados del proveedor aparecen solo en detalle técnico autorizado. |
| Movimiento y sonido | Respetar reducción de movimiento; tono de entrada acompañado por aviso visual. Sonido configurable y nunca única señal. |

Objetivo de accesibilidad: WCAG 2.2 nivel AA como criterio de diseño propuesto, sin afirmar certificación. Validar contraste mínimo 4.5:1 para texto normal y 3:1 donde corresponda para texto grande/componentes; foco visible, zoom 200%, navegación completa por teclado, lectura de estados y nombres de controles. Auditar con herramientas y prueba manual: un escaneo automático no prueba conformidad completa.

No usar modales que atrapen al operador e impidan finalizar la llamada. Los formularios conservan datos ante error y asocian mensajes con campos. Una confirmación de fin de llamada no debe introducir pasos que retrasen una acción urgente; la propuesta es botón claramente separado con nombre inequívoco, sin doble confirmación. La aprobación de esa interacción queda en la revisión D4.

## 6. Flujos responsive y móvil

- Escritorio: cola, contexto y llamada persistente. La disponibilidad se evalúa junto con micrófono y conexión, no solo por sesión iniciada.
- Pantalla estrecha: una tarea principal a la vez y franja de llamada siempre visible; cambiar ficha no destruye audio. Se requiere prueba real antes de habilitar operación en móvil.
- Segundo plano: informar límites comprobados por navegador/sistema. No prometer llamada entrante con pantalla bloqueada por haber instalado una PWA.
- Múltiples pestañas: una sesión operativa dueña de la llamada; las otras muestran “Llamada activa en otra pestaña”. La coordinación local ayuda a la experiencia, pero la exclusión efectiva vive en servidor.
- Cierre de pestaña: advertir si el navegador lo permite; ese aviso no es una garantía. El servidor reconcilia desconexión y libera recursos según la máquina.

## 7. Validación de experiencia

| ID | Recorrido de prueba | Criterio observable |
|---|---|---|
| UX-C01 | Operador nuevo inicia saliente desde ficha ficticia | Identifica línea y destinatario antes de confirmar; comprende diferencia entre permiso previo y respuesta |
| UX-C02 | Sede sin sesión, luego sesión habilitada; aceptación simultánea central/sede | Primero timbra solo central; al habilitar sede, una nueva llamada se ofrece a central+sede. Solo un aceptante opera; el resto deja de sonar, recibe explicación y puede seguir trabajando |
| UX-C03 | Acceso vence durante conversación | La llamada no se corta por vencimiento natural; controles nuevos se bloquean con explicación; cierre permanece acotado |
| UX-C04 | Supervisor concede una hora sin permiso histórico | Operador llama/atiende dentro del ámbito y no accede a grabaciones anteriores; manipular URL también se deniega |
| UX-C05 | Captura deshabilitada o fallida | Nadie interpreta un indicador genérico como grabación íntegra; audio/transcripción/resumen tienen estados propios |
| UX-C06 | CRM cae al guardar cierre | No se pierde el cierre confirmado por Connect ni se duplica al reintentar; sincronización pendiente resulta visible |
| UX-C07 | Solo teclado y lector de pantalla | Puede seleccionar línea, aceptar, silenciar, finalizar y cerrar sin barreras; alertas no interrumpen continuamente |
| UX-C08 | Zoom 200% y base 1366×768 | Línea, estado y finalizar siguen disponibles; sin texto cortado ni superposición de controles |
| UX-C09 | Micrófono bloqueado y cambio de dispositivo | Error recuperable antes de llamar; pérdida durante llamada se informa sin afirmar audio correcto |
| UX-C10 | Sesión en móvil/segundo plano | Se documenta comportamiento observado por matriz navegador/SO; si no es fiable, se restringe ese modo expresamente |

Realizar primero revisión de wireframes con operadores de central y sede mediante datos ficticios; registrar observaciones y decisiones sin nombres personales. Después, probar E2 con dos agentes y luego E4 con seis. No inferir productividad ni facilidad de uso sin observar tareas completas. Los resultados deben quedar versionados o enlazados a evidencia restringida anonimizada.

## 8. Dependencias de aprobación

Para E2 la consola de laboratorio opera con CRM simulado. Antes de integrar la interfaz institucional, acordar el punto de acceso desde el CRM, el alcance de lectura histórica, las acciones concedibles, la revocación durante una llamada y el plazo de cierre posterior al vencimiento. La captura apagada es el alcance aprobado del piloto; habilitarla después requiere política adicional. La web de escritorio es una recomendación para validar; no cierra el stack de medios ni excluye evaluar aplicación móvil después de E2.

Las pruebas de interfaz no acreditan Meta Calling API. Un wireframe de audio conectado, permiso aprobado o evidencia disponible ilustra un estado deseado; solo evidencia técnica y autorización institucional permiten implementarlo y habilitarlo.
