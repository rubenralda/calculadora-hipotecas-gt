"use client";

import { useId } from "react";

export function Toggle({ label, hint, checked, onChange }) {
  const id = useId();
  return (
    <div className="toggle-row">
      <div className="toggle-text">
        <label className="toggle-label" htmlFor={id}>{label}</label>
        {hint ? <div className="toggle-hint" id={id + "-hint"}>{hint}</div> : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={hint ? id + "-hint" : undefined}
        className={"toggle" + (checked ? " is-on" : "")}
        onClick={() => onChange(!checked)}
      >
        <span className="toggle-knob" />
      </button>
    </div>
  );
}
