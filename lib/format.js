export const FX = 7.7;
export const FX_MIN = 5;
export const FX_MAX = 12;

export function currencySymbol(moneda) {
  return moneda === "USD" ? "$" : "Q";
}

export function fmtNum(v, decimals = 0) {
  return (Number.isFinite(v) ? v : 0).toLocaleString("es-GT", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function fmtMoney(v, moneda, decimals = 0) {
  return currencySymbol(moneda) + " " + fmtNum(v, decimals);
}

export function fmtPct(v, decimals = 2) {
  return fmtNum(v, decimals) + "%";
}

// Sin redondear: ir a dólares y volver a quetzales devuelve el mismo valor.
export function convert(amount, from, to, rate = FX) {
  if (from === to) return amount;
  const v = from === "GTQ" ? amount / rate : amount * rate;
  return Math.round(v * 1e6) / 1e6;
}

export function fmtTrim(v, maxDecimals = 4) {
  return (Number.isFinite(v) ? v : 0).toLocaleString("es-GT", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

export function periodLabel(desde, hasta, total) {
  return hasta >= total && desde > 1 ? `Mes ${desde}+` : `Meses ${desde}–${hasta}`;
}

// Acepta lo que escribe la gente: "Q 650,000", "650000", "500.000" (punto de miles) o "6.5".
export function parseAmount(text) {
  let t = String(text ?? "").replace(/[^0-9.,-]/g, "");
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  t = t.replace(/,/g, "");
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : null;
}
