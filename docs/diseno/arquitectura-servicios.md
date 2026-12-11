# Arquitectura lógica del piloto

El navegador mantiene presencia y permite al funcionario atender una línea con su cuenta personal. Connect decide las operaciones de voz. El CRM mantiene ficha, tareas y oportunidades. Durante E2 se sustituye el CRM completo por un emisor y receptor ficticios. Los límites lógicos permiten implementar el primer prototipo como un único servicio Connect con un trabajador de entregas.

```mermaid
flowchart LR
  U[Navegador de central o sede] -->|sesión y comandos| C[Connect: permisos y llamadas]
  M[Meta Calling] -->|notificaciones verificadas| C
  C -->|control de llamada| M
  U <-.->|ruta de medios por validar en E2| M
  C --> B[(Datos propios y eventos pendientes)]
  B --> T[Trabajador de entrega]
  T -->|contrato v1| S[CRM simulado: historial]
  I[Identidad de prueba] -->|identidad limitada| C
  C -.->|captura autorizada en etapa posterior| A[Archivos privados]
```

## Entrada, asignación y cierre

```mermaid
sequenceDiagram
  participant M as Proveedor
  participant C as Connect
  participant Z as Central
  participant S as Sede
  participant H as Historial simulado
  M->>C: Entrada para una línea
  C->>C: Identificar organización, línea y candidatos
  C-->>Z: Aviso a operadores elegibles
  opt Sesión de sede habilitada para esa línea
    C-->>S: Aviso en la misma ronda
  end
  Z->>C: Aceptar
  C->>C: Revalidar permiso y reservar un solo propietario
  opt Sede avisada
    C-->>S: Retirar aviso, incluso si estaba aceptando
  end
  C->>M: Aceptación vinculada al ganador
  M-->>C: Estado de conexión y fin de llamada
  C->>C: Persistir resultado y entrega pendiente
  C->>H: Notificación versionada con correlación
  H-->>C: Acuse después de persistir
```

El diagrama muestra a central ganando una carrera. Si sede llega primero al punto de aceptación atómica, sede es responsable. El servidor evalúa el estado actual de línea, presencia, concesión y organización en el momento de aceptar. Los candidatos de otra línea o con concesión vencida no pueden reservar. El fallo de señalización posterior a la reserva se anota como fallo de la llamada y se concilia con el proveedor. No asignar al segundo operador basándose solo en que su pantalla seguía sonando.

| Límite | Datos que cruzan | Recuperación o control |
|---|---|---|
| Navegador → Connect | Comando e identificadores opacos | Verificar la sesión y el alcance por operación. Un reintento de red no crea otra llamada. |
| Proveedor → Connect | Señalización y estado de voz | Validar autenticidad antes de usar el contenido, deduplicar, acotar el registro y no revertir estados terminales. |
| Connect → CRM simulado | Evento mínimo de actividad, ventana o referencia autorizada | Guardar cambio y evento pendiente en una transacción. Reintentar con la misma identidad. El receptor registra evento y efecto juntos antes del acuse. |
| CRM → Connect | Identidad y acciones de operador autorizadas | Mantener claves de cada entorno separadas. Comprobar audiencia, vigencia y organización antes de consultar recursos. |
| Connect → archivos privados | Objetos de captura cuando se autoricen | Estados independientes para audio y texto. Restringir acceso, registrar lectura y vigilar borrado o restauración. |

## Dependencias y fallos

El historial se puede actualizar con retraso si el receptor está caído. Connect mantiene la llamada y la entrega pendiente, reintenta con espera creciente, expone la antigüedad de la entrega más vieja y permite reenvío supervisado usando su identificador original. Cuando falta identidad verificable, se deniegan nuevas acciones protegidas y se aplica la política de continuidad aprobada a la llamada activa. Una caída de red de medios se mide por separado de la disponibilidad HTTP del webhook.

Un fallo del buscador de contactos deja la llamada con referencia externa y tarea de conciliación. No se fusionan interesados por nombre o número supuesto. Una actualización que llega tarde puede aportar metadatos verificables sin resucitar una llamada terminada. Medir latencia de atención, llamadas sin dueño, fallos por dirección, retraso del historial y errores de permisos. Los identificadores de correlación del laboratorio sirven para diagnóstico sin registrar contenido ni datos de participantes.

## Alternativas que decide E2

Probar señalización Graph y WebRTC como hipótesis inicial. Comparar ruta desde navegador con transporte asistido o terminación en servidor según conectividad, continuidad, complejidad y gasto. SIP entra en la evaluación si la infraestructura o el experimento lo justifican. Separar el coste de API, transporte, medios, transferencia y almacenamiento. La decisión final cita intentos reproducibles del [protocolo E2](e2.md) y declara las redes y navegadores en que se midió.
