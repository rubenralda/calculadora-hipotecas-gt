"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { capacityStatus, compute, DEFAULT_RATES, isDefaultBankRate, PROGRAMS, ratesEdited } from "@/lib/mortgage";
import { capacityOptions, effectiveInput, toSearchParams } from "@/lib/config";
import { fmtMoney, fmtNum } from "@/lib/format";
import { downloadScenarioPdf } from "@/lib/pdf";
import { RateInput, Segmented } from "@/components/ui";
import { LoanFields, CreditSettings, RatesSettings } from "@/components/settings";
import { ResultPanel } from "@/components/summary";
import { DetailTabs } from "./DetailTabs";
import { useCalculator } from "./CalculatorProvider";
import { useMobileBar } from "./useMobileBar";

function shareLink(config) {
  const url = new URL(window.location.href);
  url.search = toSearchParams(config).toString();
  url.hash = "calculadora";
  return url.toString();
}

function scrollToDetail() {
  document.getElementById("detalle")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function Calculator({ intro }) {
  const calc = useCalculator();
  const { config, update, notify } = calc;
  const [tab, setTab] = useState("tabla");
  const [renameId, setRenameId] = useState(null);
  const [focusMonth, setFocusMonth] = useState(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const showBar = useMobileBar("datos-credito", "cuota-total", "cuota-vistazo");

  const { input, primera, result, alt, sinLip } = useMemo(() => {
    const { input, primera } = effectiveInput(config);
    const alt = compute({ ...input, prepayments: [], method: config.method === "nivelada" ? "sobre-saldos" : "nivelada" });
    const sinLip = input.lipEnabled ? compute({ ...input, lipEnabled: false }) : null;
    return { input, primera, result: compute(input), alt, sinLip };
  }, [config]);
  const ejemplo = !primera && isDefaultBankRate(config.rates);
  const editadas = !primera && ratesEdited(config.rates);
  const status = capacityStatus(result.ratio);
  const alternativas = useMemo(
    () => (capacityStatus(result.ratio).tone === "bad" ? capacityOptions(config) : null),
    [config, result.ratio]
  );

  const detailConfig = useDeferredValue(config);
  const detail = useMemo(() => {
    const { input } = effectiveInput(detailConfig);
    return { input, result: compute(input) };
  }, [detailConfig]);

  async function onPdf() {
    setPdfBusy(true);
    try {
      await downloadScenarioPdf(config, config.moneda, "Mi cálculo");
      notify("PDF descargado.", "success");
    } catch {
      notify("No se pudo generar el PDF. Intenta de nuevo.", "error");
    } finally {
      setPdfBusy(false);
    }
  }

  // Guardar no mueve la página; el aviso ofrece ir al escenario para ponerle nombre.
  function onSave() {
    calc.saveScenario("", (scenario) => ({
      label: "Ver y renombrar",
      run: () => {
        setRenameId(scenario.id);
        setTab("escenarios");
        scrollToDetail();
      },
    }));
  }

  function editRate() {
    const field = document.getElementById("campo-interes");
    if (!field) return;
    field.scrollIntoView({ behavior: "smooth", block: "center" });
    field.focus({ preventScroll: true });
    field.select();
  }

  function showMonth(mes) {
    setTab("tabla");
    setFocusMonth({ mes, at: Date.now() });
  }

  async function copy(link, message, action) {
    await navigator.clipboard.writeText(link);
    notify(message, "success", action);
  }

  // El enlace lleva el ingreso para reproducir la relación cuota / ingreso; el aviso lo dice y ofrece quitarlo.
  async function onShare() {
    const link = shareLink(config);
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "Mi cálculo de cuota hipotecaria", url: link });
      } else if (config.ingreso > 0) {
        await copy(link, "Enlace copiado. Incluye tu ingreso mensual.", {
          label: "Copiar sin ingreso",
          run: () => copy(shareLink({ ...config, ingreso: 0 }), "Enlace copiado sin tu ingreso."),
        });
      } else {
        await copy(link, "Enlace copiado. Quien lo abra verá este mismo cálculo.");
      }
    } catch (error) {
      if (error?.name !== "AbortError") notify("No se pudo copiar el enlace.", "error");
    }
  }

  const variable = result.tramos.length > 1 || config.method === "sobre-saldos";
  const glanceLabel = (variable ? "Primera cuota" : "Cuota mensual") + (ejemplo ? " (ejemplo)" : "");
  const verdict = result.ratio != null ? `${fmtNum(result.ratio * 100, 1)}% · ${status.label}` : null;

  return (
    <section id="calculadora" className="calc" aria-labelledby="hero-title">
      <div className="container">
        <div className="calc-card">
          <div className="calc-body">
            <div className="calc-main">
              {intro}
              <div className="calc-top">
                <div className="calc-program">
                  <span className="field-label" id="programa-label">Programa</span>
                  <Segmented label="Programa" value={config.creditType} onChange={calc.setCreditType} options={PROGRAMS} />
                </div>
                <button
                  type="button"
                  className="link calc-currency"
                  onClick={() => calc.setCurrency(config.moneda === "USD" ? "GTQ" : "USD")}
                >
                  {config.moneda === "USD" ? "Ver en quetzales" : "Ver en dólares"}
                </button>
              </div>
              <p className="calc-program-note">
                {primera
                  ? "Crédito del CHN con tasa fija según el precio de la vivienda."
                  : "Para un crédito con cualquier banco: escribe el interés de tu cotización."}
                {editadas ? (
                  <>
                    {" "}
                    <span className="badge">Tasas editadas</span>{" "}
                    <button type="button" className="link" onClick={() => calc.editRates({ ...DEFAULT_RATES })}>
                      Volver a las de ejemplo
                    </button>
                  </>
                ) : null}
              </p>
              {config.moneda === "USD" ? (
                <div className="calc-fx">
                  <RateInput label="Tipo de cambio (Q por US$ 1)" suffix="Q" value={config.tipoCambio} onChange={calc.setExchangeRate} />
                  <p className="calc-fx-note">
                    Los montos se convierten con este tipo de cambio. Los créditos en dólares suelen tener otra tasa:
                    escribe la de tu cotización en «Interés del banco».
                  </p>
                </div>
              ) : null}

              <a id="cuota-vistazo" className="calc-glance" href="#resultado">
                <span className="calc-glance-label">{glanceLabel}</span>
                <span className="calc-glance-value">{fmtMoney(result.cuotaTotal, config.moneda, 2)}</span>
                <span className="calc-glance-cta">Ver detalle</span>
              </a>
              <form id="datos-credito" className="calc-form" onSubmit={(e) => e.preventDefault()} aria-label="Datos del crédito">
                <LoanFields config={config} update={update} result={result} />
                <CreditSettings
                  config={config}
                  update={update}
                  actions={calc}
                  primera={primera}
                  rates={input.rates}
                  ejemplo={ejemplo}
                  result={result}
                  alt={alt}
                />
                <RatesSettings
                  config={config}
                  update={update}
                  editRates={calc.editRates}
                  rates={input.rates}
                  result={result}
                  ejemplo={ejemplo}
                  editadas={editadas}
                />
                <p className="calc-reset-row">
                  <button type="button" className="link" onClick={calc.reset}>Restablecer la calculadora</button>
                </p>
              </form>
            </div>
            <aside id="resultado" className="calc-result" aria-label="Resultado" tabIndex={-1}>
              <ResultPanel
                result={result}
                sinLip={sinLip}
                moneda={config.moneda}
                ingreso={config.ingreso}
                onIncome={(ingreso) => update({ ingreso })}
                ejemplo={ejemplo}
                primera={Boolean(primera)}
                alternativas={alternativas}
                onApply={calc.applyPatch}
                onEditRate={editRate}
                onIusi={(iusiEnabled) => update({ iusiEnabled })}
                onShowMonth={showMonth}
                actions={{ onPdf, onSave, onShare, pdfBusy }}
              />
            </aside>
          </div>
        </div>

        <a className={"mobile-bar" + (showBar ? " is-visible" : "")} href="#resultado" aria-hidden={!showBar} tabIndex={showBar ? 0 : -1}>
          <span className="mobile-bar-text">
            <span className="mobile-bar-label">{glanceLabel}</span>
            <span className="mobile-bar-value">{fmtMoney(result.cuotaTotal, config.moneda, 2)}</span>
          </span>
          {verdict ? <span className={"mobile-bar-verdict tone-" + status.tone}>{verdict}</span> : null}
          <span className="mobile-bar-cta">Ver detalle</span>
        </a>

        <DetailTabs
          tab={tab}
          onTab={setTab}
          config={detailConfig}
          input={detail.input}
          result={detail.result}
          renameId={renameId}
          onRenamed={() => setRenameId(null)}
          focusMonth={focusMonth}
        />
      </div>
    </section>
  );
}
