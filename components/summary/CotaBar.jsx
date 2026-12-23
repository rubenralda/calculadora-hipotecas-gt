import { RATIO_RECOMENDADO } from "@/lib/mortgage";
import { fmtMoney } from "@/lib/format";

// La primera cuota acotada como un plano: cada parte con su largo real en quetzales y su medida escrita sobre la
// cota. Si hay ingreso, el 30% se dibuja como una medida fija y la cuota cabe o se sale de ella. La escala es la
// mayor de las medidas (cuota, cuota más alta o límite).
// Una medida se escribe debajo de su cota si no cabe encima: ~1.7% del ancho por carácter (barra de celular).
const CHAR_SHARE = 1.7;

export function CotaBar({ result, moneda, ingreso }) {
  const first = result.schedule.rows[0];
  if (!first) return null;
  const money = (v) => fmtMoney(v, moneda);
  const parts = [
    { key: "int", label: "Interés", value: first.interes },
    { key: "cap", label: "Capital", value: first.capital },
    { key: "fire", label: "Seguro de incendio", value: result.seguroIncendioMensual },
    { key: "iusi", label: "IUSI", value: result.iusiMensual },
  ].filter((p) => p.value > 0.005);
  const total = parts.reduce((s, p) => s + p.value, 0);
  const maxima = result.cuotaMaxima > total + 0.5 ? result.cuotaMaxima : null;
  const limite = ingreso > 0 ? ingreso * RATIO_RECOMENDADO : null;
  const escala = Math.max(total, maxima || 0, limite || 0);
  const share = (v) => (v / escala) * 100;
  const pct = (v) => share(v) + "%";
  const excede = limite != null && (maxima || total) > limite + 0.5;
  const limitePct = `${RATIO_RECOMENDADO * 100}%`;

  // Cotas: interés y capital por separado; seguro e IUSI juntos y con nombre, como «Cargos» en la tabla.
  const cargoParts = parts.filter((p) => p.key === "fire" || p.key === "iusi");
  const cargos = cargoParts.reduce((s, p) => s + p.value, 0);
  const cargosLabel = cargoParts.map((p) => (p.key === "fire" ? "Seguro" : p.label)).join(" + ");
  const dims = [
    ...parts.filter((p) => p.key === "int" || p.key === "cap"),
    ...(cargos > 0.005 ? [{ key: "cargos", label: cargosLabel, value: cargos, named: true }] : []),
  ];
  let narrowIndex = 0;
  const dimsWithRow = dims.map((d) => {
    const text = d.named ? `${d.label} ${money(d.value)}` : money(d.value);
    const narrow = share(d.value) < text.length * CHAR_SHARE;
    return { ...d, narrow, row: narrow ? narrowIndex++ : 0 };
  });
  const limiteLeft = limite != null ? share(limite) : 0;

  const resumen =
    parts.map((p) => `${p.label} ${money(p.value)}`).join(", ") +
    (maxima ? `. Cuota más alta ${money(maxima)}` : "") +
    (limite != null
      ? `. Tu límite del ${limitePct} del ingreso es ${money(limite)}${excede ? ` y la cuota lo supera por ${money((maxima || total) - limite)}` : ""}.`
      : ".");

  return (
    <figure className="cota">
      <figcaption className="cota-title">A dónde va cada quetzal de la primera cuota</figcaption>
      <div className={"cota-plot" + (limite != null ? " has-limit" : "")} role="img" aria-label={resumen}>
        {limite != null ? (
          <span
            className={"cota-limit-label" + (limiteLeft > 55 ? " is-left" : "") + (excede ? " is-over" : "")}
            style={{ left: limiteLeft + "%" }}
            aria-hidden="true"
          >
            {limitePct} de tu ingreso · {money(limite)}
          </span>
        ) : null}
        <div className="cota-bar">
          {parts.map((p) => (
            <span key={p.key} className={"cota-seg cota-" + p.key} style={{ width: pct(p.value) }} />
          ))}
          {maxima ? <span className="cota-ghost" style={{ width: pct(maxima - total) }} /> : null}
        </div>
        <div className={"cota-dims" + (narrowIndex ? ` has-narrow-${Math.min(narrowIndex, 2)}` : "")} aria-hidden="true">
          {dimsWithRow.map((d) => (
            <span key={d.key} className={"cota-dim" + (d.narrow ? ` is-narrow row-${d.row}` : "")} style={{ width: pct(d.value) }}>
              <span className="cota-dim-text">{d.named ? `${d.label} ${money(d.value)}` : money(d.value)}</span>
            </span>
          ))}
        </div>
        {limite != null ? (
          <span className={"cota-limit" + (excede ? " is-over" : "")} style={{ left: limiteLeft + "%" }} aria-hidden="true" />
        ) : null}
      </div>
      {excede ? (
        <div className="cota-over-row" aria-hidden="true">
          <span
            className={"cota-over" + (limiteLeft > 55 ? " is-left" : "")}
            style={{ marginLeft: limiteLeft + "%", width: share((maxima || total) - limite) + "%" }}
          >
            <span className="cota-over-text">Te pasas por {money((maxima || total) - limite)}</span>
          </span>
        </div>
      ) : null}
      <ul className="cota-legend" aria-hidden="true">
        {parts.map((p) => (
          <li key={p.key}>
            <span className={"cota-swatch cota-" + p.key} />
            {p.label}
          </li>
        ))}
        {maxima ? (
          <li>
            <span className="cota-swatch cota-ghost" />
            Cuota más alta {money(maxima)}
          </li>
        ) : null}
      </ul>
    </figure>
  );
}
