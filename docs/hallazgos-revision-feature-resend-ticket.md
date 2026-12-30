# Hallazgos de revisión del reenvío de entradas

Rama revisada `feature/resend-ticket`. La comprobación de tipos pasó durante la revisión.

## P1 — El servidor permite reenvíos ilimitados

**Ubicación** — `app/api/eventos/[eventId]/registros/[registrationId]/reenviar/route.ts`, líneas 27 a 29.

Un organizador autenticado puede reenviar la misma entrada al correo del asistente tantas veces como quiera. Cada solicitud genera una clave nueva para Resend y el botón vuelve a habilitarse en cuanto el envío tiene éxito. Esto puede saturar la bandeja de entrada del asistente y agotar la cuota de correo compartida de la aplicación.

La revisión recomienda establecer un tiempo mínimo entre reenvíos por inscripción y una cuota por organizador. El servidor debe comprobar y aplicar ambos límites en una operación atómica antes del envío, incluso si recibe solicitudes simultáneas. Si se alcanza alguno de los límites, debe responder con HTTP `429`.

## P2 — Reintentar tras perder la respuesta puede duplicar el envío

**Ubicación** — `app/api/eventos/[eventId]/registros/[registrationId]/reenviar/route.ts`, líneas 28 y 29.

Si Resend acepta el correo y el navegador pierde la respuesta del servidor, pulsar «Reintentar» inicia otra solicitud POST con una clave nueva generada por `randomUUID()`. Resend la interpreta como un envío distinto y entrega una segunda copia pese a la protección contra duplicados de `sendTicketEmail`.

La revisión recomienda generar un identificador de operación cuando el organizador inicia el reenvío, reutilizarlo como clave de idempotencia en cada reintento y generar otro solo cuando el organizador solicite un nuevo envío.

## P2 — El panel ofrece reintentos para entradas que ya no están disponibles

**Ubicación** — `app/dashboard/eventos/[eventId]/organizer-event-details.tsx`, línea 381.

Si el personal de acceso registra la entrada de un asistente después de que el organizador cargue la lista, el servidor responde correctamente con HTTP `409` al intentar reenviarla. El componente `ResendTicket` interpreta la respuesta como un fallo temporal y ofrece «Reintentar» indefinidamente. La fila sigue mostrando la entrada como válida hasta que se recarga la lista.

La revisión recomienda distinguir las respuestas HTTP `409` y `404` de los fallos temporales, actualizar la fila o la lista y explicar que la entrada ya no está disponible para reenvío. La opción «Reintentar» debe reservarse para fallos recuperables.
