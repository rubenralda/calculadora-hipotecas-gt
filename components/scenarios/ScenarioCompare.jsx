"use client";

import { computeConfig } from "@/lib/config";
import { fmtMoney, fmtNum, fmtPct } from "@/lib/format";
import { creditLabel } from "@/lib/mortgage";
import { CloseIcon, ScaleBar, Sheet } from "@/components/ui";

const ROWS = [
  { label: "Programa", fmt: (r, m, c) => creditLabel(c) },
  { label: "Precio", fmt: (r, m) => fmtMoney(r.valor, m) },
  { label: "Enganche", fmt: (r, m) => `${fmtMoney(r.enganche, m)} (${fmtNum(r.enganchePct, 1)}%)` },
  { label: "Plazo", fmt: (r) => r.plazo + " años" },
  { label: "Interés del banco", fmt: (r) => fmtPct(r.rates.tasaReferencia) },
  { label: "Tasa anual", fmt: (r) => (r.lipEnabled ? `${fmtPct(r.tasaInicial)} → ${fmtPct(r.tasaPlena)}` : fmtPct(r.tasaPlena)) },
  { label: "Forma de pago", fmt: (r) => (r.method === "sobre-saldos" ? "Sobre saldos" : "Nivelada") },
  { label: "Abonos a capital", fmt: (r, m) => (r.totalAbonos > 0 ? fmtMoney(r.totalAbonos, m) : "Ninguno") },
  { label: "Primera cuota", fmt: (r, m) => fmtMoney(r.cuotaTotal, m, 2), strong: true },
  { label: "Cuota más alta", fmt: (r, m) => fmtMoney(r.cuotaMaxima, m, 2) },
  { label: "Relación cuota / ingreso", fmt: (r) => (r.ratio != null ? fmtNum(r.ratio * 100, 1) + "%" : "Sin ingreso") },
  { label: "Intereses", fmt: (r, m) => fmtMoney(r.totalInteres, m), key: "totalInteres" },
  { label: "Total con enganche", fmt: (r, m) => fmtMoney(r.totalConEnganche, m) },
];

export function ScenarioCompare({ items, moneda, onRemove }) {
  if (!items.length) return null;
  const list = items.map((s) => ({ ...s, result: computeConfig(s.config), moneda: s.config.moneda || moneda }));
  const menor = Math.min(...list.map((s) => s.result.totalInteres));
  // La escala solo es compartida si todos los escenarios están en la misma moneda.
  const mismaMoneda = list.every((s) => s.moneda === list[0].moneda);
  const escala = Math.max(...list.map((s) => s.result.principal + s.result.totalInteres));

  return (
    <>
      <Sheet label="Comparación de escenarios">
        <table className="table compare">
          <thead>
            <tr>
              <th scope="col" />
              {list.map((s) => (
                <th key={s.id} scope="col" className="num">
                  {s.name}
                  <button type="button" className="chip-x" onClick={() => onRemove(s.id)} aria-label={`Quitar ${s.name} de la comparación`}><CloseIcon /></button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => {
              const values = list.map((s) => row.fmt(s.result, s.moneda, s.config));
              const same = list.length > 1 && values.every((v) => v === values[0]);
              return (
                <tr key={row.label} className={(row.strong ? "is-strong" : "") + (same ? " is-same" : "")}>
                  <th scope="row">{row.label}</th>
                  {list.map((s, i) => (
                    <td key={s.id} className="num">
                      {values[i]}
                      {row.key && mismaMoneda && list.length > 1 && !same && s.result[row.key] === menor ? (
                        <span className="tag tag-soft">menor</span>
                      ) : null}
                    </td>
                  ))}
                </tr>
              );
            })}
            {mismaMoneda ? (
              <tr>
                <th scope="row">Capital e intereses, a escala</th>
                {list.map((s) => (
                  <td key={s.id} className="col-scale">
                    <ScaleBar capital={s.result.principal} interes={s.result.totalInteres} max={escala} moneda={s.moneda} />
                  </td>
                ))}
              </tr>
            ) : null}
          </tbody>
        </table>
      </Sheet>
      {list.length > 1 ? <p className="foot">Las filas atenuadas no cambian entre los escenarios.</p> : null}
    </>
  );
}
