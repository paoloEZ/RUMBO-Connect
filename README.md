# Rumbo Conecta

Central institucional de WhatsApp integrada con CRM Rumbo. Administra líneas, llamadas y permisos temporales sin entregar credenciales de Meta a operadores.

**Estado:** diseño D0–D6 integrado y primeras fundaciones del laboratorio E2 disponibles. El informe ejecutivo v0.2 conserva su versión. Marca de trabajo «Rumbo Conecta», repositorio público `paoloEZ/RUMBO-Connect` y universidad anónima.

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

La [guía del laboratorio](docs/laboratorio.md) describe cómo ejecutar el receptor del CRM simulado y comprobar los contratos desde Windows con PowerShell o Docker. Los escenarios y las identidades son sintéticos. La licencia de distribución sigue pendiente.

## Informe ejecutivo

[PDF](docs/informe/Rumbo-Conecta_Informe-ejecutivo_v0.2.pdf) · [Word editable](docs/informe/Rumbo-Conecta_Informe-ejecutivo_v0.2.docx). Las fuentes técnicas del informe se consultaron el 6 de diciembre de 2026; la revisión v0.2 actualiza el repositorio y la copia local.
