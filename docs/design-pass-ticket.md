# Revisión de diseño: pase de entrada

| # | Hallazgo | Archivo:línea | Decisión | Razón |
|---|---|---|---|---|
| F1 | Los estados «Usada» y «Revocada» no explican la consecuencia para el acceso; el QR sigue viéndose como el foco principal. | `app/entradas/[token]/page.tsx:59-60` | atender | Tiene sentido no lo ajuste en el respectivo archivo |
| F2 | Los estados de enlace no disponible o error de carga no indican una alternativa si revisar el enlace o reintentar no resuelve el problema. | `app/entradas/[token]/page.tsx:34-42` | atender | No maneje bien los estados de error |
| F3 | No hay tratamiento explícito para un estado de entrada desconocido en el mapeo de estados. | `app/entradas/[token]/page.tsx:46` | atender | Es un problema real |
| F4 | La vista no ofrece una acción para imprimir o guardar la entrada y recuperarla después de una interrupción. | `app/entradas/[token]/page.tsx:49-73` | Rechazado | No fue requerido por el cliente |
