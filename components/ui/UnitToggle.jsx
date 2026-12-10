"use client";

export function UnitToggle({ value, options, onChange }) {
  return (
    <span className="unit-toggle" role="radiogroup" aria-label="Unidad">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={"unit-btn" + (value === o.value ? " is-active" : "")}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </span>
  );
}
