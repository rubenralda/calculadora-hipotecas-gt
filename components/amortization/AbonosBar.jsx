"use client";

import { useState } from "react";
import { CloseIcon, Segmented } from "@/components/ui";
import { currencySymbol, fmtMoney } from "@/lib/format";

const EFECTOS = [
  { value: "plazo", label: "El plazo" },
  { value: "cuota", label: "La cuota" },
];

function describe(a, moneda) {
  const monto = fmtMoney(a.monto, moneda);
  if (a.tipo === "mensual") return `${monto} cada mes desde el ${a.mes}`;
  if (a.tipo === "anual") return `${monto} cada año (mes ${a.mes})`;
  return `${monto} en el mes ${a.mes}`;
}

export function AbonosBar({ abonos, onChange, onRemove, efecto, onEfecto, moneda, view, onMensual, interesAhorrado, mesesAhorrados }) {
  const [adding, setAdding] = useState(false);
  const [tipo, setTipo] = useState("mensual");
  const [monto, setMonto] = useState("");
  const [mes, setMes] = useState("");

  function add(e) {
    e.preventDefault();
    const m = parseFloat(monto);
    if (!Number.isFinite(m) || m <= 0) return;
    const desde = parseInt(mes, 10);
    onChange([
      ...abonos,
      { id: "a" + Date.now(), tipo, monto: m, efecto, mes: desde > 0 ? desde : tipo === "anual" ? 12 : 1 },
    ]);
    setMonto("");
    setMes("");
    setAdding(false);
  }

  return (
    <div className="abonos">
      <div className="abonos-row">
        <p className="abonos-help">
          {view === "anual" ? (
            <>
              Los abonos se escriben mes por mes.{" "}
              <button type="button" className="link" onClick={onMensual}>Escribir un abono</button>
            </>
          ) : (
            <>
              Escribe un abono a capital en la columna <b>Abono</b> del mes que quieras.
              <span className="kbd-hint"> Con ↑ y ↓ cambias de mes.</span>
            </>
          )}
        </p>
        <div className="abonos-actions">
          <span className="abonos-efecto">
            <span className="abonos-efecto-label" aria-hidden="true">Cada abono reduce</span>
            <Segmented size="sm" label="Cada abono reduce" value={efecto} onChange={onEfecto} options={EFECTOS} />
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAdding(!adding)} aria-expanded={adding}>
            {adding ? "Cancelar" : "+ Abono recurrente"}
          </button>
        </div>
      </div>

      {adding ? (
        <form className="abonos-form" onSubmit={add}>
          <Segmented
            size="sm"
            label="Frecuencia"
            value={tipo}
            onChange={setTipo}
            options={[{ value: "mensual", label: "Cada mes" }, { value: "anual", label: "Cada año" }]}
          />
          <label className="mini-field">
            <span>Monto ({currencySymbol(moneda)})</span>
            <input type="number" min={0} step="any" value={monto} onChange={(e) => setMonto(e.target.value)} autoFocus />
          </label>
          <label className="mini-field">
            <span>{tipo === "anual" ? "Mes del año" : "Desde el mes"}</span>
            <input type="number" min={1} max={tipo === "anual" ? 12 : undefined} value={mes} onChange={(e) => setMes(e.target.value)} placeholder={tipo === "anual" ? "12" : "1"} />
          </label>
          <button type="submit" className="btn btn-primary btn-sm">Agregar</button>
        </form>
      ) : null}

      {abonos.length > 0 ? (
        <div className="abonos-list">
          {abonos.map((a) => (
            <span key={a.id} className="chip">
              {describe(a, moneda)}
              <button
                type="button"
                className="chip-x"
                onClick={() => onRemove(abonos.filter((x) => x.id !== a.id), "Se quitó el abono.")}
                aria-label={`Quitar abono de ${describe(a, moneda)}`}
              >
                <CloseIcon />
              </button>
            </span>
          ))}
          {interesAhorrado > 0 ? (
            <span className="abonos-saving">
              Ahorras <b>{fmtMoney(interesAhorrado, moneda)}</b> en intereses
              {mesesAhorrados > 0 ? <> y <b>{mesesAhorrados}</b> meses</> : null}
            </span>
          ) : null}
          <button type="button" className="link" onClick={() => onRemove([], "Se quitaron todos los abonos.")}>Quitar todos</button>
        </div>
      ) : null}
    </div>
  );
}
