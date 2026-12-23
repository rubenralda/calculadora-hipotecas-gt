import { test } from "node:test";
import assert from "node:assert/strict";
import {
  compute,
  schedule,
  monthlyPayment,
  monthsToPayOff,
  tasaSubsidiada,
  primeraViviendaTier,
  capacityStatus,
  DEFAULT_RATES,
} from "../lib/mortgage.js";

const near = (actual, expected, tol = 0.005) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${actual} ≠ ${expected} (±${tol})`);

// Caso de referencia (hoja de cálculo del autor): Q666,000 con Q35,000 de enganche.
const base = {
  valor: 666000,
  enganchePct: (35000 / 666000) * 100,
  plazo: 40,
  rates: DEFAULT_RATES,
  iusiEnabled: false,
};

test("monthlyPayment equivale a PAGO() de Excel", () => {
  near(monthlyPayment(631000, 4.86, 480), 2984.39);
  near(monthlyPayment(631000, 7.26, 480), 4040.95);
  near(monthlyPayment(1200, 0, 12), 100);
});

test("monthsToPayOff es la inversa de monthlyPayment", () => {
  const c = monthlyPayment(500000, 7.26, 300);
  near(monthsToPayOff(500000, 7.26, c), 300, 1e-6);
});

test("tasa subsidiada LIP por tramo", () => {
  near(tasaSubsidiada(DEFAULT_RATES, 0.4), 4.86, 1e-9);
  near(tasaSubsidiada(DEFAULT_RATES, 0.3), 5.46, 1e-9);
  near(tasaSubsidiada(DEFAULT_RATES, 0), 7.26, 1e-9);
});

test("LIP: cuota de los meses 1–48 coincide con la hoja de cálculo (Q3,205.24)", () => {
  const r = compute({ ...base, lipEnabled: true });
  near(r.principal, 631000);
  near(r.seguroIncendioMensual, 220.85);
  near(r.cuotaTotal, 3205.24);
  assert.deepEqual(r.tramos.map((t) => [t.desde, t.hasta]), [[1, 48], [49, 84], [85, 480]]);
  near(r.tramos[1].cuota + r.cargosMensuales, 3441.95);
  near(r.tramos[2].cuota + r.cargosMensuales, 4155.28);
  near(r.cuotaMaxima, 4155.28);
});

test("FHA sin subsidio con IUSI coincide con la hoja de cálculo por plazo", () => {
  const esperado = { 30: 4975.65, 25: 5231.81, 20: 5657.93, 15: 6430.55 };
  for (const [plazo, cuota] of Object.entries(esperado)) {
    near(compute({ ...base, plazo: Number(plazo), iusiEnabled: true }).cuotaTotal, cuota);
  }
});

test("IUSI = precio sin IVA × 0.9% ÷ 12", () => {
  const r = compute({ ...base, iusiEnabled: true });
  near(r.precioSinIVA, 594642.86);
  near(r.iusiMensual, 445.98);
});

test("la suma del capital amortizado es el monto financiado y el saldo termina en cero", () => {
  for (const method of ["nivelada", "sobre-saldos"]) {
    for (const lipEnabled of [false, true]) {
      const s = schedule(631000, 25, DEFAULT_RATES, { method, lipEnabled });
      near(s.rows.reduce((a, r) => a + r.capital, 0), 631000, 0.01);
      near(s.rows.at(-1).saldo, 0, 0.01);
      assert.equal(s.n, 300);
    }
  }
});

test("sobre saldos: capital fijo e interés total = P·i·(n+1)/2", () => {
  const P = 631000;
  const n = 480;
  const i = 7.26 / 1200;
  const s = schedule(P, 40, DEFAULT_RATES, { method: "sobre-saldos" });
  near(s.rows[0].capital, P / n);
  near(s.rows[200].capital, P / n);
  near(s.totalInteres, (P * i * (n + 1)) / 2, 0.01);
  assert.ok(s.rows[0].cuota > s.rows[1].cuota);
});

test("sobre saldos paga menos interés total que la cuota nivelada", () => {
  const nivelada = compute(base);
  const saldos = compute({ ...base, method: "sobre-saldos" });
  assert.ok(saldos.totalInteres < nivelada.totalInteres);
  assert.ok(saldos.capitalInicial > nivelada.capitalInicial);
});

test("abono que reduce plazo acorta el crédito y conserva la cuota", () => {
  const abono = { tipo: "unico", monto: 50000, mes: 12, efecto: "plazo" };
  const r = compute({ ...base, prepayments: [abono] });
  assert.ok(r.n < 480);
  assert.ok(r.mesesAhorrados > 0);
  assert.ok(r.interesAhorrado > 0);
  near(r.schedule.rows[12].cuota, r.schedule.rows[0].cuota);
});

test("abono que reduce cuota conserva el plazo y baja la cuota", () => {
  const abono = { tipo: "unico", monto: 50000, mes: 12, efecto: "cuota" };
  const r = compute({ ...base, prepayments: [abono] });
  assert.equal(r.n, 480);
  assert.ok(r.schedule.rows[12].cuota < r.schedule.rows[0].cuota);
});

test("abonos recurrentes mensuales y anuales", () => {
  const r = compute({
    ...base,
    prepayments: [
      { tipo: "mensual", monto: 500, mes: 1, efecto: "plazo" },
      { tipo: "anual", monto: 10000, mes: 12, efecto: "plazo" },
    ],
  });
  near(r.schedule.rows[0].abono, 500);
  near(r.schedule.rows[11].abono, 10500);
  near(r.schedule.rows[23].abono, 10500);
});

test("LIP con plazo menor a 4 años tiene un solo tramo", () => {
  const r = compute({ ...base, plazo: 3, lipEnabled: true });
  assert.equal(r.tramos.length, 1);
  near(r.tasaInicial, 4.86, 1e-9);
});

test("Mi Primera Casa: tramo por salarios mínimos", () => {
  assert.equal(primeraViviendaTier(300000, 4002.28).total, 5.0);
  assert.equal(primeraViviendaTier(500000, 4002.28).total, 5.5);
  assert.equal(primeraViviendaTier(800000, 4002.28).overLimit, true);
});

test("capacidad de pago usa la cuota más alta del crédito", () => {
  const r = compute({ ...base, lipEnabled: true, ingreso: 15000 });
  near(r.ratio, r.cuotaMaxima / 15000, 1e-9);
});

test("relación cuota/ingreso: alta en cuanto pasa el 30% que aceptan los bancos", () => {
  assert.equal(capacityStatus(null).tone, "muted");
  assert.equal(capacityStatus(0.25).tone, "good");
  assert.equal(capacityStatus(0.3).tone, "warn");
  assert.equal(capacityStatus(0.301).tone, "bad");
  assert.equal(capacityStatus(0.325).tone, "bad");
});

test("intereses totales = cuotas + abonos − monto financiado (con LIP y abonos)", () => {
  const r = compute({
    ...base,
    lipEnabled: true,
    prepayments: [{ id: "a", tipo: "mensual", monto: 300, mes: 1, efecto: "plazo" }, { id: "b", tipo: "unico", monto: 20000, mes: 30, efecto: "cuota" }],
  });
  near(r.totalCuotas + r.totalAbonos - r.principal, r.totalInteres, 0.05);
});
