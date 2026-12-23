"use client";

import { useRef, useState } from "react";
import { fmtMoney, parseAmount } from "@/lib/format";

function moveTo(cell, direction) {
  const row = direction > 0 ? cell.closest("tr")?.nextElementSibling : cell.closest("tr")?.previousElementSibling;
  row?.querySelector(".cell-input")?.focus();
}

// Una sola celda de la columna es parada de Tab (la tabla mueve tabIndex al enfocar);
// ↑ y ↓ pasan al mes anterior o siguiente.
export function AbonoCell({ mes, value, recurrente, max, moneda, onCommit, onFocusCell }) {
  const [draft, setDraft] = useState(null);
  const [invalid, setInvalid] = useState(null);
  const cancelled = useRef(false);

  function commit() {
    if (cancelled.current) {
      cancelled.current = false;
      setDraft(null);
      return;
    }
    const text = String(draft).trim();
    setDraft(null);
    if (text === "") {
      setInvalid(null);
      return onCommit(mes, 0);
    }
    const num = parseAmount(text);
    if (num == null || num < 0) {
      setInvalid(text);
      return onCommit(mes, value, `Mes ${mes}: «${text}» no es un monto. Escribe solo números, p. ej. 5000.`);
    }
    setInvalid(null);
    if (num > max) return onCommit(mes, max, `El abono del mes ${mes} se ajustó al saldo pendiente: ${fmtMoney(max, moneda, 2)}.`);
    onCommit(mes, num);
  }

  const shown = draft ?? invalid ?? (value > 0 ? fmtMoney(value, moneda, 2) : "");

  return (
    <input
      className={"cell-input" + (value > 0 ? " has-value" : "") + (invalid != null ? " is-invalid" : "")}
      inputMode="decimal"
      tabIndex={-1}
      aria-label={`Abono en el mes ${mes}`}
      aria-invalid={invalid != null || undefined}
      placeholder={recurrente > 0 ? fmtMoney(recurrente, moneda, 2) : "—"}
      value={shown}
      onFocus={(e) => {
        onFocusCell(e.currentTarget);
        setDraft(invalid ?? (value > 0 ? String(value) : ""));
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          cancelled.current = true;
          setInvalid(null);
          e.currentTarget.blur();
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          moveTo(e.currentTarget, e.key === "ArrowDown" ? 1 : -1);
        }
      }}
    />
  );
}
