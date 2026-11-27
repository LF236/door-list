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

La única página de la aplicación es `/`. El título, la fecha y el lugar del evento están definidos en `app/page.tsx`. El botón «Regístrame» es visible y todavía no tiene ninguna acción.

No incluye base de datos, autenticación, servicios externos ni exportación estática a `out`.
