"use client";

import { radioKeyDown, radioTabIndex } from "./radioGroup";

export function Segmented({ options, value, onChange, size, label, block }) {
  return (
    <div
      className={"seg" + (size === "sm" ? " seg-sm" : "") + (block ? " seg-block" : "")}
      role="radiogroup"
      aria-label={label}
      onKeyDown={(e) => radioKeyDown(e, options, value, onChange)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          tabIndex={radioTabIndex(options, value, o.value)}
          className={"seg-btn" + (value === o.value ? " is-active" : "")}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
