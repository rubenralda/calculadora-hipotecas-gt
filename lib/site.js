const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const origin = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export const SITE = {
  name: "Calculadora Hipotecaria GT",
  shortName: "Hipoteca GT",
  title: "Calculadora hipotecaria Guatemala: cuota FHA, LIP y sobre saldos",
  description:
    "Calcula gratis tu cuota hipotecaria en Guatemala: FHA, subsidio LIP, Mi Primera Casa, cuota nivelada o sobre saldos, con tabla de amortización.",
  url: origin + basePath + "/",
  origin,
  basePath,
  locale: "es_GT",
  keywords: [
    "calculadora hipotecaria Guatemala",
    "calculadora FHA",
    "cuota nivelada",
    "crédito hipotecario sobre saldos",
    "Ley de Interés Preferencial",
    "subsidio LIP",
    "Mi Primera Casa",
    "Mi Primera Vivienda",
    "tabla de amortización",
    "IUSI",
    "préstamo para vivienda Guatemala",
  ],
};

export function withBase(path) {
  return basePath + path;
}
