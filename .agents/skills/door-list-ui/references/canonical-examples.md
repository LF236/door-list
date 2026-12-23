# Ejemplos canónicos

Abre el código indicado antes de implementar. Reutiliza su estructura y clases, y adapta el contenido a la entidad y las acciones del encargo.

| Encargo | Código de referencia | Resultado esperado |
| --- | --- | --- |
| «Añade un listado de registros al organizador» | `AttendeeList`, `AttendeeRowsSkeleton` y `AttendeeRowsPlaceholder` en [organizer-event-details.tsx](../../../../app/dashboard/eventos/%5BeventId%5D/organizer-event-details.tsx) | La sección conserva la cabecera y sigue la matriz de [estados de datos](data-states.md). En móvil, el correo pasa debajo del nombre dentro de la misma fila. |
| «Añade un campo al formulario de evento» | Formulario `event-editor-title` en [organizer-events.tsx](../../../../app/dashboard/organizer-events.tsx) | Coloca el campo en la cuadrícula existente `gap-4 sm:grid-cols-2`, con `field-label`, `field` y etiqueta en español. |
| «Añade una acción primaria en el escenario del evento» | Acción del evento destacado en [page.tsx](../../../../app/page.tsx) | La acción sobre `event-stage` usa `button button-admit`. En una superficie de papel, la primaria usa `button`, según [el sistema visual](visual-system.md). |
| «Cambia el cálculo de aforo en la API» | Regla de activación en [SKILL.md](../SKILL.md) | Aplica la skill únicamente si el encargo también modifica la presentación del aforo. |

Para una sección con carga, usa como referencia adicional `OrganizerEventsSkeleton` en [organizer-events-skeleton.tsx](../../../../app/dashboard/organizer-events-skeleton.tsx). Su cuadrícula conserva la distribución adaptable de las tarjetas que sustituye.
