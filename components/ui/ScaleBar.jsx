import { fmtMoney } from "@/lib/format";

// Capital e intereses de un crédito a una escala compartida: dos créditos se comparan por el largo de su barra.
export function ScaleBar({ capital, interes, max, moneda }) {
  const pct = (v) => (max > 0 ? (v / max) * 100 : 0) + "%";
  return (
    <span
      className="scale-bar"
      role="img"
      aria-label={`Capital ${fmtMoney(capital, moneda)} e intereses ${fmtMoney(interes, moneda)}`}
    >
      <span className="scale-seg cota-cap" style={{ width: pct(capital) }} />
      <span className="scale-seg cota-int" style={{ width: pct(interes) }} />
    </span>
  );
}
