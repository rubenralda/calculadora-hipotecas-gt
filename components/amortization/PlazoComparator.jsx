"use client";

import { memo } from "react";
import { capacityStatus, comparePlazos } from "@/lib/mortgage";
import { fmtMoney, fmtNum } from "@/lib/format";
import { ScaleBar, Sheet } from "@/components/ui";

const OPCIONES = [10, 15, 20, 25, 30, 35, 40];

export const PlazoComparator = memo(function PlazoComparator({ input, plazos, onChange, moneda, variable }) {
  const seleccion = plazos.length ? plazos : [...new Set([15, 20, 25, input.plazo])];
  const filas = comparePlazos(input, seleccion);
  const conIngreso = input.ingreso > 0;
  const capital = input.valor * (1 - input.enganchePct / 100);
  const escala = Math.max(...filas.map((f) => capital + f.totalInteres));
  const money = (v, d = 0) => fmtMoney(v, moneda, d);

  function toggle(p) {
    const next = seleccion.includes(p) ? seleccion.filter((x) => x !== p) : [...seleccion, p];
    onChange(next.length ? next : [input.plazo]);
  }

  return (
    <div className="plazos">
      <div className="ws-toolbar">
        <p className="abonos-help">
          Mismo precio, enganche y tasas; solo cambia el plazo. Un plazo más corto paga menos intereses pero sube la cuota.
          {input.prepayments.length ? " Incluye tus abonos a capital." : ""} Elige los plazos que quieras ver.
        </p>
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
              <th scope="col" className="num">{variable ? "Primera cuota" : "Cuota mensual"}</th>
              <th scope="col" className="num">Capital + interés</th>
              {conIngreso ? <th scope="col" className="num">% del ingreso</th> : null}
              <th scope="col" className="num">Intereses</th>
              <th scope="col" className="col-scale">Capital e intereses, a escala</th>
              <th scope="col" className="num">Total con enganche</th>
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
                {conIngreso ? (
                  <td className={"num ratio-cell tone-" + capacityStatus(f.ratio).tone}>
                    {fmtNum(f.ratio * 100, 1)}% <span className="ratio-label">{capacityStatus(f.ratio).label}</span>
                  </td>
                ) : null}
                <td className="num">{money(f.totalInteres)}</td>
                <td className="col-scale">
                  <ScaleBar capital={capital} interes={f.totalInteres} max={escala} moneda={moneda} />
                </td>
                <td className="num">{money(f.totalConEnganche)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Sheet>
      <p className="foot">
        La cuota incluye IUSI y seguro de incendio. Las barras usan la misma escala:
        <span className="foot-key"><span className="cota-swatch cota-cap" aria-hidden="true" />capital</span>
        <span className="foot-key"><span className="cota-swatch cota-int" aria-hidden="true" />intereses</span>
      </p>
    </div>
  );
});
