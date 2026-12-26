# Diseño de la sesión del organizador

## Resumen

La pantalla de acceso es breve y fácil de entender: presenta campos etiquetados para correo y contraseña, y comunica el envío y los errores. La crítica encontró tres oportunidades de mejora: el escenario visual de eventos compite con la tarea operativa, no existe una ruta visible para recuperar el acceso y el error general no indica qué hacer cuando el reintento no funciona.

## Hallazgos

```json
[
  {
    "Hallazgo": "F1 — El escenario promocional domina una tarea operativa. El estilo oscuro e ilustrado de EventStage compite con el formulario de inicio de sesión.",
    "Archivo:Linea": "app/dashboard/organizer-session.tsx:91-93",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "F2 — No hay una ruta visible para recuperar el acceso cuando el organizador olvida sus credenciales o no logra iniciar sesión.",
    "Archivo:Linea": "app/dashboard/organizer-session.tsx:94-106",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "F3 — El error general pide intentar de nuevo, pero no da un siguiente paso si el problema persiste.",
    "Archivo:Linea": "app/dashboard/organizer-session.tsx:54, 74, 105",
    "Desicion": "atender",
    "Razon": ""
  }
]
```
