---
name: Calculadora de hipotecas Guatemala
description: El crédito acotado como el plano de venta del lote que compras.
colors:
  bg: "#f2f4ef"
  surface: "#f8f9f5"
  surface-2: "#eaede6"
  ink: "#14231f"
  ink-2: "#3d524a"
  ink-3: "#53675f"
  line: "#b4c3ba"
  line-2: "#d6ded8"
  navy: "#1f3a33"
  on-navy: "#f2f4ef"
  on-navy-2: "#b8cec4"
  primary: "#2c6a4d"
  primary-hover: "#21553d"
  primary-soft: "#dae8de"
  lot-cap: "#3f8f5a"
  lot-light: "#9fd3b0"
  lot-int: "#d9a521"
  over: "#d4553f"
  bad: "#b23e2a"
  dark-bg: "#0e1815"
  dark-surface: "#12201c"
  dark-surface-2: "#172823"
  dark-ink: "#e4ece7"
  dark-ink-2: "#b3c4bb"
  dark-line: "#355047"
  dark-navy: "#0a1310"
  dark-primary: "#8fd0a8"
  dark-lot-cap: "#4f9e6a"
  dark-lot-int: "#c9982a"
  dark-over: "#f08a74"
  google-surface: "#ffffff"
  google-line: "#dadce0"
typography:
  display:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(30px, 3.4vw, 44px)"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 115"
  amount:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(46px, 5.5vw, 60px)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "'tnum'"
    fontVariation: "'wdth' 112"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(24px, 3vw, 32px)"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.015em"
    fontVariation: "'wdth' 112"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    letterSpacing: "-0.015em"
    fontVariation: "'wdth' 110"
  group:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    letterSpacing: "0"
    fontVariation: "'wdth' 108"
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 600
    letterSpacing: "0"
    fontFeature: "'tnum'"
    fontVariation: "'wdth' 85"
  formula:
    fontFamily: "STIX Two Text, Georgia, serif"
    fontSize: "17px"
    fontWeight: 400
    fontFeature: "'lnum'"
rounded:
  none: "0px"
  xs: "1px"
  sm: "2px"
  md: "3px"
  lg: "4px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "28px"
  gutter: "24px"
components:
  button-accent:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.on-navy}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
  button-accent-hover:
    backgroundColor: "{colors.ink}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
  segmented-option:
    backgroundColor: "transparent"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.none}"
    padding: "7px 14px"
  segmented-option-active:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.on-navy}"
  field-value:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "6px 10px"
  slider-thumb:
    backgroundColor: "{colors.lot-light}"
    rounded: "1px"
    width: "12px"
    height: "22px"
  table-header:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.on-navy}"
    typography: "{typography.label}"
    padding: "10px 14px"
  site-header:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.on-navy}"
    height: "60px"
---

# Design System: Calculadora de hipotecas Guatemala

## Overview

**Creative North Star: "El plano de lotificación"**

La página es el plano de venta del lote que se compra: papel de plano frío, tinta verde oscura en líneas de 1 px, esquinas rectas y tintas planas de lote. Cada quetzal de la cuota se mide con cotas reales, como se acota un terreno; las cifras mandan y el dibujo existe para probarlas. La densidad es la de una memoria de cálculo: columnas fijas donde solo cambian las cifras, hojas separadas por líneas, no por sombras.

La calculadora es una sola hoja con borde de tinta, partida en dos por una línea: a la izquierda el título ancho, el programa y el formulario con rieles finos; a la derecha la cuota grande, la barra acotada y el plano de pagos. El tema oscuro es el mismo plano en negativo: fondo verde casi negro, líneas claras, tintas un paso más claras o más apagadas.

Rechazos confirmados: el encabezado azul degradado con tarjeta blanca flotando encima, los rótulos en mayúsculas con tracking y las rejillas de tarjetas iguales.

**Key Characteristics:**
- Líneas de 1 px en tinta (`ink` en claro, `line` en oscuro) como única estructura.
- Esquinas de 0 a 4 px; nunca píldoras.
- Archivo variable con eje de ancho: ancha para títulos y la cuota, angosta para rótulos técnicos.
- Tintas planas de lote con significado fijo; ninguna tinta es decorativa.
- Sin degradados de superficie y sin sombras en el plano; la sombra existe solo en lo que flota.

## Colors

Papel frío y tinta verde, con cuatro tintas de lote que codifican siempre lo mismo.

### Primary
- **Tinta de plano** (`navy`): la barra del sitio, el pie, la cabecera de las tablas, la opción activa del selector y el botón de acción principal. En oscuro baja a casi negro (`dark-navy`) y el botón y la opción activa pasan a verde claro (`dark-primary`).
- **Verde de enlace** (`primary`): enlaces, anillo de foco, `accent-color` de controles nativos, `caret-color`. Su versión suave (`primary-soft`) marca la fila actual de la tabla y el halo del foco.

### Secondary
- **Verde de lote** (`lot-cap`): capital en la barra acotada y en las barras a escala de las comparaciones, y mes donde pesa más el capital en el gráfico de cuotas.
- **Verde claro de lote** (`lot-light`): seguro de incendio en la barra acotada, el mango del deslizador, la selección de texto, el botón de la franja inferior del celular y la fila de la tabla a la que lleva el gráfico de cuotas.

### Tertiary
- **Ocre de interés** (`lot-int`): solo el interés, en la barra acotada y en los meses del plano donde pesa más el interés.
- **Coral de exceso** (`over`): solo la línea del límite del 30% y su rótulo cuando la cuota lo supera. El texto de error usa `bad`, un coral más oscuro para cumplir contraste.

### Neutral
- **Papel de plano** (`bg`): fondo de página.
- **Hoja** (`surface`): la hoja de la calculadora, el panel de detalle, la guía, los popovers.
- **Papel pálido** (`surface-2`): IUSI en la barra acotada, tramo sin subsidio en el plano, notas.
- **Tinta** (`ink`), **tinta media** (`ink-2`), **tinta tenue** (`ink-3`): texto principal, secundario y de apoyo; `ink` también dibuja bordes de hoja y cotas.
- **Línea** (`line`) y **línea fina** (`line-2`): divisores internos, carril del deslizador, separadores de lista.

### Named Rules
**The Ochre Is Interest Rule.** El ocre de lote (`lot-int`) significa interés y nada más: en el logo es la parte de interés de la barra bajo la casa. Los controles usan verde claro; los abonos, chips y celdas con valor usan `primary-soft`; las advertencias son tinta (`warn` = `ink`) con un ícono triangular dibujado, nunca ocre.

**The Coral Only Overflows Rule.** El coral (`over`) aparece solo cuando la cuota excede el límite del 30% del ingreso. Si no hay exceso, no hay coral en pantalla.

**The Same Ink Same Meaning Rule.** Una tinta de lote dice lo mismo en la barra, en el plano, en la leyenda y en la guía LIP. Nuevas vistas reutilizan el mapa existente; no inventan colores.

## Typography

**Display Font:** Archivo variable con eje `wdth` (con system-ui)
**Body Font:** Archivo (con system-ui)
**Formula Font:** STIX Two Text (con Georgia), solo en fórmulas

**Character:** Una sola grotesca de cifras tabulares que cambia de ancho según el oficio: expandida para lo que se lee desde lejos (título, cuota), condensada para lo que se rotula sobre el dibujo (cotas, ejes, leyendas técnicas). STIX pone la voz de la memoria de cálculo en las fórmulas.

### Hierarchy
- **Display** (800, clamp(30px, 3.4vw, 44px), 1.02, ancho 115%): el título de la página en la columna izquierda, máximo 20ch, `text-wrap: balance`.
- **Amount** (800, clamp(46px, 5.5vw, 60px), 1, ancho 112%, tabulares): la cuota. Moneda a 28px/700 y decimales a 26px/700 en `ink-3`.
- **Headline** (800, clamp(24px, 3vw, 32px), 1.2, ancho 112%): títulos de sección de la guía y preguntas.
- **Title** (800, 22px, ancho 110%): título de la calculadora; los pasos de la guía usan 19px/700 a ancho 108%.
- **Group** (700, 15px, ancho 108%, sin tracking, minúsculas): rótulo de grupo del formulario seguido de una línea de 1 px que corre hasta el borde.
- **Body** (400, 15px, 1.55): texto corrido; párrafos de guía a 62ch, notas a 13.5px.
- **Label técnico** (600, 12.5–13px, ancho 85%, tabulares): títulos de la barra acotada y del plano, medidas sobre las cotas, rótulo del límite, marcas de la banda LIP. Los ejes del plano bajan a 11.5px y ancho 80%; la cabecera de tabla usa ancho 90%.
- **Formula** (STIX Two Text 400, 17px, cifras de caja alta): bloques de fórmula de «Ver cálculo».

La escala vive en variables CSS (`--fs-axis` 11.5px, `--fs-label` 12.5px, `--fs-small` 13.5px, `--fs-body` 15px, `--fs-field` 16px, `--fs-lead` 17px, `--fs-step` 19px, `--fs-title` 22px, `--fs-amount-part` 26px) más los `clamp()` de display, headline y amount. No se escriben tamaños sueltos.

### Named Rules
**The Width Is The Hierarchy Rule.** La jerarquía se arma con el eje de ancho y el peso, no con mayúsculas ni tracking. Ancho 108–115% para títulos y cifras protagonistas; 80–90% para rótulos técnicos.

**The Tabular Figures Rule.** Toda cifra que pueda cambiar (cuota, medidas, tablas, leyendas) usa `tabular-nums` para que las columnas no bailen.

## Layout

Contenedor de 1240px con margen lateral de 24px. La calculadora es una hoja en dos columnas (`1.1fr` y `0.9fr`, mínimo 340px a la derecha) separadas por una línea de 1 px de tinta; cada columna con relleno de 28px. Bajo 960px las columnas se apilan con línea superior y el formulario va primero; una franja con borde («Cuota mensual … Ver detalle») sigue al título para que la cuota esté en la primera pantalla, y una barra inferior de tinta, recta y pegada al borde, mantiene la cuota a la vista. Bajo 640px el relleno baja a 20px 16px.

La guía no usa tarjetas: los pasos son renglones de memoria de cálculo separados por líneas, en dos columnas (5fr texto, 6fr dibujo, 48px de separación) desde 900px. Ritmo de espacios observado: 4, 8, 12, 16, 22–24 y 28px.

## Elevation & Depth

El plano es plano. Hojas, paneles, notas, pasos, barra del sitio y tablas no llevan sombra (`--shadow-sm: none`); la profundidad se dice con líneas de tinta y con el cambio de papel (`bg` a `surface` a `surface-2`).

### Shadow Vocabulary
- **Flotante** (`box-shadow: 0 1px 2px rgb(20 35 31 / 0.08), 0 12px 32px rgb(20 35 31 / 0.14)`; en oscuro `0 2px 4px rgb(0 0 0 / 0.35), 0 16px 40px rgb(0 0 0 / 0.5)`): solo menús, diálogos, avisos (toast), el popover de fórmulas y la barra inferior del celular, es decir lo que flota sobre el plano.
- **Foco** (`box-shadow: 0 0 0 1px var(--primary), 0 0 0 4px var(--primary-soft)` o `outline: 2px solid var(--primary)` con 2px de separación): el único halo permitido.

### Named Rules
**The Lines Not Shadows Rule.** Lo que está en el plano se separa con una línea de 1 px. Una sombra solo se gana flotando sobre él.

## Shapes

Esquinas rectas o casi rectas: 3px en hojas y paneles (`md`), 2px en botones, campos, selectores de unidad, chips, etiquetas y la franja de cuota (`sm`), 1px en el mango del deslizador y la perilla del interruptor, 0 en las opciones del selector segmentado, la columna de resultado y los lotes. El único círculo del sistema es el punto que marca un mes con abono.

Bordes: la hoja de la calculadora, el panel de detalle, el selector segmentado, los botones fantasma y las pestañas se dibujan con 1 px de `ink` en claro y de `line` en oscuro. Divisores internos con `line` o `line-2`. Las cotas usan 1 px de `ink`; el límite del 30% es la única línea discontinua de 2 px. El marcador de las preguntas frecuentes es un ángulo dibujado con dos bordes de 2 px, no un glifo.

El logo es una casa dibujada con línea de 2 px sobre la barra de su cuota (interés en `lot-int`, capital en `lot-cap`), dentro de un marco de 2 px. El botón «Iniciar sesión» de Google es la única excepción de color: sigue la guía de marca de Google (`google-surface`, `google-line`).

## Components

### Buttons
Rectos y firmes, peso 600, 14.5px.
- **Shape:** casi recto (2px).
- **Accent (acción principal, p. ej. Descargar PDF):** fondo `navy`, texto `on-navy`, relleno 10px 16px. Hover a `ink`. En oscuro, fondo `dark-primary` con texto de fondo.
- **Primary:** fondo `primary`, texto blanco; hover `primary-hover`.
- **Ghost:** transparente con borde de 1 px de `ink` (`line` en oscuro), texto `ink`.
- **Focus:** contorno de 2px `primary` a 2px de separación.

### Segmented control
Una regla con divisiones: borde exterior de 1 px de `ink`, radio 3px, sin relleno interno; opciones de radio 0 separadas por 1 px de `line`, 7px 14px, 600. La activa se rellena de `navy` con texto `on-navy` (en oscuro, `dark-primary`). El selector de unidad (Q/%) sigue la misma forma con radio 2px.

### Inputs / Fields
- **Deslizador:** un riel de 2 px, tinta hasta el valor y `line` después; mango rectangular de 12×22px (8×18px en Firefox), relleno `lot-light`, borde de 2 px `ink`, radio 1px, sin sombra.
- **Campo de valor:** caja de 2px de radio, borde `line`, fondo `surface`, 16px/700 tabulares alineadas a la derecha.
- **Focus:** anillo de 1 px `primary` con halo de 4 px `primary-soft`.
- **Error:** texto `bad` y borde interior de 2 px `bad`.

### Cards / Containers
No hay tarjetas. Existen hojas: la calculadora y el panel de detalle son `surface` con borde de 1 px de tinta, radio 3px y sin sombra. Las notas son bloques de `surface-2` de radio 3px, sin borde.

### Navigation
Barra del sitio de 60px en `navy`, pegajosa, con línea inferior de blanco al 8%. Marca a 17px y ancho 108%; el sufijo GT es un recuadro de 1 px de blanco al 40%, radio 2px y ancho 85%. Las pestañas del detalle son texto 600 sobre una línea de 1 px de tinta; la activa se subraya en `ink`. El pie repite la tinta de la barra.

### Tables
Cabecera pegajosa en `navy` con texto `on-navy` 12.5px/600 a ancho 90%; cuerpo tabular. La fila del mes actual se pinta en `primary-soft`.

### Barra acotada (signature)
La primera cuota como una cota de plano. Una barra de 30px dividida en segmentos a escala real: interés (`lot-int`), capital (`lot-cap`), seguro de incendio (`lot-light`) e IUSI (`surface-2`), cada uno con borde de 1 px de `ink` (en oscuro, del color de fondo). Si la cuota crece después (cuota más alta), un segmento fantasma discontinuo completa el largo. Debajo, líneas de cota de 1 px con marcas en los extremos y la medida escrita encima en el rótulo técnico; las medidas que no caben (menos del 12% del ancho) bajan a una segunda o tercera fila, alineadas a la derecha con una línea de referencia en `ink-3`. Con ingreso, el 30% se dibuja como una medida fija: una línea vertical discontinua de 2 px en `ink-2` con el rótulo «30% de tu ingreso · Q…»; si la cuota lo supera, línea en `over`, rótulo en `bad` y una cota más en `over` que mide el exceso («Te pasas por Q…»). El PDF dibuja la misma barra con el límite. La escala es la mayor de cuota, cuota más alta y límite, así que la barra y el límite son comparables.

### Gráfico de cuotas (signature)
Todas las cuotas del crédito en SVG, con texto visible literal («Tus 300 cuotas · cada cuadro es una cuota mensual; cada bloque de 12, un año»; sin «manzana» ni «lote» en pantalla): cada cuota es un cuadro de 10×10 con 1 de separación, cada año un bloque de 6×2, cinco bloques por fila (5 años), con el eje «Años 1–5…» en rótulo técnico al 80% de ancho. La tinta siempre dice si ese mes pesa más el interés (`lot-int`) o el capital (`lot-cap`), con o sin LIP. Con LIP, una banda de tinta bajo cada año marca su período: continua para el 40%, punteada para el 30%; los períodos nunca toman una tinta de cuota. Un punto de papel con trazo de tinta marca un mes con abono; un cuadro punteado sin relleno es una cuota que ya no se paga. Un recuadro de tinta marca el mes del cruce (sin LIP) o los meses en que cambia la cuota (con LIP), y la nota los nombra. Tocar un cuadro muestra ese mes (cuota, interés, capital, saldo) con «Ver en la tabla», que abre la fila en la tabla mensual. Leyenda en cuadros de 11px con borde de tinta.

### Banda LIP (signature)
En la guía, el subsidio dibujado sobre 300 meses: barra de 26px con borde de tinta, con los períodos marcados por la misma banda que el gráfico de cuotas (5px continua 40%, punteada 30%) sobre `surface-2`, marcas de mes abajo en rótulo técnico, y una lista de tramos con separadores `line-2`.

## Do's and Don'ts

### Do:
- **Do** separar todo lo que vive en el plano con líneas de 1 px: `ink` en claro, `line` en oscuro.
- **Do** dar jerarquía con el eje de ancho de Archivo: 108–115% para títulos y la cuota, 80–90% para rótulos técnicos.
- **Do** dibujar cifras a escala real cuando se comparan (cuota contra límite, tramos LIP contra meses, plazos contra plazos) con la misma escala para todos.
- **Do** usar el ocre de lote solo para interés y el coral solo para el exceso del límite.
- **Do** mantener las esquinas entre 0 y 4px y escribir rótulos en minúsculas con mayúscula inicial.
- **Do** invertir el plano en oscuro (fondo `dark-bg`, líneas claras) en vez de atenuar el tema claro.

### Don't:
- **Don't** usar el encabezado azul degradado con una tarjeta blanca encima.
- **Don't** usar rótulos en mayúsculas con tracking como encabezados de sección o de grupo.
- **Don't** armar rejillas de tarjetas iguales; los pasos y opciones van en renglones con líneas.
- **Don't** poner degradados en fondos o superficies; el único degradado permitido es el corte duro del riel del deslizador, que marca el valor.
- **Don't** usar ocre para advertencias, etiquetas, chips o abonos; en el logo solo marca el interés de la barra.
- **Don't** poner sombra a hojas, paneles o pasos; la sombra es solo para lo que flota.
- **Don't** usar radios de píldora (999px) ni radios mayores de 4px.
