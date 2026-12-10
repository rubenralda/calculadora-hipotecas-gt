import { SITE } from "@/lib/site";
import { AccountMenu } from "@/components/account/AccountMenu";
import { LogoMark } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  { href: "#calculadora", label: "Calculadora" },
  { href: "#como-se-calcula", label: "¿Cómo se calcula?" },
  { href: "#preguntas", label: "Preguntas frecuentes" },
];

export function SiteHeader() {
  return (
    <header className="site-header">
      <a className="skip-link" href="#calculadora">Ir a la calculadora</a>
      <div className="container header-inner">
        <a className="brand" href="#inicio" aria-label={SITE.name + ", inicio"}>
          <LogoMark />
          <span className="brand-name">
            Calculadora <b>Hipotecaria</b> <span className="brand-gt">GT</span>
          </span>
        </a>
        <nav className="nav" aria-label="Secciones">
          {NAV.map((item) => (
            <a key={item.href} href={item.href}>{item.label}</a>
          ))}
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
