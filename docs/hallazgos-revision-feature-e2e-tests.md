# Hallazgos de la revisión de `feature/e2e-tests`

La revisión detectó tres hallazgos de prioridad P2 y uno de prioridad P3. La ejecución de la CLI de Supabase no pudo completarse en el entorno de revisión, por lo que quedó pendiente la verificación del flujo E2E completo.

## [P2] Chromium requiere un entorno gráfico para ejecutar las pruebas

En [ticket-flow.test.mjs, línea 71](../tests/e2e/ticket-flow.test.mjs#L71), la opción `headless: false` obliga a Chromium a abrir una ventana. En un entorno Linux sin servidor gráfico, el navegador se cierra antes de abrir la primera página, incluso con Docker, Supabase y Chromium instalados según el README. La cámara virtual ya proporciona su propio flujo de vídeo.

La revisión recomienda ejecutar Chromium sin interfaz gráfica por defecto y permitir que quien depure la prueba active la ventana del navegador y la opción `slowMo`.

## [P2] El ejecutor de pruebas puede no encontrar la CLI de Supabase

En [services.mjs, líneas 24 a 26](../tests/e2e/services.mjs#L24-L26), el ejecutor invoca la CLI mediante `npx --no-install`. El comando `npm ci` no instala la CLI de Supabase y `npx --no-install` impide descargarla. Si la CLI no está disponible en el entorno ni en la caché de npm, `setupSupabase` puede fallar incluso al seguir las instrucciones del README para una instancia que ya está en ejecución.

La revisión recomienda fijar una versión de la CLI como dependencia de desarrollo o documentar el requisito y comprobar su disponibilidad antes de ejecutar la prueba.

## [P2] La guía del escáner indica una búsqueda por correo que no está disponible

El [README, línea 86](../README.md#L86), indica que el personal puede buscar una entrada por correo electrónico si el QR resulta ilegible. El [escáner](../app/scan/scan.tsx) solo permite usar la cámara o introducir el código manualmente. Además, la migración enlazada, `20261229000001_scan_ticket_by_email.sql`, no existe en el repositorio.

La revisión recomienda retirar ese paso de la guía hasta que esté disponible la búsqueda por correo.

## [P3] La lista de asistentes carece de la opción de reenvío descrita en la guía

El [README, línea 59](../README.md#L59), dirige a los organizadores a la acción «Reenviar entrada» para recuperar una entrada. Esa acción no aparece en la lista de asistentes. El [gestor de registros](../app/api/registros/route.ts) solo llama a `sendTicketEmail` cuando se confirma un registro nuevo.

La revisión recomienda retirar el párrafo hasta que se implemente el reenvío.
