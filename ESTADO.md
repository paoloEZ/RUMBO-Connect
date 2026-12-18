# Estado del proyecto · 15 diciembre 2026

| Hito | Estado | Evidencia |
|---|---|---|
| Propuesta ejecutiva v0.2, diagramas, marca de trabajo y clon local | Publicados el 8 de diciembre | [Informe](docs/informe/Rumbo-Conecta_Informe-ejecutivo_v0.2.pdf) y [commit de base](https://github.com/paoloEZ/RUMBO-Connect/commit/2fa655f370c48b84b5c505b70c02a7326b30e03d) |
| Visibilidad pública del repositorio | Autorizada el 8 de diciembre | Mantener únicamente documentación anónima y ejemplos sintéticos. |
| Auditoría de Connect y CRM | Revisión estática completada | [Alcance, commits y brechas](docs/diseno/auditoria.md) |
| Plan D0–D6 y E2 con CRM simulado | Aprobados el 11 de diciembre | [Registro de decisiones](docs/diseno/decisiones.md) |
| Reglas de timbrado para demo y opción de piloto con captura apagada | Aprobadas por producto | DEC-02 y DEC-03 |
| Paquete documental D0–D6 | PR #1 integrado en `main` | [PR #1](https://github.com/paoloEZ/RUMBO-Connect/pull/1). Revisión final en `e33bcfe`; commit de integración y base de E2 `1eec797171d57b23cea7ea35c7048987e1ef3790`. |
| C-003a · Receptor del CRM simulado | Implementado y verificado en Windows y Docker Desktop con contenedores Linux. Pendiente de revisión del PR. | Cuatro pruebas HTTP aprobadas en cada entorno. PowerShell observó 202 y 200 tras reiniciar el proceso nativo, con una fila de historial persistida. Docker devolvió 202 y 200 con un volumen de prueba. Evidencia parcial de E01 y P01. |
| C-003c · Validación de contratos y fixtures | Implementado y verificado en Windows y Docker. Pendiente de revisión del PR. | Dos OpenAPI 3.1 con referencias resueltas, 32 definiciones JSON Schema y nueve fixtures con el veredicto del índice. En Windows, cuatro mutaciones de control devolvieron código 1. |
| E0/E1 institucionales | Pendientes | [A01–A14](docs/requisitos.md), responsables y evidencia de cierre |
| Prueba E2, piloto E5 e integración real | Pendientes de ejecución | [Experimentos](docs/diseno/e2.md) y [backlog](docs/diseno/implementacion.md) |

La [guía del laboratorio](docs/laboratorio.md) registra el stack provisional, las versiones y los comandos de PowerShell y Docker. La rama `e2/c-003a-c-003c` se limita a la recepción local y la validación. C-003b, C-007a y la aceptación institucional siguen pendientes. El congelamiento del CRM del 14/12 y la demo del 16/12/2026 no dependen de Connect. Las llamadas externas requieren confirmar activos y presupuesto.
