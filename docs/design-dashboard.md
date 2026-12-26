# Diseño del dashboard

## Resumen

La crítica del panel del organizador obtuvo **28/40**. La interfaz identifica los eventos con claridad y mantiene cerca sus datos operativos, pero las tarjetas pueden ser densas cuando crecen la lista o el inventario. El riesgo principal aparece cuando falla una actualización: algunos datos anteriores permanecen visibles sin indicar claramente que podrían estar desactualizados. También se señaló la falta de búsqueda y filtros, orientación contextual y una forma de recuperarse de un borrado.

## Hallazgos

```json
[
  {
    "Hallazgo": "Tras fallar una actualización, los detalles anteriores del evento permanecen visibles y los conteos se limpian; el error no indica qué datos están desactualizados.",
    "Archivo:Linea": "app/dashboard/organizer-events.tsx:65",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "La lista no ofrece búsqueda ni filtros, así que localizar un evento entre muchos requiere revisar las tarjetas.",
    "Archivo:Linea": "app/dashboard/organizer-events.tsx:277",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "Cada tarjeta reúne identidad, descripción, métricas, tipos de entrada y controles; las listas largas desplazan el acceso a los registros.",
    "Archivo:Linea": "app/dashboard/organizer-events.tsx:302",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "Falta orientación contextual para configurar aforo, publicar el evento y compartir el enlace de registro.",
    "Archivo:Linea": "app/dashboard/organizer-events.tsx:421",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "Después de confirmar y completar un borrado no hay una opción para deshacer la acción.",
    "Archivo:Linea": "app/dashboard/organizer-events.tsx:461",
    "Desicion": "atender",
    "Razon": ""
  }
]
```
