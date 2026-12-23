## Contexto

- Ten en cuenta que la versión instalada de Next.js puede diferir de la que conoces y consulta su documentación oficial antes de escribir código que dependa del framework.
- Usa Server Components por defecto y añade `"use client"` solo cuando puedas señalar qué funcionalidad concreta requiere el cliente.
- Al crear, modificar, refactorizar o revisar la interfaz web, aplica la skill [door-list-ui](.agents/skills/door-list-ui/SKILL.md).

## Estructura

- Coloca las rutas en `app/`.
- Coloca la UI compartida en `components/`.
- Coloca la lógica y las utilidades compartidas en `lib/`.
- Coloca los clientes de Supabase en `lib/supabase/`.
- Coloca las migraciones del esquema en `supabase/migrations/`.
- Coloca cada componente que usa una sola ruta junto a esa ruta y muévelo a `components/` cuando lo usen dos o más rutas.

## Vocabulario

- Mantén el significado de `Event`, `TicketType`, `Ticket` y `Registration` en todo el repositorio sin usarlos como sinónimos entre sí.
- Nombra cada tabla con el nombre plural de su entidad en `snake_case`.

## Idioma

- Escribe el código en inglés y nombra los identificadores y los tipos en inglés.
- Escribe los textos visibles de la interfaz en español.
- Nombra las rutas públicas en español y los componentes que las sirven en inglés.

## Casing

- Usa `snake_case` solo dentro de la capa de persistencia.
- Usa `camelCase` en los campos de todos los contratos de solicitud y respuesta de la API.

## Fuente única de la verdad

- Define en `lib/` los tipos que comparten la API, el correo y la UI, e impórtalos desde allí sin redefinirlos en los archivos que los usan.
- Centraliza en `lib/` las utilidades de fecha y formato, y reutilízalas entre pantallas.

## Errores

- Devuelve todas las respuestas de error de la API como JSON con la forma `{ error: string }`.
- Usa el código de estado HTTP que corresponda a cada error de negocio y reserva `200` para respuestas exitosas.
- Comprueba `response.ok` en el cliente antes de interpretar el cuerpo de la respuesta.
- Muestra en la UI mensajes de error redactados para el usuario y omite los mensajes crudos del proveedor.

## Base de datos

- Guarda cada migración en un archivo versionado y evita las migraciones mediante SQL suelto.
- Habilita RLS en cada tabla expuesta.
