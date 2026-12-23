// Modelo financiero puro (sin JSX ni DOM). Explicado en docs/MODELO-FINANCIERO.md.

export const SALARIO_MINIMO = 4002.28;

export const DEFAULT_RATES = {
  iva: 12,
  primaFHA: 1.0,
  seguroDesgravamen: 0.26,
  tasaReferencia: 6.0,
  iusi: 0.9,
  seguroIncendio: 0.42,
};

export const LIP_SEGMENTS = [
  { desde: 1, hasta: 48, descuento: 0.4 },
  { desde: 49, hasta: 84, descuento: 0.3 },
  { desde: 85, hasta: Infinity, descuento: 0 },
];

// Dos programas; el subsidio LIP es un interruptor aparte que solo aplica al crédito bancario.
export const PROGRAMS = [
  { value: "fha", label: "Crédito bancario" },
  { value: "primera", label: "Mi Primera Casa" },
];

// Tasas que fija el programa Mi Primera Casa (antes buscado como «Mi Primera Vivienda»); las demás (IVA, IUSI) siguen siendo del usuario.
export const PROGRAM_FIXED_RATES = ["tasaReferencia", "primaFHA", "seguroDesgravamen", "seguroIncendio"];

export function creditLabel(config) {
  if (config.creditType === "primera") return "Mi Primera Casa";
  return config.lipEnabled ? "Crédito bancario + LIP" : "Crédito bancario";
}

export const METHODS = [
  { value: "nivelada", label: "Nivelada" },
  { value: "sobre-saldos", label: "Sobre saldos" },
];

export const RATIO_RECOMENDADO = 0.3;
export const ENGANCHE_MINIMO_SUGERIDO = 5;

const EPS = 1e-6;

export function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

export function tasaTotal(rates) {
  return rates.primaFHA + rates.seguroDesgravamen + rates.tasaReferencia;
}

export function lipTramoIdx(mes, lipEnabled) {
  if (!lipEnabled) return LIP_SEGMENTS.length - 1;
  return LIP_SEGMENTS.findIndex((s) => mes >= s.desde && mes <= s.hasta);
}

export function lipDescuento(mes, lipEnabled) {
  return LIP_SEGMENTS[lipTramoIdx(mes, lipEnabled)].descuento;
}

export function tasaSubsidiada(rates, descuento) {
  return tasaTotal(rates) - descuento * rates.tasaReferencia;
}

// Límite de valor de vivienda para el subsidio LIP (docs/MODELO-FINANCIERO.md); el banco confirma la elegibilidad.
export const LIP_MAX_SALARIOS = 170;

export function lipElegible(valor, salarioMinimo) {
  return valor / (salarioMinimo || SALARIO_MINIMO) <= LIP_MAX_SALARIOS;
}

export function isDefaultBankRate(rates) {
  return rates.tasaReferencia === DEFAULT_RATES.tasaReferencia;
}

export function ratesEdited(rates) {
  return Object.keys(DEFAULT_RATES).some((k) => rates[k] !== DEFAULT_RATES[k]);
}

export function primeraViviendaTier(valor, salarioMinimo) {
  const salarios = valor / (salarioMinimo || SALARIO_MINIMO);
  if (salarios <= 91) return { tier: 1, tasaBanco: 3.74, total: 5.0, salarios, overLimit: false };
  return { tier: 2, tasaBanco: 4.24, total: 5.5, salarios, overLimit: salarios > 170 };
}

export function primeraViviendaRates(valor, salarioMinimo, baseRates) {
  const t = primeraViviendaTier(valor, salarioMinimo);
  return {
    rates: {
      ...(baseRates || DEFAULT_RATES),
      primaFHA: 1.26,
      seguroDesgravamen: 0,
      seguroIncendio: 0,
      tasaReferencia: t.tasaBanco,
    },
    ...t,
  };
}

// Equivalente a PAGO(tasa/12; n; -P) de Excel.
export function monthlyPayment(principal, annualRatePct, nMeses) {
  if (nMeses <= 0) return 0;
  const i = annualRatePct / 100 / 12;
  if (i === 0) return principal / nMeses;
  return (principal * i) / (1 - Math.pow(1 + i, -nMeses));
}

// Equivalente a NPER: meses necesarios para saldar `principal` pagando `cuota`.
export function monthsToPayOff(principal, annualRatePct, cuota) {
  const i = annualRatePct / 100 / 12;
  if (i === 0) return principal / cuota;
  const x = 1 - (principal * i) / cuota;
  if (x <= 0) return Infinity;
  return -Math.log(x) / Math.log(1 + i);
}

// ── Abonos a capital ─────────────────────────────────────────────────────────
// { id, tipo: "unico"|"mensual"|"anual", monto, mes, efecto: "plazo"|"cuota" }
function abonoMontoEnMes(a, m) {
  const monto = Number(a.monto) || 0;
  if (monto <= 0) return 0;
  const mes = Number(a.mes) || 1;
  if (a.tipo === "unico") return m === mes ? monto : 0;
  if (a.tipo === "mensual") return m >= mes ? monto : 0;
  if (a.tipo === "anual") return ((m - 1) % 12) + 1 === (Number(a.mes) || 12) ? monto : 0;
  return 0;
}

function abonosDelMes(prepayments, m) {
  let monto = 0;
  let recast = false;
  for (const a of prepayments || []) {
    const x = abonoMontoEnMes(a, m);
    if (x > 0) {
      monto += x;
      if (a.efecto === "cuota") recast = true;
    }
  }
  return { monto, recast };
}

// LIP: la tasa subsidiada sustituye a la plena en cada tramo y la cuota nivelada
// se recalcula sobre el saldo y los meses que quedan (igual que las cotizaciones).
export function schedule(principal, plazoAnios, rates, opts = {}) {
  const { lipEnabled = false, method = "nivelada", prepayments = [] } = opts;
  const sobreSaldos = method === "sobre-saldos";

  const nMeses = Math.round(plazoAnios * 12);
  const rRef = rates.tasaReferencia / 100 / 12;

  const rows = [];
  const tramos = [];
  let balance = principal;
  let totalInteres = 0;
  let totalSubsidio = 0;
  let totalAbonos = 0;

  let tasa = tasaTotal(rates);
  let cuota = 0;
  let capitalFijo = principal / nMeses;
  let tramoActual = -1;
  let plazoReducido = false;

  for (let m = 1; m <= nMeses && balance > EPS; m++) {
    const tramo = lipTramoIdx(m, lipEnabled);
    if (tramo !== tramoActual) {
      const descuento = LIP_SEGMENTS[tramo].descuento;
      const restantes = plazoReducido && !sobreSaldos
        ? Math.min(nMeses - m + 1, Math.ceil(monthsToPayOff(balance, tasa, cuota) - EPS))
        : nMeses - m + 1;
      tasa = tasaSubsidiada(rates, lipEnabled ? descuento : 0);
      if (!sobreSaldos) cuota = monthlyPayment(balance, tasa, restantes);
      tramoActual = tramo;
      tramos.push({
        desde: m,
        hasta: lipEnabled ? Math.min(LIP_SEGMENTS[tramo].hasta, nMeses) : nMeses,
        descuento: lipEnabled ? descuento : 0,
        tasaAnual: tasa,
        saldoInicial: balance,
        mesesRestantes: restantes,
        cuota: sobreSaldos ? capitalFijo + (balance * tasa) / 1200 : cuota,
      });
    }

    const interes = (balance * tasa) / 1200;
    const subsidio = lipEnabled ? LIP_SEGMENTS[tramo].descuento * balance * rRef : 0;
    let capital = sobreSaldos ? capitalFijo : cuota - interes;
    if (m === nMeses || capital > balance) capital = balance;

    balance = Math.max(0, balance - capital);
    totalInteres += interes;
    totalSubsidio += subsidio;

    const { monto, recast } = abonosDelMes(prepayments, m);
    const abono = Math.min(monto, balance);
    if (abono > 0) {
      balance -= abono;
      totalAbonos += abono;
    }

    rows.push({ mes: m, tasaAnual: tasa, cuota: capital + interes, interes, capital, subsidio, abono, saldo: balance, tramo });

    if (abono > 0 && balance > EPS && m < nMeses) {
      if (recast) {
        const rem = nMeses - m;
        if (sobreSaldos) capitalFijo = balance / rem;
        else cuota = monthlyPayment(balance, tasa, rem);
      } else {
        plazoReducido = true;
      }
    }
  }

  return { rows, totalInteres, totalSubsidio, totalAbonos, n: rows.length, nProgramado: nMeses, tramos };
}

export function yearlySummary(rows) {
  const out = [];
  for (let i = 0; i < rows.length; i += 12) {
    const slice = rows.slice(i, i + 12);
    const sum = (k) => slice.reduce((a, r) => a + (r[k] || 0), 0);
    out.push({
      anio: i / 12 + 1,
      meses: slice.length,
      cuota: sum("cuota"),
      interes: sum("interes"),
      capital: sum("capital"),
      subsidio: sum("subsidio"),
      abono: sum("abono"),
      saldo: slice[slice.length - 1].saldo,
    });
  }
  return out;
}

export function compute(input) {
  const rates = input.rates || DEFAULT_RATES;
  const valor = input.valor;
  const precioSinIVA = valor / (1 + rates.iva / 100);
  const iva = valor - precioSinIVA;

  const enganchePct = input.enganchePct;
  const enganche = (valor * enganchePct) / 100;
  const principal = valor - enganche;

  const lipEnabled = !!input.lipEnabled;
  const method = input.method || "nivelada";
  const prepayments = input.prepayments || [];
  const opts = { lipEnabled, method, prepayments };

  const sched = schedule(principal, input.plazo, rates, opts);
  const first = sched.rows[0] || { cuota: 0, interes: 0, capital: 0 };

  const iusiEnabled = input.iusiEnabled !== false;
  const iusiBaseMode = input.iusiBaseMode || "pct";
  const iusiBaseValor = input.iusiBaseValor ?? 100;
  const iusiBase = iusiBaseMode === "monto" ? iusiBaseValor : precioSinIVA * (iusiBaseValor / 100);
  const iusiMensual = iusiEnabled ? (iusiBase * rates.iusi) / 100 / 12 : 0;
  const seguroIncendioMensual = (principal * rates.seguroIncendio) / 100 / 12;
  const cargosMensuales = iusiMensual + seguroIncendioMensual;

  const tasaPlena = tasaTotal(rates);
  const cuotaSinSubsidio = method === "sobre-saldos"
    ? principal / sched.nProgramado + (principal * tasaPlena) / 1200
    : monthlyPayment(principal, tasaPlena, sched.nProgramado);

  const totalCuotas = sched.rows.reduce((a, r) => a + r.cuota, 0);
  const totalCargos = cargosMensuales * sched.n;
  const totalPagado = totalCuotas + totalCargos + sched.totalAbonos;

  let interesAhorrado = 0;
  let mesesAhorrados = 0;
  if (prepayments.length > 0) {
    const base = schedule(principal, input.plazo, rates, { ...opts, prepayments: [] });
    interesAhorrado = base.totalInteres - sched.totalInteres;
    mesesAhorrados = base.n - sched.n;
  }

  const ingreso = input.ingreso || 0;
  const cuotaTotal = first.cuota + cargosMensuales;
  const cuotaMaxima = Math.max(...sched.tramos.map((t) => t.cuota), first.cuota) + cargosMensuales;

  return {
    valor,
    precioSinIVA,
    iva,
    enganche,
    enganchePct,
    principal,
    plazo: input.plazo,
    n: sched.n,
    nProgramado: sched.nProgramado,
    rates,
    method,
    lipEnabled,
    tasaPlena,
    tasaInicial: first.tasaAnual ?? tasaPlena,
    cuota: first.cuota,
    capitalInicial: first.capital,
    interesInicial: first.interes,
    cuotaSinSubsidio,
    iusiEnabled,
    iusiBase,
    iusiMensual,
    seguroIncendioMensual,
    cargosMensuales,
    cuotaTotal,
    totalInteres: sched.totalInteres,
    totalSubsidio: sched.totalSubsidio,
    totalCuotas,
    totalCargos,
    totalAbonos: sched.totalAbonos,
    totalPagado,
    totalConEnganche: totalPagado + enganche,
    interesAhorrado,
    mesesAhorrados,
    cuotaMaxima,
    ratio: ingreso > 0 ? cuotaMaxima / ingreso : null,
    ingresoRecomendado: cuotaMaxima / RATIO_RECOMENDADO,
    tramos: sched.tramos,
    schedule: sched,
  };
}

export function comparePlazos(input, plazos) {
  return [...plazos]
    .sort((a, b) => a - b)
    .map((plazo) => {
      const r = compute({ ...input, plazo });
      return {
        plazo,
        n: r.n,
        cuota: r.cuota,
        cuotaTotal: r.cuotaTotal,
        totalInteres: r.totalInteres,
        totalConEnganche: r.totalConEnganche,
        ratio: r.ratio,
      };
    });
}

export const RATIO_COMODO = 0.25;

export function capacityStatus(ratio) {
  if (ratio == null) return { label: "Sin ingreso", tone: "muted" };
  if (ratio <= RATIO_COMODO) return { label: "Cómoda", tone: "good" };
  if (ratio <= RATIO_RECOMENDADO) return { label: "Ajustada", tone: "warn" };
  return { label: "Alta", tone: "bad" };
}
