import { V, Sup, Frac, Op, Eq, Where, MathBlock } from "@/components/math";
import { fmtMoney, fmtNum, fmtPct, fmtTrim, periodLabel } from "@/lib/format";

const i = <V>i</V>;
const n = <V>n</V>;
const P = <V>P</V>;
const r = <V>r</V>;
const C = <V>C</V>;

function pct(v) {
  return fmtTrim(v, 4) + "%";
}

function cuotaNiveladaEq(saldo, tasaAnual, meses, cuota, money, subIndex) {
  const im = tasaAnual / 12;
  const base = fmtTrim(1 + im / 100, 6);
  const S = subIndex ? <V sub={subIndex}>S</V> : P;
  return (
    <>
      <Eq lhs={subIndex ? <V sub={subIndex}>C</V> : C}>
        <Frac num={<>{S}<Op>·</Op>{i}</>} den={<>1 <Op>−</Op> (1 + {i})<Sup>−{subIndex ? <V>k</V> : n}</Sup></>} />
      </Eq>
      <Eq lhs="" result={money(cuota, 2)}>
        <Frac
          num={<>{money(saldo, 2)}<Op>×</Op>{pct(im)}</>}
          den={<>1 <Op>−</Op> {base}<Sup>−{meses}</Sup></>}
        />
      </Eq>
      <Where>
        {subIndex ? <V sub={subIndex}>C</V> : C} = capital + interés de cada mes · {S} = {subIndex ? "saldo al iniciar el tramo" : "monto a financiar"} · {i} = {r} ÷ 12 = {pct(tasaAnual)} ÷ 12 = {pct(im)} ·{" "}
        {subIndex ? <V>k</V> : n} = {meses} {subIndex ? "meses restantes" : "cuotas"}
      </Where>
    </>
  );
}

export function TasaFormula({ result }) {
  const { rates, lipEnabled, tramos } = result;
  return (
    <MathBlock title="Tasa anual">
      <Eq lhs={r} result={fmtPct(result.tasaPlena)}>
        {fmtPct(rates.tasaReferencia)} <Op>+</Op> {fmtPct(rates.primaFHA)} <Op>+</Op> {fmtPct(rates.seguroDesgravamen)}
      </Eq>
      <Where>banco + prima FHA + seguro de desgravamen</Where>
      {lipEnabled
        ? tramos
            .filter((t) => t.descuento > 0)
            .map((t) => (
              <Eq key={t.desde} lhs={<V sub={periodLabel(t.desde, t.hasta, result.nProgramado).replace("Meses ", "")}>r</V>} result={fmtPct(t.tasaAnual)}>
                {fmtPct(result.tasaPlena)} <Op>−</Op> {fmtNum(t.descuento * 100)}% <Op>×</Op> {fmtPct(rates.tasaReferencia)}
              </Eq>
            ))
        : null}
      {lipEnabled ? <Where>El subsidio LIP descuenta un porcentaje del interés del banco.</Where> : null}
    </MathBlock>
  );
}

export function CuotaFormula({ result, moneda }) {
  const money = (v, d) => fmtMoney(v, moneda, d);
  if (result.method === "sobre-saldos") {
    const im = result.tasaInicial / 12;
    return (
      <MathBlock title="Capital + interés, primer mes">
        <Eq lhs={<V sub="1">C</V>}>
          <Frac num={P} den={n} /> <Op>+</Op> {P}<Op>·</Op>{i}
        </Eq>
        <Eq lhs="" result={money(result.cuota, 2)}>
          <Frac num={money(result.principal, 2)} den={result.nProgramado} /> <Op>+</Op> {money(result.principal, 2)}
          <Op>×</Op>{pct(im)}
        </Eq>
        <Where>
          Capital fijo cada mes; el interés se cobra sobre el saldo, así que la cuota baja mes a mes.
        </Where>
      </MathBlock>
    );
  }
  const t = result.tramos[0];
  return (
    <MathBlock title="Capital + interés (cuota nivelada)">
      {cuotaNiveladaEq(result.principal, t.tasaAnual, t.mesesRestantes, t.cuota, money)}
      {result.lipEnabled ? (
        <Where>
          Sin subsidio ({fmtPct(result.tasaPlena)}) la cuota sería {money(result.cuotaSinSubsidio, 2)}.
        </Where>
      ) : null}
    </MathBlock>
  );
}

export function TramoFormula({ tramo, result, moneda }) {
  const money = (v, d) => fmtMoney(v, moneda, d);
  if (result.method === "sobre-saldos") {
    return (
      <MathBlock title={periodLabel(tramo.desde, tramo.hasta, result.nProgramado)}>
        <Eq lhs={<V sub={tramo.desde}>C</V>} result={money(tramo.cuota, 2)}>
          <Frac num={P} den={n} /> <Op>+</Op> <V sub={tramo.desde}>S</V><Op>·</Op>{i}
        </Eq>
        <Where>{i} = {pct(tramo.tasaAnual)} ÷ 12 · cuota del primer mes del tramo</Where>
      </MathBlock>
    );
  }
  return (
    <MathBlock title={periodLabel(tramo.desde, tramo.hasta, result.nProgramado) + " · tasa " + fmtPct(tramo.tasaAnual)}>
      {cuotaNiveladaEq(tramo.saldoInicial, tramo.tasaAnual, tramo.mesesRestantes, tramo.cuota, money, tramo.desde > 1 ? tramo.desde : null)}
      <Where>Más cargos mensuales de {money(result.cargosMensuales, 2)}.</Where>
    </MathBlock>
  );
}

export function CuotaTotalFormula({ result, moneda, title = "Cuota mensual" }) {
  const money = (v) => fmtMoney(v, moneda, 2);
  return (
    <MathBlock title={title}>
      <Eq lhs="Cuota">
        Capital + interés <Op>+</Op> <V>Seguro</V> <Op>+</Op> <V>IUSI</V>
      </Eq>
      <Eq lhs="" result={money(result.cuotaTotal)}>
        {money(result.cuota)} <Op>+</Op> {money(result.seguroIncendioMensual)} <Op>+</Op> {money(result.iusiMensual)}
      </Eq>
    </MathBlock>
  );
}

export function SeguroFormula({ result, moneda }) {
  return (
    <MathBlock title="Seguro de incendio">
      <Eq lhs={<V>Seguro</V>} result={fmtMoney(result.seguroIncendioMensual, moneda, 2)}>
        <Frac num={<>{fmtMoney(result.principal, moneda)}<Op>×</Op>{fmtPct(result.rates.seguroIncendio)}</>} den={12} />
      </Eq>
      <Where>monto a financiar × tasa anual ÷ 12</Where>
    </MathBlock>
  );
}

export function IusiFormula({ result, moneda }) {
  return (
    <MathBlock title="IUSI">
      <Eq lhs={<V>IUSI</V>} result={fmtMoney(result.iusiMensual, moneda, 2)}>
        <Frac num={<>{fmtMoney(result.iusiBase, moneda)}<Op>×</Op>{fmtPct(result.rates.iusi)}</>} den={12} />
      </Eq>
      <Where>base imponible × tasa anual ÷ 12</Where>
    </MathBlock>
  );
}

export function PrincipalFormula({ result, moneda }) {
  return (
    <MathBlock title="Monto a financiar">
      <Eq lhs={P} result={fmtMoney(result.principal, moneda)}>
        {fmtMoney(result.valor, moneda)} <Op>−</Op> {fmtMoney(result.enganche, moneda)}
      </Eq>
      <Where>precio de venta − enganche</Where>
    </MathBlock>
  );
}

export function InteresFormula({ result, moneda }) {
  return (
    <MathBlock title="Intereses totales">
      <Eq lhs="Intereses">
        Cuotas {result.totalAbonos > 0 ? <><Op>+</Op> Abonos </> : null}<Op>−</Op> Monto a financiar
      </Eq>
      <Eq lhs="" result={fmtMoney(result.totalInteres, moneda)}>
        {fmtMoney(result.totalCuotas, moneda)}
        {result.totalAbonos > 0 ? <><Op>+</Op> {fmtMoney(result.totalAbonos, moneda)}</> : null}
        <Op>−</Op> {fmtMoney(result.principal, moneda)}
      </Eq>
      <Where>
        Todo lo que pagas en {result.n} cuotas (sin IUSI ni seguro) menos lo que te prestaron. Mes a mes, el interés es el
        saldo del mes anterior × la tasa mensual.
      </Where>
      {result.lipEnabled ? (
        <Where>Además, el subsidio LIP cubre {fmtMoney(result.totalSubsidio, moneda)} que no pagas tú.</Where>
      ) : null}
    </MathBlock>
  );
}

export function TotalFormula({ result, moneda }) {
  const money = (v) => fmtMoney(v, moneda);
  return (
    <MathBlock title="Total con enganche">
      <Eq lhs={<V>T</V>} result={money(result.totalConEnganche)}>
        {money(result.enganche)} <Op>+</Op> {money(result.totalCuotas)} <Op>+</Op> {money(result.totalCargos)}
        {result.totalAbonos > 0 ? <><Op>+</Op> {money(result.totalAbonos)}</> : null}
      </Eq>
      <Where>enganche + cuotas + IUSI y seguro{result.totalAbonos > 0 ? " + abonos" : ""}</Where>
    </MathBlock>
  );
}

export function CapacidadFormula({ result, moneda, ingreso }) {
  return (
    <MathBlock title="Capacidad de pago">
      <Eq lhs="%" result={result.ratio != null ? fmtNum(result.ratio * 100, 1) + "%" : "—"}>
        <Frac num={fmtMoney(result.cuotaMaxima, moneda, 2)} den={fmtMoney(ingreso, moneda)} />
      </Eq>
      <Where>
        Se usa la cuota más alta del crédito. Recomendado: hasta 30% del ingreso; para eso necesitas{" "}
        {fmtMoney(result.ingresoRecomendado, moneda)} al mes.
      </Where>
    </MathBlock>
  );
}
