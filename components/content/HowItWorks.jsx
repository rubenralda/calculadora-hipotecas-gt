import { V, Sup, Frac, Op, Eq, Where, MathBlock } from "@/components/math";
import { LIP_SEGMENTS, DEFAULT_RATES, tasaSubsidiada } from "@/lib/mortgage";
import { fmtPct } from "@/lib/format";
import { BackLink } from "./BackLink";

const i = <V>i</V>;
const n = <V>n</V>;
const P = <V>P</V>;

const LIP_EJEMPLO = 300;
const lipMeses = (s) => Math.min(s.hasta, LIP_EJEMPLO) - s.desde + 1;

export function HowItWorks() {
  const r = DEFAULT_RATES;
  return (
    <section id="como-se-calcula" className="content" aria-labelledby="how-title">
      <div className="container prose">
        <h2 id="how-title">¿Cómo se calcula la cuota de un crédito hipotecario?</h2>
        <p className="lead">
          Así se calcula la cuota en la mayoría de cotizaciones de crédito hipotecario en Guatemala. En la calculadora,
          «Ver cálculo» y el botón{" "}
          <span className="fx-sample" aria-hidden="true">ƒ</span> junto a cada resultado muestran la fórmula con tus números.
        </p>

        <div className="steps">
          <article className="step">
            <h3>1. Tasa de interés anual</h3>
            <p>
              En un crédito bancario la tasa que pagas suma el interés del banco, la prima del seguro FHA y el seguro de
              desgravamen. Si tu crédito no tiene seguro del FHA, la prima es 0.
            </p>
            <MathBlock>
              <Eq lhs={<V>r</V>} result={fmtPct(r.tasaReferencia + r.primaFHA + r.seguroDesgravamen)}>
                {fmtPct(r.tasaReferencia)} <Op>+</Op> {fmtPct(r.primaFHA)} <Op>+</Op> {fmtPct(r.seguroDesgravamen)}
              </Eq>
              <Where>interés del banco + prima FHA + seguro de desgravamen (ejemplo)</Where>
            </MathBlock>
          </article>

          <article className="step">
            <h3>2. Cuota nivelada</h3>
            <p>Pagas la misma cuota todos los meses. Es la fórmula de la función PAGO de Excel.</p>
            <MathBlock>
              <Eq lhs={<V>C</V>}>
                <Frac num={<>{P}<Op>·</Op>{i}</>} den={<>1 <Op>−</Op> (1 + {i})<Sup>−{n}</Sup></>} />
              </Eq>
              <Where>
                {P} monto a financiar · {i} tasa anual ÷ 12 · {n} número de cuotas (años × 12)
              </Where>
            </MathBlock>
          </article>

          <article className="step" id="paso-sobre-saldos">
            <h3>3. Cuota sobre saldos</h3>
            <p>
              Abonas el mismo capital cada mes y el interés se cobra sobre lo que aún debes. La primera cuota es más
              alta, pero baja cada mes y pagas menos intereses en total.
            </p>
            <MathBlock>
              <Eq lhs={<V sub={<V>k</V>}>C</V>}>
                <Frac num={P} den={n} /> <Op>+</Op> <V sub={<><V>k</V>−1</>}>S</V><Op>·</Op>{i}
              </Eq>
              <Where>
                <V sub={<><V>k</V>−1</>}>S</V> saldo al terminar el mes anterior
              </Where>
            </MathBlock>
            <BackLink />
          </article>

          <article className="step" id="paso-lip">
            <h3>4. Subsidio de la Ley de Interés Preferencial (LIP)</h3>
            <p>
              El Estado cubre una parte del interés del banco durante los primeros 7 años. La cuota se recalcula al
              inicio de cada período con el saldo pendiente.
            </p>
            <figure className="lip-band">
              <div className="lip-band-bar" aria-hidden="true">
                {LIP_SEGMENTS.map((s, k) => (
                  <span key={s.desde} className={"lip-band-seg lot-t" + k} style={{ width: (lipMeses(s) / LIP_EJEMPLO) * 100 + "%" }} />
                ))}
              </div>
              <div className="lip-band-ticks" aria-hidden="true">
                {[0, 48, 84].map((m) => (
                  <span key={m} style={{ left: (m / LIP_EJEMPLO) * 100 + "%" }}>{m}</span>
                ))}
                <span className="is-end">{LIP_EJEMPLO} meses</span>
              </div>
              <figcaption className="sr-only">Descuento LIP por período en un crédito de ejemplo a 25 años</figcaption>
              <ul className="lip-band-list">
                {LIP_SEGMENTS.map((s, k) => (
                  <li key={s.desde}>
                    <span className={"band-key t" + k} aria-hidden="true" />
                    <span className="lip-band-range">
                      {s.hasta === Infinity ? `Meses ${s.desde} a ${LIP_EJEMPLO}` : `Meses ${s.desde} a ${s.hasta}`}
                    </span>
                    <span>{s.descuento ? `${s.descuento * 100}% del interés del banco` : "Sin descuento"}</span>
                    <b>{fmtPct(tasaSubsidiada(r, s.descuento))}</b>
                  </li>
                ))}
              </ul>
              <p className="lip-band-note">Tasas con el interés de ejemplo de {fmtPct(r.tasaReferencia)}, dibujadas a escala sobre 25 años.</p>
            </figure>
            <BackLink />
          </article>

          <article className="step">
            <h3>5. Seguro de incendio e IUSI</h3>
            <p>Se suman a la cuota cada mes si tu banco los cobra en ella; si pagas el IUSI en la municipalidad, quítalo.</p>
            <MathBlock>
              <Eq lhs={<V>Seguro</V>}>
                <Frac num={<>{P}<Op>×</Op>{fmtPct(r.seguroIncendio)}</>} den={12} />
              </Eq>
              <Eq lhs={<V>IUSI</V>}>
                <Frac num={<>precio sin IVA <Op>×</Op>{fmtPct(r.iusi)}</>} den={12} />
              </Eq>
            </MathBlock>
          </article>

          <article className="step" id="paso-capacidad">
            <h3>6. Capacidad de pago</h3>
            <p>
              Los bancos revisan que la cuota no supere cerca del 30% del ingreso mensual del hogar. La calculadora
              compara tu cuota más alta con tu ingreso.
            </p>
            <BackLink />
          </article>
        </div>
      </div>
    </section>
  );
}
