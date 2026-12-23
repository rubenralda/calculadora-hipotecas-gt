"use client";

import { memo, useId, useState } from "react";
import { fmtMoney, fmtNum } from "@/lib/format";

// Todas las cuotas del crédito: cada cuadro es una cuota mensual, cada bloque de 12 cuadros (6 × 2) un año y cada
// fila de 5 bloques, 5 años. El color siempre dice lo mismo que en la barra de la cuota: ocre si ese mes pagas más
// interés, verde si pagas más capital. Con LIP, una banda bajo cada año marca su período de subsidio (continua 40%,
// punteada 30%). Un punto marca un abono y un cuadro punteado, una cuota que ya no pagas gracias a los abonos.
const CELL = 10;
const GAP = 1;
const COLS = 6;
const BLOCK_GAP = 6;
const ROW_GAP = 9;
const PER_ROW = 5;
const BLOCK_W = COLS * CELL + (COLS - 1) * GAP;
const BLOCK_H = 2 * CELL + GAP;
const ROW_H = BLOCK_H + ROW_GAP;
const WIDTH = PER_ROW * BLOCK_W + (PER_ROW - 1) * BLOCK_GAP;

function blockXY(year) {
  return { bx: (year % PER_ROW) * (BLOCK_W + BLOCK_GAP), by: Math.floor(year / PER_ROW) * ROW_H };
}

function cellXY(mes) {
  const i = mes - 1;
  const { bx, by } = blockXY(Math.floor(i / 12));
  const k = i % 12;
  return { x: bx + (k % COLS) * (CELL + GAP), y: by + Math.floor(k / COLS) * (CELL + GAP) };
}

// El mes más cercano a un punto del dibujo, también si el toque cae entre cuadros.
function monthAt(x, y, total) {
  const year = Math.min(Math.floor(y / ROW_H), Math.ceil(total / 12 / PER_ROW) - 1) * PER_ROW +
    Math.min(PER_ROW - 1, Math.floor(x / (BLOCK_W + BLOCK_GAP)));
  const { bx, by } = blockXY(year);
  const col = Math.max(0, Math.min(COLS - 1, Math.floor((x - bx) / (CELL + GAP))));
  const row = y - by >= CELL + GAP / 2 ? 1 : 0;
  const mes = year * 12 + row * COLS + col + 1;
  return mes >= 1 && mes <= total ? mes : null;
}

function cruce(rows) {
  const i = rows.findIndex((r) => r.capital >= r.interes);
  return i === -1 ? null : rows[i].mes;
}

function lipCambios(rows) {
  return rows.filter((r, i) => i > 0 && rows[i - 1].tramo !== r.tramo).map((r) => r.mes);
}

export const PlanoPagos = memo(function PlanoPagos({ rows, nProgramado, lipEnabled, moneda, cargos, onShowMonth }) {
  const [selected, setSelected] = useState(null);
  const pickId = useId();
  const years = Math.ceil(nProgramado / 12);
  const filas = Math.ceil(years / PER_ROW);
  const height = filas * ROW_H - ROW_GAP + 4;
  const desde = cruce(rows);
  const cambios = lipEnabled ? lipCambios(rows) : [];
  const liberados = nProgramado - rows.length;
  const abonos = rows.filter((r) => r.abono > 0).length;
  const sel = selected != null && selected <= rows.length ? rows[selected - 1] : null;
  const money = (v) => fmtMoney(v, moneda, 2);

  const cells = [];
  for (let mes = 1; mes <= nProgramado; mes++) {
    const { x, y } = cellXY(mes);
    const r = rows[mes - 1];
    if (!r) {
      cells.push(<rect key={mes} x={x + 0.5} y={y + 0.5} width={CELL - 1} height={CELL - 1} className="lot lot-free" />);
      continue;
    }
    cells.push(<rect key={mes} x={x} y={y} width={CELL} height={CELL} className={r.capital >= r.interes ? "lot lot-cap" : "lot lot-int"} />);
    if (r.abono > 0) cells.push(<circle key={mes + "a"} cx={x + CELL / 2} cy={y + CELL / 2} r={2.2} className="lot-abono" />);
  }
  if (lipEnabled) {
    for (let year = 0; year < years; year++) {
      const r = rows[year * 12];
      if (!r || r.tramo > 1) continue;
      const { bx, by } = blockXY(year);
      cells.push(
        <line key={"b" + year} x1={bx} x2={bx + BLOCK_W} y1={by + BLOCK_H + 3} y2={by + BLOCK_H + 3} className={"lip-band-line t" + r.tramo} />
      );
    }
  }
  for (const mes of [...(desde != null && desde > 1 ? [desde] : []), ...(sel ? [sel.mes] : [])]) {
    const { x, y } = cellXY(mes);
    cells.push(
      <rect
        key={"m" + mes + (sel?.mes === mes ? "s" : "")}
        x={x - 1}
        y={y - 1}
        width={CELL + 2}
        height={CELL + 2}
        className={sel?.mes === mes ? "lot-selected" : "lot-mark"}
      />
    );
  }

  function pick(e) {
    const svg = e.currentTarget;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const mes = monthAt(pt.x, pt.y, rows.length);
    if (mes) setSelected(mes === selected ? null : mes);
  }

  const resumen = [
    `${fmtNum(rows.length)} cuotas en ${years} años; cada cuadro es una cuota y cada bloque de 12, un año.`,
    desde == null
      ? "En todas las cuotas pagas más interés que capital."
      : desde === 1
        ? "Desde la primera cuota pagas más capital que interés."
        : `Hasta el mes ${desde - 1} pagas más interés que capital; desde el mes ${desde}, más capital.`,
    lipEnabled ? "Subsidio LIP: meses 1 a 48 con 40% de descuento, 49 a 84 con 30% y el resto sin subsidio." : "",
    abonos ? `${abonos} meses con abono.` : "",
    liberados > 0 ? `Con tus abonos dejas de pagar ${liberados} cuotas.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <figure className="plano">
      <figcaption className="plano-title">
        Tus {fmtNum(rows.length)} cuotas
        <span>Cada cuadro es una cuota mensual; cada bloque de 12, un año. Toca un cuadro para ver ese mes.</span>
      </figcaption>
      <div className="plano-body">
        <ol className="plano-rows" aria-hidden="true">
          {Array.from({ length: filas }, (_, f) => (
            <li key={f} style={{ height: (ROW_H / height) * 100 + "%" }}>
              Años {f * PER_ROW + 1}–{Math.min(years, (f + 1) * PER_ROW)}
            </li>
          ))}
        </ol>
        <svg className="plano-svg" viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={resumen} onClick={pick}>
          {cells}
        </svg>
      </div>
      <div className="plano-pick">
        <label htmlFor={pickId}>Ver el mes</label>
        <input
          id={pickId}
          className="text-input"
          type="number"
          inputMode="numeric"
          min={1}
          max={rows.length}
          placeholder={`1 a ${rows.length}`}
          value={selected ?? ""}
          onChange={(e) => {
            const v = Math.round(Number(e.target.value));
            setSelected(v >= 1 && v <= rows.length ? v : null);
          }}
        />
      </div>
      {sel ? (
        <div className="plano-month" role="status">
          <p>
            <b>Mes {fmtNum(sel.mes)}</b> (año {Math.ceil(sel.mes / 12)}): pagas {money(sel.cuota + cargos)} — interés{" "}
            {money(sel.interes)}, capital {money(sel.capital)}. Saldo después: {money(sel.saldo)}.
          </p>
          <div className="plano-month-actions">
            <button type="button" className="btn btn-ghost btn-sm" disabled={sel.mes <= 1} onClick={() => setSelected(sel.mes - 1)}>
              Mes anterior
            </button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={sel.mes >= rows.length} onClick={() => setSelected(sel.mes + 1)}>
              Mes siguiente
            </button>
            <button type="button" className="link" onClick={() => onShowMonth(sel.mes)}>Ver en la tabla</button>
          </div>
        </div>
      ) : null}
      <ul className="plano-legend">
        <li><span className="lot-key lot-int" aria-hidden="true" />Pagas más interés que capital</li>
        <li><span className="lot-key lot-cap" aria-hidden="true" />Pagas más capital que interés</li>
        {desde != null && desde > 1 ? (
          <li><span className="lot-key lot-key-mark" aria-hidden="true" />Mes en que el capital supera al interés</li>
        ) : null}
        {lipEnabled ? (
          <>
            <li><span className="band-key t0" aria-hidden="true" />Meses 1–48: LIP 40%</li>
            <li><span className="band-key t1" aria-hidden="true" />Meses 49–84: LIP 30%</li>
          </>
        ) : null}
        {abonos ? <li><span className="lot-key lot-key-abono" aria-hidden="true" />Mes con abono</li> : null}
        {liberados > 0 ? <li><span className="lot-key lot-free" aria-hidden="true" />Cuota que ya no pagas</li> : null}
      </ul>
      {desde != null && desde > 1 ? (
        <p className="plano-note">
          Desde el mes {fmtNum(desde)} (año {Math.ceil(desde / 12)}) cada cuota paga más capital que interés.
          {lipEnabled && cambios.length
            ? ` Tu cuota cambia en ${cambios.length > 1 ? "los meses" : "el mes"} ${cambios.map((m) => fmtNum(m)).join(" y ")}, cuando baja el subsidio.`
            : ""}
        </p>
      ) : lipEnabled && cambios.length ? (
        <p className="plano-note">
          Tu cuota cambia en {cambios.length > 1 ? "los meses" : "el mes"} {cambios.map((m) => fmtNum(m)).join(" y ")}, cuando
          baja el subsidio.
        </p>
      ) : null}
    </figure>
  );
});
