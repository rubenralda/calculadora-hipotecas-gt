export const FX = 7.7;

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

export function convert(amount, from, to) {
  if (from === to) return amount;
  return from === "GTQ" ? amount / FX : amount * FX;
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
