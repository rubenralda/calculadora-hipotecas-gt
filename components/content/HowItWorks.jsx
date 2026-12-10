import { V, Sup, Frac, Op, Eq, Where, MathBlock } from "@/components/math";
import { LIP_SEGMENTS, DEFAULT_RATES, tasaSubsidiada } from "@/lib/mortgage";
import { fmtPct } from "@/lib/format";

const i = <V>i</V>;
const n = <V>n</V>;
const P = <V>P</V>;

export function HowItWorks() {
  const r = DEFAULT_RATES;
  return (
    <section id="como-se-calcula" className="content" aria-labelledby="how-title">
      <div className="container prose">
        <h2 id="how-title">¿Cómo se calcula la cuota de un crédito hipotecario?</h2>
        <p className="lead">
          Estos son los mismos pasos que usan el FHA y los bancos en Guatemala. En la calculadora, el botón{" "}
          <span className="fx-sample" aria-hidden="true">ƒ</span> junto a cada resultado muestra la fórmula con tus números.
        </p>

        <div className="steps">
          <article className="step">
            <h3>1. Tasa de interés anual</h3>
            <p>
              En un crédito FHA la tasa que pagas suma el interés del banco, la prima del seguro FHA y el seguro de
              desgravamen.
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

          <article className="step">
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
          </article>

          <article className="step">
            <h3>4. Subsidio de la Ley de Interés Preferencial (LIP)</h3>
            <p>
              El Estado cubre una parte del interés del banco durante los primeros 7 años. La cuota se recalcula al
              inicio de cada período con el saldo pendiente.
            </p>
            <table className="mini-table">
              <caption className="sr-only">Descuento LIP por período con una tasa de ejemplo</caption>
              <thead>
                <tr>
                  <th scope="col">Meses</th>
                  <th scope="col" className="num">Descuento</th>
                  <th scope="col" className="num">Tasa (ejemplo)</th>
                </tr>
              </thead>
              <tbody>
                {LIP_SEGMENTS.map((s) => (
                  <tr key={s.desde}>
                    <th scope="row">{s.hasta === Infinity ? `${s.desde} en adelante` : `${s.desde} a ${s.hasta}`}</th>
                    <td className="num">{s.descuento ? `${s.descuento * 100}% del interés del banco` : "Sin descuento"}</td>
                    <td className="num">{fmtPct(tasaSubsidiada(r, s.descuento))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>

          <article className="step">
            <h3>5. Seguro de incendio e IUSI</h3>
            <p>Se suman a la cuota cada mes.</p>
            <MathBlock>
              <Eq lhs={<V>Seguro</V>}>
                <Frac num={<>{P}<Op>×</Op>{fmtPct(r.seguroIncendio)}</>} den={12} />
              </Eq>
              <Eq lhs={<V>IUSI</V>}>
                <Frac num={<>precio sin IVA <Op>×</Op>{fmtPct(r.iusi)}</>} den={12} />
              </Eq>
            </MathBlock>
          </article>

          <article className="step">
            <h3>6. Capacidad de pago</h3>
            <p>
              Los bancos revisan que la cuota no supere cerca del 30% del ingreso mensual del hogar. La calculadora
              compara tu cuota más alta con tu ingreso.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
