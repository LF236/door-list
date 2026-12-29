# Recomendaciones para QR y lectura con cámara

Fecha: 28 de diciembre de 2026

## Generación del QR en el servidor

Recomendación: evaluar `qrcode` (`/soldair/node-qrcode`) para generar los códigos desde el servidor. Context7 documenta `toDataURL()` para obtener un PNG como data URL y `toString()` para producir SVG; ambas admiten promesas. La salida PNG encaja con la vista de entrada actual.

El proyecto usa actualmente `qrcode-generator` 2.0.4. Context7 devolvió documentación para `@liquid-js/qrcode-generator`, que ofrece renderizado a SVG y otros formatos, pero no se confirmó que corresponda al paquete instalado. Antes de mantenerlo o reemplazarlo, verificar la documentación exacta de la dependencia actual.

## Lectura desde la cámara del navegador

Recomendación provisional: evaluar `html5-qrcode` para una pantalla de acceso. La documentación consultada permite configurar lectura de QR, limitar formatos y cerrar el flujo con `stop()`. Al desmontar el lector, hay que detener la cámara antes de limpiar su vista.

La comparación solicitada con `@zxing/browser` quedó pendiente: la búsqueda en Context7 no devolvió una entrada identificable para esa librería. No se tomó una decisión definitiva entre lectores hasta consultar documentación actual de una segunda opción.

## Contexto de la futura implementación

- El QR actual codifica el código de entrada (`Ticket.code`), no el token privado de acceso a la página de entrada.
- La lectura desde cámara necesitará una capacidad de navegador, por lo que la pieza que la gestione será cliente. Mantener el resto de la página como Server Component cuando sea posible.
- El resultado del escaneo debe validarse en el servidor antes de marcar una entrada como usada; el contenido del QR no demuestra por sí mismo que la entrada sea válida.

## Fuentes consultadas

- Context7: `/soldair/node-qrcode`, API de servidor (`toDataURL`, `toString`).
- Context7: `/liquid-js/qrcode-generator`, renderizadores y uso en Node.js.
- Context7: `/mebjas/html5-qrcode`, formatos permitidos y ciclo de vida del lector.
