import { SITE } from "@/lib/site";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-legal">
          <p>
            Los resultados de esta simulación son aproximados y pueden variar al momento de solicitar el crédito. No
            constituyen una oferta de crédito. Las tasas, seguros, comisiones y condiciones reales dependen de cada
            entidad financiera, del FHA y de tu perfil crediticio.
          </p>
          <p>
            {SITE.name} es una herramienta independiente y gratuita; no está afiliada al FHA, al CHN ni a ningún banco.
          </p>
        </div>
        <p className="footer-copy">
          © {year} <a href="https://rubenralda.github.io">Ruben Ralda</a>
        </p>
      </div>
    </footer>
  );
}
