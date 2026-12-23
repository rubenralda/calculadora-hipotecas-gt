// Marca: una casa sobre la barra de su cuota, con el interés en ocre y el capital en verde, como en la calculadora.
export function LogoMark({ size = 28 }) {
  return (
    <svg className="logo" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="30" height="30" rx="2" className="logo-frame" />
      <path d="M7 15.5 16 7.5l9 8" className="logo-roof" />
      <rect x="8" y="18.5" width="10" height="6" className="logo-int" />
      <rect x="18" y="18.5" width="6" height="6" className="logo-cap" />
    </svg>
  );
}
