"use client";

import { radioKeyDown, radioTabIndex } from "./radioGroup";

export function UnitToggle({ value, options, onChange, label }) {
  return (
    <span
      className="unit-toggle"
      role="radiogroup"
      aria-label={label ? `Unidad de ${label.toLowerCase()}` : "Unidad"}
      onKeyDown={(e) => radioKeyDown(e, options, value, onChange)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          tabIndex={radioTabIndex(options, value, o.value)}
          className={"unit-btn" + (value === o.value ? " is-active" : "")}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </span>
  );
}
