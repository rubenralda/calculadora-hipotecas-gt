# Arquitectura — Calculadora Hipotecaria GT

Next.js 16 (App Router, React 19) exportado como **sitio estático** (`output: "export"`) para GitHub Pages.
No hay servidor: el cálculo corre en el navegador y el guardado opcional usa Firebase desde el cliente.

## Capas

| Capa | Ubicación | Responsabilidad |
|------|-----------|-----------------|
| Modelo financiero | `lib/mortgage.js` | Funciones puras: cuotas, tramos LIP, abonos, IUSI. Probado en `tests/`. Ver [MODELO-FINANCIERO.md](./MODELO-FINANCIERO.md). |
| Configuración | `lib/config.js` | Estado de la calculadora como un objeto plano: valores por defecto, validación (`normalizeConfig`), presets, moneda y enlace para compartir. |
| Persistencia | `lib/storage.js` · `lib/cloud.js` | Navegador (localStorage) y cuenta de Google (Firebase Auth + Firestore, `users/{uid}`). Firebase se carga bajo demanda. |
| Formato / sitio | `lib/format.js` · `lib/site.js` · `lib/faq.js` | Montos y porcentajes; nombre, URL y textos de SEO; preguntas frecuentes. |
| PDF | `lib/pdf.js` | Reporte con jsPDF (import dinámico). |
| UI base | `components/ui/*` | Controles reutilizables: `RangeField`, `Segmented`, `Toggle`, `RateInput`, `FormulaHint`, `ConfirmDialog`, `Sheet` (contenedor de tabla con desplazamiento, enfocable con teclado). |
| Fórmulas | `components/math/*` · `components/summary/formulas.jsx` | Notación matemática (`Frac`, `V`, `Sup`, `Eq`) y el desarrollo de cada cálculo. |
| Calculadora | `components/calculator/*` | `CalculatorProvider` (estado, autoguardado, avisos), `Calculator`, `DetailTabs`. |
| Formulario / resultado | `components/settings/*` · `components/summary/*` | Datos del crédito y panel de resultado. |
| Detalle | `components/amortization/*` · `components/scenarios/*` | Tabla con abonos editables, comparador de plazos, escenarios. |
| Sitio | `components/site/*` · `components/account/*` · `components/content/*` | Encabezado, cuenta de Google, pie, contenido SEO y JSON-LD. |
| Página | `app/page.js` (servidor) · `app/layout.js` | Composición y metadatos. `robots.js`, `sitemap.js`, `manifest.js`, íconos e imagen social. |

## Flujo de datos

1. `CalculatorProvider` guarda un único objeto `config` (lo que el usuario ingresa). Al montar, lo restaura del
   enlace compartido (`?precio=…`) o de localStorage, y lo autoguarda al cambiar.
2. `Calculator` llama `effectiveInput(config)` (aplica las tasas de Mi Primera Casa) y `compute(input)`.
3. `result` alimenta el panel de resultado. La tabla y los comparadores usan una copia diferida (`useDeferredValue`)
   y están envueltos en `memo`: mientras el usuario mueve un slider, el resultado se actualiza primero y la tabla
   de 300 filas se vuelve a dibujar después, sin bloquear la interacción.
4. Los escenarios guardan copias de `config`; la nube guarda `{ current, scenarios }`. Todo dato externo pasa por
   `normalizeConfig` antes de usarse.
5. Hay dos programas (`PROGRAMS`: Crédito bancario y Mi Primera Casa) y el subsidio LIP es un interruptor aparte
   (`lipEnabled`). Cambiar de programa no borra las tasas del usuario: Mi Primera Casa calcula las suyas en
   `effectiveInput` sin escribirlas en `config`, y en la interfaz las muestra en solo lectura. «Usar el interés de otra
   cotización» (`leaveProgram`) pasa a Crédito bancario partiendo de las tasas del programa, con «Deshacer». Las
   configuraciones antiguas con `creditType` «lip» o «custom» se leen como FHA (`normalizeConfig`).
6. El enlace para compartir (`toSearchParams` / `fromSearchParams`) lleva todo lo que cambia el cálculo: montos, modo
   del enganche, tasas, IUSI, tipo de cambio y abonos (`abonos=u-50000-12-p_m-500-1-c`: tipo, monto, mes, efecto).
   Solo escribe los valores distintos de `DEFAULT_CONFIG`.
7. En dólares, los montos se convierten con `config.tipoCambio` sin redondear, así que ir y volver de moneda deja los
   mismos valores. Cambiar el tipo de cambio conserva el valor en quetzales (`withExchangeRate`).
8. Borrar o cargar un escenario, quitar abonos y restablecer muestran un aviso con «Deshacer» (`notify(msg, tono, deshacer)`).
9. Con relación cuota / ingreso «Alta», `capacityOptions` calcula alternativas (plazo y enganche mayores) y el precio
   con el que la relación llega al 30% (búsqueda binaria sobre `valor`).
10. En la tabla de amortización solo una celda de Abono es parada de Tab (tabindex rotativo); ↑ y ↓ cambian de mes.
11. El resultado dibuja la cuota como un plano. `CotaBar` reparte la primera cuota (interés, capital, seguro de
    incendio, IUSI) a escala real y, si hay ingreso, marca el límite del 30%; la escala es la mayor de las medidas
    (cuota, cuota más alta o límite). `PlanoPagos` dibuja cada cuota como un lote en SVG: 12 lotes por año (manzana),
    5 años por fila; el color dice si ese mes pesa más el interés o el capital, el rayado marca meses con subsidio LIP,
    un punto marca un abono y un lote punteado, una cuota que ya no se paga gracias a los abonos.

## Convenciones

- Un componente por archivo (PascalCase) y barriles `index.js` por carpeta.
- `"use client"` solo donde hay estado, efectos o eventos; el contenido de SEO son componentes de servidor.
- El código se explica por sí mismo; la documentación de dominio vive en `docs/`.
- Antes de publicar: `npm run lint`, `npm test` y `npm run build` (el workflow los ejecuta).
