"use client";

import { memo, useMemo, useState } from "react";
import { Segmented, Sheet } from "@/components/ui";
import { yearlySummary } from "@/lib/mortgage";
import { fmtMoney, fmtPct } from "@/lib/format";
import { AbonoCell } from "./AbonoCell";
import { AbonosBar } from "./AbonosBar";

function recurrenteEnMes(abonos, m) {
  return abonos.reduce((sum, a) => {
    if (a.tipo === "mensual" && m >= a.mes) return sum + a.monto;
    if (a.tipo === "anual" && ((m - 1) % 12) + 1 === a.mes) return sum + a.monto;
    return sum;
  }, 0);
}

export const AmortizationTable = memo(function AmortizationTable({ result, moneda, abonos, onAbonos }) {
  const [view, setView] = useState("mensual");
  const [efecto, setEfecto] = useState("plazo");

  const rows = result.schedule.rows;
  const yearly = useMemo(() => yearlySummary(rows), [rows]);
  const cargos = result.cargosMensuales;
  const showTasa = result.tramos.length > 1;
  const showCargos = cargos > 0;
  const money = (v, d = 2) => fmtMoney(v, moneda, d);

  const unicos = useMemo(() => {
    const map = new Map();
    for (const a of abonos) if (a.tipo === "unico") map.set(a.mes, (map.get(a.mes) || 0) + a.monto);
    return map;
  }, [abonos]);

  function setAbonoUnico(mes, monto) {
    const rest = abonos.filter((a) => !(a.tipo === "unico" && a.mes === mes));
    const prev = unicos.get(mes) || 0;
    if (monto === prev) return;
    onAbonos(monto > 0 ? [...rest, { id: "u" + mes + "-" + Date.now(), tipo: "unico", mes, monto, efecto }] : rest);
  }

  return (
    <div className="amort">
      <div className="ws-toolbar">
        <AbonosBar
          abonos={abonos}
          onChange={onAbonos}
          efecto={efecto}
          onEfecto={setEfecto}
          moneda={moneda}
          interesAhorrado={result.interesAhorrado}
          mesesAhorrados={result.mesesAhorrados}
        />
        <Segmented
          size="sm"
          label="Vista"
          value={view}
          onChange={setView}
          options={[{ value: "mensual", label: "Mensual" }, { value: "anual", label: "Anual" }]}
        />
      </div>

      <Sheet label="Tabla de amortización">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">{view === "anual" ? "Año" : "Mes"}</th>
              {showTasa && view === "mensual" ? <th scope="col" className="num">Tasa</th> : null}
              <th scope="col" className="num">Cuota</th>
              <th scope="col" className="num">Interés</th>
              <th scope="col" className="num">Capital</th>
              <th scope="col" className="num col-abono">Abono</th>
              {showCargos ? <th scope="col" className="num" title="IUSI + seguro de incendio">Cargos</th> : null}
              <th scope="col" className="num">Pago total</th>
              <th scope="col" className="num">Saldo</th>
            </tr>
          </thead>
          <tbody>
            {view === "anual"
              ? yearly.map((y) => (
                  <tr key={y.anio}>
                    <th scope="row">{y.anio}</th>
                    <td className="num">{money(y.cuota, 0)}</td>
                    <td className="num t-int">{money(y.interes, 0)}</td>
                    <td className="num t-cap">{money(y.capital, 0)}</td>
                    <td className="num col-abono">{y.abono > 0 ? money(y.abono, 0) : "—"}</td>
                    {showCargos ? <td className="num">{money(cargos * y.meses, 0)}</td> : null}
                    <td className="num t-total">{money(y.cuota + y.abono + cargos * y.meses, 0)}</td>
                    <td className="num">{money(y.saldo, 0)}</td>
                  </tr>
                ))
              : rows.map((r) => {
                  const tramoStart = showTasa && r.mes > 1 && rows[r.mes - 2].tramo !== r.tramo;
                  return (
                    <tr key={r.mes} className={(r.mes % 12 === 0 ? "year-end" : "") + (tramoStart ? " tramo-start" : "")}>
                      <th scope="row">{r.mes}</th>
                      {showTasa ? <td className="num t-rate">{fmtPct(r.tasaAnual)}</td> : null}
                      <td className="num">{money(r.cuota)}</td>
                      <td className="num t-int">{money(r.interes)}</td>
                      <td className="num t-cap">{money(r.capital)}</td>
                      <td className="num col-abono">
                        <AbonoCell
                          mes={r.mes}
                          value={unicos.get(r.mes) || 0}
                          recurrente={recurrenteEnMes(abonos, r.mes)}
                          onCommit={setAbonoUnico}
                        />
                      </td>
                      {showCargos ? <td className="num">{money(cargos)}</td> : null}
                      <td className="num t-total">{money(r.cuota + r.abono + cargos)}</td>
                      <td className="num">{money(r.saldo)}</td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </Sheet>

      <p className="foot">
        {result.n} cuotas
        {result.mesesAhorrados > 0 ? ` (${result.mesesAhorrados} menos que sin abonos)` : ""}
        {showCargos ? ` · Cargos = IUSI + seguro de incendio (${money(cargos)} al mes)` : ""}
      </p>
    </div>
  );
});
