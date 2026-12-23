"use client";

import { useId, useRef, useState } from "react";
import { clamp } from "@/lib/mortgage";
import { parseAmount } from "@/lib/format";
import { UnitToggle } from "./UnitToggle";

export function PencilIcon({ className = "field-value-icon" }) {
  return (
    <svg className={className} width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Con `emptyPlaceholder`, un valor 0 se muestra como campo vacío para escribir, sin slider:
// el slider aparece cuando ya hay un valor.
export function RangeField({ id: fieldId, label, hint, value, min, max, step, onChange, format, modeToggle, warn, emptyPlaceholder }) {
  const id = useId();
  const [draft, setDraft] = useState(null);
  const [notice, setNotice] = useState(null);
  const [empty, setEmpty] = useState("");
  const show = (v) => (format ? format(v) : String(v));
  const pct = ((clamp(value, min, max) - min) / (max - min)) * 100;
  // En pantalla táctil, un toque en el carril (sin arrastrar) no cambia el valor: suele ser un roce al desplazarse.
  const touch = useRef(null);
  function touchStart(e) {
    if (e.pointerType === "touch") touch.current = { value, x: e.clientX, moved: false };
  }
  function touchMove(e) {
    if (touch.current && Math.abs(e.clientX - touch.current.x) > 6) touch.current.moved = true;
  }
  function touchEnd() {
    const t = touch.current;
    touch.current = null;
    if (t && !t.moved && t.value !== value) onChange(t.value);
  }

  function commit() {
    const text = String(draft).trim();
    setDraft(null);
    if (text === "") return setNotice(null);
    const num = parseAmount(text);
    if (num == null) return setNotice(`«${text}» no es un número válido; se mantuvo ${show(value)}.`);
    const next = clamp(num, min, max);
    onChange(next);
    if (num > max) setNotice(`El máximo es ${show(max)}; se ajustó.`);
    else if (num < min) setNotice(`El mínimo es ${show(min)}; se ajustó.`);
    else setNotice(null);
  }

  function slide(v) {
    setNotice(null);
    onChange(v);
  }

  function commitEmpty() {
    const text = empty.trim();
    if (text === "") return setNotice(null);
    const num = parseAmount(text);
    if (num == null || num < 0) return setNotice(`«${text}» no es un número válido. Escribe solo números, p. ej. 12000.`);
    setEmpty("");
    setNotice(null);
    onChange(clamp(num, min, max));
  }

  if (emptyPlaceholder && !value) {
    return (
      <div className="field" id={fieldId}>
        <div className="field-top">
          <label className="field-label" htmlFor={id}>{label}</label>
        </div>
        <input
          id={id}
          className="text-input field-empty"
          inputMode="decimal"
          placeholder={emptyPlaceholder}
          value={empty}
          onChange={(e) => setEmpty(e.target.value)}
          onBlur={commitEmpty}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitEmpty();
          }}
        />
        {notice ? (
          <p className="field-hint is-warn" role="status">{notice}</p>
        ) : hint ? (
          <div className="field-hint">{hint}</div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="field" id={fieldId}>
      <div className="field-top">
        <label className="field-label" htmlFor={id}>{label}</label>
        {modeToggle ? <UnitToggle label={label} {...modeToggle} /> : null}
        {draft != null ? (
          <input
            className="field-value field-value-input"
            autoFocus
            inputMode="decimal"
            aria-label={`${label}: escribe un valor exacto`}
            onFocus={(e) => e.currentTarget.select()}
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
            aria-label={`${label}: ${show(value)}. Escribir un valor exacto`}
            onClick={() => setDraft(value ? String(Math.round(value * 100) / 100) : "")}
          >
            {show(value)}
            <PencilIcon />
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
        aria-valuetext={show(value)}
        onChange={(e) => slide(parseFloat(e.target.value))}
        onPointerDown={touchStart}
        onPointerMove={touchMove}
        onPointerUp={touchEnd}
        onPointerCancel={() => (touch.current = null)}
      />
      {notice ? (
        <p className="field-hint is-warn" role="status">{notice}</p>
      ) : hint ? (
        <div className={"field-hint" + (warn ? " is-warn" : "")}>{hint}</div>
      ) : null}
    </div>
  );
}
