# Estado del proyecto · 18 diciembre 2026

| Hito | Estado | Evidencia |
|---|---|---|
| Propuesta ejecutiva v0.2, diagramas, marca de trabajo y clon local | Publicados el 8 de diciembre | [Informe](docs/informe/Rumbo-Conecta_Informe-ejecutivo_v0.2.pdf) y [commit de base](https://github.com/paoloEZ/RUMBO-Connect/commit/2fa655f370c48b84b5c505b70c02a7326b30e03d) |
| Visibilidad pública del repositorio | Autorizada el 8 de diciembre | Mantener únicamente documentación anónima y ejemplos sintéticos. |
| Auditoría de Connect y CRM | Revisión estática completada | [Alcance, commits y brechas](docs/diseno/auditoria.md) |
| Plan D0–D6 y E2 con CRM simulado | Aprobados el 11 de diciembre | [Registro de decisiones](docs/diseno/decisiones.md) |
| Reglas de timbrado para demo y opción de piloto con captura apagada | Aprobadas por producto | DEC-02 y DEC-03 |
| Paquete documental D0–D6 | PR #1 integrado en `main` | [PR #1](https://github.com/paoloEZ/RUMBO-Connect/pull/1). Revisión final en `e33bcfe`; commit de integración y base de E2 `1eec797171d57b23cea7ea35c7048987e1ef3790`. |
| C-003a · Receptor del CRM simulado | Integrado en `main` en `c094535` mediante el [PR #2](https://github.com/paoloEZ/RUMBO-Connect/pull/2). | Cuatro pruebas HTTP aprobadas en Windows y Docker Desktop antes de integrar. PowerShell observó 202 y 200 tras reiniciar el proceso nativo, con una fila de historial persistida. |
| C-003c · Validación de contratos y fixtures | Integrado en `main` en `c094535` mediante el PR #2. | Dos OpenAPI 3.1 con referencias resueltas, 32 definiciones JSON Schema y nueve fixtures con el veredicto del índice. En Windows, cuatro mutaciones de control devolvieron código 1. |
| C-003b · Identidad, permisos y auditoría de laboratorio | Integrado en `main` en `be7012c` mediante el [PR #3](https://github.com/paoloEZ/RUMBO-Connect/pull/3). | Diez pruebas aprobadas en Windows y Docker Desktop antes de integrar. P01 y P04 verificadas en el alcance simulado con reloj controlable. |
| C-006a · Ofertas, aceptación concurrente y controles del titular | Integrado en `main` en `4dec256` mediante el [PR #4](https://github.com/paoloEZ/RUMBO-Connect/pull/4). | Orquestador Maestro aprobó el squash. Pasaron 19 pruebas en Windows y Docker Desktop. La evidencia X08 corresponde a la variante simulada. |
| C-007a · Eventos, fallos y recuperación del receptor | Integrado en `main` en `50f1845` mediante el [PR #5](https://github.com/paoloEZ/RUMBO-Connect/pull/5). | Orquestador Maestro aprobó el squash. Pasaron 23 pruebas en Windows y Docker Desktop. E01 y X07/X10 cubrieron desorden, duplicados y recuperación del receptor simulado. |
| X11 · Historial con captura apagada | Variante simulada verificada en `e2/x11-simulado`. Pendiente de revisión del PR. | Pasaron 24 pruebas en Windows y Docker Desktop. Cinco entregas v1 y un reenvío dejaron una actividad de historial con el mismo identificador, cierre completado y captura apagada. |
| E0/E1 institucionales | Pendientes | [A01–A14](docs/requisitos.md), responsables y evidencia de cierre |
| Prueba E2, piloto E5 e integración real | Pendientes de ejecución | [Experimentos](docs/diseno/e2.md) y [backlog](docs/diseno/implementacion.md) |

La [guía del laboratorio](docs/laboratorio.md) registra el stack provisional, el emisor de credenciales y los comandos de PowerShell y Docker. C-004, C-007b, las variantes externas de X08 y X11, R02 y la aceptación institucional siguen pendientes. El calendario del CRM es independiente de Connect. Las llamadas externas requieren confirmar activos y presupuesto.
