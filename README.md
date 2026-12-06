# Door List

Esqueleto de una plataforma de tickets para eventos con Next.js App Router, TypeScript y Tailwind CSS 4.

## Desarrollo

Requiere Node.js 20.9 o superior y npm.

```sh
npm install
npm run dev
```

Abre http://localhost:3000.

## Comprobaciones y producción

```sh
npm run typecheck
npm run build
npm start
```

La página pública `/` muestra un evento de ejemplo. El botón «Regístrame» todavía no tiene ninguna acción.

## Panel del organizador

Configura en `.env.local` la URL del proyecto y su clave pública (anon) de Supabase:

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=tu-clave-publica
```

Aplica, en orden, las migraciones de `supabase/migrations` al proyecto Supabase y habilita el inicio de sesión con correo y contraseña. Crea la cuenta del organizador en Supabase Auth y entra en `/organizador`. El panel permite crear, editar y eliminar eventos y tipos de entrada; las políticas de seguridad solo permiten modificar los propios. No uses una clave de servicio en el navegador.

El aforo total de un evento es opcional. Si se establece, la base de datos rechaza cualquier cambio que haga que la suma de aforos de los tipos de entrada lo supere, incluso ante cambios concurrentes. Un evento publicado debe tener al menos un tipo de entrada: para eliminar el último, primero vuelve el evento a borrador. Las fechas se introducen en la zona horaria local del navegador y se almacenan en UTC.
