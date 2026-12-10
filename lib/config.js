import { DEFAULT_RATES, SALARIO_MINIMO, CREDIT_PRESETS, METHODS, clamp, compute, presetFor, primeraViviendaRates } from "./mortgage.js";
import { convert } from "./format.js";

export const DEFAULT_CONFIG = Object.freeze({
  moneda: "GTQ",
  valor: 650000,
  enganchePct: 10,
  engancheMode: "pct",
  plazo: 25,
  ingreso: 15000,
  creditType: "fha",
  rates: { ...DEFAULT_RATES },
  lipEnabled: false,
  salarioMinimo: SALARIO_MINIMO,
  method: "nivelada",
  iusiEnabled: true,
  iusiBaseMode: "pct",
  iusiBaseValor: 100,
  prepayments: [],
});

const CREDIT_VALUES = CREDIT_PRESETS.map((p) => p.value);
const METHOD_VALUES = METHODS.map((m) => m.value);
const ABONO_TIPOS = ["unico", "mensual", "anual"];

function num(v, fallback, min, max) {
  const n = Number(v);
  return Number.isFinite(n) ? clamp(n, min, max) : fallback;
}

function oneOf(v, options, fallback) {
  return options.includes(v) ? v : fallback;
}

function normalizePrepayment(a, i) {
  if (!a || typeof a !== "object") return null;
  const monto = num(a.monto, 0, 0, 1e9);
  if (monto <= 0) return null;
  const tipo = oneOf(a.tipo, ABONO_TIPOS, "unico");
  return {
    id: typeof a.id === "string" ? a.id.slice(0, 40) : "a" + i,
    tipo,
    monto,
    mes: Math.round(num(a.mes, 1, 1, tipo === "anual" ? 12 : 600)),
    efecto: a.efecto === "cuota" ? "cuota" : "plazo",
  };
}

// Valida datos que vienen de fuera (almacenamiento, nube, URL) antes de usarlos.
export function normalizeConfig(raw) {
  const c = raw && typeof raw === "object" ? raw : {};
  const d = DEFAULT_CONFIG;
  const rates = Object.fromEntries(
    Object.entries(DEFAULT_RATES).map(([k, v]) => [k, num(c.rates?.[k], v, 0, 100)])
  );
  return {
    moneda: oneOf(c.moneda, ["GTQ", "USD"], d.moneda),
    valor: num(c.valor, d.valor, 1000, 1e8),
    enganchePct: num(c.enganchePct, d.enganchePct, 0, 90),
    engancheMode: oneOf(c.engancheMode, ["pct", "monto"], d.engancheMode),
    plazo: Math.round(num(c.plazo, d.plazo, 1, 40)),
    ingreso: num(c.ingreso, d.ingreso, 0, 1e7),
    creditType: oneOf(c.creditType, CREDIT_VALUES, "custom"),
    rates,
    lipEnabled: Boolean(c.lipEnabled),
    salarioMinimo: num(c.salarioMinimo, SALARIO_MINIMO, 1000, 20000),
    method: oneOf(c.method, METHOD_VALUES, d.method),
    iusiEnabled: c.iusiEnabled !== false,
    iusiBaseMode: oneOf(c.iusiBaseMode, ["pct", "monto"], d.iusiBaseMode),
    iusiBaseValor: num(c.iusiBaseValor, d.iusiBaseValor, 0, 1e8),
    prepayments: Array.isArray(c.prepayments)
      ? c.prepayments.slice(0, 600).map(normalizePrepayment).filter(Boolean)
      : [],
  };
}

export function effectiveInput(config) {
  const primera = config.creditType === "primera"
    ? primeraViviendaRates(config.valor, config.salarioMinimo, config.rates)
    : null;
  return {
    input: {
      ...config,
      rates: primera ? primera.rates : config.rates,
      lipEnabled: primera ? false : config.lipEnabled,
    },
    primera,
  };
}

export function computeConfig(config) {
  return compute(effectiveInput(config).input);
}

export function withCreditType(config, type) {
  if (type === "primera") {
    return { ...config, creditType: type, lipEnabled: false, rates: primeraViviendaRates(config.valor, config.salarioMinimo, config.rates).rates };
  }
  const preset = presetFor(type);
  return preset ? { ...config, creditType: type, ...preset } : { ...config, creditType: type };
}

export function withCurrency(config, moneda) {
  if (moneda === config.moneda) return config;
  const c = (v) => Math.round(convert(v, config.moneda, moneda));
  return {
    ...config,
    moneda,
    valor: c(config.valor),
    ingreso: c(config.ingreso),
    iusiBaseValor: config.iusiBaseMode === "monto" ? c(config.iusiBaseValor) : config.iusiBaseValor,
    prepayments: config.prepayments.map((a) => ({ ...a, monto: c(a.monto) })),
  };
}

// Parámetros legibles para compartir un cálculo por enlace.
const SHARE_KEYS = {
  precio: "valor",
  enganche: "enganchePct",
  plazo: "plazo",
  ingreso: "ingreso",
  credito: "creditType",
  metodo: "method",
  moneda: "moneda",
  tasa: "tasaReferencia",
};

export function toSearchParams(config) {
  const p = new URLSearchParams();
  for (const [param, key] of Object.entries(SHARE_KEYS)) {
    const value = key === "tasaReferencia" ? config.rates.tasaReferencia : config[key];
    p.set(param, typeof value === "number" ? String(Math.round(value * 1e6) / 1e6) : value);
  }
  if (config.lipEnabled) p.set("lip", "1");
  return p;
}

export function fromSearchParams(search) {
  const p = new URLSearchParams(search);
  if (!p.has("precio")) return null;
  const raw = { ...DEFAULT_CONFIG, rates: { ...DEFAULT_CONFIG.rates }, lipEnabled: p.get("lip") === "1" };
  for (const [param, key] of Object.entries(SHARE_KEYS)) {
    if (!p.has(param)) continue;
    if (key === "tasaReferencia") raw.rates.tasaReferencia = p.get(param);
    else raw[key] = p.get(param);
  }
  const config = normalizeConfig(raw);
  return config.creditType === "primera" ? withCreditType(config, "primera") : config;
}
