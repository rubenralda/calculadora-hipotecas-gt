// Ícono de quitar: dos trazos de 1.6 px, del mismo grosor que el resto de los íconos dibujados.
export function CloseIcon({ size = 10 }) {
  return (
    <svg viewBox="0 0 10 10" width={size} height={size} aria-hidden="true" focusable="false">
      <path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" fill="none" />
    </svg>
  );
}
