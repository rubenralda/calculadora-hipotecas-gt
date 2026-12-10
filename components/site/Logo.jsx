export function LogoMark({ size = 30 }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="#F5B301" />
      <path d="M16 6.5 5.5 15.2h3v10.3h15V15.2h3L16 6.5Z" fill="#0B2552" />
      <path d="M13 25.5v-6h6v6" fill="#F5B301" />
    </svg>
  );
}
