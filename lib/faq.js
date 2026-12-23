const BASE_FAQ = [
  {
    q: "¿Cómo se calcula la cuota de un crédito hipotecario FHA en Guatemala?",
    a: "Se suma el interés del banco, la prima del seguro FHA (1%) y el seguro de desgravamen (0.26%) para obtener la tasa anual. Con esa tasa se calcula la cuota nivelada con la fórmula C = P·i / (1 − (1+i)^−n), donde P es el monto a financiar, i la tasa mensual y n el número de cuotas. A esa cuota se agrega el seguro de incendio y, si aplica, el IUSI.",
  },
  {
    q: "¿Qué es la Ley de Interés Preferencial (LIP) y cuánto baja mi cuota?",
    a: "Es un subsidio del Estado para vivienda que reduce la tasa de interés: se descuenta el 40% del interés del banco durante los meses 1 a 48 y el 30% durante los meses 49 a 84. Por ejemplo, con 6% del banco la tasa total pasa de 7.26% a 4.86% y luego a 5.46%. La cuota se recalcula al inicio de cada período, por eso sube en el mes 49 y en el mes 85.",
  },
  {
    q: "¿Qué es Mi Primera Casa (Mi Primera Vivienda) y qué tasa tiene?",
    a: "Es el crédito «Mi Primera Casa» del CHN, que muchos buscan como Mi Primera Vivienda, para quien compra su primera vivienda en un proyecto elegible del FHA. Según el CHN, la tasa es fija: 5% si el precio de venta es de hasta 91 salarios mínimos y 5.5% hasta 170 salarios mínimos, con el seguro del FHA incluido. El tramo depende del precio de venta, no del monto del crédito. Piden no tener otro inmueble, ingresos de 1 a 6 salarios mínimos y un enganche de al menos 5%. Confirma las condiciones vigentes con el CHN.",
  },
  {
    q: "¿Qué es mejor: cuota nivelada o sobre saldos?",
    a: "En la cuota nivelada pagas siempre lo mismo, pero al inicio la mayor parte es interés. En el sistema sobre saldos abonas el mismo capital cada mes y pagas interés solo sobre lo que debes: la primera cuota es más alta, baja mes a mes y en total pagas menos intereses. La calculadora muestra la diferencia exacta para tu caso.",
  },
  {
    q: "¿Qué incluye la cuota mensual?",
    a: "Capital e intereses, el seguro de incendio (tasa anual sobre el monto financiado, dividida entre 12) y el IUSI si el banco lo cobra en la cuota. La prima FHA y el seguro de desgravamen ya forman parte de la tasa de interés.",
  },
  {
    q: "¿Cuánto enganche necesito?",
    a: "Depende del banco y del programa, pero es común que se pida al menos un 5% del precio de la vivienda. Un enganche mayor reduce el monto a financiar, la cuota y los intereses totales.",
  },
  {
    q: "¿Cuánto debo ganar para que me aprueben el crédito?",
    a: "Como referencia, la cuota no debería pasar del 30% del ingreso mensual del hogar. La calculadora compara tu cuota más alta con tu ingreso y te dice el ingreso sugerido para esa cuota.",
  },
  {
    q: "¿Conviene hacer abonos a capital?",
    a: "Sí, cada abono reduce el saldo sobre el que se cobran intereses. Puedes elegir que el abono reduzca el plazo (terminas antes y ahorras más intereses) o la cuota (pagas menos cada mes). En la tabla de amortización puedes escribir un abono en cualquier mes y ver el ahorro.",
  },
];

export function faqItems({ cloud }) {
  return [
    ...BASE_FAQ,
    {
      q: "¿Dónde se guardan mis datos?",
      a: cloud
        ? "Tus cálculos y escenarios se guardan en tu navegador. Si inicias sesión con Google puedes guardarlos en tu cuenta para recuperarlos en otro dispositivo."
        : "Tus cálculos y escenarios se guardan solo en tu navegador; no se envían a ningún servidor.",
    },
  ];
}
