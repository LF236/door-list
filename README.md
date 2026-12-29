# Door List

Esqueleto de una plataforma de tickets para eventos con Next.js App Router, TypeScript y Tailwind CSS 4.

## Desarrollo

Requiere Node.js 20.9 o superior y npm.

```sh
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Convenciones del proyecto

- **Rutas y componentes.** Define las rutas y los manejadores de API en `app/`. Coloca los componentes de una sola ruta junto a ella y mueve a `components/` los que se usen en dos o más rutas.
- **Next.js e interfaz.** Consulta la documentación oficial de la versión instalada de Next.js antes de escribir código que dependa del framework. Usa Server Components por defecto y añade `"use client"` cuando el componente necesite una capacidad del navegador, como gestionar estado interactivo. Aplica la skill [door-list-ui](.agents/skills/door-list-ui/SKILL.md) al trabajar en la interfaz.
- **Idioma.** Escribe el código, los identificadores, los tipos y los nombres de componentes en inglés. Escribe en español los textos visibles y los nombres de las rutas públicas.
- **Modelo de dominio.** `Event` es el evento, `TicketType` define la categoría y su cupo, `Registration` representa la inscripción de un asistente y `Ticket` es la entrada emitida para un registro confirmado.
- **Código compartido.** Define en `lib/` la lógica compartida y los tipos que usan la API, el correo y la interfaz. Reutiliza las utilidades de fecha y formato de `lib/format.ts`. Mantén los clientes de Supabase y el mapeo entre persistencia y aplicación en `lib/supabase/`.
- **Contratos y errores.** Usa `camelCase` en los campos de solicitud y respuesta de la API. Devuelve los errores como JSON con la forma `{ error: string }` y el código HTTP correspondiente. En el cliente, comprueba `response.ok` antes de interpretar el cuerpo y muestra mensajes redactados para el usuario.
- **Base de datos.** Reserva `snake_case` para la capa de persistencia y usa nombres de tabla en plural. Guarda los cambios de esquema en migraciones versionadas dentro de `supabase/migrations/` y habilita seguridad a nivel de fila (RLS) en cada tabla expuesta.

Consulta [AGENTS.md](AGENTS.md) para ver las instrucciones completas de contribución.

## Comprobaciones y producción

```sh
npm run typecheck
npm run build
npm start
```

La página pública `/` muestra los eventos publicados con registro abierto y enlaza a su página de registro. El listado se puede consultar sin iniciar sesión.

## Panel del organizador

Configura en `.env.local` la URL del proyecto y su clave pública (anon) de Supabase:

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=tu-clave-publica
```

Aplica, en orden, las migraciones de `supabase/migrations` al proyecto Supabase y habilita el inicio de sesión con correo y contraseña. Crea la cuenta del organizador en Supabase Auth y entra en `/dashboard`. El enlace anterior, `/organizador`, redirige al panel. Desde ahí puedes crear, editar y eliminar tus eventos y tipos de entrada.

Abre «Ver registros» en un evento para consultar los registros confirmados frente al aforo de cada tipo de entrada y la lista de asistentes. Solo el dueño puede leer la lista. Aplica la migración `20261216000000_organizer_registrations.sql` antes de desplegar el panel.

El aforo total de un evento es opcional. Si se establece, la base de datos rechaza cualquier cambio que haga que la suma de aforos de los tipos de entrada lo supere, incluso ante cambios concurrentes. Un evento publicado debe tener al menos un tipo de entrada: para eliminar el último, primero vuelve el evento a borrador. Las fechas se introducen en la zona horaria local del navegador y se almacenan en UTC.

## Registro público

Aplica las migraciones de registro público y conteos antes de desplegar la aplicación. Desde `/dashboard`, usa «Copiar enlace» en un evento publicado y vigente para compartir `/eventos/<id>/registro`. Cualquier asistente con el enlace puede consultar el cupo total y por tipo de entrada y registrarse con su nombre y correo sin iniciar sesión. El organizador ve el total de registros confirmados de cada uno de sus eventos.

El registro admite un correo por evento y permanece abierto durante todo el día del evento en UTC−06:00 fijo. Supabase confirma el cupo en el momento del alta. Si necesitas cerrar un evento con registros confirmados, vuelve el evento a borrador. Supabase protege los registros al impedir eliminar el evento o sus tipos de entrada asociados.

En «Eventos creados», el panel muestra el cupo restante de cada tipo y el total disponible del evento. Los conteos se actualizan al volver al panel o al guardar cambios de aforo. Aplica la migración de disponibilidad del organizador antes de desplegar este cambio.

## Entradas emitidas

Aplica la migración de emisión antes de desplegar la aplicación. Un registro confirmado genera una entrada válida y muestra «Ver mi entrada». El enlace personal permite consultar los datos del asistente, el estado y el QR. El QR contiene el código de la entrada. El enlace usa un token independiente y debe guardarse de forma privada.

La migración también emite entradas para los registros existentes. Los enlaces de esas entradas quedan en la base de datos para su entrega por el organizador.

Los nuevos registros confirmados reciben un correo de Resend con el nombre, la fecha y el lugar del evento. El QR va incluido en el cuerpo del mensaje. Configura `RESEND_API_KEY` y `RESEND_FROM_EMAIL` en el servidor y usa un remitente de un dominio verificado en Resend. Si falla el envío, el registro sigue confirmado y el asistente puede guardar la entrada desde «Ver mi entrada».

## Control de acceso

Aplica las [migraciones](supabase/migrations/) en orden ascendente de nombre. La [migración de control de acceso](supabase/migrations/20261229000000_ticket_check_in.sql) crea `event_staff` y las funciones `get_scan_events` y `check_in_ticket` que usa el escáner.

El organizador puede pulsar «Escanear entradas» en el detalle de un evento publicado. Esto abre `/scan?eventId=<eventId>` con el evento seleccionado.

### Asignar personal de puerta

En `public.event_staff`, crea una fila por asignación con el ID del evento en `event_id` y el ID de la cuenta de Supabase Auth en `user_id`. La persona asignada puede validar entradas de ese evento. El panel de organización sigue reservado al propietario. Para retirar el permiso, elimina la fila correspondiente.

### Registrar una entrada

1. Inicia sesión en `/scan`. Si tienes acceso a varios eventos publicados, elige el que corresponde a esa puerta.
2. Permite el acceso a la cámara desde HTTPS o localhost y centra el QR. También puedes pulsar «Escribir código» e introducir el código que aparece debajo del QR.
3. Comprueba el resultado y pulsa «Escanear siguiente» para reactivar la cámara.

| Resultado | Qué ocurrió |
| --- | --- |
| Válida | El acceso quedó registrado y la entrada pasó a usada. |
| Usada | La entrada ya se utilizó. El conteo de accesos se mantiene. |
| No encontrada | El código no corresponde a una entrada válida o usada del evento seleccionado. Revisa el evento y el código. |

Si se interrumpe la conexión, vuelve a escanear para comprobar el estado. La base de datos bloquea la fila durante la validación para evitar que dos puertas registren dos veces la misma entrada.
