"use client";

import { FormulaHint } from "@/components/ui";
import { capacityStatus, RATIO_RECOMENDADO } from "@/lib/mortgage";
import { currencySymbol, fmtMoney, fmtNum, fmtPct, periodLabel } from "@/lib/format";
import {
  CuotaTotalFormula,
  CuotaFormula,
  SeguroFormula,
  IusiFormula,
  TasaFormula,
  TramoFormula,
  PrincipalFormula,
  InteresFormula,
  TotalFormula,
  CapacidadFormula,
} from "./formulas";

function Amount({ value, moneda }) {
  const [int, dec] = fmtNum(value, 2).split(".");
  return (
    <p className="amount">
      <span className="amount-cur">{currencySymbol(moneda)}</span>
      <span className="amount-int">{int}</span>
      <span className="amount-dec">.{dec}</span>
    </p>
  );
}

function Row({ label, value, formula, strong }) {
  return (
    <div className={"row" + (strong ? " is-strong" : "")}>
      <dt>
        {label}
        {formula ? <FormulaHint label={label}>{formula}</FormulaHint> : null}
      </dt>
      <dd>{value}</dd>
    </div>
  );
}

function capacityNote(result, status, moneda, multiTramo) {
  if (result.ratio == null) return "Ingresa tu ingreso mensual para evaluar tu capacidad de pago.";
  const limite = `${RATIO_RECOMENDADO * 100}%`;
  const base = multiTramo ? " Se calcula con tu cuota más alta." : "";
  if (status.tone === "bad") {
    return `${status.label}: supera el ${limite} que suelen aceptar los bancos. Para esta cuota necesitas un ingreso de ${fmtMoney(result.ingresoRecomendado, moneda)} al mes.${base}`;
  }
  return `${status.label}. Los bancos suelen aceptar hasta ${limite}.${base}`;
}

export function ResultPanel({ result, moneda, ingreso, actions }) {
  const props = { result, moneda };
  const money2 = (v) => fmtMoney(v, moneda, 2);
  const status = capacityStatus(result.ratio);
  const multiTramo = result.tramos.length > 1;
  const variable = multiTramo || result.method === "sobre-saldos";
  const rows = result.schedule.rows;

  return (
    <div className="result" aria-labelledby="result-title">
      <p className="sr-only" aria-live="polite">Cuota mensual {money2(result.cuotaTotal)}</p>
      <h3 id="result-title" className="result-title">
        Cuota mensual{variable ? " inicial" : ""}
        <FormulaHint label="Cuota mensual"><CuotaTotalFormula {...props} /></FormulaHint>
      </h3>
      <Amount value={result.cuotaTotal} moneda={moneda} />
      {result.method === "sobre-saldos" && rows.length ? (
        <p className="result-sub">Baja cada mes hasta {money2(rows.at(-1).cuota + result.cargosMensuales)}.</p>
      ) : null}

      <dl className="rows">
        <Row label="Capital + interés" value={money2(result.cuota)} formula={<CuotaFormula {...props} />} />
        <Row label="Seguro de incendio" value={money2(result.seguroIncendioMensual)} formula={<SeguroFormula {...props} />} />
        <Row label="IUSI" value={result.iusiMensual > 0 ? money2(result.iusiMensual) : "No incluido"} formula={result.iusiMensual > 0 ? <IusiFormula {...props} /> : null} />
      </dl>

      {multiTramo ? (
        <div className="tramos">
          <h4 className="rows-title">Tu cuota por período</h4>
          <ol>
            {result.tramos.map((t) => (
              <li key={t.desde}>
                <span className="tramo-range">{periodLabel(t.desde, t.hasta, result.nProgramado)}</span>
                <span className="tramo-rate">{fmtPct(t.tasaAnual)}</span>
                <span className="tramo-val">
                  {money2(t.cuota + result.cargosMensuales)}
                  <FormulaHint label={"Cuota " + periodLabel(t.desde, t.hasta, result.nProgramado)}>
                    <TramoFormula tramo={t} {...props} />
                  </FormulaHint>
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      <dl className="rows">
        <Row label="Monto a financiar" value={fmtMoney(result.principal, moneda)} formula={<PrincipalFormula {...props} />} />
        <Row
          label="Tasa de interés anual"
          value={result.lipEnabled ? `${fmtPct(result.tasaInicial)} → ${fmtPct(result.tasaPlena)}` : fmtPct(result.tasaPlena)}
          formula={<TasaFormula result={result} />}
        />
        <Row label="Plazo" value={`${result.plazo} años · ${result.n} cuotas`} />
        <Row label="Intereses totales" value={fmtMoney(result.totalInteres, moneda)} formula={<InteresFormula {...props} />} />
        <Row label="Total a pagar" value={fmtMoney(result.totalConEnganche, moneda)} formula={<TotalFormula {...props} />} strong />
      </dl>

      <div className={"capacity tone-" + status.tone}>
        <div className="capacity-head">
          <span>
            Relación cuota / ingreso
            <FormulaHint label="Relación cuota / ingreso"><CapacidadFormula {...props} ingreso={ingreso} /></FormulaHint>
          </span>
          <strong>{result.ratio != null ? fmtNum(result.ratio * 100, 1) + "%" : "—"}</strong>
        </div>
        <div className="meter" role="img" aria-label={`Recomendado hasta ${RATIO_RECOMENDADO * 100}% del ingreso`}>
          <span className="meter-fill" style={{ width: Math.min(100, ((result.ratio || 0) / 0.5) * 100) + "%" }} />
          <span className="meter-mark" style={{ left: (RATIO_RECOMENDADO / 0.5) * 100 + "%" }} />
        </div>
        <p className="capacity-note">{capacityNote(result, status, moneda, multiTramo)}</p>
      </div>

      <div className="result-actions">
        <button type="button" className="btn btn-accent" onClick={actions.onPdf}>Descargar PDF</button>
        <button type="button" className="btn btn-ghost" onClick={actions.onSave}>Guardar escenario</button>
        <button type="button" className="btn btn-ghost" onClick={actions.onShare}>Compartir</button>
      </div>
    </div>
  );
}
