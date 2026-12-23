"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_CONFIG, fromSearchParams, leaveProgram, withCreditType, withCurrency, withExchangeRate, withLip, withRates, withShownBankRate, withTasaIncluyeSeguros } from "@/lib/config";
import {
  createScenario,
  loadCurrentConfig,
  loadScenarios,
  storeCurrentConfig,
  storeScenarios,
} from "@/lib/storage";

const CalculatorContext = createContext(null);
const AUTOSAVE_MS = 400;
const TOAST_MS = 4500;
const TOAST_UNDO_MS = 8000;

export function useCalculator() {
  const ctx = useContext(CalculatorContext);
  if (!ctx) throw new Error("useCalculator debe usarse dentro de <CalculatorProvider>");
  return ctx;
}

export function CalculatorProvider({ children }) {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [scenarios, setScenarios] = useState([]);
  const [toast, setToast] = useState(null);
  const hydrated = useRef(false);
  const configRef = useRef(config);
  useEffect(() => {
    configRef.current = config;
  }, [config]);
  const toastTimer = useRef(null);

  useEffect(() => {
    const fromUrl = fromSearchParams(window.location.search);
    const restored = fromUrl || loadCurrentConfig();
    // Sincroniza con el almacenamiento del navegador, que no existe durante el prerender.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (restored) setConfig(restored);
    setScenarios(loadScenarios());
    if (fromUrl) window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    const id = setTimeout(() => storeCurrentConfig(config), AUTOSAVE_MS);
    return () => clearTimeout(id);
  }, [config]);

  const dismiss = useCallback(() => {
    clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  // `action` es una función (botón «Deshacer») o { label, run } para otra acción.
  const notify = useCallback((message, tone = "info", action = null) => {
    clearTimeout(toastTimer.current);
    const act = typeof action === "function" ? { label: "Deshacer", run: action } : action;
    // Tras la acción del aviso el foco vuelve a donde estaba o, si ese control ya no existe, al resultado.
    setToast({ message, tone, action: act, id: Date.now(), returnTo: document.activeElement });
    toastTimer.current = setTimeout(() => setToast(null), act ? TOAST_UNDO_MS : TOAST_MS);
  }, []);

  const replaceConfig = useCallback(
    (next, message) => {
      const prev = configRef.current;
      setConfig(next);
      notify(message, "info", () => setConfig(prev));
    },
    [notify]
  );

  const update = useCallback((patch) => setConfig((c) => ({ ...c, ...patch })), []);

  const actions = useMemo(
    () => ({
      update,
      editRates: (rates) => setConfig((c) => withRates(c, rates)),
      setLip: (lipEnabled) => setConfig((c) => withLip(c, lipEnabled)),
      setTasaIncluyeSeguros: (on) => setConfig((c) => withTasaIncluyeSeguros(c, on)),
      setShownBankRate: (value) => setConfig((c) => withShownBankRate(c, value)),
      setCreditType: (type) => setConfig((c) => withCreditType(c, type)),
      setCurrency: (moneda) => setConfig((c) => withCurrency(c, moneda)),
      setExchangeRate: (rate) => setConfig((c) => withExchangeRate(c, rate)),
      loadConfig: (next) => setConfig(next),
      applyPatch: (patch, message) => replaceConfig({ ...configRef.current, ...patch }, message),
      loadScenario: (scenario) => replaceConfig(scenario.config, `Se cargó «${scenario.name}».`),
      reset: () => replaceConfig(DEFAULT_CONFIG, "Se restableció la calculadora."),
      leaveProgram: () =>
        replaceConfig(leaveProgram(configRef.current), "Saliste de Mi Primera Casa: ahora puedes editar las tasas."),
      // Devuelve el escenario creado para poder renombrarlo enseguida.
      saveScenario: (name, action = null) => {
        const scenario = createScenario(name, config);
        setScenarios((list) => {
          const next = [...list, scenario];
          storeScenarios(next);
          return next;
        });
        notify("Escenario guardado en este navegador.", "success", action ? action(scenario) : null);
        return scenario;
      },
      renameScenario: (id, name) => {
        setScenarios((list) => {
          const next = list.map((s) => (s.id === id ? { ...s, name } : s));
          storeScenarios(next);
          return next;
        });
      },
      removeScenario: (id) => {
        const removed = scenarios.find((s) => s.id === id);
        if (!removed) return;
        const index = scenarios.indexOf(removed);
        const next = scenarios.filter((s) => s.id !== id);
        storeScenarios(next);
        setScenarios(next);
        notify(`Se eliminó «${removed.name}».`, "info", () => {
          setScenarios((list) => {
            const restored = [...list.slice(0, index), removed, ...list.slice(index)];
            storeScenarios(restored);
            return restored;
          });
        });
      },
      replaceScenarios: (list) => {
        storeScenarios(list);
        setScenarios(list);
      },
    }),
    [config, scenarios, update, notify, replaceConfig]
  );

  const value = useMemo(
    () => ({ config, scenarios, notify, ...actions }),
    [config, scenarios, notify, actions]
  );

  return (
    <CalculatorContext.Provider value={value}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toast ? (
          <div key={toast.id} className={"toast tone-" + toast.tone}>
            <span>{toast.message}</span>
            {toast.action ? (
              <button
                type="button"
                className="toast-action"
                onClick={() => {
                  const back = toast.returnTo;
                  toast.action.run();
                  dismiss();
                  requestAnimationFrame(() => {
                    const target = back && back !== document.body && document.contains(back) ? back : document.getElementById("resultado");
                    target?.focus({ preventScroll: true });
                  });
                }}
              >
                {toast.action.label}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </CalculatorContext.Provider>
  );
}
