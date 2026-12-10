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
| UI base | `components/ui/*` | Controles reutilizables: `RangeField`, `Segmented`, `Toggle`, `RateInput`, `FormulaHint`, `ConfirmDialog`. |
| Fórmulas | `components/math/*` · `components/summary/formulas.jsx` | Notación matemática (`Frac`, `V`, `Sup`, `Eq`) y el desarrollo de cada cálculo. |
| Calculadora | `components/calculator/*` | `CalculatorProvider` (estado, autoguardado, avisos), `Calculator`, `DetailTabs`. |
| Formulario / resultado | `components/settings/*` · `components/summary/*` | Datos del crédito y panel de resultado. |
| Detalle | `components/amortization/*` · `components/scenarios/*` | Tabla con abonos editables, comparador de plazos, escenarios. |
| Sitio | `components/site/*` · `components/account/*` · `components/content/*` | Encabezado, cuenta de Google, pie, contenido SEO y JSON-LD. |
| Página | `app/page.js` (servidor) · `app/layout.js` | Composición y metadatos. `robots.js`, `sitemap.js`, `manifest.js`, íconos e imagen social. |

## Flujo de datos

1. `CalculatorProvider` guarda un único objeto `config` (lo que el usuario ingresa). Al montar, lo restaura del
   enlace compartido (`?precio=…`) o de localStorage, y lo autoguarda al cambiar.
2. `Calculator` llama `effectiveInput(config)` (aplica las tasas de Mi Primera Vivienda) y `compute(input)`.
3. `result` alimenta el panel de resultado, la tabla y los comparadores.
4. Los escenarios guardan copias de `config`; la nube guarda `{ current, scenarios }`. Todo dato externo pasa por
   `normalizeConfig` antes de usarse.

## Convenciones

- Un componente por archivo (PascalCase) y barriles `index.js` por carpeta.
- `"use client"` solo donde hay estado, efectos o eventos; el contenido de SEO son componentes de servidor.
- El código se explica por sí mismo; la documentación de dominio vive en `docs/`.
- Antes de publicar: `npm run lint`, `npm test` y `npm run build` (el workflow los ejecuta).
