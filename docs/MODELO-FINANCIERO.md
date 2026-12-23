# Modelo financiero — Calculadora Hipotecaria GT

Todo el cálculo vive en `lib/mortgage.js` (funciones puras); el formato de montos en `lib/format.js`. Este documento
explica el modelo; el código no lo repite en comentarios.

## Tasa anual total

```
tasaTotal = interés del banco (tasaReferencia) + prima FHA + seguro de desgravamen
```

Valores por defecto (`DEFAULT_RATES`): banco 6.0%, prima FHA 1.0%, desgravamen 0.26% → 7.26%.
IVA 12%, IUSI 0.9%, seguro de incendio 0.42%.

## Cuota mensual

- **Nivelada (sistema francés):** cuota fija, igual a `PAGO(i; n; -P)` de Excel.
  `C = P·i / (1 − (1+i)^−n)`, con `i = tasa/12`, `n = plazo·12`, `P = saldo a financiar`.
  Al inicio casi toda la cuota es interés y el capital baja despacio.
- **Sobre saldos (capital fijo, como lo ofrece CHN):** se amortiza el mismo capital `P/n` cada mes y el
  interés se cobra sobre el saldo (`saldo × i`). Desde el primer mes se paga más capital que en la
  nivelada, por eso el interés total es menor; a cambio la cuota empieza más alta y baja mes a mes.

Cuota mensual mostrada = capital + interés + IUSI mensual + seguro de incendio mensual.

## LIP — Ley de Interés Preferencial

El subsidio se aplica a la **tasa**: en cada tramo el deudor paga una **tasa subsidiada** que descuenta
un porcentaje del interés del banco (`tasaReferencia`):

```
tasaTramo = tasaTotal − descuento × tasaReferencia
```

| Meses | Descuento | Ejemplo (7.26% total, banco 6%) |
|-------|-----------|---------------------------------|
| 1–48  | 40% | 7.26% − 0.40 × 6% = 4.86% |
| 49–84 | 30% | 7.26% − 0.30 × 6% = 5.46% |
| 85+   | 0%  | 7.26% |

Al iniciar cada tramo la cuota nivelada se **recalcula** con la nueva tasa sobre el saldo pendiente y
los meses restantes (`C_t = S_t·i_t / (1 − (1+i_t)^−k)`). El interés de cada mes es `saldo × i_tramo`.
Este método reproduce las cotizaciones y la hoja de cálculo de referencia: Q631,000 a 40 años da
`PAGO(4.86%/12; 480; −631000) = Q2,984.39`, + seguro de incendio Q220.85 = **Q3,205.24** (meses 1–48).

`subsidio_mes = descuento × saldo × tasaReferencia / 12` se reporta como el interés que cubre el
Estado (informativo; no se resta de la cuota).

Si hay abonos que reducen el plazo, al cambiar de tramo se conserva el plazo ya acortado (se calcula
con NPER antes de recalcular la cuota).

Límite legal: vivienda de hasta 170 salarios mínimos (`LIP_MAX_SALARIOS`). Fuera de ese valor la calculadora avisa
y no propone la LIP como alternativa; la elegibilidad final la confirma el banco.

Si la cotización es una sola tasa con seguros (`tasaIncluyeSeguros`), el usuario escribe la tasa total y el interés
del banco se obtiene restando prima FHA y desgravamen: el subsidio se descuenta solo de ese interés, nunca de los
seguros.

## Mi Primera Casa (CHN; también buscado como «Mi Primera Vivienda»)

Tasa fija preferencial según el **valor de la vivienda en salarios mínimos** (base 2026:
Q4,002.28, editable):

| Valor | Tasa total | Desglose |
|-------|-----------|----------|
| ≤ 91 salarios | 5.0% | banco 3.74% + FHA 1.26% |
| 91–170 salarios | 5.5% | banco 4.24% + FHA 1.26% |
| > 170 salarios | (fuera del límite) | usa 5.5% con aviso |

El tramo depende del **precio de venta**, no del monto del crédito (precio menos enganche). Lo dice el CHN en
sus [preguntas frecuentes de «Mi Primera Casa»](https://www.chn.com.gt/wp-content/uploads/2025/09/Preguntas-Frecuentes-MPC.pdf)
(actualización de agosto de 2025, pregunta 8): «La tasa de interés no depende del monto de crédito que se
solicite, dependerá del precio de venta del inmueble».

## Abonos a capital

Cada abono: `{ tipo: "unico"|"mensual"|"anual", monto, mes, efecto: "plazo"|"cuota" }`.
Los abonos únicos se escriben directamente en la columna *Abono* de la tabla mensual; los
recurrentes se agregan con “+ Abono recurrente”.

- **Reducir plazo:** se mantiene la cuota; el saldo baja más rápido y el préstamo termina antes.
- **Reducir cuota:** se recalcula (recast) el pago sobre el saldo restante y el mismo plazo.

`compute` reporta `interesAhorrado` y `mesesAhorrados` comparando contra el mismo escenario sin
abonos.

## IUSI

Impuesto Único Sobre Inmuebles. Activable. Base imponible configurable como **% del valor sin IVA**
o como **monto fiscal** fijo (estructuración). `iusiMensual = base × tasaIusi/100 / 12`.

## Capacidad de pago

`ratio = cuota mensual más alta del crédito / ingreso` (con LIP, la del mes 85 en adelante). Cómoda ≤ 25%, ajustada ≤ 30% y alta por encima del 30%, que es el límite que suelen aceptar los bancos
(`RATIO_COMODO` y `RATIO_RECOMENDADO` en `lib/mortgage.js`). Si la relación es alta, se muestra el ingreso necesario
(`cuota más alta / 0.30`) y, con `capacityOptions` (`lib/config.js`), la relación con un plazo y un enganche mayores y el
precio de vivienda con el que la relación llega al 30%, con el mismo enganche (%) y plazo.
