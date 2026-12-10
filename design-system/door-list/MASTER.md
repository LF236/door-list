# Sistema de diseño de Door List

La entrada a un recinto inspira la identidad. El marco violeta que se abre hacia la luz aparece en el evento principal, el registro y la cabecera del pase. La geometría es abstracta. Las fechas y el contenido provienen de cada evento.

## Fundamentos visuales

| Token | Valor | Uso |
| --- | --- | --- |
| Canvas | `#F4F2F7` | Fondo y espacio entre secciones |
| Paper | `#FFFFFF` | Formularios, panel de gestión y respaldo del QR |
| Stage | `#251A33` | Presentación del evento y cabecera de la entrada |
| Ink | `#21192C` | Texto principal sobre superficies claras |
| Action | `#513684` | Acción primaria, navegación activa y foco |
| Admit | `#F9D4B5` | Acción principal y foco sobre el escenario oscuro |

`app/globals.css` contiene los tokens semánticos y las superficies compartidas. El estado conserva una etiqueta legible junto a su indicador de color. La tipografía de sistema permite que el nombre del evento domine en la portada y en el pase. Los datos operativos usan cifras tabulares y el código de entrada usa una fuente monoespaciada. Las superficies con profundidad se reservan para el escenario, el pase y las capas interactivas.

## Composición por vista

- **Eventos.** El primer evento por fecha ocupa el escenario principal. Los demás se ordenan en filas con día, lugar y una acción de registro. El listado transmite el mismo orden que los datos.
- **Registro.** La ficha del evento y el formulario tienen superficies separadas. El formulario agrupa disponibilidad, campos y confirmación. En móvil sigue a la ficha sin navegación intermedia.
- **Entrada.** El QR y el estado siguen al nombre del evento en el orden móvil. En escritorio, el talón queda al lado de los datos. El QR usa fondo blanco, tamaño intrínseco y margen de lectura.
- **Organizador.** El listado y el aforo son el centro del espacio de trabajo. El alta y la edición de eventos aparecen en un diálogo. Los tipos de entrada se pueden editar en su contexto y las acciones de evento se agrupan en un desplegable nativo.
- La cabecera mantiene Eventos y Organizador visibles en todas las rutas. Los controles principales alcanzan 44 px de alto y el foco tiene un contorno de 3 px. Los textos largos pueden continuar en otra línea.

## Sistema de movimiento

Los tiempos y las curvas se centralizan en `app/motion.css`. Las animaciones de contenido usan `opacity` y `transform` y las transiciones de control añaden color cuando comunica estado.

| Variante | Tiempo | Curva y uso |
| --- | --- | --- |
| Rápida | 110 ms | Estándar para respuesta inmediata al presionar o enfocar |
| Control | 160 ms | Asentamiento suave para indicadores, flechas y desplegables |
| Entrada | 260 ms | Desaceleración para diálogo, editor y retroalimentación |
| Salida | 155 ms | Aceleración para cerrar diálogos y desplegables |
| Vista | 230 ms | Desaceleración y hasta 6 px de desplazamiento |
| Secuencia | 36 ms | Retraso entre los primeros cuatro elementos de una lista |
| Carga | 1300 ms | Pulso de opacidad de hasta cuatro ciclos, sin desplazar contenido |

- `view-enter` acompaña la aparición de la vista. Los navegadores compatibles aplican también la transición nativa entre documentos del mismo origen. La navegación interna de Next conserva su entrada CSS.
- `reveal-panel` y `feedback-enter` acompañan la edición en contexto, las confirmaciones, los errores y cambios puntuales de conteo. El movimiento se limita al fragmento actualizado.
- Los diálogos y desplegables conservan su semántica nativa. Los navegadores compatibles animan la salida de sus capas. Teclado, foco y actualización de estado funcionan independientemente de la duración de la animación.
- `LoadingStatus` anuncia la carga y oculta los esqueletos decorativos a lectores de pantalla. El listado público y el pase usan los límites de Suspense del servidor. Registro y organizador usan sus estados de carga existentes.
- `prefers-reduced-motion` elimina desplazamientos, secuencias y pulsos. CSS cubre las transiciones actuales sin bibliotecas de animación, bucles de JavaScript ni desplazamiento ligado al scroll.
