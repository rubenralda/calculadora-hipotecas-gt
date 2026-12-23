import { normalizeConfig, scenarioName } from "./config.js";

const PREFIX = "hipoteca-gt:";
const KEYS = { scenarios: PREFIX + "scenarios", current: PREFIX + "current", theme: PREFIX + "theme" };

export const THEME_KEY = KEYS.theme;

function read(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Almacenamiento lleno o bloqueado (modo privado): la app sigue funcionando sin persistir.
  }
}

export function normalizeScenarios(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((s) => s && typeof s === "object" && s.config)
    .slice(0, 50)
    .map((s, i) => ({
      id: typeof s.id === "string" ? s.id : "sc_" + i,
      name: String(s.name || "Escenario " + (i + 1)).slice(0, 80),
      createdAt: typeof s.createdAt === "string" ? s.createdAt : new Date(0).toISOString(),
      config: normalizeConfig(s.config),
    }));
}

export function loadScenarios() {
  return normalizeScenarios(read(KEYS.scenarios));
}

export function storeScenarios(list) {
  write(KEYS.scenarios, list);
}

export const SCENARIO_NAME_MAX = 80;

export function createScenario(name, config) {
  return {
    id: "sc_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    name: (name || "").trim().slice(0, SCENARIO_NAME_MAX) || scenarioName(config),
    createdAt: new Date().toISOString(),
    config,
  };
}

export function loadCurrentConfig() {
  const raw = read(KEYS.current);
  return raw ? normalizeConfig(raw) : null;
}

export function storeCurrentConfig(config) {
  write(KEYS.current, config);
}
