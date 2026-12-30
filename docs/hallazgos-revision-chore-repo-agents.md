# Hallazgos de la revisión de `chore/repo-agents`

La revisión identificó dos problemas en las instrucciones de delegación. El parche no modifica el comportamiento de la aplicación.

## [P2] Comprobar la configuración antes de ejecutar las pruebas E2E

**Ubicación** — [Perfil de testing_e2e, líneas 13 a 15](../.codex/agents/testing_e2e.toml#L13-L15)

El perfil pide reutilizar los servicios de `tests/e2e/` y ejecutar `npm run test:e2e`. En una copia limpia del repositorio falta ese directorio y [package.json](../package.json) carece de la dependencia de Playwright y del script `test:e2e`. Al ejecutar el comando, npm devuelve `Missing script: "test:e2e"`.

Incluso una solicitud para ejecutar un escenario existente obliga al agente a preparar el entorno de pruebas o informar de un bloqueo.

**Corrección propuesta** — Distinguir entre configurar el entorno y ejecutar pruebas existentes. Para una ejecución, comprobar primero que estén disponibles el script, Playwright, el escenario y los servicios locales. Si falta algún requisito, informar de qué falta y qué pruebas quedaron pendientes. Si la tarea incluye preparar el entorno, configurar los elementos necesarios y verificar la ejecución.

## [P3] Usar un fallo de correo reproducible en el ejemplo de delegación

**Ubicación** — [AGENTS.md, línea 16](../AGENTS.md#L16)

El ejemplo pide diagnosticar un error HTTP 502 al reenviar una entrada. El repositorio carece de una ruta de reenvío y de una acción equivalente en el panel del organizador, por lo que el agente no puede reproducir el caso descrito.

En el envío inicial, si falla el correo después de confirmar la inscripción, la API devuelve HTTP 200 con `emailSent: false`. [Manejador de registros, líneas 38 a 52](../app/api/registros/route.ts#L38-L52)

**Corrección propuesta** — Usar el ejemplo «Usa emails_entradas para diagnosticar por qué POST /api/registros devuelve emailSent: false al confirmar una inscripción». Si se quiere conservar el ejemplo de reenvío, plantearlo como una tarea de implementación.
