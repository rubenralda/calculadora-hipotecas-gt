"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_CONFIG, fromSearchParams, withCreditType, withCurrency } from "@/lib/config";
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

  const notify = useCallback((message, tone = "info") => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  const update = useCallback((patch) => setConfig((c) => ({ ...c, ...patch })), []);

  const actions = useMemo(
    () => ({
      update,
      editRates: (rates) => setConfig((c) => ({ ...c, rates, creditType: "custom" })),
      setLip: (lipEnabled) => setConfig((c) => ({ ...c, lipEnabled, creditType: "custom" })),
      setCreditType: (type) => setConfig((c) => withCreditType(c, type)),
      setCurrency: (moneda) => setConfig((c) => withCurrency(c, moneda)),
      loadConfig: (next) => setConfig(next),
      reset: () => setConfig(DEFAULT_CONFIG),
      saveScenario: (name) => {
        setScenarios((list) => {
          const next = [...list, createScenario(name, config, list.length)];
          storeScenarios(next);
          return next;
        });
        notify("Escenario guardado en este navegador.", "success");
      },
      removeScenario: (id) =>
        setScenarios((list) => {
          const next = list.filter((s) => s.id !== id);
          storeScenarios(next);
          return next;
        }),
      replaceScenarios: (list) => {
        storeScenarios(list);
        setScenarios(list);
      },
    }),
    [config, update, notify]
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
            {toast.message}
          </div>
        ) : null}
      </div>
    </CalculatorContext.Provider>
  );
}
