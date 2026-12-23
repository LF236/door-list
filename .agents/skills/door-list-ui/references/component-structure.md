# Estructura de componentes

| Pieza | Ubicación |
| --- | --- |
| Entrada de ruta, composición y datos disponibles en servidor | `app/<ruta>/page.tsx` o el layout que corresponda |
| Vista, estado interactivo o esqueleto usado por una ruta | Junto a esa ruta |
| Nueva pieza de UI usada por dos o más rutas | `components/` |
| Formato y lógica de dominio compartida | `lib/` |

Reutiliza las piezas compartidas en su ubicación vigente. Mantén la entrada de ruta como Server Component por defecto. Coloca `"use client"` en el componente más acotado que necesite estado, eventos o API del navegador. Un esqueleto sin interacción puede ser un componente de presentación.

## Composición

- **Página operativa.** Usa el marco de la ruta y una cabecera `page-heading` con un `h1.page-title`. Coloca los controles de la página en esa cabecera cuando correspondan y conserva `h2.section-title` en las secciones.
- **Tabla operativa.** Monta una `section.sheet.overflow-hidden` asociada a su título con `aria-labelledby`. Usa una cabecera `border-b border-line p-5 sm:p-6` y un `h2.section-title`. Dentro van el cuerpo según [el estado de los datos](data-states.md) y, cuando aplique, la paginación.
- **Formulario.** Agrupa etiqueta y control con `field-label` y `field`. Conserva la distribución de la vista y las funciones de envío en el componente que gestiona el formulario. Usa [los ejemplos canónicos](canonical-examples.md) para elegir una implementación de referencia.
