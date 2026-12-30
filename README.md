# Door List

Door List permite publicar eventos, gestionar cupos, emitir entradas con QR y registrar la asistencia en puerta. La aplicación usa Next.js App Router, TypeScript y Tailwind CSS 4, con Supabase para datos y autenticación y Resend para el envío de entradas.

## Desarrollo local

Necesitas npm y un proyecto de Supabase. La aplicación requiere Node.js 22 o superior. Para ejecutar también las pruebas de TypeScript con los comandos de esta guía, se recomienda Node.js 24 o superior.

### 1. Instala las dependencias

Desde la raíz del repositorio, ejecuta estos comandos. Si ya tienes `.env.local`, conserva el archivo y compáralo con la [plantilla](.env.example).

```sh
npm ci
cp -n .env.example .env.local
```

### 2. Configura las variables de entorno

Git versiona [`.env.example`](.env.example) con los valores vacíos e ignora `.env.local` mediante [`.gitignore`](.gitignore).

| Variable | Dónde configurarla | Para qué sirve |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Navegador y servidor | URL del proyecto de Supabase. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Navegador y servidor | Clave publicable del proyecto. Usa una clave con prefijo `sb_publishable_` o la clave pública heredada `anon`. |
| `RESEND_API_KEY` | Solo servidor | Clave privada para enviar entradas por correo. |
| `RESEND_FROM_EMAIL` | Solo servidor | Remitente de un dominio verificado en Resend. |

[La configuración de Supabase](lib/supabase/config.ts) requiere las dos variables públicas. Si falta alguna, quedan inhabilitados el listado de eventos, el registro, la consulta de entradas, el panel y el escáner. Next.js incorpora estos valores al código del navegador al compilar. Si los cambias en producción, vuelve a compilar. Nunca uses una clave secreta o `service_role` en una variable pública.

[El envío de correo](lib/send-ticket-email.ts) requiere las dos variables de Resend. Si falta alguna o falla el envío, [la API de registro](app/api/registros/route.ts) conserva la inscripción confirmada y devuelve `emailSent: false`. El asistente puede abrir y guardar la entrada desde «Ver mi entrada».

La plantilla también menciona `GITHUB_PAT_TOKEN` como comentario. Solo el [conector de GitHub de Codex](.codex/config.toml) lo usa para autenticarse. Si usas el conector, configura el token en el entorno de Codex, fuera de `.env.local`.

### 3. Prepara Supabase

1. Aplica las [migraciones](supabase/migrations/) en orden ascendente de nombre. La [migración de control de acceso](supabase/migrations/20261229000000_ticket_check_in.sql) crea `event_staff` y las funciones `get_scan_events` y `check_in_ticket` que usa el escáner.
2. Habilita el inicio de sesión con correo y contraseña en Supabase Auth y crea una cuenta para el organizador.
3. Si habrá personal de puerta, crea una cuenta por persona y sigue las instrucciones de [control de acceso](#control-de-acceso) después de publicar el evento.

### 4. Inicia la aplicación

```sh
npm run dev
```

Abre [la página pública](http://localhost:3000) para consultar los eventos con registro abierto o [el panel](http://localhost:3000/dashboard) para crear el primero.

## Panel del organizador

Entra en `/dashboard` con la cuenta del organizador. La ruta anterior `/organizador` redirige al panel. Desde «Eventos creados» puedes editar y eliminar eventos y tipos de entrada, consultar el cupo restante y copiar el enlace de registro de un evento publicado y vigente. «Registros por día» muestra la evolución de las inscripciones del evento publicado que elijas.

El aforo total de un evento es opcional. Si se establece, la base de datos rechaza cualquier cambio que haga que la suma de aforos de los tipos de entrada lo supere, incluso ante cambios concurrentes. Un evento publicado debe tener al menos un tipo de entrada: para eliminar el último, primero vuelve el evento a borrador. Las fechas se introducen en la zona horaria local del navegador y se almacenan en UTC.

### Asistentes y exportación

Abre «Ver registros» para consultar el detalle en `/dashboard/eventos/<eventId>`. Solo el propietario puede consultar la lista de asistentes. El detalle distingue los registros confirmados de los accesos ya registrados y muestra el aforo por tipo de entrada.

En la fila de cada asistente con entrada válida, «Reenviar entrada» envía el mismo QR al correo registrado mediante Resend. El reenvío conserva el código y el estado de la entrada.

- **Actualizar asistencia** actualiza los conteos y la lista. También se actualizan al volver a la pestaña. Las personas que ya entraron aparecen con la etiqueta «Check-in realizado».
- **Descargar CSV** exporta todas las páginas de asistentes con entrada válida o utilizada. Incluye nombre, correo, tipo de entrada, código, fecha de compra y estado de la entrada. Si la lista está vacía, se conservan los encabezados y se oculta la descarga.

## Registro público y entradas

La página `/` muestra los eventos publicados con registro abierto y cupo disponible. Cualquier persona puede entrar en `/eventos/<eventId>/registro`, consultar el cupo por tipo de entrada y registrarse con su nombre y correo sin iniciar sesión.

El registro admite un correo por evento y permanece abierto hasta el final del día del evento en UTC−06:00 fijo. Supabase comprueba el cupo al confirmar el registro. Para cerrar un evento con registros confirmados, vuelve a ponerlo en borrador. La base de datos impide eliminar eventos o tipos de entrada con registros asociados.

Cada registro confirmado genera una entrada. «Ver mi entrada» abre `/entradas/<token>` con los datos del asistente, el estado y el QR. El enlace personal incluye un token privado distinto del código que contiene el QR. Con Resend configurado, el asistente también recibe por correo el QR, el nombre, la fecha y el lugar del evento.

La [migración de emisión](supabase/migrations/20261207000002_issue_tickets.sql) genera entradas para los registros previos. Sus enlaces quedan en la base de datos para que el organizador pueda entregarlos.

## Control de acceso

El organizador puede pulsar «Escanear entradas» en el detalle de un evento publicado. Esto abre `/scan?eventId=<eventId>` con el evento seleccionado.

### Asignar personal de puerta

En `public.event_staff`, crea una fila por asignación con el ID del evento en `event_id` y el ID de la cuenta de Supabase Auth en `user_id`. La persona asignada puede validar entradas de ese evento. El panel de organización sigue reservado al propietario. Para retirar el permiso, elimina la fila correspondiente.

### Registrar una entrada

1. Inicia sesión en `/scan`. Si tienes acceso a varios eventos publicados, elige el que corresponde a esa puerta.
2. Permite el acceso a la cámara desde HTTPS o localhost y centra el QR. También puedes pulsar «Escribir código» e introducir el código que aparece debajo del QR.
3. Si el QR es ilegible, pulsa «Buscar por correo» y escribe el correo completo del registro. Comprueba el nombre y el tipo de entrada antes de pulsar «Registrar acceso». La búsqueda por sí sola conserva el estado de la entrada. Esta opción requiere la [migración de búsqueda por correo](supabase/migrations/20261229000001_scan_ticket_by_email.sql).
4. Comprueba el resultado y pulsa «Escanear siguiente» para reactivar la cámara.

| Resultado | Qué ocurrió |
| --- | --- |
| Válida | El acceso quedó registrado y la entrada pasó a usada. |
| Usada | La entrada ya se utilizó. El conteo de accesos se mantiene. |
| No encontrada | El código no corresponde a una entrada válida o usada del evento seleccionado. Revisa el evento y el código. |

Si se interrumpe la conexión, vuelve a escanear para comprobar el estado. La base de datos bloquea la fila durante la validación para evitar que dos puertas registren dos veces la misma entrada.

## Comprobaciones y producción

Ejecuta la comprobación de tipos, las pruebas de asistentes y exportación CSV y la compilación de producción.

```sh
npm run typecheck
node --test tests/attendees.test.mjs
npm run build
```

Para servir la compilación localmente, ejecuta `npm start`.

### Pruebas de extremo a extremo

Con Docker en marcha y las dependencias instaladas con `npm ci`, instala Chromium una vez y arranca Supabase desde la raíz del proyecto. Si la instancia ya está activa, puedes pasar directamente a `npm run test:e2e`. Cuando haya migraciones pendientes, aplícalas antes con `npx supabase migration up --local`.

```sh
npx playwright install chromium
npx supabase start
npm run test:e2e
```

La prueba obtiene la URL y las claves de la instancia local con `npx supabase status -o json`. Inicia Next.js en un directorio temporal con la URL local y la clave publicable. El proceso de pruebas usa la clave de servicio para crear un organizador temporal en Supabase Auth y eliminar su evento, registros, entradas y cuenta al terminar, incluso si falla una comprobación.

Dos sesiones de Chromium publican el evento y registran al asistente mediante la API local de Supabase. Un buzón local captura el correo de Resend. Una cámara virtual presenta el QR adjunto dos veces para comprobar que solo se registra un acceso.

## Convenciones del proyecto

- **Rutas y componentes.** Define las rutas y los manejadores de API en `app/`. Coloca los componentes de una sola ruta junto a ella y mueve a `components/` los que se usen en dos o más rutas.
- **Next.js e interfaz.** Consulta la documentación oficial de la versión instalada de Next.js antes de escribir código que dependa del framework. Usa Server Components por defecto y añade `"use client"` cuando el componente necesite una capacidad del navegador, como gestionar estado interactivo. Aplica la skill [door-list-ui](.agents/skills/door-list-ui/SKILL.md) al trabajar en la interfaz.
- **Idioma.** Escribe el código, los identificadores, los tipos y los nombres de componentes en inglés. Escribe en español los textos visibles y los nombres de las rutas públicas.
- **Modelo de dominio.** `Event` es el evento, `TicketType` define la categoría y su cupo, `Registration` representa la inscripción de un asistente y `Ticket` es la entrada emitida para un registro confirmado.
- **Código compartido.** Define en `lib/` la lógica compartida y los tipos que usan la API, el correo y la interfaz. Reutiliza las utilidades de fecha y formato de `lib/format.ts`. Mantén los clientes de Supabase y el mapeo entre persistencia y aplicación en `lib/supabase/`.
- **Contratos y errores.** Usa `camelCase` en los campos de solicitud y respuesta de la API. Devuelve los errores como JSON con la forma `{ error: string }` y el código HTTP correspondiente. En el cliente, comprueba `response.ok` antes de interpretar el cuerpo y muestra mensajes redactados para el usuario.
- **Base de datos.** Reserva `snake_case` para la capa de persistencia y usa nombres de tabla en plural. Guarda los cambios de esquema en migraciones versionadas dentro de `supabase/migrations/` y habilita seguridad a nivel de fila (RLS) en cada tabla expuesta.

Consulta [AGENTS.md](AGENTS.md) para ver las instrucciones completas de contribución.
