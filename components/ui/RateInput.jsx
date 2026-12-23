"use client";

import { useState } from "react";
import { parseAmount } from "@/lib/format";

const MAX_PLAUSIBLE = 20;

export function RateInput({ id, label, value, onChange, hint, suffix = "%", readOnly = false }) {
  const [draft, setDraft] = useState(String(value));
  const [prevValue, setPrevValue] = useState(value);
  const [notice, setNotice] = useState(null);
  if (value !== prevValue) {
    setPrevValue(value);
    setDraft(String(value));
  }

  function commit() {
    if (readOnly) return;
    const parsed = parseAmount(draft.replace(",", "."));
    if (parsed == null || parsed < 0) {
      setNotice(`Valor no válido; se mantuvo ${value}${suffix}.`);
      setDraft(String(value));
      return;
    }
    const num = Math.round(parsed * 1000) / 1000;
    setNotice(num > MAX_PLAUSIBLE ? `${num}${suffix} es inusualmente alto; revisa tu cotización.` : null);
    onChange(num);
    setDraft(String(num));
  }

  return (
    <label className={"rate" + (readOnly ? " is-fixed" : "")}>
      <span className="rate-label">{label}</span>
      <span className={"rate-box" + (notice ? " is-warn" : "")}>
        <input
          id={id}
          className="rate-input"
          readOnly={readOnly}
          inputMode="decimal"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
        />
        <span className="rate-suffix">{suffix}</span>
      </span>
      {notice ? (
        <span className="rate-hint is-warn" role="status">{notice}</span>
      ) : hint ? (
        <span className="rate-hint">{hint}</span>
      ) : null}
    </label>
  );
}
