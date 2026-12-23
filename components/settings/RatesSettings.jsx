"use client";

import { RangeField, RateInput, Toggle, FormulaHint } from "@/components/ui";
import { currencySymbol, fmtMoney, fmtPct } from "@/lib/format";
import { DEFAULT_RATES } from "@/lib/mortgage";
import { TasaFormula } from "@/components/summary/formulas";

export function RatesSettings({ config, update, editRates, rates, result, ejemplo, editadas }) {
  const { moneda } = config;
  // Con la tasa total de la cotización fija, cambiar un seguro cambia el interés del banco y no la tasa total.
  const set = (key) => (v) => {
    const next = { ...config.rates, [key]: v };
    if (config.tasaIncluyeSeguros && (key === "primaFHA" || key === "seguroDesgravamen")) {
      next.tasaReferencia = Math.max(0, config.rates.tasaReferencia + config.rates[key] - v);
    }
    editRates(next);
  };
  const iusi = { enabled: config.iusiEnabled, baseMode: config.iusiBaseMode, baseValor: config.iusiBaseValor };
  const setIusi = {
    enabled: (v) => update({ iusiEnabled: v }),
    baseMode: (v) => update({ iusiBaseMode: v }),
    baseValor: (v) => update({ iusiBaseValor: v }),
  };
  const maxMonto = Math.round(config.valor);
  const fijo = config.creditType === "primera";
  const programa = (key, label, hint) => (
    <RateInput
      label={label}
      value={rates[key]}
      onChange={set(key)}
      readOnly={fijo}
      hint={fijo ? "Fijo del programa" : hint}
    />
  );
  const stepMonto = moneda === "USD" ? 1000 : 5000;
  return (
    <details className="disclosure">
      <summary>
        <span className="disclosure-title">Tasas, seguros e IUSI</span>
        <span className="disclosure-meta">
          {result.lipEnabled ? `${fmtPct(result.tasaPlena)} sin subsidio` : `${fmtPct(result.tasaPlena)} anual`}
          {ejemplo ? " · ejemplo" : editadas ? " · editadas" : ""}
        </span>
      </summary>
      <div className="disclosure-body">
        <p className="rate-total">
          Tasa anual <b>{fmtPct(result.tasaPlena)}</b>
          {result.lipEnabled ? <> · con LIP desde <b>{fmtPct(result.tasaInicial)}</b></> : null}
          <FormulaHint label="Tasa anual"><TasaFormula result={result} /></FormulaHint>
        </p>
        <div className="rates">
          {programa("primaFHA", "Prima FHA", "Seguro del FHA que respalda tu crédito")}
          {programa("seguroDesgravamen", "Seguro de desgravamen", "Paga el saldo si falleces")}
          {programa("seguroIncendio", "Seguro de incendio", "Anual, sobre el monto a financiar")}
          <RateInput label="IVA" value={rates.iva} onChange={set("iva")} hint="Para calcular el precio sin IVA" />
          <RateInput label="IUSI" value={rates.iusi} onChange={set("iusi")} hint="Impuesto municipal anual del inmueble" />
        </div>
        {editadas ? (
          <button type="button" className="link link-start" onClick={() => editRates({ ...DEFAULT_RATES })}>
            Volver a las tasas de ejemplo
          </button>
        ) : null}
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
            hint={iusi.baseMode === "pct" ? "Parte del precio sin IVA sobre la que se cobra el IUSI" : "Valor fiscal en la escritura"}
          />
        ) : null}
      </div>
    </details>
  );
}
