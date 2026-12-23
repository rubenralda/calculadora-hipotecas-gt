const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

// Patrón de radiogroup de WAI-ARIA: una sola parada de Tab y flechas para cambiar de opción.
export function radioKeyDown(event, options, value, onChange) {
  const i = options.findIndex((o) => o.value === value);
  let next;
  if (event.key in STEP) next = (Math.max(i, 0) + STEP[event.key] + options.length) % options.length;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = options.length - 1;
  else return;
  event.preventDefault();
  onChange(options[next].value);
  event.currentTarget.querySelectorAll('[role="radio"]')[next]?.focus();
}

export function radioTabIndex(options, value, optionValue) {
  const selected = options.some((o) => o.value === value) ? value : options[0]?.value;
  return optionValue === selected ? 0 : -1;
}
