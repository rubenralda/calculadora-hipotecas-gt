"use client";

import { useId, useState } from "react";
import { clamp } from "@/lib/mortgage";
import { UnitToggle } from "./UnitToggle";

export function RangeField({ label, hint, value, min, max, step, onChange, format, modeToggle, warn }) {
  const id = useId();
  const [draft, setDraft] = useState(null);
  const pct = ((clamp(value, min, max) - min) / (max - min)) * 100;

  function commit() {
    const num = parseFloat(String(draft).replace(/[^0-9.]/g, ""));
    if (Number.isFinite(num)) onChange(clamp(num, min, max));
    setDraft(null);
  }

  return (
    <div className="field">
      <div className="field-top">
        <label className="field-label" htmlFor={id}>{label}</label>
        {modeToggle ? <UnitToggle {...modeToggle} /> : null}
        {draft != null ? (
          <input
            className="field-value field-value-input"
            autoFocus
            inputMode="decimal"
            aria-label={label}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") setDraft(null);
            }}
          />
        ) : (
          <button
            type="button"
            className="field-value"
            title="Escribir un valor exacto"
            onClick={() => setDraft(String(Math.round(value * 100) / 100))}
          >
            {format ? format(value) : value}
          </button>
        )}
      </div>
      <input
        id={id}
        type="range"
        className="range"
        style={{ "--pct": pct + "%" }}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      {hint ? <div className={"field-hint" + (warn ? " is-warn" : "")}>{hint}</div> : null}
    </div>
  );
}
