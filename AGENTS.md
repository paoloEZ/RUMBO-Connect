# Reglas del proyecto

- Trabajar en español. Mantener universidad anónima y datos ficticios.
- No incorporar secretos, grabaciones reales ni datos personales, aunque el repositorio sea privado.
- Estado inicial: solo propuesta documental; ninguna capacidad de voz está implementada.
- Separar propuesto, aprobado, implementado y verificado. No convertir decisiones abiertas en hechos.
- Cambios de alcance requieren registrar decisión de producto; no migrar líneas por una aprobación de diseño.
- Antes de implementar, leer docs/arquitectura.md, docs/aceptacion.md y el contrato del CRM.
- La UI nunca autoriza por sí sola. Verificar por usuario, organización, línea, acción y vigencia en servidor.
- Meta tokens y PIN nunca llegan al cliente; no registrar teléfonos, nombres ni contenido en logs.
- No alterar migraciones ya publicadas del CRM. Documentar y probar cada cambio.
- No crear cuentas ni manipular credenciales de la persona sin autorización aplicable.
- main debe ser verificable; PR con Qué cambia y Revisión. No afirmar prueba de voz sin evidencia real.

Para el paquete D0–D6 y una futura asignación E2, empezar en [la guía de transferencia](docs/diseno/INICIAR-E2.md). Usar el CRM simulado y actualizar [decisiones](docs/diseno/decisiones.md) y [estado](ESTADO.md) con evidencia. Revisar esquemas y ejemplos de contratos juntos. Cada PR debe identificar el criterio de aceptación afectado y el entorno donde se verificó.
