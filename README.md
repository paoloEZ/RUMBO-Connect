# Rumbo Conecta

Central institucional de WhatsApp integrada con CRM Rumbo. Administra líneas, llamadas y permisos temporales sin entregar credenciales de Meta a operadores.

**Estado:** diseño D0–D6 para revisión, 11 diciembre 2026. El informe ejecutivo v0.2 conserva su versión. No existe aún un servicio de voz implementado. Marca de trabajo: Rumbo Conecta. Repositorio: `paoloEZ/RUMBO-Connect`; visibilidad autorizada: pública. Universidad anónima.

## Alcance inicial

Una línea de prueba, dos agentes; después hasta seis agentes y una línea institucional. La expansión a unas doce líneas depende de las pruebas y aprobaciones. Navegador primero. Sin telefonía celular/PSTN, app móvil nativa ni campañas masivas automáticas en el primer piloto.

## Documentación

- [Guía de diseño e inicio de E2](docs/diseno/INICIAR-E2.md)
- [Decisiones pendientes y aprobadas](docs/diseno/decisiones.md)
- [Plan por etapas](docs/plan.md)
- [Conciliación con CRM Rumbo](docs/conciliacion.md)
- [Arquitectura y decisiones](docs/arquitectura.md)
- [Requisitos y aprobaciones](docs/requisitos.md)
- [Aceptación y pruebas](docs/aceptacion.md)
- [Marca provisional](brand/README.md)
- [Fuentes](docs/fuentes.md)

El CRM es dueño de la ficha y oportunidades; Conecta, de las sesiones de comunicación y autorizaciones. Los contratos versionados sustituyen el acceso directo a tablas ajenas.

## Desarrollo

Este paquete no instala ni ejecuta servidores. El stack y las dependencias de voz se fijarán después de E2. No hay credenciales ni datos reales en este repositorio. La ausencia de LICENSE es deliberada: no se ha decidido una licencia de distribución.

## Informe ejecutivo

[PDF](docs/informe/Rumbo-Conecta_Informe-ejecutivo_v0.2.pdf) · [Word editable](docs/informe/Rumbo-Conecta_Informe-ejecutivo_v0.2.docx). Las fuentes técnicas del informe se consultaron el 6 de diciembre de 2026; la revisión v0.2 actualiza el repositorio y la copia local.
