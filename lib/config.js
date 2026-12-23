import { DEFAULT_RATES, SALARIO_MINIMO, PROGRAMS, METHODS, RATIO_RECOMENDADO, clamp, compute, creditLabel, lipElegible, primeraViviendaRates } from "./mortgage.js";
import { convert, fmtMoney, FX, FX_MAX, FX_MIN } from "./format.js";

export const DEFAULT_CONFIG = Object.freeze({
  moneda: "GTQ",
  tipoCambio: FX,
  valor: 650000,
  enganchePct: 10,
  engancheMode: "pct",
  plazo: 25,
  ingreso: 0,
  creditType: "fha",
  rates: { ...DEFAULT_RATES },
  lipEnabled: false,
  tasaIncluyeSeguros: false,
  salarioMinimo: SALARIO_MINIMO,
  method: "nivelada",
  iusiEnabled: true,
  iusiBaseMode: "pct",
  iusiBaseValor: 100,
  prepayments: [],
});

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
    tipoCambio: num(c.tipoCambio, FX, FX_MIN, FX_MAX),
    valor: num(c.valor, d.valor, 1000, 1e8),
    enganchePct: num(c.enganchePct, d.enganchePct, 0, 90),
    engancheMode: oneOf(c.engancheMode, ["pct", "monto"], d.engancheMode),
    plazo: Math.round(num(c.plazo, d.plazo, 1, 40)),
    ingreso: num(c.ingreso, d.ingreso, 0, 1e7),
    // Versiones anteriores tenían «lip» y «custom» como tipos; hoy son FHA con o sin LIP.
    creditType: c.creditType === "primera" ? "primera" : "fha",
    rates,
    lipEnabled: Boolean(c.lipEnabled) || c.creditType === "lip",
    tasaIncluyeSeguros: Boolean(c.tasaIncluyeSeguros),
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

function ratioOf(config) {
  return computeConfig(config).ratio;
}

// Cuando la cuota supera lo que suelen aceptar los bancos: el cambio mínimo de plazo, enganche o precio que la
// vuelve aceptable, y si el subsidio LIP basta. Cada opción trae el `patch` que la aplica.
export function capacityOptions(config, limite = RATIO_RECOMENDADO) {
  if (!(config.ingreso > 0)) return null;
  const fits = (patch) => ratioOf({ ...config, ...patch }) <= limite;
  const options = [];

  if (config.plazo < 40) {
    let plazo = null;
    for (let p = config.plazo + 1; p <= 40; p++) {
      if (fits({ plazo: p })) {
        plazo = p;
        break;
      }
    }
    const valor = plazo ?? 40;
    options.push({ tipo: "plazo", valor, patch: { plazo: valor }, ratio: ratioOf({ ...config, plazo: valor }), alcanza: plazo != null });
  }

  if (config.enganchePct < 90) {
    let enganche = null;
    if (fits({ enganchePct: 90 })) {
      let lo = config.enganchePct;
      let hi = 90;
      while (hi - lo > 0.5) {
        const mid = (lo + hi) / 2;
        if (fits({ enganchePct: mid })) hi = mid;
        else lo = mid;
      }
      enganche = Math.ceil(hi);
    }
    if (enganche != null) {
      options.push({ tipo: "enganche", valor: enganche, patch: { enganchePct: enganche }, ratio: ratioOf({ ...config, enganchePct: enganche }), alcanza: true });
    }
  }

  if (
    config.creditType !== "primera" &&
    !config.lipEnabled &&
    lipElegible(config.valor, config.salarioMinimo) &&
    fits({ lipEnabled: true })
  ) {
    options.push({ tipo: "lip", patch: { lipEnabled: true }, ratio: ratioOf({ ...config, lipEnabled: true }), alcanza: true });
  }

  let lo = 0;
  let hi = config.valor;
  for (let i = 0; i < 24 && hi - lo > 100; i++) {
    const mid = (lo + hi) / 2;
    if (ratioOf({ ...config, valor: mid }) <= limite) lo = mid;
    else hi = mid;
  }
  const precio = Math.floor(lo / 1000) * 1000;
  if (precio >= 1000) {
    options.push({ tipo: "precio", valor: precio, patch: { valor: precio }, ratio: ratioOf({ ...config, valor: precio }), alcanza: true });
  }
  // Primero las salidas que sí llegan al límite; la que no alcanza va al final.
  options.sort((a, b) => Number(b.alcanza) - Number(a.alcanza));
  return { options, precio: precio >= 1000 ? precio : null };
}

// Con «la tasa de mi cotización ya incluye los seguros», el usuario escribe la tasa total y el interés del banco
// es esa tasa menos la prima FHA y el desgravamen: así el subsidio LIP se descuenta solo del interés del banco.
export function seguros(rates) {
  return rates.primaFHA + rates.seguroDesgravamen;
}

export function shownBankRate(config) {
  return config.tasaIncluyeSeguros ? config.rates.tasaReferencia + seguros(config.rates) : config.rates.tasaReferencia;
}

export function withShownBankRate(config, value) {
  const tasaReferencia = config.tasaIncluyeSeguros ? Math.max(0, value - seguros(config.rates)) : value;
  return { ...config, rates: { ...config.rates, tasaReferencia: Math.round(tasaReferencia * 1e6) / 1e6 } };
}

// Cambiar de programa nunca borra las tasas que escribió el usuario.
export function withCreditType(config, type) {
  return { ...config, creditType: PROGRAMS.some((p) => p.value === type) ? type : "fha" };
}

export function withRates(config, rates) {
  return { ...config, rates };
}

export function withTasaIncluyeSeguros(config, tasaIncluyeSeguros) {
  return { ...config, tasaIncluyeSeguros };
}

export function withLip(config, lipEnabled) {
  return { ...config, lipEnabled };
}

// Salir de Mi Primera Casa para editar sus tasas: se parte de las tasas del programa,
// así la cuota no cambia hasta que el usuario edite algo.
export function leaveProgram(config) {
  const { input } = effectiveInput(config);
  return { ...config, creditType: "fha", lipEnabled: false, rates: { ...input.rates } };
}

export function withCurrency(config, moneda) {
  if (moneda === config.moneda) return config;
  const c = (v) => convert(v, config.moneda, moneda, config.tipoCambio);
  return {
    ...config,
    moneda,
    valor: c(config.valor),
    ingreso: c(config.ingreso),
    iusiBaseValor: config.iusiBaseMode === "monto" ? c(config.iusiBaseValor) : config.iusiBaseValor,
    prepayments: config.prepayments.map((a) => ({ ...a, monto: c(a.monto) })),
  };
}

// En dólares, cambiar el tipo de cambio conserva el valor en quetzales de cada monto.
export function withExchangeRate(config, rate) {
  const tipoCambio = clamp(rate, FX_MIN, FX_MAX);
  if (config.moneda !== "USD") return { ...config, tipoCambio };
  const k = (v) => Math.round(((v * config.tipoCambio) / tipoCambio) * 1e6) / 1e6;
  return {
    ...config,
    tipoCambio,
    valor: k(config.valor),
    ingreso: k(config.ingreso),
    iusiBaseValor: config.iusiBaseMode === "monto" ? k(config.iusiBaseValor) : config.iusiBaseValor,
    prepayments: config.prepayments.map((a) => ({ ...a, monto: k(a.monto) })),
  };
}

export function scenarioName(config) {
  return `${creditLabel(config)} · ${config.plazo} años · ${fmtMoney(config.valor, config.moneda)}`;
}

// Enlace para compartir: parámetros legibles con todo lo que cambia el cálculo.
// Solo se escriben los valores distintos de DEFAULT_CONFIG para que el enlace sea corto.
const SHARE_FIELDS = {
  precio: "valor",
  enganche: "enganchePct",
  modoEnganche: "engancheMode",
  plazo: "plazo",
  ingreso: "ingreso",
  credito: "creditType",
  metodo: "method",
  moneda: "moneda",
  cambio: "tipoCambio",
  salario: "salarioMinimo",
  iusiBase: "iusiBaseMode",
  iusiValor: "iusiBaseValor",
};
const SHARE_RATES = {
  tasa: "tasaReferencia",
  prima: "primaFHA",
  desgravamen: "seguroDesgravamen",
  incendio: "seguroIncendio",
  iva: "iva",
  iusi: "iusi",
};
const ABONO_CODES = { unico: "u", mensual: "m", anual: "a" };
const ABONO_TIPO = { u: "unico", m: "mensual", a: "anual" };

function shareValue(v) {
  return typeof v === "number" ? String(Math.round(v * 1e6) / 1e6) : String(v);
}

export function toSearchParams(config) {
  const d = DEFAULT_CONFIG;
  const p = new URLSearchParams();
  for (const [param, key] of Object.entries(SHARE_FIELDS)) {
    if (key === "valor" || config[key] !== d[key]) p.set(param, shareValue(config[key]));
  }
  for (const [param, key] of Object.entries(SHARE_RATES)) {
    if (config.rates[key] !== d.rates[key]) p.set(param, shareValue(config.rates[key]));
  }
  if (config.lipEnabled) p.set("lip", "1");
  if (config.tasaIncluyeSeguros) p.set("seguros", "1");
  if (!config.iusiEnabled) p.set("iusiCuota", "0");
  if (config.prepayments.length) {
    p.set(
      "abonos",
      config.prepayments
        .map((a) => [ABONO_CODES[a.tipo], shareValue(a.monto), a.mes, a.efecto === "cuota" ? "c" : "p"].join("-"))
        .join("_")
    );
  }
  return p;
}

export function fromSearchParams(search) {
  const p = new URLSearchParams(search);
  if (!p.has("precio")) return null;
  const raw = { ...DEFAULT_CONFIG, rates: { ...DEFAULT_CONFIG.rates } };
  for (const [param, key] of Object.entries(SHARE_FIELDS)) {
    if (p.has(param)) raw[key] = p.get(param);
  }
  for (const [param, key] of Object.entries(SHARE_RATES)) {
    if (p.has(param)) raw.rates[key] = p.get(param);
  }
  raw.lipEnabled = p.get("lip") === "1";
  raw.tasaIncluyeSeguros = p.get("seguros") === "1";
  raw.iusiEnabled = p.get("iusiCuota") !== "0";
  raw.prepayments = (p.get("abonos") || "")
    .split("_")
    .filter(Boolean)
    .map((code) => {
      const [t, monto, mes, efecto] = code.split("-");
      return { tipo: ABONO_TIPO[t], monto, mes, efecto: efecto === "c" ? "cuota" : "plazo" };
    });
  return normalizeConfig(raw);
}
