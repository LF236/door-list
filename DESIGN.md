---
name: Door List
description: Sistema visual nocturno para publicar eventos y gestionar registros.
colors:
  canvas: "#f4f2f7"
  paper: "#ffffff"
  stub: "#ece7f2"
  ink: "#21192c"
  muted: "#645970"
  line: "#dcd4e4"
  control: "#8e809c"
  action: "#513684"
  action-hover: "#41296e"
  stage: "#251a33"
  stage-text: "#fff6f0"
  stage-muted: "#ddd0ea"
  admit: "#f9d4b5"
  success: "#18543c"
  success-wash: "#dff3e9"
  danger: "#982e46"
  danger-wash: "#f9e7eb"
typography:
  body:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  display:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "clamp(2rem, 4vw, 3.75rem)"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.048em"
  title:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.035em"
rounded:
  control: "0.5rem"
  sheet: "1rem"
spacing:
  control-height: "2.75rem"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "0.5rem 1rem"
    height: "2.75rem"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0.5rem 1rem"
    height: "2.75rem"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0.5rem 0.75rem"
    height: "2.75rem"
  sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
---

# Design System: Door List

## Overview
**Creative North Star: "El pase de acceso"**

Door List toma el pase de un evento como referencia visual: información que se identifica rápido, una superficie clara para leer y un área de acceso con presencia propia. El tono urbano y nocturno vive en el escenario violeta y sus acentos cálidos; el resto de la interfaz mantiene una base luminosa para que el panel de organización y los formularios se lean con facilidad.

La interfaz combina tipografía sans serif del sistema, bordes suaves y divisiones finas. La profundidad se reserva para el escenario del evento y las capas flotantes. Los detalles gráficos de portales enmarcan la presentación sin competir con los datos del evento.

**Key Characteristics:**
- Base clara con escenario violeta oscuro y acento cálido de acceso.
- Jerarquía compacta, títulos de tracking cerrado y datos fáciles de escanear.
- Bordes y separadores sostienen la estructura; las sombras tienen usos puntuales.

## Colors
La paleta parte de superficies malva muy claras y tinta violeta, con una acción violeta más saturada y un acento durazno para destacar el pase.

### Primary
- **Violeta de acción** (#513684): acciones principales, enlaces y foco. En hover, usar el violeta más profundo definido en `action-hover`.
- **Escenario nocturno** (#251a33): fondo del escenario de evento y su contenido destacado.
- **Durazno de acceso** (#f9d4b5): botón de admisión y acento cálido sobre el escenario oscuro.

### Neutral
- **Lienzo malva** (#f4f2f7): fondo general.
- **Papel** (#ffffff): hojas, paneles y controles.
- **Tinta** (#21192c): texto principal.
- **Tinta secundaria** (#645970): metadatos y etiquetas sobre fondos claros.
- **Línea malva** (#dcd4e4): bordes y separadores.
- **Control malva** (#8e809c): contornos de controles y separación del área de escaneo.
- **Talón** (#ece7f2): superficies secundarias y estado neutro.
- **Texto del escenario** (#fff6f0) y **texto secundario del escenario** (#ddd0ea): contenido sobre el fondo nocturno.

### Named Rules
**The Night Stage Rule.** Reserva el contraste nocturno y los brillos violetas para presentar el evento; mantén hojas, formularios y superficies de trabajo en la paleta clara.

## Typography
**Display / Body / Label-Mono Fonts:** system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; códigos de pase usan la pila monospace del sistema. La voz es directa y contemporánea, con títulos densos y texto de interfaz de lectura cómoda.

### Hierarchy
- **Display** (600, `clamp(2rem, 4vw, 3.75rem)`, 1.05, tracking -0.048em): título principal de página.
- **Headline** (600, `clamp(2.25rem, 6vw, 5rem)`, 0.97, tracking -0.048em): nombre del evento en el escenario; limitar la línea a unas 16 letras de ancho.
- **Title** (600, 1.25rem; hasta 1.5rem en pantallas mayores, line-height tight, tracking -0.035em): cabeceras de sección.
- **Body** (400, 1rem): texto de lectura y formularios.
- **Label** (600, 0.875rem): etiquetas de campo, navegación y metadatos compactos.
- **Wordmark** (800, 1.25rem, tracking -0.05em): marca en la cabecera.

## Layout
El marco de aplicación se centra y limita a 84rem, con padding lateral de 1rem, 2rem desde `sm` y 3rem desde `xl`. El contenido usa una retícula fluida: datos en dos columnas desde `sm`, registro con columna secundaria desde `lg` y tarjetas de organizador en dos columnas desde `md`, tres desde `xl`. Las listas se convierten de filas compactas en bloques legibles en móvil. El ritmo de página usa 1.75rem arriba en móvil y 2.5rem–3rem en pantallas mayores; las hojas usan 1.25rem–1.5rem de padding.

## Elevation & Depth
La estructura se apoya primero en color tonal y bordes. El escenario y el pase usan `0 24px 42px -34px rgb(39 26 54 / 65%)`; menús y diálogos usan `0 24px 80px -30px rgb(26 16 42 / 55%)`. Las capas flotantes aparecen sobre contenido existente con sombra amplia y oscura, sin convertir cada panel en una tarjeta elevada.

## Shapes
Los controles y etiquetas usan radios de 0.5rem; hojas y escenario, 1rem. Los bordes son finos y malva. El pase conserva una división discontinua entre detalles y zona de escaneo, con muescas semicirculares que evocan un boleto. El motivo gráfico del escenario usa marcos de portal rectangulares inclinados y líneas finas.

## Components
**Navegación —** enlaces de al menos 2.75rem de alto, texto semibold y radio de control; el estado activo se distingue con color de acción y subrayado animado de 2px. El foco visible conserva un contorno de 3px con offset de 3px.

**Botones —** altura mínima de 2.75rem, padding horizontal de 1rem, radio de control y tipografía de 0.875rem semibold. La acción principal usa violeta y texto blanco; la secundaria, papel, borde de línea y tinta; admisión usa durazno; las acciones destructivas usan peligro. Hover diferencia el tono, active reduce ligeramente la escala y disabled baja opacidad y bloquea el cursor.

**Campos —** alto mínimo de 2.75rem, fondo papel, borde de control, padding horizontal de 0.75rem y radio de control. Hover y foco cambian el borde a violeta de acción; disabled usa opacidad reducida.

**Hojas y paneles —** superficie papel con borde de línea y radio de 1rem. Cabeceras separadas por borde inferior; cuerpo con padding de 1.25rem a 1.5rem.

**Etiquetas de estado y mensajes —** las etiquetas usan fondo talón y un punto circular; positivo y negativo usan sus lavados semánticos. Los mensajes conservan borde completo, fondo claro y texto correspondiente al estado.

**Escenario de evento —** superficie violeta oscura, radio de 1rem, texto cálido, metadatos lavanda y arte de portales superpuestos. El acento de admisión también colorea el foco visible en esta superficie.

**Pase —** hoja dividida en detalles y zona de escaneo; el área de escaneo usa fondo talón, borde discontinuo y muescas circulares alineadas al separador.

**Diálogo —** panel papel centrado, ancho máximo de 36rem, radio de 1rem y sombra de overlay. Entra con desplazamiento y escala sutiles; el movimiento se elimina cuando se solicita movimiento reducido.

## Do's and Don'ts
### Do:
- **Do** reservar `#251a33` y el arte de portal para las presentaciones de evento.
- **Do** mantener contraste de texto con tinta sobre superficies claras y texto cálido sobre el escenario.
- **Do** usar `#513684` para acciones primarias y foco visible.
- **Do** respetar el radio de 0.5rem en controles y 1rem en hojas.
- **Do** preservar el movimiento reducido de la interfaz.

### Don't:
- **Don't** extender el escenario oscuro a formularios o al panel de operación.
- **Don't** añadir sombras a todas las superficies; reservar elevación para escenario, pase y capas flotantes.
- **Don't** usar el acento durazno como color general de acción; está reservado para admisión y énfasis del escenario.
