# Estados de datos

Mantén la cabecera de sección mientras cambia el cuerpo. Evalúa las condiciones en el orden de la tabla.

| Condición | Cuerpo |
| --- | --- |
| Falló la petición | Mensaje de error en español con `role="alert"` y acción `Reintentar` cuando la vista pueda repetir la consulta |
| La consulta espera su primera respuesta o se está cargando otra página sin filas visibles | `LoadingStatus` con etiqueta específica y tres filas decorativas de `skeleton-block`. Conserva el espaciado de fila y la distribución de columnas para cada ancho |
| La consulta terminó con éxito y sin filas | Un párrafo `p-5 text-sm text-muted sm:p-6`. Para asistentes, copia «Aún no hay asistentes registrados.» |
| La consulta terminó con filas | Tabla semántica con `thead`, `tbody` y `th scope="col"`, vinculada al título. Si una columna pasa a segundo plano en móvil, conserva su dato dentro de la fila. Mantén la paginación existente cuando aplique |

Conserva `LoadingStatus` de [event-presentation.tsx](../../../../app/ui/event-presentation.tsx) para anunciar la carga y ocultar el esqueleto a lectores de pantalla. Reutiliza el movimiento de [motion.css](../../../../app/motion.css), incluida su variante de movimiento reducido. Para una ausencia a nivel de vista, reutiliza `StatePanel` cuando la referencia de esa vista lo use.

## Comprobaciones

- Recorre error, carga, vacío y datos. Verifica que la etiqueta de carga se anuncie una vez por esqueleto y que el pulso se desactive con la preferencia de movimiento reducido.
- Con datos, comprueba los encabezados de tabla y que nombres y correos largos puedan envolver en móvil. Usa teclado para comprobar los controles de paginación y reintento cuando existan.
