"use client";

import { useState } from "react";
import { computeConfig } from "@/lib/config";
import { fmtMoney } from "@/lib/format";
import { downloadScenarioPdf } from "@/lib/pdf";
import { cloudEnabled } from "@/lib/cloud";
import { ScenarioCompare } from "./ScenarioCompare";

const CREDIT_LABELS = { fha: "FHA", lip: "LIP", primera: "1ª vivienda", custom: "Personalizado" };
const MAX_COMPARE = 3;

export function MisEscenarios({ scenarios, onSave, onLoad, onRemove, compareIds, onToggleCompare, moneda }) {
  const [name, setName] = useState("");
  const [error, setError] = useState(null);

  function save(e) {
    e.preventDefault();
    onSave(name.trim());
    setName("");
  }

  async function pdf(s) {
    setError(null);
    try {
      await downloadScenarioPdf(s.config, s.config.moneda || moneda, s.name);
    } catch {
      setError(`No se pudo generar el PDF de “${s.name}”. Intenta de nuevo.`);
    }
  }

  const compareItems = compareIds.map((id) => scenarios.find((s) => s.id === id)).filter(Boolean);

  return (
    <div className="scenarios">
      <form className="ws-toolbar" onSubmit={save}>
        <input
          className="text-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre, p. ej. “Banco X · 25 años”"
          aria-label="Nombre del escenario"
        />
        <button type="submit" className="btn btn-primary btn-sm">Guardar configuración actual</button>
      </form>

      {error ? <p className="note is-warn" role="alert">{error}</p> : null}

      {scenarios.length === 0 ? (
        <p className="empty">
          Guarda la configuración actual para volver a ella o compararla con otras. Se guarda en este navegador
          {cloudEnabled ? "; inicia sesión con Google para llevarla a tu cuenta" : ""}.
        </p>
      ) : (
        <ul className="scn-list">
          {scenarios.map((s) => {
            const r = computeConfig(s.config);
            const m = s.config.moneda || moneda;
            const inCompare = compareIds.includes(s.id);
            return (
              <li key={s.id} className="scn">
                <div className="scn-info">
                  <span className="scn-name">{s.name}</span>
                  <span className="scn-meta">
                    {CREDIT_LABELS[s.config.creditType] || "Personalizado"} · {s.config.plazo} años · {fmtMoney(r.cuotaTotal, m, 2)}/mes
                  </span>
                </div>
                <div className="scn-actions">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => onLoad(s.config)}>Cargar</button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => pdf(s)}>PDF</button>
                  <button
                    type="button"
                    className={"btn btn-ghost btn-sm" + (inCompare ? " is-active" : "")}
                    aria-pressed={inCompare}
                    disabled={!inCompare && compareIds.length >= MAX_COMPARE}
                    onClick={() => onToggleCompare(s.id)}
                  >
                    Comparar
                  </button>
                  <button type="button" className="chip-x" onClick={() => onRemove(s.id)} aria-label={`Eliminar ${s.name}`}>×</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {compareItems.length > 0 ? (
        <ScenarioCompare items={compareItems} moneda={moneda} onRemove={onToggleCompare} />
      ) : scenarios.length > 1 ? (
        <p className="foot">Marca hasta {MAX_COMPARE} escenarios con “Comparar” para verlos lado a lado.</p>
      ) : null}
    </div>
  );
}
