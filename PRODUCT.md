# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Tres públicos con el mismo peso; ninguno es secundario:

- **Primer comprador:** persona o pareja en Guatemala que está por comprar su primera vivienda y quiere saber cuánto pagará al mes, cuánto enganche necesita y si le alcanza el ingreso, antes de ir al banco o a FHA.
- **Comparador de ofertas:** alguien que ya tiene cotizaciones de varios bancos y necesita comparar tasas, plazos y cuota nivelada contra sobre saldos con los mismos supuestos.
- **Asesor o vendedor:** agente inmobiliario o asesor de crédito que arma escenarios con sus clientes y los comparte o exporta.

Supuesto sin datos de analítica: la mayoría llegará desde un buscador, muchas veces desde el celular.

## Product Purpose

Calculadora hipotecaria gratuita y específica para Guatemala. Calcula la cuota mensual y el costo total de un crédito para vivienda con las reglas locales y explica cada número. El producto funciona si el usuario sale entendiendo de dónde sale su cuota y con un plan que puede llevar al banco. A largo plazo, el objetivo es que la recomienden y la usen muchas personas, y el tráfico orgánico (SEO) es el canal principal.

## Positioning

Tres cosas juntas que las calculadoras de bancos y de FHA no ofrecen:

1. **Hecha para Guatemala:** crédito FHA, subsidio de la Ley de Interés Preferencial (LIP) por tramos, Mi Primera Casa (también buscado como Mi Primera Vivienda), IUSI, seguro de incendio, y cuota nivelada o sobre saldos en un solo lugar.
2. **Muestra las fórmulas:** cada resultado enseña su fórmula con los números del propio usuario.
3. **Planificación completa:** abonos a capital, comparador de plazos, escenarios guardados y exportación a PDF, no solo una cuota.

## Operating Context

- Se usa antes y durante la negociación de un crédito: primero para explorar y después con cotizaciones reales del banco al lado.
- Los asesores la usan con clientes, en reuniones o compartiendo el PDF exportado.
- Los términos son los del mercado guatemalteco: cuota nivelada, sobre saldos, enganche, IUSI, FHA, LIP, quetzales (Q).

## Capabilities and Constraints

- **Funciones:** cuota nivelada o sobre saldos, LIP por tramos con recálculo de cuota, seguro de incendio, IUSI, relación cuota/ingreso, tabla de amortización con abonos a capital, comparador de plazos, escenarios guardados y comparados, exportación a PDF, tema claro y oscuro.
- **Funciona sin cuenta:** todo debe funcionar sin iniciar sesión y guardarse en el navegador. Iniciar sesión con Google (Firebase Auth + Firestore, `users/{uid}`) es opcional y solo sirve para guardar y cargar desde la nube.
- **Sitio estático:** Next.js con `output: "export"`, publicado en GitHub Pages bajo una subruta (`/nombre-del-repo/`). No hay servidor propio.
- **SEO:** todo el contenido (calculadora, guía «¿Cómo se calcula?», preguntas frecuentes) viene en el HTML prerenderizado, con JSON-LD `WebApplication` y `FAQPage`.
- **Modelo financiero:** está documentado en `docs/MODELO-FINANCIERO.md` y tiene pruebas en `tests/`. Toda cifra visible debe salir de ese modelo.
- **Sin decidir:** monetización (anuncios, afiliados o captura de contactos). No dar ninguna por hecha.

## Brand Commitments

- **Nombre:** Calculadora Hipotecaria GT (corto: Hipoteca GT), definido en `lib/site.js`. Se retiró el nombre «Casa Clara» y no debe volver.
- **Idioma:** español de Guatemala (`es_GT`), con montos en quetzales.
- **Aviso de estimación:** siempre aclarar que los resultados son estimaciones y que la oferta final la da la entidad financiera. Hoy aparece en el pie de página (`components/site/SiteFooter.jsx`) y en el PDF (`lib/pdf.js`).

## Evidence on Hand

- Fórmulas y reglas de LIP verificadas en `docs/MODELO-FINANCIERO.md`, con pruebas en `tests/mortgage.test.js` y `tests/config.test.js`.
- Contenido de ayuda real: guía de cálculo y 8 preguntas frecuentes (`lib/faq.js`).
- Imagen para compartir en redes en `app/opengraph-image.png` (hay que regenerarla si cambia el nombre).
- **No hay** datos oficiales y vigentes de tasas por banco: nunca inventar tasas ni mostrarlas como actuales. Las tasas son siempre datos que ingresa o ajusta el usuario.
- **No hay** testimonios, cifras de usuarios, alianzas con bancos ni menciones en prensa: no inventarlos.

## Product Principles

1. **Cada número se puede explicar:** ningún resultado aparece sin poder ver cómo se calculó.
2. **Primero Guatemala:** las reglas locales (FHA, LIP, IUSI, sobre saldos) son lo principal, no ajustes escondidos.
3. **Honesta con la incertidumbre:** es una estimación, las tasas las pone el usuario, y nada se presenta como oferta o dato oficial.
4. **Sin barreras:** sin cuenta, sin pagos, sin pedir datos personales. La nube es solo una comodidad.
5. **Del cálculo al plan:** la herramienta lleva de «¿cuánto pago?» a una decisión que el usuario puede presentar al banco.

## Accessibility & Inclusion

- WCAG 2.1 AA en tema claro y oscuro; hoy no hay problemas detectados con axe.
- Pensada primero para celular, porque se espera que gran parte del tráfico llegue desde un buscador en el teléfono (supuesto, sin analítica todavía).
- Lenguaje sencillo para quien compra por primera vez, y precisión técnica para asesores.
