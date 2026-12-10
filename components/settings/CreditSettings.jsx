"use client";

import { RangeField, Segmented, Toggle } from "@/components/ui";
import { METHODS } from "@/lib/mortgage";
import { fmtMoney, fmtNum, fmtPct } from "@/lib/format";

function MethodNote({ result, alt, moneda }) {
  const money = (v) => fmtMoney(v, moneda);
  const saldos = result.method === "sobre-saldos";
  const [s, n] = saldos ? [result, alt] : [alt, result];
  const ahorro = n.totalInteres - s.totalInteres;
  const extra = s.cuotaTotal - n.cuotaTotal;
  return (
    <div className="note">
      <p>
        {saldos
          ? "Pagas el mismo capital cada mes e interés solo sobre lo que debes: desde el inicio amortizas más y la cuota baja mes a mes."
          : "Cuota fija. Al inicio la mayor parte de la cuota es interés y el capital baja despacio."}
      </p>
      <p>
        Primer mes: <b>{money(result.capitalInicial)}</b> a capital y <b>{money(result.interesInicial)}</b> a interés.
      </p>
      {ahorro > 0 ? (
        <p className="note-muted">
          Sobre saldos ahorra {money(ahorro)} en intereses; su primera cuota es {money(extra)} más alta.
        </p>
      ) : null}
    </div>
  );
}

export function CreditSettings({ config, update, setLip, primera, result, alt }) {
  return (
    <fieldset className="group">
      <legend className="group-legend">Condiciones del crédito</legend>
      {config.creditType === "primera" ? (
        <>
          <RangeField
            label="Salario mínimo mensual"
            value={config.salarioMinimo}
            min={2000}
            max={8000}
            step={0.01}
            onChange={(v) => update({ salarioMinimo: v })}
            format={(v) => fmtMoney(v, "GTQ", 2)}
            hint="No agrícola 2026. La tasa depende del valor de la vivienda en salarios mínimos."
          />
          {primera ? (
            <p className={"note" + (primera.overLimit ? " is-warn" : "")}>
              Tu vivienda equivale a {fmtNum(primera.salarios, 1)} salarios mínimos → tasa <b>{fmtPct(primera.total)}</b>.
              {primera.overLimit ? " Supera el límite de 170 salarios; se muestra con 5.5%." : null}
            </p>
          ) : null}
        </>
      ) : (
        <Toggle
          label="Subsidio LIP (Ley de Interés Preferencial)"
          hint="Reduce la tasa: 40% del interés del banco en los meses 1–48 y 30% en los meses 49–84."
          checked={config.lipEnabled}
          onChange={setLip}
        />
      )}

      <div className="group-row">
        <span className="field-label" id="metodo-label">Forma de pago</span>
        <Segmented block label="Forma de pago" value={config.method} onChange={(v) => update({ method: v })} options={METHODS} />
      </div>
      <MethodNote result={result} alt={alt} moneda={config.moneda} />
    </fieldset>
  );
}
