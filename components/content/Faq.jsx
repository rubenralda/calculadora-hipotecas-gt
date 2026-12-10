export function Faq({ items }) {
  return (
    <section id="preguntas" className="content content-alt" aria-labelledby="faq-title">
      <div className="container prose">
        <h2 id="faq-title">Preguntas frecuentes</h2>
        <div className="faq">
          {items.map((item) => (
            <details key={item.q} className="faq-item">
              <summary>
                <h3>{item.q}</h3>
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
