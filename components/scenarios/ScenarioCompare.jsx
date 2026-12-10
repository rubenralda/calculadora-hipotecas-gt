"use client";

import { computeConfig } from "@/lib/config";
import { fmtMoney, fmtPct } from "@/lib/format";
import { Sheet } from "@/components/ui";

const ROWS = [
  { label: "Precio", fmt: (r, m) => fmtMoney(r.valor, m) },
  { label: "Enganche", fmt: (r, m) => fmtMoney(r.enganche, m) },
  { label: "Plazo", fmt: (r) => r.plazo + " años" },
  { label: "Tasa", fmt: (r) => fmtPct(r.tasaInicial) + (r.lipEnabled ? " LIP" : "") },
  { label: "Método", fmt: (r) => (r.method === "sobre-saldos" ? "Sobre saldos" : "Nivelada") },
  { label: "Cuota mensual", fmt: (r, m) => fmtMoney(r.cuotaTotal, m, 2), strong: true },
  { label: "Intereses", fmt: (r, m) => fmtMoney(r.totalInteres, m), key: "totalInteres" },
  { label: "Total a pagar", fmt: (r, m) => fmtMoney(r.totalConEnganche, m) },
];

export function ScenarioCompare({ items, moneda, onRemove }) {
  if (!items.length) return null;
  const list = items.map((s) => ({ ...s, result: computeConfig(s.config), moneda: s.config.moneda || moneda }));
  const menor = Math.min(...list.map((s) => s.result.totalInteres));

  return (
    <Sheet label="Comparación de escenarios">
      <table className="table compare">
        <thead>
          <tr>
            <th scope="col" />
            {list.map((s) => (
              <th key={s.id} scope="col" className="num">
                {s.name}
                <button type="button" className="chip-x" onClick={() => onRemove(s.id)} aria-label={`Quitar ${s.name} de la comparación`}>×</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.label} className={row.strong ? "is-strong" : ""}>
              <th scope="row">{row.label}</th>
              {list.map((s) => (
                <td
                  key={s.id}
                  className={"num" + (row.key && list.length > 1 && s.result[row.key] === menor ? " is-best" : "")}
                >
                  {row.fmt(s.result, s.moneda)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Sheet>
  );
}
