# Hallazgos de la revisión de `feature/door-email-search`

La compilación de producción y la comprobación de tipos pasaron durante la revisión.

## [P3] «Reintentar» abre la cámara y pierde el correo de la búsqueda

**Ubicación** · [app/scan/scan.tsx, líneas 138 a 141](../app/scan/scan.tsx#L138-L141)

Si el operador busca a un asistente por correo y pulsa «Registrar acceso», la solicitud de `checkInRegistration` puede agotar el tiempo de espera. En ese caso, el botón «Reintentar» recibe el foco. Al pulsarlo, se abre la cámara y se pierde el correo introducido.

Si el asistente no tiene un código QR, el operador debe volver a «Buscar por correo» y escribir de nuevo la dirección. Además, es posible que el servidor ya haya registrado el acceso aunque la respuesta no haya llegado a tiempo.

La revisión recomienda conservar el correo de la búsqueda y hacer que «Reintentar» vuelva a consultar el estado de la entrada antes de ofrecer otro registro de acceso.
