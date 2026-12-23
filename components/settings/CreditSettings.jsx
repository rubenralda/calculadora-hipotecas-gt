"use client";

import { useState } from "react";
import { RangeField, RateInput, Segmented, Toggle } from "@/components/ui";
import { LIP_MAX_SALARIOS, lipElegible, METHODS } from "@/lib/mortgage";
import { seguros, shownBankRate } from "@/lib/config";
import { rememberGuideOrigin } from "@/lib/guide-origin";
import { fmtMoney, fmtNum, fmtPct } from "@/lib/format";

// El nombre oculto dice a dónde lleva; al volver de la guía se regresa a este enlace.
function GuideLink({ href, topic }) {
  return (
    <a className="guide-link" href={href} onClick={(e) => rememberGuideOrigin(e.currentTarget)}>
      ¿Cómo funciona<span className="sr-only"> {topic}</span>?
    </a>
  );
}

function MethodNote({ result, alt, moneda }) {
  const money = (v) => fmtMoney(v, moneda);
  const saldos = result.method === "sobre-saldos";
  const [s, n] = saldos ? [result, alt] : [alt, result];
  const ahorro = n.totalInteres - s.totalInteres;
  const extra = s.cuotaTotal - n.cuotaTotal;
  const cambios = result.tramos.slice(1).map((t) => t.desde);
  let texto = "Cuota fija. Al inicio la mayor parte de la cuota es interés y el capital baja despacio.";
  if (saldos) {
    texto = cambios.length
      ? `Pagas el mismo capital cada mes e interés solo sobre lo que debes. La cuota baja mes a mes dentro de cada período de LIP y sube cuando cambia la tasa (${cambios.length > 1 ? "meses" : "mes"} ${cambios.join(" y ")}).`
      : "Pagas el mismo capital cada mes e interés solo sobre lo que debes: desde el inicio amortizas más y la cuota baja mes a mes.";
  } else if (cambios.length) {
    texto = `Cuota fija dentro de cada período de LIP; sube cuando cambia la tasa (${cambios.length > 1 ? "meses" : "mes"} ${cambios.join(" y ")}). Al inicio la mayor parte es interés.`;
  }
  return (
    <div className="note">
      <p>{texto}</p>
      {ahorro > 0 ? (
        <p className="note-muted">
          Sobre saldos ahorra {money(ahorro)} en intereses; su primera cuota es {money(extra)} más alta.
        </p>
      ) : null}
    </div>
  );
}

const INGRESO_MAX_SALARIOS = 6;

function PrimeraNote({ config, update, primera }) {
  const [editing, setEditing] = useState(false);
  const ingresoMax = INGRESO_MAX_SALARIOS * config.salarioMinimo;
  const ingresoAlto = config.ingreso > ingresoMax;
  return (
    <>
      <div className={"note" + (primera.overLimit ? " is-warn" : "")}>
        <p>
          Tu vivienda equivale a {fmtNum(primera.salarios, 1)} salarios mínimos de{" "}
          {fmtMoney(config.salarioMinimo, "GTQ", 2)}, así que la tasa del programa es <b>{fmtPct(primera.total)}</b>.
          {primera.overLimit ? " Supera el límite de 170 salarios; se muestra con 5.5%." : null}
        </p>
        <p className="note-muted">El cálculo del programa no incluye seguro de incendio; confírmalo con el CHN.</p>
        <button type="button" className="link link-start" aria-expanded={editing} onClick={() => setEditing(!editing)}>
          {editing ? "Listo" : "Cambiar salario mínimo"}
        </button>
      </div>
      {ingresoAlto ? (
        <p className="note is-warn" role="status">
          Tu ingreso supera {INGRESO_MAX_SALARIOS} salarios mínimos ({fmtMoney(ingresoMax, "GTQ")}); el programa pide
          ingresos de 1 a {INGRESO_MAX_SALARIOS}. Confírmalo con el CHN.
        </p>
      ) : null}
      {editing ? (
        <RangeField
          label="Salario mínimo mensual"
          value={config.salarioMinimo}
          min={2000}
          max={8000}
          step={0.01}
          onChange={(v) => update({ salarioMinimo: v })}
          format={(v) => fmtMoney(v, "GTQ", 2)}
          hint="No agrícola 2026, fijado por el Gobierno. No es tu salario."
        />
      ) : null}
    </>
  );
}

// La tasa que pagas suma el interés del banco y los seguros. Si la cotización ya es la tasa total, el usuario la
// escribe tal cual y el interés del banco se obtiene restando los seguros: el subsidio LIP solo descuenta ese interés.
function BankRate({ config, primera, ejemplo, result, actions }) {
  if (primera) {
    return (
      <div className="bank-rate">
        <RateInput
          id="campo-interes"
          label="Tasa del programa"
          value={primera.total}
          readOnly
          hint={`Fija. Incluye 1.26% del seguro FHA; el interés del banco es ${fmtPct(primera.tasaBanco)}.`}
        />
        <button type="button" className="link link-start" onClick={actions.leaveProgram}>
          Usar el interés de otra cotización
        </button>
      </div>
    );
  }
  const rates = config.rates;
  const incluidos = config.tasaIncluyeSeguros;
  const lip = config.lipEnabled;
  const total = rates.tasaReferencia + seguros(rates);
  return (
    <div className="bank-rate">
      <RateInput
        id="campo-interes"
        label={incluidos ? "Tasa total de tu cotización" : "Interés del banco"}
        value={Math.round(shownBankRate(config) * 1000) / 1000}
        onChange={actions.setShownBankRate}
        hint={ejemplo ? "Es un ejemplo: escribe el de tu cotización" : incluidos ? "Con prima FHA y desgravamen incluidos" : "El de tu cotización"}
      />
      <p className="rate-sum">
        {incluidos ? (
          <>
            Interés del banco: {fmtPct(total)} − {fmtPct(rates.primaFHA)} FHA − {fmtPct(rates.seguroDesgravamen)}{" "}
            desgravamen = <b>{fmtPct(rates.tasaReferencia)}</b>
            {lip ? " (sobre este se calcula el subsidio LIP)" : ""}
          </>
        ) : (
          <>
            {lip ? "Tasa sin subsidio" : "Tasa total que pagas"}: {fmtPct(rates.tasaReferencia)} + {fmtPct(rates.primaFHA)} FHA +{" "}
            {fmtPct(rates.seguroDesgravamen)} desgravamen = <b>{fmtPct(total)}</b>
            {lip ? <> · con LIP desde <b>{fmtPct(result.tasaInicial)}</b></> : null}
          </>
        )}
      </p>
      <Toggle
        label="Mi cotización ya es la tasa total, con seguros"
        hint="Actívalo si el banco te dio una sola tasa con prima FHA y desgravamen incluidos; así no se suman dos veces."
        checked={incluidos}
        onChange={actions.setTasaIncluyeSeguros}
      />
    </div>
  );
}

export function CreditSettings({ config, update, actions, primera, rates, ejemplo, result, alt }) {
  return (
    <fieldset className="group">
      <legend className="group-legend">Condiciones del crédito</legend>
      <BankRate config={config} primera={primera} ejemplo={ejemplo} result={result} actions={actions} />
      {primera ? (
        <PrimeraNote config={config} update={update} primera={primera} />
      ) : (
        <div className="lip-row">
          <Toggle
            label="Subsidio LIP (Ley de Interés Preferencial)"
            hint={"Reduce la tasa: 40% del interés del banco en los meses 1\u2060–\u206048 y 30% en los 49\u2060–\u206084. Solo para viviendas y montos dentro de los límites de la ley; confírmalo con tu banco."}
            checked={config.lipEnabled}
            onChange={actions.setLip}
          />
          <GuideLink href="#paso-lip" topic="el subsidio LIP" />
          {config.lipEnabled && !lipElegible(config.valor, config.salarioMinimo) ? (
            <p className="note is-warn" role="status">
              Tu vivienda supera {LIP_MAX_SALARIOS} salarios mínimos ({fmtMoney(LIP_MAX_SALARIOS * config.salarioMinimo, "GTQ")}),
              el límite para el subsidio LIP. Confírmalo con tu banco antes de contar con él.
            </p>
          ) : null}
        </div>
      )}

      <div className="group-row">
        <span className="field-label-row">
          <span className="field-label" id="metodo-label">Forma de pago</span>
          <GuideLink href="#paso-sobre-saldos" topic="la cuota sobre saldos" />
        </span>
        <Segmented block label="Forma de pago" value={config.method} onChange={(v) => update({ method: v })} options={METHODS} />
      </div>
      <MethodNote result={result} alt={alt} moneda={config.moneda} />
    </fieldset>
  );
}
