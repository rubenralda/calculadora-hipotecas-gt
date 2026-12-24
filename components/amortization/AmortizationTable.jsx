"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { PencilIcon, Segmented, Sheet } from "@/components/ui";
import { yearlySummary } from "@/lib/mortgage";
import { fmtMoney, fmtPct } from "@/lib/format";
import { AbonoCell } from "./AbonoCell";
import { AbonosBar } from "./AbonosBar";

const MOBILE_QUERY = "(max-width: 640px)";

function recurrenteEnMes(abonos, m) {
  return abonos.reduce((sum, a) => {
    if (a.tipo === "mensual" && m >= a.mes) return sum + a.monto;
    if (a.tipo === "anual" && ((m - 1) % 12) + 1 === a.mes) return sum + a.monto;
    return sum;
  }, 0);
}

function subscribeMobile(cb) {
  const mq = window.matchMedia(MOBILE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

// En celular la vista anual (un renglón por año) se lee sin quedar atrapado en 300 filas.
function useDefaultView() {
  // El HTML prerenderizado lleva la vista anual (25 filas, liviano para buscadores); en escritorio el navegador pasa
  // a la mensual al hidratar.
  const mobile = useSyncExternalStore(subscribeMobile, () => window.matchMedia(MOBILE_QUERY).matches, () => true);
  return mobile ? "anual" : "mensual";
}

export const AmortizationTable = memo(function AmortizationTable({ result, moneda, abonos, onAbonos, notify, focusMonth }) {
  const defaultView = useDefaultView();
  const [chosenView, setView] = useState(null);
  const view = chosenView ?? defaultView;
  const [efecto, setEfecto] = useState(abonos[0]?.efecto || "plazo");

  const rows = result.schedule.rows;
  const yearly = useMemo(() => yearlySummary(rows), [rows]);
  const cargos = result.cargosMensuales;
  const showTasa = result.tramos.length > 1;
  const showCargos = cargos > 0;
  const money = (v, d = 2) => fmtMoney(v, moneda, d);
  // En la vista anual la columna Abono solo se muestra si hay abonos.
  const showAbono = view === "mensual" || abonos.length > 0;

  // Tabindex rotativo: una sola celda de Abono es parada de Tab; se recuerda la última enfocada.
  const rootRef = useRef(null);
  const activeCell = useRef(null);
  const onFocusCell = useCallback((cell) => {
    if (activeCell.current && activeCell.current !== cell) activeCell.current.tabIndex = -1;
    cell.tabIndex = 0;
    activeCell.current = cell;
  }, []);
  useEffect(() => {
    if (view !== "mensual" || !rootRef.current) return;
    if (activeCell.current && rootRef.current.contains(activeCell.current)) return;
    const first = rootRef.current.querySelector(".cell-input");
    if (first) {
      first.tabIndex = 0;
      activeCell.current = first;
    }
  }, [view, rows]);

  // Desde el gráfico de cuotas: abre la vista mensual y lleva la fila de ese mes a la vista.
  const handledFocus = useRef(null);
  useEffect(() => {
    if (!focusMonth || handledFocus.current === focusMonth.at) return;
    if (view !== "mensual") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setView("mensual");
      return;
    }
    handledFocus.current = focusMonth.at;
    const row = rootRef.current?.querySelector(`[data-mes="${focusMonth.mes}"]`);
    if (!row) return;
    row.scrollIntoView({ block: "center", behavior: "smooth" });
    row.querySelector("input")?.focus({ preventScroll: true });
    row.classList.add("is-focus");
    const id = setTimeout(() => row.classList.remove("is-focus"), 2400);
    return () => clearTimeout(id);
  }, [focusMonth, view]);

  const unicos = useMemo(() => {
    const map = new Map();
    for (const a of abonos) if (a.tipo === "unico") map.set(a.mes, (map.get(a.mes) || 0) + a.monto);
    return map;
  }, [abonos]);

  function setAbonoUnico(mes, monto, aviso) {
    if (aviso) notify(aviso, "error");
    const rest = abonos.filter((a) => !(a.tipo === "unico" && a.mes === mes));
    const prev = unicos.get(mes) || 0;
    if (monto === prev) return;
    onAbonos(monto > 0 ? [...rest, { id: "u" + mes + "-" + Date.now(), tipo: "unico", mes, monto, efecto }] : rest);
  }

  function changeEfecto(next) {
    setEfecto(next);
    if (abonos.some((a) => a.efecto !== next)) onAbonos(abonos.map((a) => ({ ...a, efecto: next })));
  }

  function removeAbonos(next, message) {
    const prev = abonos;
    onAbonos(next);
    notify(message, "info", () => onAbonos(prev));
  }

  return (
    <div className="amort" ref={rootRef}>
      <div className="ws-toolbar">
        <AbonosBar
          abonos={abonos}
          onChange={onAbonos}
          onRemove={removeAbonos}
          efecto={efecto}
          onEfecto={changeEfecto}
          moneda={moneda}
          view={view}
          onMensual={() => setView("mensual")}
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

      <Sheet label="Tabla de amortización" short={view === "anual"}>
        <table className="table amort-table">
          <thead>
            <tr>
              <th scope="col">{view === "anual" ? "Año" : "Mes"}</th>
              {showAbono ? (
                <th scope="col" className="num col-abono">
                  {view === "mensual" ? <PencilIcon className="col-abono-icon" /> : null}
                  Abono
                </th>
              ) : null}
              {showTasa && view === "mensual" ? <th scope="col" className="num">Tasa</th> : null}
              <th scope="col" className="num">Cuota</th>
              <th scope="col" className="num">Interés</th>
              <th scope="col" className="num">Capital</th>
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
                    {showAbono ? <td className="num col-abono">{y.abono > 0 ? money(y.abono, 0) : "—"}</td> : null}
                    <td className="num">{money(y.cuota, 0)}</td>
                    <td className="num">{money(y.interes, 0)}</td>
                    <td className="num">{money(y.capital, 0)}</td>
                    {showCargos ? <td className="num">{money(cargos * y.meses, 0)}</td> : null}
                    <td className="num t-total">{money(y.cuota + y.abono + cargos * y.meses, 0)}</td>
                    <td className="num">{money(y.saldo, 0)}</td>
                  </tr>
                ))
              : rows.map((r) => {
                  const tramoStart = showTasa && r.mes > 1 && rows[r.mes - 2].tramo !== r.tramo;
                  const recurrente = recurrenteEnMes(abonos, r.mes);
                  return (
                    <tr key={r.mes} data-mes={r.mes} className={(r.mes % 12 === 0 ? "year-end" : "") + (tramoStart ? " tramo-start" : "")}>
                      <th scope="row">{r.mes}</th>
                      <td className="num col-abono">
                        <AbonoCell
                          mes={r.mes}
                          value={unicos.get(r.mes) || 0}
                          recurrente={recurrente}
                          max={Math.max(0, r.saldo + r.abono - recurrente)}
                          moneda={moneda}
                          onCommit={setAbonoUnico}
                          onFocusCell={onFocusCell}
                        />
                      </td>
                      {showTasa ? <td className="num t-rate">{fmtPct(r.tasaAnual)}</td> : null}
                      <td className="num">{money(r.cuota)}</td>
                      <td className="num">{money(r.interes)}</td>
                      <td className="num">{money(r.capital)}</td>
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
