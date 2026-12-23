"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { FormulaHint } from "@/components/ui";
import { capacityStatus, RATIO_RECOMENDADO } from "@/lib/mortgage";
import { currencySymbol, fmtMoney, fmtNum, fmtPct, parseAmount, periodLabel } from "@/lib/format";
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
import { CotaBar } from "./CotaBar";
import { PlanoPagos } from "./PlanoPagos";

const ANNOUNCE_DELAY_MS = 700;

function Amount({ value, moneda }) {
  const [int, dec] = fmtNum(value, 2).split(".");
  const groups = int.split(",");
  return (
    <p className="amount" id="cuota-total">
      <span className="amount-cur">{currencySymbol(moneda)}</span>
      <span className="amount-int">
        {groups.map((g, i) => (
          <Fragment key={i}>
            {i > 0 ? <span className="amount-sep">,</span> : null}
            {g}
          </Fragment>
        ))}
      </span>
      <span className="amount-dec">.{dec}</span>
    </p>
  );
}

// Anuncia la cuota cuando el usuario deja de mover un control, no en cada paso.
function useSettled(value) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), ANNOUNCE_DELAY_MS);
    return () => clearTimeout(id);
  }, [value]);
  return settled;
}

// Con LIP hay dos cifras distintas y las dos son ciertas: lo que paga el Estado y lo que dejas de pagar tú, que es
// mayor porque con la tasa más baja tu saldo baja más rápido.
function LipSaving({ result, sinLip, moneda }) {
  if (!result.lipEnabled || !(result.totalSubsidio > 0) || !sinLip) return null;
  const menos = sinLip.totalInteres - result.totalInteres;
  // Con sobre saldos el capital es fijo: el saldo no baja más rápido y el ahorro es exactamente el subsidio.
  if (menos - result.totalSubsidio < 1) {
    return (
      <div className="lip-saving">
        <p className="lip-saving-main">
          Con LIP el Estado paga <b>{fmtMoney(result.totalSubsidio, moneda)}</b> de tus intereses.
        </p>
        <p className="lip-saving-sub">
          Sin LIP tu primera cuota sería {fmtMoney(result.cuotaSinSubsidio + result.cargosMensuales, moneda, 2)}.
        </p>
      </div>
    );
  }
  return (
    <div className="lip-saving">
      <p className="lip-saving-main">
        Con LIP pagas <b>{fmtMoney(menos, moneda)}</b> menos de intereses que sin él.
      </p>
      <p className="lip-saving-sub">
        De eso, {fmtMoney(result.totalSubsidio, moneda)} los paga el Estado; el resto lo ahorras porque tu saldo baja más
        rápido. Sin LIP tu primera cuota sería {fmtMoney(result.cuotaSinSubsidio + result.cargosMensuales, moneda, 2)}.
      </p>
    </div>
  );
}

const LIMITE = `${RATIO_RECOMENDADO * 100}%`;
const pct1 = (ratio) => fmtNum(ratio * 100, 1) + "%";

function capacityNote(result, status, moneda, multiTramo) {
  const base = multiTramo ? " Se calcula con tu cuota más alta." : "";
  if (status.tone === "bad") {
    return `${status.label}: supera el ${LIMITE} que suelen aceptar los bancos. Para esta cuota necesitas un ingreso de ${fmtMoney(result.ingresoRecomendado, moneda)} al mes.${base}`;
  }
  return `${status.label}. Los bancos suelen aceptar hasta ${LIMITE}.${base}`;
}

// Sin ingreso, la pregunta «¿me alcanza?» se contesta aquí mismo, junto a la barra.
function focusIncomeField() {
  const input = document.querySelector("#campo-ingreso input");
  if (!input) return;
  input.scrollIntoView({ behavior: "smooth", block: "center" });
  input.focus({ preventScroll: true });
}

// En escritorio el campo de ingreso ya se ve en el formulario: aquí solo un enlace que lleva a él.
// En celular el formulario queda lejos, así que el campo se repite aquí mismo.
function IncomeInline({ moneda, onIncome }) {
  const [text, setText] = useState("");
  const [error, setError] = useState(null);
  function commit() {
    const t = text.trim();
    if (!t) return setError(null);
    const n = parseAmount(t);
    if (n == null || n <= 0) return setError(`«${t}» no es un monto. Escribe solo números, p. ej. 12000.`);
    setError(null);
    setText("");
    onIncome(n);
  }
  return (
    <div className="income-inline">
      <p className="income-link">
        ¿Te alcanza?{" "}
        <button type="button" className="link" onClick={focusIncomeField}>Escribe el ingreso mensual de tu hogar</button>
      </p>
      <label className="income-inline-label" htmlFor="ingreso-resultado">
        ¿Te alcanza? Escribe el ingreso mensual de tu hogar
      </label>
      <div className="income-inline-row">
        <input
          id="ingreso-resultado"
          className="text-input"
          inputMode="decimal"
          placeholder={fmtMoney(0, moneda)}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
          }}
          aria-describedby={error ? "ingreso-resultado-error" : undefined}
          aria-invalid={error ? true : undefined}
        />
        <button type="button" className="btn btn-ghost btn-sm" onClick={commit}>Calcular</button>
      </div>
      {error ? <p id="ingreso-resultado-error" className="field-hint is-error" role="alert">{error}</p> : null}
    </div>
  );
}

const APPLY_TEXT = {
  plazo: (o) => [`Plazo de ${o.valor} años`, `Plazo cambiado a ${o.valor} años.`],
  enganche: (o) => [`Enganche de ${o.valor}%`, `Enganche cambiado a ${o.valor}%.`],
  lip: () => ["Con subsidio LIP", "Se activó el subsidio LIP."],
  precio: (o, money) => [`Vivienda de ${money(o.valor)}`, `Precio cambiado a ${money(o.valor)}.`],
};

// Con «Alta», cada alternativa es un botón que aplica el cambio (con Deshacer en el aviso).
function Alternatives({ data, moneda, onApply }) {
  if (!data || !data.options.length) return null;
  const money = (v) => fmtMoney(v, moneda);
  return (
    <div className="capacity-options">
      <p className="capacity-options-title">Qué puedes cambiar</p>
      <ul>
        {data.options.map((o) => {
          const [label, message] = APPLY_TEXT[o.tipo](o, money);
          return (
            <li key={o.tipo}>
              <button type="button" className={"option-btn" + (o.alcanza ? "" : " is-short")} onClick={() => onApply(o.patch, message)}>
                <span>{label}</span>
                <b>{pct1(o.ratio)}</b>
              </button>
              {!o.alcanza ? <span className="option-note">Ni con 40 años llega al {LIMITE}.</span> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function variableSummary(result, rows, money2) {
  const cambios = result.tramos.slice(1).map((t) => t.desde);
  const maxima = `Cuota más alta: ${money2(result.cuotaMaxima)}.`;
  if (result.method === "sobre-saldos") {
    if (!rows.length) return null;
    return cambios.length
      ? `Baja cada mes dentro de cada período y sube cuando cambia la tasa (${cambios.length > 1 ? "meses" : "mes"} ${cambios.join(" y ")}). ${maxima}`
      : `Baja cada mes hasta ${money2(rows.at(-1).cuota + result.cargosMensuales)}.`;
  }
  return cambios.length ? `Sube cuando cambia la tasa (${cambios.length > 1 ? "meses" : "mes"} ${cambios.join(" y ")}). ${maxima}` : null;
}

function Row({ label, value, formula, strong, action }) {
  return (
    <div className={"row" + (strong ? " is-strong" : "")}>
      <dt>
        {label}
        {formula ? <FormulaHint label={label}>{formula}</FormulaHint> : null}
      </dt>
      <dd>
        {value}
        {action}
      </dd>
    </div>
  );
}

export function ResultPanel({
  result,
  sinLip,
  moneda,
  ingreso,
  onIncome,
  ejemplo,
  primera,
  alternativas,
  onApply,
  onEditRate,
  onIusi,
  onShowMonth,
  actions,
}) {
  const props = { result, moneda };
  const money2 = (v) => fmtMoney(v, moneda, 2);
  const status = capacityStatus(result.ratio);
  const multiTramo = result.tramos.length > 1;
  const variable = multiTramo || result.method === "sobre-saldos";
  const rows = result.schedule.rows;
  const title = variable ? "Primera cuota" : "Cuota mensual";
  const announced = useSettled(
    `${title} ${money2(result.cuotaTotal)}` +
      (result.ratio != null ? `. Relación cuota / ingreso ${pct1(result.ratio)}: ${status.label}` : "")
  );
  const resumen = variableSummary(result, rows, money2);
  const sinIncendio = primera && !(result.seguroIncendioMensual > 0);
  // Al escribir el ingreso o aplicar una alternativa, el control desaparece: el foco pasa al veredicto.
  const capacityRef = useRef(null);
  const focusCapacity = () => requestAnimationFrame(() => capacityRef.current?.focus());
  const income = (v) => {
    onIncome(v);
    focusCapacity();
  };
  const apply = (patch, message) => {
    onApply(patch, message);
    focusCapacity();
  };

  return (
    <div className="result">
      <p className="sr-only" aria-live="polite">{announced}</p>
      <div className="result-head">
        <h2 className="result-title">{title}</h2>
        <FormulaHint label={title} text="Ver cálculo"><CuotaTotalFormula {...props} title={title} /></FormulaHint>
        <button
          type="button"
          className="btn btn-ghost btn-sm result-pdf"
          onClick={actions.onPdf}
          disabled={actions.pdfBusy}
          aria-label="Descargar PDF"
        >
          PDF
        </button>
      </div>
      <Amount value={result.cuotaTotal} moneda={moneda} />
      {ejemplo ? (
        <p className="result-example">
          Con un interés de ejemplo de {fmtPct(result.rates.tasaReferencia)}.{" "}
          <button type="button" className="link" onClick={onEditRate}>Escribe el de tu cotización</button>
        </p>
      ) : null}
      {resumen ? <p className="result-sub">{resumen}</p> : null}

      <CotaBar result={result} moneda={moneda} ingreso={ingreso} />

      <div className={"capacity tone-" + status.tone} ref={capacityRef} tabIndex={-1}>
        {result.ratio == null ? (
          <IncomeInline moneda={moneda} onIncome={income} />
        ) : (
          <>
            <div className="capacity-head">
              <span>
                Relación cuota / ingreso
                <FormulaHint label="Relación cuota / ingreso"><CapacidadFormula {...props} ingreso={ingreso} /></FormulaHint>
              </span>
              <strong>{pct1(result.ratio)}</strong>
            </div>
            <p className="capacity-note">
              {capacityNote(result, status, moneda, multiTramo)}{" "}
              <a className="guide-link" href="#paso-capacidad">¿Por qué {LIMITE}?</a>
            </p>
            {status.tone === "bad" ? <Alternatives data={alternativas} moneda={moneda} onApply={apply} /> : null}
          </>
        )}
      </div>

      <PlanoPagos rows={rows} nProgramado={result.nProgramado} lipEnabled={result.lipEnabled} moneda={moneda} cargos={result.cargosMensuales} onShowMonth={onShowMonth} />
      <LipSaving result={result} sinLip={sinLip} moneda={moneda} />

      <p className="fx-legend">
        <span className="fx-legend-glyph" aria-hidden="true">ƒ</span> junto a una cifra muestra su cálculo
      </p>
      <dl className="rows">
        <Row label="Capital + interés" value={money2(result.cuota)} formula={<CuotaFormula {...props} />} />
        <Row
          label="Seguro de incendio"
          value={sinIncendio ? "No incluido" : money2(result.seguroIncendioMensual)}
          formula={sinIncendio ? null : <SeguroFormula {...props} />}
        />
        <Row
          label="IUSI"
          value={result.iusiMensual > 0 ? money2(result.iusiMensual) : "No incluido"}
          formula={result.iusiMensual > 0 ? <IusiFormula {...props} /> : null}
          action={
            <button type="button" className="link row-action" onClick={() => onIusi(!(result.iusiMensual > 0))}>
              {result.iusiMensual > 0 ? "Quitar" : "Incluir"}
            </button>
          }
        />
      </dl>

      {multiTramo ? (
        <div className="tramos">
          <h3 className="rows-title">
            {result.method === "sobre-saldos" ? "Primera cuota de cada período" : "Tu cuota por período"}
          </h3>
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
          value={
            <>
              {result.lipEnabled ? `${fmtPct(result.tasaInicial)} → ${fmtPct(result.tasaPlena)}` : fmtPct(result.tasaPlena)}
              {ejemplo ? <span className="row-note">ejemplo</span> : null}
            </>
          }
          formula={<TasaFormula result={result} />}
        />
        <Row label="Plazo" value={`${result.plazo} años · ${result.n} cuotas`} />
        <Row label="Intereses totales" value={fmtMoney(result.totalInteres, moneda)} formula={<InteresFormula {...props} />} />
        <Row label="Total con enganche" value={fmtMoney(result.totalConEnganche, moneda)} formula={<TotalFormula {...props} />} strong />
      </dl>

      <div className="result-actions">
        <button type="button" className="btn btn-accent" onClick={actions.onPdf} disabled={actions.pdfBusy} aria-busy={actions.pdfBusy}>
          {actions.pdfBusy ? "Generando PDF…" : "Descargar PDF"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={actions.onSave}>Guardar escenario</button>
        <button type="button" className="btn btn-ghost" onClick={actions.onShare}>Compartir</button>
      </div>
      <p className="result-disclaimer">Estimación. La oferta final la da tu banco o el FHA.</p>
    </div>
  );
}
