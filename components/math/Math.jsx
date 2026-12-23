export function V({ children, sub }) {
  return (
    <span className="m-var">
      {children}
      {sub != null ? <sub className="m-sub">{sub}</sub> : null}
    </span>
  );
}

export function Sup({ children }) {
  return (
    <sup className="m-sup">
      <span className="sr-only"> elevado a </span>
      {children}
    </sup>
  );
}

export function Frac({ num, den }) {
  return (
    <span className="m-frac">
      <span className="m-num">{num}</span>
      <span className="sr-only"> dividido entre </span>
      <span className="m-den">{den}</span>
    </span>
  );
}

export function Op({ children }) {
  return <span className="m-op">{children}</span>;
}

export function Eq({ lhs, children, result }) {
  return (
    <div className="m-eq">
      <span className="m-lhs">{lhs}</span>
      <span className="m-rel">=</span>
      <span className="m-rhs">
        {children}
        {result != null ? (
          <>
            <span className="m-rel">=</span>
            <strong className="m-result">{result}</strong>
          </>
        ) : null}
      </span>
    </div>
  );
}

export function Where({ children }) {
  return <div className="m-where">{children}</div>;
}

export function MathBlock({ title, children }) {
  return (
    <div className="m-block">
      {title ? <div className="m-title">{title}</div> : null}
      {children}
    </div>
  );
}
