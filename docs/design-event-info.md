# Crítica de diseño: detalle de evento

**Ruta evaluada:** `app/dashboard/eventos/[eventId]`  
**Modo:** Operate (panel de organización)  
**Método:** dual-agent (Assessment A: revisión de diseño; Assessment B: detector y evidencia de navegador)

## Resumen

La pantalla combina una identidad visual propia de Door List —el escenario del evento— con información práctica de organización: estado, fecha y sede, registros confirmados, aforo por tipo de entrada y lista de asistentes. La jerarquía general y los estados de carga, vacío y error ofrecen una base clara para operar el evento.

La revisión encontró oportunidades en control y navegación, precisión de términos, recuperación de conteos, jerarquía entre resumen y lista, y claridad sobre el alcance de la exportación CSV. La evaluación heurística fue **26/40 (Aceptable)**. Fallaron 2 de 8 comprobaciones de carga cognitiva: el foco principal compite entre varias áreas y toda la complejidad de administración aparece a la vez. No se detectaron puntos de decisión con más de cuatro opciones visibles.

El detector automático escaneó el objetivo y devolvió `[]` (cero hallazgos). No hubo inspección visual en navegador: el host de acceso al navegador no estaba disponible. Por eso, las observaciones de diseño se apoyan en el código fuente y no en una captura renderizada.

## Puntuación heurística

| # | Heurística | Puntuación | Hallazgos para el siguiente punto |
|---|---|---:|---|
| 1 | Visibilidad del estado del sistema | 3/4 | F1 → 4 |
| 2 | Correspondencia con el mundo real | 3/4 | F2 → 4 |
| 3 | Control y libertad del usuario | 2/4 | F3 → 3 |
| 4 | Consistencia y estándares | 3/4 | F4 → 4 |
| 5 | Prevención de errores | 3/4 | F5 → 4 |
| 6 | Reconocimiento antes que recuerdo | 3/4 | F6 → 4 |
| 7 | Flexibilidad y eficiencia | 2/4 | F7 → 3 |
| 8 | Diseño estético y minimalista | 3/4 | F8 → 4 |
| 9 | Reconocer, diagnosticar y recuperarse de errores | 3/4 | F9 → 4 |
| 10 | Ayuda y documentación | 1/4 | F10 → 2 |
| **Total** |  | **26/40** | **Aceptable** |

## Especificidad de diseño

El escenario, el estado de publicación y las cifras de registros y aforo hacen que la pantalla se sienta ligada a Door List. Al llegar a la tabla de asistentes, la experiencia se acerca más a un panel administrativo genérico. La oportunidad principal es ordenar el trabajo del organizador alrededor de la información y acción más importantes para este evento.

## Fortalezas

- El escenario muestra título y estado del evento con una identidad visual reconocible.
- El desglose de aforo por tipo de entrada presenta cifras operativas fáciles de comparar.
- La interfaz contempla carga, ausencia de datos, error, reintento y paginación con mensajes en español.

## Carga cognitiva

Fallan 2 de 8 comprobaciones:

- **Foco único:** escenario, aforos y tabla compiten por atención; no queda inequívoco qué tarea debe priorizar el organizador.
- **Revelación progresiva:** la tabla de asistentes y la exportación aparecen junto con todo el resumen desde la primera vista.

No se observó un punto con más de cuatro opciones de acción visibles. La lista de tipos de entrada podría crecer sin agrupación, aunque esto depende de los datos del evento.

## Recorrido emocional y personas

La entrada en el escenario orienta y da contexto. Al pasar a la tabla, la prioridad visual pierde claridad. La descarga de toda la lista puede generar incertidumbre sobre su alcance y duración. Los errores de carga ofrecen reintento, aunque el control de conteos puede reiniciar más estado del necesario.

- **Alex, organizador con experiencia:** la paginación y la exportación permiten trabajar con la lista, pero falta una vía visible para editar el evento y el alcance del CSV no queda explicado.
- **Sam, usuario de teclado o lector de pantalla:** la tabla tiene encabezados semánticos y hay regiones de estado; el contraste y el foco visible no se pudieron verificar sin renderizar la pantalla.
- **Organizadora de un evento pequeño o mediano:** el resumen y el aforo por tipo son útiles. La palabra «vendidas» puede sugerir transacciones de compra y la falta de edición desde este detalle interrumpe la gestión.
- **Persona que hará check-in en una etapa futura:** la lista identifica asistentes y entradas, pero no presenta acciones de control de acceso. Conviene que esta pantalla no se confunda con una herramienta de check-in.

## Hallazgos

1. **F1 · P2 · Visibilidad del estado:** el botón «Reintentar conteos» usa `retry`, que reinicia la carga del evento además de los conteos. Puede devolver el resumen y la lista a esqueletos sin que el usuario haya solicitado recargar todo. Separar la recarga de conteos de la recarga del evento.
2. **F2 · P2 · Correspondencia con el mundo real:** «vendidas» puede implicar que hubo una compra, aunque la pantalla gestiona registros confirmados. Usar una etiqueta que describa el registro, como «registros confirmados» o «personas inscritas».
3. **F3 · P2 · Control y libertad:** el enlace visible de regreso lleva a «Tus eventos», pero no hay acceso directo a editar o administrar el evento desde su detalle. Añadir una vía clara hacia la configuración del evento.
4. **F4 · P2 · Consistencia:** el título de página «Registros del evento» no refleja todo lo que muestra el detalle —evento, aforo y asistentes— ni aporta un contexto estable con el nombre del evento. Alinear el título de documento con la vista y su contexto.
5. **F5 · P2 · Prevención de errores:** la etiqueta solo trata explícitamente el estado `publicado`; cualquier estado inesperado se muestra como «Borrador». Evitar que un estado desconocido se presente como un estado válido y distinto.
6. **F6 · P2 · Reconocimiento:** los tipos sin límite no muestran barra de ocupación; su capacidad se comunica como «sin límite», pero la ocupación registrada queda solo como cifra. Asegurar que la cifra y el estado sin límite sean claros y accesibles.
7. **F7 · P2 · Flexibilidad y eficiencia:** la acción «Descargar CSV» carga y exporta a todos los asistentes, independientemente de la página visible, sin indicar alcance o cantidad. Comunicar qué se descargará y cuánto puede tardar una lista grande.
8. **F8 · P2 · Diseño estético y minimalista:** escenario, aforos y lista de asistentes reciben un peso visual parecido. Dar prioridad más clara a la tarea principal del organizador y reducir la competencia entre el resumen y la tabla.
9. **F9 · P2 · Recuperación de errores:** al cambiar de página, las filas anteriores se eliminan antes de completar la nueva carga; si falla, se muestra el error y reintento sin explicar qué pasó con el contenido anterior. Mantener o contextualizar la lista durante el reintento.
10. **F10 · P3 · Ayuda y documentación:** la vista no explica qué incluye el CSV ni qué representa el conteo mostrado. Añadir ayuda contextual breve en esos puntos de decisión.

## Evidencia de detector y navegador

- **Detector:** `impeccable detect --json 'app/dashboard/eventos/[eventId]'` escaneó el objetivo; resultado `[]`, cero hallazgos deterministas.
- **Falsos positivos del detector:** ninguno reportado.
- **Navegador:** no se abrió URL ni se inspeccionaron viewports o consola porque el host de acceso al navegador devolvió «The browser access host is unavailable».
- **Overlay:** no se intentó inyectar el overlay al no estar disponible el navegador.
- **Servidor local:** no se inició; no hubo limpieza pendiente.

## JSON de hallazgos

Cada objeto es un hallazgo individual. `Desicion` y `Razon` se dejan vacías para completar.

```json
[
  {
    "Hallazgo": "F1 · P2 · Reintentar conteos reinicia también la carga del evento y puede devolver el resumen y la lista a esqueletos.",
    "Archivo:Linea": "app/dashboard/eventos/[eventId]/organizer-event-details.tsx:139-140",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "F2 · P2 · «Vendidas» puede implicar una compra, aunque se muestran registros confirmados.",
    "Archivo:Linea": "app/dashboard/eventos/[eventId]/organizer-event-details.tsx:128-130",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "F3 · P2 · Falta una vía directa desde el detalle para editar o administrar el evento.",
    "Archivo:Linea": "app/dashboard/eventos/[eventId]/organizer-event-details.tsx:67-68",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "F4 · P2 · El título de página «Registros del evento» no representa todo el contenido del detalle ni su contexto.",
    "Archivo:Linea": "app/dashboard/eventos/[eventId]/page.tsx:5",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "F5 · P2 · Un estado inesperado del evento se presenta silenciosamente como «Borrador».",
    "Archivo:Linea": "app/dashboard/eventos/[eventId]/organizer-event-details.tsx:82-84",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "F6 · P2 · Los tipos de entrada sin límite carecen de una representación visual de ocupación.",
    "Archivo:Linea": "app/dashboard/eventos/[eventId]/organizer-event-details.tsx:122-126",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "F7 · P2 · La exportación incluye todos los asistentes, pero no explica el alcance ni la cantidad y puede tardar en listas grandes.",
    "Archivo:Linea": "app/dashboard/eventos/[eventId]/organizer-event-details.tsx:187-205, 212-214",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "F8 · P2 · El escenario, el resumen de aforo y la lista compiten por prioridad visual.",
    "Archivo:Linea": "app/dashboard/eventos/[eventId]/organizer-event-details.tsx:79-103, 145",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "F9 · P2 · El cambio de página borra las filas previas y el error no aclara si se conservaron; la recuperación queda poco contextualizada.",
    "Archivo:Linea": "app/dashboard/eventos/[eventId]/organizer-event-details.tsx:216, 219-223",
    "Desicion": "atender",
    "Razon": ""
  },
  {
    "Hallazgo": "F10 · P3 · Falta ayuda contextual sobre el conteo de registros y el alcance del CSV.",
    "Archivo:Linea": "app/dashboard/eventos/[eventId]/organizer-event-details.tsx:102-145",
    "Desicion": "atender",
    "Razon": ""
  }
]
```
