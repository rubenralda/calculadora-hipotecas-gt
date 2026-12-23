"use client";

import { useCallback, useState } from "react";
import { AmortizationTable, PlazoComparator } from "@/components/amortization";
import { MisEscenarios } from "@/components/scenarios";
import { useCalculator } from "./CalculatorProvider";

const TABS = [
  { value: "tabla", label: "Tabla de amortización", short: "Tabla" },
  { value: "plazos", label: "Comparar plazos", short: "Plazos" },
  { value: "escenarios", label: "Mis escenarios", short: "Escenarios" },
];

export function DetailTabs({ tab, onTab, config, input, result, renameId, onRenamed, focusMonth }) {
  const calc = useCalculator();
  const { update } = calc;
  const [plazos, setPlazos] = useState([]);
  const [compareIds, setCompareIds] = useState([]);
  const onAbonos = useCallback((prepayments) => update({ prepayments }), [update]);

  function onKeyDown(e) {
    const i = TABS.findIndex((t) => t.value === tab);
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    const next = TABS[(i + delta + TABS.length) % TABS.length].value;
    onTab(next);
    document.getElementById("tab-" + next)?.focus();
  }

  function remove(id) {
    calc.removeScenario(id);
    setCompareIds((ids) => ids.filter((x) => x !== id));
  }

  function load(scenario) {
    calc.loadScenario(scenario);
    onTab("tabla");
    document.getElementById("calculadora")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="detail" id="detalle">
      <div className="tabs" role="tablist" aria-label="Detalle del crédito" onKeyDown={onKeyDown}>
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            id={"tab-" + t.value}
            aria-selected={tab === t.value}
            aria-controls="detail-panel"
            tabIndex={tab === t.value ? 0 : -1}
            className={"tab" + (tab === t.value ? " is-active" : "")}
            onClick={() => onTab(t.value)}
          >
            <span className="tab-label">{t.label}</span>
            <span className="tab-label-short" aria-hidden="true">{t.short}</span>
            {t.value === "escenarios" && calc.scenarios.length > 0 ? <span className="tab-count">{calc.scenarios.length}</span> : null}
            {t.value === "tabla" && config.prepayments.length > 0 ? <span className="tab-count">{config.prepayments.length}</span> : null}
          </button>
        ))}
      </div>
      <div className="tab-panel" role="tabpanel" id="detail-panel" aria-labelledby={"tab-" + tab}>
        {tab === "tabla" ? (
          <AmortizationTable
            result={result}
            moneda={config.moneda}
            abonos={config.prepayments}
            onAbonos={onAbonos}
            notify={calc.notify}
            focusMonth={focusMonth}
          />
        ) : tab === "plazos" ? (
          <PlazoComparator
            input={input}
            plazos={plazos}
            onChange={setPlazos}
            moneda={config.moneda}
            variable={result.tramos.length > 1 || result.method === "sobre-saldos"}
          />
        ) : (
          <MisEscenarios
            scenarios={calc.scenarios}
            onSave={calc.saveScenario}
            onLoad={load}
            onRemove={remove}
            onRename={calc.renameScenario}
            renameId={renameId}
            onRenamed={onRenamed}
            compareIds={compareIds}
            onToggleCompare={(id) =>
              setCompareIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
            }
            moneda={config.moneda}
          />
        )}
      </div>
    </div>
  );
}
