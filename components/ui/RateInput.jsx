"use client";

import { useState } from "react";

export function RateInput({ label, value, onChange, suffix = "%" }) {
  const [draft, setDraft] = useState(String(value));
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    setDraft(String(value));
  }

  function commit() {
    let num = parseFloat(draft.replace(",", "."));
    if (!Number.isFinite(num) || num < 0) num = value;
    num = Math.round(num * 1000) / 1000;
    onChange(num);
    setDraft(String(num));
  }

  return (
    <label className="rate">
      <span className="rate-label">{label}</span>
      <span className="rate-box">
        <input
          className="rate-input"
          inputMode="decimal"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
        />
        <span className="rate-suffix">{suffix}</span>
      </span>
    </label>
  );
}
