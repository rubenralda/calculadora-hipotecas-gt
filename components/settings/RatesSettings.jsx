"use client";

import { RangeField, RateInput, Toggle, FormulaHint } from "@/components/ui";
import { currencySymbol, fmtMoney, fmtPct } from "@/lib/format";
import { TasaFormula } from "@/components/summary/formulas";

export function RatesSettings({ config, update, editRates, rates, result }) {
  const { moneda } = config;
  const set = (key) => (v) => editRates({ ...rates, [key]: v });
  const iusi = { enabled: config.iusiEnabled, baseMode: config.iusiBaseMode, baseValor: config.iusiBaseValor };
  const setIusi = {
    enabled: (v) => update({ iusiEnabled: v }),
    baseMode: (v) => update({ iusiBaseMode: v }),
    baseValor: (v) => update({ iusiBaseValor: v }),
  };
  const maxMonto = Math.round(config.valor);
  const stepMonto = moneda === "USD" ? 1000 : 5000;
  return (
    <details className="disclosure">
      <summary>
        <span className="disclosure-title">Tasas, seguros e IUSI</span>
        <span className="disclosure-meta">{fmtPct(result.tasaPlena)} anual</span>
      </summary>
      <div className="disclosure-body">
        <p className="rate-total">
          Tasa anual <b>{fmtPct(result.tasaPlena)}</b>
          {result.lipEnabled ? <> · con LIP desde <b>{fmtPct(result.tasaInicial)}</b></> : null}
          <FormulaHint label="Tasa anual"><TasaFormula result={result} /></FormulaHint>
        </p>
        <div className="rates">
          <RateInput label="Interés del banco" value={rates.tasaReferencia} onChange={set("tasaReferencia")} />
          <RateInput label="Prima FHA" value={rates.primaFHA} onChange={set("primaFHA")} />
          <RateInput label="Seguro desgravamen" value={rates.seguroDesgravamen} onChange={set("seguroDesgravamen")} />
          <RateInput label="Seguro de incendio" value={rates.seguroIncendio} onChange={set("seguroIncendio")} />
          <RateInput label="IVA" value={rates.iva} onChange={set("iva")} />
          <RateInput label="IUSI" value={rates.iusi} onChange={set("iusi")} />
        </div>
        <Toggle
          label="Cobrar IUSI en la cuota"
          hint="Desactívalo si lo pagas por tu cuenta en la municipalidad."
          checked={iusi.enabled}
          onChange={setIusi.enabled}
        />
        {iusi.enabled ? (
          <RangeField
            label="Base del IUSI"
            modeToggle={{
              value: iusi.baseMode,
              options: [{ value: "pct", label: "%" }, { value: "monto", label: currencySymbol(moneda) }],
              onChange: setIusi.baseMode,
            }}
            value={iusi.baseValor}
            min={0}
            max={iusi.baseMode === "pct" ? 100 : maxMonto}
            step={iusi.baseMode === "pct" ? 1 : stepMonto}
            onChange={setIusi.baseValor}
            format={iusi.baseMode === "pct" ? (v) => v + "% del valor" : (v) => fmtMoney(v, moneda)}
            hint={iusi.baseMode === "pct" ? "Porción del precio sin IVA que tributa" : "Valor fiscal en la escritura"}
          />
        ) : null}
      </div>
    </details>
  );
}
