export function Sheet({ label, children }) {
  return (
    <div className="sheet" role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}
