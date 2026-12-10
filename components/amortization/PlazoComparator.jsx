"use client";

import { memo } from "react";
import { comparePlazos } from "@/lib/mortgage";
import { fmtMoney } from "@/lib/format";
import { Sheet } from "@/components/ui";

const OPCIONES = [10, 15, 20, 25, 30, 35, 40];

export const PlazoComparator = memo(function PlazoComparator({ input, plazos, onChange, moneda }) {
  const seleccion = plazos.length ? plazos : [...new Set([15, 20, 25, input.plazo])];
  const filas = comparePlazos(input, seleccion);
  const menorInteres = Math.min(...filas.map((f) => f.totalInteres));
  const money = (v, d = 0) => fmtMoney(v, moneda, d);

  function toggle(p) {
    const next = seleccion.includes(p) ? seleccion.filter((x) => x !== p) : [...seleccion, p];
    onChange(next.length ? next : [input.plazo]);
  }

  return (
    <div className="plazos">
      <div className="ws-toolbar">
        <p className="abonos-help">Mismo precio, enganche y tasas; solo cambia el plazo.</p>
        <div className="chips" role="group" aria-label="Plazos a comparar">
          {OPCIONES.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={seleccion.includes(p)}
              className={"chip-toggle" + (seleccion.includes(p) ? " is-on" : "")}
              onClick={() => toggle(p)}
            >
              {p} años
            </button>
          ))}
        </div>
      </div>
      <Sheet label="Comparación de plazos">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Plazo</th>
              <th scope="col" className="num">Cuota mensual</th>
              <th scope="col" className="num">Capital + interés</th>
              <th scope="col" className="num">Intereses</th>
              <th scope="col" className="num">Total a pagar</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.plazo} className={f.plazo === input.plazo ? "is-current" : ""}>
                <th scope="row">
                  {f.plazo} años
                  {f.plazo === input.plazo ? <span className="tag">actual</span> : null}
                </th>
                <td className="num t-total">{money(f.cuotaTotal, 2)}</td>
                <td className="num">{money(f.cuota, 2)}</td>
                <td className={"num t-int" + (f.totalInteres === menorInteres && filas.length > 1 ? " is-best" : "")}>
                  {money(f.totalInteres)}
                </td>
                <td className="num">{money(f.totalConEnganche)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Sheet>
      <p className="foot">Cuota del primer mes, incluye IUSI y seguro de incendio.</p>
    </div>
  );
});
