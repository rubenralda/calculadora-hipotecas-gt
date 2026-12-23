"use client";

import { useState } from "react";
import { computeConfig } from "@/lib/config";
import { fmtMoney, fmtNum, fmtPct } from "@/lib/format";
import { SCENARIO_NAME_MAX } from "@/lib/storage";
import { downloadScenarioPdf } from "@/lib/pdf";
import { cloudEnabled } from "@/lib/cloud";
import { ScenarioCompare } from "./ScenarioCompare";
import { CloseIcon } from "@/components/ui";

const MAX_COMPARE = 3;

// Nombre recién guardado: se puede cambiar en el mismo renglón.
function RenameField({ scenario, onRename, onDone }) {
  const [value, setValue] = useState(scenario.name);
  function done() {
    const name = value.trim();
    if (name && name !== scenario.name) onRename(scenario.id, name);
    onDone();
  }
  return (
    <form
      className="scn-rename"
      onSubmit={(e) => {
        e.preventDefault();
        done();
      }}
    >
      <input
        className="text-input"
        autoFocus
        onFocus={(e) => e.currentTarget.select()}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={done}
        onKeyDown={(e) => {
          if (e.key === "Escape") onDone();
        }}
        aria-label="Nombre del escenario"
        maxLength={SCENARIO_NAME_MAX}
      />
      <span className="scn-rename-hint">Ponle un nombre o pulsa Enter para dejarlo así.</span>
    </form>
  );
}

function meta(r, m) {
  const tasa = r.lipEnabled ? `${fmtPct(r.tasaInicial)} → ${fmtPct(r.tasaPlena)}` : fmtPct(r.tasaPlena);
  return `${fmtMoney(r.cuotaTotal, m, 2)}/mes · ${tasa} · enganche ${fmtNum(r.enganchePct, 1)}%`;
}

export function MisEscenarios({ scenarios, onSave, onLoad, onRemove, onRename, renameId, onRenamed, compareIds, onToggleCompare, moneda }) {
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
      setError(`No se pudo generar el PDF de «${s.name}». Intenta de nuevo.`);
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
          placeholder="Nombre, p. ej. «Banco X · 25 años»"
          aria-label="Nombre del escenario (opcional)"
          maxLength={SCENARIO_NAME_MAX}
        />
        <button type="submit" className="btn btn-primary btn-sm">Guardar escenario</button>
      </form>

      {error ? <p className="note is-warn" role="alert">{error}</p> : null}

      {scenarios.length === 0 ? (
        <p className="empty">
          Guarda el cálculo actual como escenario para volver a él o compararlo con otros. Se guarda en este navegador
          {cloudEnabled ? "; inicia sesión con Google para llevar tus escenarios a tu cuenta" : ""}.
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
                  {s.id === renameId ? (
                    <RenameField scenario={s} onRename={onRename} onDone={onRenamed} />
                  ) : (
                    <span className="scn-name">{s.name}</span>
                  )}
                  <span className="scn-meta">{meta(r, m)}</span>
                </div>
                <div className="scn-actions">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => onLoad(s)}>Cargar</button>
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
                  <button type="button" className="chip-x" onClick={() => onRemove(s.id)} aria-label={`Eliminar ${s.name}`}><CloseIcon /></button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {compareItems.length > 0 ? (
        <ScenarioCompare items={compareItems} moneda={moneda} onRemove={onToggleCompare} />
      ) : scenarios.length > 1 ? (
        <p className="foot">Marca hasta {MAX_COMPARE} escenarios con «Comparar» para verlos lado a lado.</p>
      ) : null}
    </div>
  );
}
