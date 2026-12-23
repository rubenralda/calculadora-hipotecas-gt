"use client";

import { RangeField } from "@/components/ui";
import { clamp, ENGANCHE_MINIMO_SUGERIDO } from "@/lib/mortgage";
import { currencySymbol, fmtMoney, fmtNum } from "@/lib/format";

const RANGES = {
  GTQ: { valor: { min: 100000, max: 5000000, step: 5000 }, ingreso: { min: 0, max: 150000, step: 500 } },
  USD: { valor: { min: 13000, max: 650000, step: 1000 }, ingreso: { min: 0, max: 20000, step: 100 } },
};

export function LoanFields({ config, update, result }) {
  const { moneda, valor, enganchePct, engancheMode, plazo, ingreso } = config;
  const ranges = RANGES[moneda];
  const money = (v) => fmtMoney(v, moneda);
  const engancheBajo = enganchePct < ENGANCHE_MINIMO_SUGERIDO;

  const engancheProps =
    engancheMode === "monto"
      ? {
          value: Math.round((valor * enganchePct) / 100),
          min: 0,
          max: Math.round(valor * 0.9),
          step: ranges.valor.step / 5,
          onChange: (v) => update({ enganchePct: clamp((v / valor) * 100, 0, 90) }),
          format: money,
          hint: `${fmtNum(enganchePct, 1)}% del precio`,
        }
      : {
          value: enganchePct,
          min: 0,
          max: 90,
          step: 1,
          onChange: (v) => update({ enganchePct: v }),
          format: (v) => fmtNum(v, Number.isInteger(v) ? 0 : 1) + "%",
          hint: money(result.enganche),
        };

  return (
    <fieldset className="group">
      <legend className="group-legend">Datos de la vivienda</legend>
      <RangeField
        label="Precio de la vivienda"
        value={valor}
        min={ranges.valor.min}
        max={ranges.valor.max}
        step={ranges.valor.step}
        onChange={(v) => update({ valor: v })}
        format={money}
        hint={`Incluye IVA · ${money(result.precioSinIVA)} sin IVA`}
      />
      <RangeField
        label="Enganche"
        modeToggle={{
          value: engancheMode,
          options: [{ value: "pct", label: "%" }, { value: "monto", label: currencySymbol(moneda) }],
          onChange: (v) => update({ engancheMode: v }),
        }}
        {...engancheProps}
        hint={
          engancheBajo
            ? `${engancheProps.hint} · La mayoría de bancos pide al menos ${ENGANCHE_MINIMO_SUGERIDO}%`
            : engancheProps.hint
        }
        warn={engancheBajo}
      />
      <RangeField
        label="Plazo"
        value={plazo}
        min={5}
        max={40}
        step={1}
        onChange={(v) => update({ plazo: v })}
        format={(v) => v + " años"}
        hint={`${result.nProgramado} cuotas mensuales`}
      />
      <RangeField
        id="campo-ingreso"
        label="Ingreso mensual del hogar"
        value={ingreso}
        min={ranges.ingreso.min}
        max={ranges.ingreso.max}
        step={ranges.ingreso.step}
        onChange={(v) => update({ ingreso: v })}
        format={money}
        emptyPlaceholder={money(0)}
        hint={ingreso > 0 ? "Para evaluar tu capacidad de pago" : "Escríbelo para saber si la cuota te alcanza"}
      />
    </fieldset>
  );
}
