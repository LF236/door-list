# Sistema visual

Los valores de color y las declaraciones completas viven en [globals.css](../../../../app/globals.css). Usa estas clases según su función.

| Uso | Clases |
| --- | --- |
| Fondo, superficie y divisores | `bg-canvas`, `sheet` (incluye `bg-paper` y `border-line`) |
| Texto normal y secundario sobre claro | `text-ink`, `text-muted` |
| Acción primaria, secundaria y discreta | `button`, `button button-secondary`, `action-link` |
| Escenario de evento | `event-stage`, `stage-meta`, `button button-admit` |
| Retroalimentación y estado | `feedback feedback-error`, `feedback feedback-success`, `status-label` con `status-positive` o `status-negative` cuando aplique |

Usa la fuente de sistema definida en `--font-sans`. Usa `page-title` en el título principal, `section-title` en títulos de sección y `stage-title` en el escenario destacado. Usa `text-base` para cuerpo de lectura, `text-sm` para metadatos y tablas operativas, `tabular-nums` para cifras comparables y `pass-code` para el código del pase. Usa etiquetas legibles para los estados de color.

Copia el espaciado del componente equivalente. Para una pieza operativa sin equivalente, usa estos valores.

| Relación | Patrón |
| --- | --- |
| Controles del mismo grupo | `gap-2` |
| Campos o elementos de un bloque | `gap-4` |
| Secciones hermanas | `gap-6` |
| Cabecera de página | `page-heading` |
| Interior de panel operativo | `p-5 sm:p-6` |
| Fila de tabla | `py-3` y `px-3` en las celdas. Usa `px-5 sm:px-6` en el borde exterior correspondiente |
| Botón, enlace de acción, campo y foco visible | Reutiliza las clases compartidas. Conservan la altura mínima de 44 px y el contorno global de 3 px |

Consulta [MASTER.md](../../../../design-system/door-list/MASTER.md) para la composición de eventos, registro, entrada y organizador. Si afecta al encargo y hay una diferencia entre la guía y el tema implementado, aplica los tokens del CSS y señala la discrepancia.

Comprueba en pantalla estrecha y ancha que los colores nuevos vengan del tema, que la jerarquía use los roles existentes, que el texto pueda envolver y que el foco siga visible al navegar con teclado.
