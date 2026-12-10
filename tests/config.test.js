import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_CONFIG,
  normalizeConfig,
  toSearchParams,
  fromSearchParams,
  withCreditType,
  withCurrency,
  computeConfig,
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
  const config = withCreditType({ ...DEFAULT_CONFIG, valor: 666000, enganchePct: 5.2552552553, plazo: 40 }, "lip");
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

test("Mi Primera Vivienda aplica la tasa según el valor actual", () => {
  const config = withCreditType({ ...DEFAULT_CONFIG, valor: 300000 }, "primera");
  assert.equal(computeConfig(config).tasaPlena, 5.0);
  assert.equal(computeConfig({ ...config, valor: 600000 }).tasaPlena, 5.5);
});
