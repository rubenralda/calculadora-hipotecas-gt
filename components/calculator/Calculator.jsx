"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { compute, CREDIT_PRESETS } from "@/lib/mortgage";
import { effectiveInput, toSearchParams } from "@/lib/config";
import { fmtMoney } from "@/lib/format";
import { downloadScenarioPdf } from "@/lib/pdf";
import { Segmented } from "@/components/ui";
import { LoanFields, CreditSettings, RatesSettings } from "@/components/settings";
import { ResultPanel } from "@/components/summary";
import { DetailTabs } from "./DetailTabs";
import { useCalculator } from "./CalculatorProvider";
import { useMobileBar } from "./useMobileBar";

const CREDIT_TABS = CREDIT_PRESETS.map((p) =>
  p.value === "lip" ? { ...p, label: "FHA + LIP" } : p.value === "primera" ? { ...p, label: "Mi primera vivienda" } : p
);
const CREDIT_NAMES = { fha: "FHA", lip: "FHA + LIP", primera: "Primera vivienda", custom: "Personalizado" };

export function Calculator() {
  const calc = useCalculator();
  const { config, update, notify } = calc;
  const [tab, setTab] = useState("tabla");
  const showBar = useMobileBar("datos-credito", "resultado");

  const { input, primera, result, alt } = useMemo(() => {
    const { input, primera } = effectiveInput(config);
    const alt = compute({ ...input, prepayments: [], method: config.method === "nivelada" ? "sobre-saldos" : "nivelada" });
    return { input, primera, result: compute(input), alt };
  }, [config]);

  const detailConfig = useDeferredValue(config);
  const detail = useMemo(() => {
    const { input } = effectiveInput(detailConfig);
    return { input, result: compute(input) };
  }, [detailConfig]);

  async function onPdf() {
    try {
      await downloadScenarioPdf(config, config.moneda, "Mi cálculo");
    } catch {
      notify("No se pudo generar el PDF. Intenta de nuevo.", "error");
    }
  }

  function onSave() {
    calc.saveScenario(`${CREDIT_NAMES[config.creditType]} · ${config.plazo} años · ${fmtMoney(config.valor, config.moneda)}`);
    setTab("escenarios");
  }

  async function onShare() {
    const url = new URL(window.location.href);
    url.search = toSearchParams(config).toString();
    url.hash = "calculadora";
    const link = url.toString();
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "Mi cálculo de cuota hipotecaria", url: link });
      } else {
        await navigator.clipboard.writeText(link);
        notify("Enlace copiado. Quien lo abra verá este mismo cálculo.", "success");
      }
    } catch (error) {
      if (error?.name !== "AbortError") notify("No se pudo copiar el enlace.", "error");
    }
  }

  return (
    <section id="calculadora" className="calc" aria-labelledby="calc-title">
      <div className="container">
        <div className="calc-card">
          <div className="calc-top">
            <h2 id="calc-title" className="calc-title">Calcula tu cuota</h2>
            <Segmented
              label="Moneda"
              size="sm"
              value={config.moneda}
              onChange={calc.setCurrency}
              options={[{ value: "GTQ", label: "Quetzales" }, { value: "USD", label: "Dólares" }]}
            />
          </div>
          <div className="credit-tabs" role="radiogroup" aria-label="Tipo de crédito">
            {CREDIT_TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={config.creditType === t.value}
                className={"credit-tab" + (config.creditType === t.value ? " is-active" : "")}
                onClick={() => calc.setCreditType(t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="calc-body">
            <form id="datos-credito" className="calc-form" onSubmit={(e) => e.preventDefault()} aria-label="Datos del crédito">
              <LoanFields config={config} update={update} result={result} />
              <CreditSettings config={config} update={update} setLip={calc.setLip} primera={primera} result={result} alt={alt} />
              <RatesSettings config={config} update={update} editRates={calc.editRates} rates={input.rates} result={result} />
            </form>
            <aside id="resultado" className="calc-result" aria-label="Resultado">
              <ResultPanel result={result} moneda={config.moneda} ingreso={config.ingreso} actions={{ onPdf, onSave, onShare }} />
            </aside>
          </div>
        </div>

        <a className={"mobile-bar" + (showBar ? " is-visible" : "")} href="#resultado" aria-hidden={!showBar} tabIndex={showBar ? 0 : -1}>
          <span className="mobile-bar-label">Cuota mensual{result.tramos.length > 1 || config.method === "sobre-saldos" ? " inicial" : ""}</span>
          <span className="mobile-bar-value">{fmtMoney(result.cuotaTotal, config.moneda, 2)}</span>
          <span className="mobile-bar-cta">Ver detalle</span>
        </a>

        <DetailTabs tab={tab} onTab={setTab} config={detailConfig} input={detail.input} result={detail.result} />
      </div>
    </section>
  );
}
