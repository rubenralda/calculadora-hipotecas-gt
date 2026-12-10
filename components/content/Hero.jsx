const POINTS = ["Gratis y sin registro", "FHA, LIP y Mi primera vivienda", "Cuota nivelada o sobre saldos", "Cada fórmula a la vista"];

export function Hero() {
  return (
    <section id="inicio" className="hero" aria-labelledby="hero-title">
      <div className="container hero-inner">
        <h1 id="hero-title" className="hero-title">Calculadora de cuota hipotecaria en Guatemala</h1>
        <p className="hero-sub">
          Calcula cuánto pagarás al mes por tu casa con un crédito FHA, con subsidio de la Ley de Interés Preferencial o
          con tu banco. Incluye seguro de incendio, IUSI, tabla de amortización y abonos a capital.
        </p>
        <ul className="hero-points">
          {POINTS.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
