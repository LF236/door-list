# Instrucciones del repositorio Door List

El [README](README.md#convenciones-del-proyecto) resume las convenciones y documenta la configuración local.

## Contexto

- Ten en cuenta que la versión instalada de Next.js puede diferir de la que conoces y consulta su documentación oficial antes de escribir código que dependa del framework.
- Usa Server Components por defecto y añade `"use client"` solo cuando puedas señalar qué funcionalidad concreta requiere el cliente.
- Al crear, modificar, refactorizar o revisar la interfaz web, aplica la skill [door-list-ui](.agents/skills/door-list-ui/SKILL.md).

## Subagentes del repositorio

Para delegar una tarea, pide a Codex que use el perfil por su nombre. Cada archivo define el rol, el alcance y las comprobaciones del perfil. Cada subagente puede leer el proyecto y debe limitar sus ediciones a las rutas y secciones indicadas. Si necesita ampliar el alcance, debe comunicar al agente principal la ruta y el motivo antes de editarla.

- [accesibilidad_puerta](.codex/agents/accesibilidad_puerta.toml) — «Usa accesibilidad_puerta para revisar el foco al volver de la búsqueda por correo en /scan».
- [emails_entradas](.codex/agents/emails_entradas.toml) — «Usa emails_entradas para diagnosticar el error 502 al reenviar una entrada».
- [testing_e2e](.codex/agents/testing_e2e.toml) — «Usa testing_e2e para probar el acceso por correo con Supabase local».

## Estructura

- Coloca las rutas en `app/`.
- Coloca los manejadores de API en `app/api/`, dentro del segmento correspondiente y en un archivo `route.ts`.
- Coloca la UI compartida en `components/`.
- Coloca la lógica y las utilidades compartidas en `lib/`.
- Coloca los clientes de Supabase y el mapeo entre persistencia y aplicación en `lib/supabase/`.
- Coloca las migraciones del esquema en `supabase/migrations/`.
- Coloca cada componente que usa una sola ruta junto a esa ruta y muévelo a `components/` cuando lo usen dos o más rutas.

## Vocabulario

- Usa `Event` para el evento y `TicketType` para una categoría de entrada con su propio cupo.
- Usa `Registration` para la inscripción de un asistente y `Ticket` para la entrada emitida para un registro confirmado.

## Idioma

- Escribe el código en inglés y nombra los identificadores y los tipos en inglés.
- Escribe los textos visibles de la interfaz en español.
- Nombra las rutas públicas en español y los componentes que las sirven en inglés.

## Convenciones de nombres

- Reserva `snake_case` para la capa de persistencia y nombra las tablas en plural.
- Usa `camelCase` en los campos de todos los contratos de solicitud y respuesta de la API.

## Fuente única de la verdad

- Define en `lib/` los tipos que comparten la API, el correo y la UI, e impórtalos desde allí sin redefinirlos en los archivos que los usan.
- Centraliza en `lib/format.ts` las utilidades de fecha y formato, y reutilízalas entre pantallas.

## Errores

- Devuelve todas las respuestas de error de la API como JSON con la forma `{ error: string }`.
- Usa el código de estado HTTP que corresponda a cada error de negocio y reserva `200` para respuestas exitosas.
- Comprueba `response.ok` en el cliente antes de interpretar el cuerpo de la respuesta.
- Muestra en la UI mensajes de error redactados para el usuario y omite los mensajes crudos del proveedor.

## Base de datos

- Guarda cada migración en un archivo versionado y evita las migraciones mediante SQL suelto.
- Habilita RLS en cada tabla expuesta.

## Verificación

- Ejecuta `npm run typecheck` al modificar TypeScript y `npm run build` para comprobar cambios que afecten la compilación de producción.
