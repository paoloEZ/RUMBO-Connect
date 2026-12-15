# Inicio para el agente implementador

El informe ejecutivo v0.2 define el propósito. El responsable de producto aprobó el diseño D0–D6 y el uso de un CRM simulado en E2 el 11 de diciembre de 2026. El prototipo posterior se limita a una línea de prueba y dos agentes. La implementación y el gasto real requieren un encargo de ejecución y activos autorizados. Esta rama entrega especificaciones para ese encargo.

| Revisión | Qué leer | Pregunta que debe poder responder el revisor |
|---|---|---|
| 1 · D0/D1 | [Auditoría](auditoria.md), [riesgos](riesgos.md), [decisiones](decisiones.md), [especificación funcional](funcional.md) | ¿Quién puede operar qué línea y qué falta aprobar? |
| 2 · D2/D3 | [Arquitectura del piloto](arquitectura-servicios.md), [dominio](dominio.md), [identidad y privacidad](identidad-y-privacidad.md) y [contratos v1](../../contratos/) | ¿Qué cambia de estado, quién custodia cada dato y cómo se recupera una entrega? |
| 3 · D4/D5 | [Experiencia](experiencia.md) y [plan de laboratorio](e2.md) | ¿Qué ve el operador al vencer su permiso y qué observación permite elegir medios? |
| 4 · D6 | [Backlog y pruebas](implementacion.md), [trazabilidad](trazabilidad.md), [conciliación](../conciliacion.md) | ¿Tiene cada tarea una dependencia, un responsable y una prueba? |

## Primer turno de implementación

1. Leer AGENTS.md y ESTADO.md. Fijar el commit de este paquete y abrir rama independiente. Comprobar los estados de DEC-01–09 y A01–14. La aprobación documental no cierra por sí misma una decisión institucional.
2. Empezar por **C-003a, receptor del CRM simulado**, en una rama de implementación local. El implementador elige el stack provisional y documenta versiones y comandos. Entregar el receptor con reloj controlable, dos organizaciones de prueba y dos operadores. Probar una llamada terminada, un duplicado sin duplicar historial y una denegación entre organizaciones. Como parte de la entrega, completar **C-003c** con un comando reproducible que valide ambos contratos y todos sus fixtures.
3. Asignar un agente a contratos/simulador y otro a banco de voz si se dispone de personal. El primero conserva los esquemas y ejemplos. El segundo consume el contrato publicado y mantiene la evidencia de medios. Seguridad revisa identidad, límites de concesión y acceso a archivos antes de habilitar cualquier activo.
4. Preparar los controles mínimos de C-006a antes de X08. Registrar entradas y resultados según [E2](e2.md). Comenzar por la parte local. Para tráfico de voz con Meta, comprobar la habilitación en el activo de prueba, aprobación de gasto y autorizaciones de los participantes. Captura apagada por defecto. Evitar usar el webhook y la app de la demo CRM.
5. Entregar commit, pruebas reproducibles, veredictos y decisión para cada candidato. Devolver a Producto los bloqueos de alcance y a Sistemas los de conectividad. Actualizar estado y registro de decisiones. Los casos de seis agentes y piloto real pertenecen a E4 y E5.

Al revisar evidencia, guardar en Git solo escenarios sintéticos y resultados agregados. Los identificadores, URL temporales, SDP con direcciones, credenciales, audio y transcripciones de ensayos externos deben permanecer bajo control institucional. Si el entorno o la cuenta cambian, repetir los ensayos afectados.
