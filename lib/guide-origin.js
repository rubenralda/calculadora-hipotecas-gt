// Recuerda desde qué control se abrió la guía para que «Volver a mi cálculo» regrese ahí.
let origin = null;

export function rememberGuideOrigin(element) {
  origin = element;
}

export function takeGuideOrigin() {
  const el = origin && document.contains(origin) ? origin : null;
  origin = null;
  return el;
}
