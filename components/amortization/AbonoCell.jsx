"use client";

import { useState } from "react";
import { fmtNum } from "@/lib/format";

export function AbonoCell({ mes, value, recurrente, onCommit }) {
  const [draft, setDraft] = useState(null);

  function commit() {
    const num = parseFloat(String(draft).replace(/[^0-9.]/g, ""));
    onCommit(mes, Number.isFinite(num) ? num : 0);
    setDraft(null);
  }

  return (
    <input
      className={"cell-input" + (value > 0 ? " has-value" : "")}
      inputMode="decimal"
      aria-label={`Abono en el mes ${mes}`}
      placeholder={recurrente > 0 ? fmtNum(recurrente, 2) : "—"}
      value={draft ?? (value > 0 ? fmtNum(value, 2) : "")}
      onFocus={() => setDraft(value > 0 ? String(value) : "")}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          setDraft(null);
          e.currentTarget.blur();
        }
      }}
    />
  );
}
