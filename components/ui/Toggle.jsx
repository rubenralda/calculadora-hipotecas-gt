"use client";

import { useId } from "react";

export function Toggle({ label, hint, checked, onChange }) {
  const id = useId();
  return (
    <div className="toggle-row">
      <div className="toggle-text">
        <label className="toggle-label" htmlFor={id}>{label}</label>
        {hint ? <div className="toggle-hint">{hint}</div> : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        className={"toggle" + (checked ? " is-on" : "")}
        onClick={() => onChange(!checked)}
      >
        <span className="toggle-knob" />
      </button>
    </div>
  );
}
