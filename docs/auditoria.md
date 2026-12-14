# Auditoría inicial de Door List

14 de diciembre de 2026 · Base revisada `f95d723`

## Diagnóstico

**El repositorio tiene convenciones consistentes de nombres y rutas. La organización interna y el manejo de errores se fueron decidiendo por funcionalidad.** El historial muestra al organizador creciendo dentro de su página desde `3552179`, la extracción de correo y acceso a entradas en `6372618` y la incorporación de componentes visuales compartidos en `07e0548`. La evidencia permite describir cómo se acumuló el código. La intención detrás de cada decisión queda fuera de lo que se puede atribuir a partir de los commits.

- **Nombres.** Los archivos y las clases CSS usan principalmente `kebab-case`, los componentes y tipos de React usan `PascalCase` y las funciones de TypeScript usan `camelCase`. Las tablas, columnas y funciones SQL usan `snake_case` y los argumentos de RPC llevan el prefijo `p_`. Las rutas y el texto de interfaz están en español. [Componentes compartidos](../app/ui/event-presentation.tsx), [estilos](../app/globals.css), [migración de registro](../supabase/migrations/20261207000000_public_event_registration.sql#L47)
- **Carpetas.** Las pantallas viven en las rutas de `app/`, los componentes compartidos en `app/ui/` y los cambios de base de datos en migraciones con fecha. El registro tiene su página, su componente interactivo y su acción de servidor en la misma carpeta. [Ruta de registro](../app/eventos/%5BeventId%5D/registro), [componentes](../app/ui), [migraciones](../supabase/migrations)
- **Interfaz.** Hay una base visual compartida y documentada. `AppFrame`, `StatePanel` y `LoadingStatus` se reutilizan en las rutas. El registro distingue carga, fallo, evento no disponible y datos listos. También separa la confirmación del registro del resultado del correo. [Sistema de diseño](../design-system/door-list/MASTER.md), [estados de registro](../app/eventos/%5BeventId%5D/registro/registration.tsx#L17), [acción de registro](../app/eventos/%5BeventId%5D/registro/actions.ts#L18)

## Prioridad alta

### 1. Un registro confirmado puede quedarse sin un camino claro para recuperar la entrada

La RPC inserta el registro y devuelve el token en la respuesta de confirmación. La acción espera además el intento de envío del correo antes de devolverle ese resultado al navegador. Si el registro se guarda y la respuesta se pierde, la UI pide intentar de nuevo con el mismo correo. Ese segundo intento devuelve `duplicate_email` y la interfaz solo informa que el correo ya está registrado. Si el correo con el QR tampoco llegó, el asistente se queda sin acceso desde ese flujo. Es un escenario deducido del código y queda pendiente comprobarlo en integración. [RPC de emisión](../supabase/migrations/20261207000002_issue_tickets.sql#L94), [acción de registro](../app/eventos/%5BeventId%5D/registro/actions.ts#L11), [mensajes de registro](../app/eventos/%5BeventId%5D/registro/registration.tsx#L104)

### 2. El organizador tiene varios criterios para manejar el mismo tipo de fallo

Al iniciar sesión y al guardar se muestra `error.message` de Supabase directamente. Al eliminar se reconoce el código `23503` junto con la palabra `registrations` dentro del mensaje y se devuelve un texto propio. Si falla la consulta de conteos, el panel solo muestra «No disponible». Al cerrar sesión se descarta el resultado. Además, las mutaciones ponen `busy` en `true` y lo restauran al final de la ruta normal. Si se lanza una excepción antes de esa línea, por ejemplo durante la conversión de fecha en `saveEvent`, el estado puede quedar bloqueado. El formulario público ya demuestra el patrón de restaurar el estado con `finally`. [Conteos](../app/organizador/page.tsx#L95), [mutaciones](../app/organizador/page.tsx#L121), [cierre de sesión](../app/organizador/page.tsx#L208), [limpieza en registro](../app/eventos/%5BeventId%5D/registro/registration.tsx#L138)

## Prioridad media

### 3. La pantalla para crear eventos permite elegir un estado que la base rechaza

En «Nuevo evento» aparece la opción «Publicado». El guardado inserta solo el evento. Como el conteo de tipos de entrada empieza en cero, la restricción `published_event_has_ticket_type` rechaza esa inserción. El texto de ayuda explica el requisito, pero la pantalla permite enviar esa combinación. [Formulario de evento](../app/organizador/page.tsx#L380), [guardado](../app/organizador/page.tsx#L128), [restricción SQL](../supabase/migrations/20261205000000_events_and_ticket_types.sql#L8)

### 4. Los límites entre rutas, datos e integraciones se aplican de forma desigual

`app/organizador/page.tsx` tiene 461 líneas y reúne sesión, consultas, cálculos, formularios, mutaciones y diálogos. El registro sí coloca su acción en un archivo aparte. La portada consulta REST directamente desde su página y `ticket-server.ts` reúne una RPC de registro, la lectura de entradas y la generación de QR. La misma configuración pública de Supabase se lee en cuatro módulos. Tiene sentido conservar un cliente autenticado para el organizador y una sesión desactivada para el registro público. Lo que se repite es la lectura de configuración y cada módulo decide cómo informar que falta. [Organizador](../app/organizador/page.tsx#L19), [cliente público](../app/eventos/%5BeventId%5D/registro/registration.tsx#L23), [portada](../app/page.tsx#L22), [módulo de entradas](../app/ticket-server.ts#L15)

### 5. Un mismo nombre técnico describe objetos distintos

`Ticket` es un tipo de entrada con aforo en el organizador, una opción con disponibilidad en registro y una entrada emitida con código y estado en el servidor. `saveTicket` y `deleteTicket` operan sobre `ticket_types`. SQL ya distingue `ticket_types` de `tickets`. También hay objetos de pantalla que conservan campos SQL dentro de objetos con nombres de TypeScript, como `registrationCounts.by_ticket_type`. Mantener `snake_case` en las respuestas de datos es razonable. La frontera se vuelve difícil de seguir cuando esa forma se mezcla con el modelo del formulario y el de presentación. [Tipos y mutaciones del organizador](../app/organizador/page.tsx#L10), [tipos de registro](../app/eventos/%5BeventId%5D/registro/registration.tsx#L9), [entrada emitida](../app/ticket-server.ts#L4), [tabla de entradas](../supabase/migrations/20261207000002_issue_tickets.sql#L1)

### 6. La fecha visible depende de la pantalla

El público y el correo muestran UTC−06:00 fijo y la base usa ese mismo desfase para el día de registro. El organizador muestra la fecha en la zona local del navegador sin indicarla. Comprobé localmente que `2026-12-15T05:30:00Z` se muestra como 14 de diciembre a las 11:30 p. m. con el formateador público y como 15 de diciembre a las 5:30 a. m. con la zona del navegador en UTC. La edición en hora local está documentada. La ambigüedad está en cómo se presenta la fecha al comparar ambas vistas. [Formateador](../app/event-registration.ts#L1), [fecha en el organizador](../app/organizador/page.tsx#L275), [regla SQL](../supabase/migrations/20261207000000_public_event_registration.sql#L20), [README](../README.md#L37)

## Prioridad baja

- **RPC de conteo anterior.** `get_event_registration_counts` sigue definida y concedida al rol autenticado en las migraciones, aunque el panel cambió a `get_organizer_registration_counts` en `6372618`. La búsqueda en el repositorio no encontró consumidores actuales de la primera. Queda por confirmar si existen consumidores externos antes de plantear su retiro. [RPC anterior](../supabase/migrations/20261207000001_registration_counts.sql#L1), [RPC actual](../supabase/migrations/20261209000000_organizer_ticket_availability.sql#L1), [llamada desde el panel](../app/organizador/page.tsx#L98)
- **Metadatos heredados.** El layout global conserva el título y la descripción de «Door List Sessions» con fecha y ciudad fijas. Portada y entrada definen sus propios metadatos. Registro y organizador carecen de una definición propia en el código revisado. [Layout](../app/layout.tsx#L4), [portada](../app/page.tsx#L9), [entrada](../app/entradas/%5Btoken%5D/page.tsx#L14), [registro](../app/eventos/%5BeventId%5D/registro/page.tsx), [organizador](../app/organizador/page.tsx)
- **Verificación de convenciones.** TypeScript está en modo estricto. El manifiesto y el repositorio carecen de comprobaciones automatizadas de nombres, formato y comportamiento, así que el chequeo actual de tipos puede pasar aunque persistan los problemas de esta auditoría. [Configuración de TypeScript](../tsconfig.json), [scripts del proyecto](../package.json#L5)

## Siguiente pasada

1. Verificar con autorización el registro confirmado con respuesta interrumpida y correo fallido, el alta de un evento en estado publicado y los errores de sesión, mutación y conteo del organizador.
2. Acordar cómo se representan los resultados de negocio, los fallos técnicos y los datos ausentes. Aplicar primero ese criterio al registro y al organizador para que los mensajes expliquen qué puede hacer la persona y los estados de carga siempre se restauren.
3. Acordar los nombres de tipo de entrada frente a entrada emitida y dónde se transforman las respuestas SQL para la UI. Usar el organizador como primer caso para separar acceso a datos, formularios y presentación. Confirmar el uso externo de la RPC anterior antes de cambiar el contrato.

## Alcance y verificaciones

Revisión estática del código, los estilos, las seis migraciones, la configuración, la documentación y el historial versionado. Pasó `npm run typecheck -- --incremental false` con las dependencias locales. También comprobé en Node que un evento del 14 de diciembre en UTC−06:00 sigue abierto a las 05:59:59 UTC del día siguiente y cierra a las 06:00 UTC. Quedaron pendientes la ejecución en navegador, el build y las pruebas de integración con Supabase y Resend. El único cambio de esta revisión es este documento.
