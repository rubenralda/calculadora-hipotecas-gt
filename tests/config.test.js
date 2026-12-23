import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_CONFIG,
  normalizeConfig,
  toSearchParams,
  fromSearchParams,
  withCreditType,
  leaveProgram,
  capacityOptions,
  withCurrency,
  withLip,
  withRates,
  withExchangeRate,
  computeConfig,
  withShownBankRate,
  shownBankRate,
} from "../lib/config.js";

test("normalizeConfig descarta valores inválidos o maliciosos", () => {
  const c = normalizeConfig({
    valor: "abc",
    plazo: 99,
    enganchePct: -5,
    moneda: "EUR",
    method: "<script>",
    rates: { tasaReferencia: 500 },
    prepayments: [{ tipo: "x", monto: -1 }, { tipo: "mensual", monto: 500, mes: 3, efecto: "cuota" }],
  });
  assert.equal(c.valor, DEFAULT_CONFIG.valor);
  assert.equal(c.plazo, 40);
  assert.equal(c.enganchePct, 0);
  assert.equal(c.moneda, "GTQ");
  assert.equal(c.method, "nivelada");
  assert.equal(c.rates.tasaReferencia, 100);
  assert.equal(c.prepayments.length, 1);
  assert.equal(c.prepayments[0].efecto, "cuota");
});

test("el enlace para compartir reproduce el mismo cálculo", () => {
  const config = withLip({ ...DEFAULT_CONFIG, valor: 666000, enganchePct: 5.2552552553, plazo: 40 }, true);
  const restored = fromSearchParams("?" + toSearchParams(config).toString());
  assert.ok(Math.abs(computeConfig(restored).cuotaTotal - computeConfig(config).cuotaTotal) < 0.01);
  assert.equal(restored.lipEnabled, true);
});

test("sin parámetros no hay configuración compartida", () => {
  assert.equal(fromSearchParams(""), null);
});

test("cambiar de moneda convierte montos y conserva porcentajes", () => {
  const usd = withCurrency(DEFAULT_CONFIG, "USD");
  assert.equal(usd.moneda, "USD");
  assert.ok(usd.valor < DEFAULT_CONFIG.valor);
  assert.equal(usd.enganchePct, DEFAULT_CONFIG.enganchePct);
});

test("Mi Primera Casa aplica la tasa según el valor actual", () => {
  const config = withCreditType({ ...DEFAULT_CONFIG, valor: 300000 }, "primera");
  assert.equal(computeConfig(config).tasaPlena, 5.0);
  assert.equal(computeConfig({ ...config, valor: 600000 }).tasaPlena, 5.5);
});

const withoutIds = (c) => ({ ...c, prepayments: c.prepayments.map(({ id, ...a }) => a) });

test("el enlace para compartir conserva abonos, seguros, IUSI y modo del enganche", () => {
  const config = normalizeConfig({
    ...DEFAULT_CONFIG,
    moneda: "USD",
    tipoCambio: 7.8,
    valor: 84415.584416,
    engancheMode: "monto",
    enganchePct: 12.5,
    ingreso: 2100,
    creditType: "fha",
    method: "sobre-saldos",
    lipEnabled: true,
    rates: { ...DEFAULT_CONFIG.rates, tasaReferencia: 7.5, seguroIncendio: 0.35, iusi: 0.6 },
    iusiEnabled: false,
    iusiBaseMode: "monto",
    iusiBaseValor: 50000,
    prepayments: [
      { tipo: "unico", monto: 5000.5, mes: 12, efecto: "plazo" },
      { tipo: "mensual", monto: 100, mes: 3, efecto: "cuota" },
      { tipo: "anual", monto: 900, mes: 12, efecto: "plazo" },
    ],
  });
  const restored = fromSearchParams("?" + toSearchParams(config).toString());
  assert.deepEqual(withoutIds(restored), withoutIds(config));
});

test("cambiar de programa o activar LIP conserva la tasa que escribió el usuario", () => {
  const propia = withRates(DEFAULT_CONFIG, { ...DEFAULT_CONFIG.rates, tasaReferencia: 7.5 });
  assert.equal(propia.creditType, "fha");
  const lip = withLip(propia, true);
  assert.equal(lip.rates.tasaReferencia, 7.5);
  assert.equal(lip.creditType, "fha");
  const vuelta = withCreditType(withCreditType(lip, "primera"), "fha");
  assert.equal(vuelta.rates.tasaReferencia, 7.5);
  assert.equal(vuelta.lipEnabled, true);
});

test("los tipos antiguos «lip» y «custom» se leen como FHA", () => {
  const lip = normalizeConfig({ ...DEFAULT_CONFIG, creditType: "lip", lipEnabled: false });
  assert.equal(lip.creditType, "fha");
  assert.equal(lip.lipEnabled, true);
  assert.equal(normalizeConfig({ ...DEFAULT_CONFIG, creditType: "custom" }).creditType, "fha");
});

test("salir de Mi Primera Casa parte de las tasas del programa y no cambia la cuota", () => {
  const primera = withCreditType({ ...DEFAULT_CONFIG, valor: 300000 }, "primera");
  const fuera = leaveProgram(primera);
  assert.equal(fuera.creditType, "fha");
  assert.ok(Math.abs(computeConfig(fuera).cuotaTotal - computeConfig(primera).cuotaTotal) < 0.01);
});

test("con relación «Alta» se proponen cambios y el precio que alcanza", () => {
  const config = { ...DEFAULT_CONFIG, ingreso: 9000 };
  const { options, precio } = capacityOptions(config);
  assert.ok(options.some((o) => o.tipo === "plazo" && o.ratio < computeConfig(config).ratio));
  assert.ok(options.some((o) => o.tipo === "enganche" && o.ratio < computeConfig(config).ratio));
  assert.ok(computeConfig({ ...config, valor: precio }).ratio <= 0.3);
  assert.ok(computeConfig({ ...config, valor: precio + 2000 }).ratio > 0.3);
});

test("las alternativas que dicen alcanzar llegan al 30% y son el cambio mínimo", () => {
  const config = { ...DEFAULT_CONFIG, ingreso: 13000 };
  const { options } = capacityOptions(config);
  for (const o of options.filter((o) => o.alcanza)) {
    assert.ok(computeConfig({ ...config, ...o.patch }).ratio <= 0.3, o.tipo);
  }
  const plazo = options.find((o) => o.tipo === "plazo");
  if (plazo?.alcanza && plazo.valor > config.plazo + 1) {
    assert.ok(computeConfig({ ...config, plazo: plazo.valor - 1 }).ratio > 0.3);
  }
  const enganche = options.find((o) => o.tipo === "enganche");
  if (enganche) assert.ok(computeConfig({ ...config, enganchePct: enganche.valor - 1 }).ratio > 0.3);
});

test("ir a dólares y volver a quetzales deja los mismos montos", () => {
  const config = { ...DEFAULT_CONFIG, ingreso: 15000 };
  const back = withCurrency(withCurrency(config, "USD"), "GTQ");
  assert.ok(Math.abs(back.valor - config.valor) < 0.01);
  assert.ok(Math.abs(back.ingreso - config.ingreso) < 0.01);
});

test("el ingreso empieza vacío: no hay veredicto hasta que el usuario lo escribe", () => {
  assert.equal(DEFAULT_CONFIG.ingreso, 0);
  assert.equal(computeConfig(DEFAULT_CONFIG).ratio, null);
});

test("cambiar el tipo de cambio en dólares conserva el valor en quetzales", () => {
  const usd = withCurrency(DEFAULT_CONFIG, "USD");
  const otra = withExchangeRate(usd, 7.75);
  assert.ok(Math.abs(otra.valor * 7.75 - DEFAULT_CONFIG.valor) < 0.01);
  assert.ok(Math.abs(withCurrency(otra, "GTQ").valor - DEFAULT_CONFIG.valor) < 0.01);
});

test("con la tasa total de la cotización, el subsidio LIP se descuenta solo del interés del banco", () => {
  const base = { ...DEFAULT_CONFIG, lipEnabled: true, tasaIncluyeSeguros: true };
  const config = withShownBankRate(base, 7.5);
  assert.ok(Math.abs(config.rates.tasaReferencia - 6.24) < 1e-9);
  assert.ok(Math.abs(shownBankRate(config) - 7.5) < 1e-9);
  const r = computeConfig(config);
  assert.ok(Math.abs(r.tasaPlena - 7.5) < 1e-9);
  assert.ok(Math.abs(r.tasaInicial - (7.5 - 0.4 * 6.24)) < 1e-9);
});

test("la LIP no se propone como alternativa para una vivienda fuera del límite", () => {
  const config = { ...DEFAULT_CONFIG, valor: 2500000, ingreso: 20000 };
  const { options } = capacityOptions(config);
  assert.ok(!options.some((o) => o.tipo === "lip"));
  assert.ok(options.every((o, i) => i === 0 || !(o.alcanza && !options[i - 1].alcanza)));
});
