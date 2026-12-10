import { CalculatorProvider, Calculator } from "@/components/calculator";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Hero, HowItWorks, Faq, JsonLd } from "@/components/content";
import { cloudEnabled } from "@/lib/cloud";
import { faqItems } from "@/lib/faq";

export default function Home() {
  const faq = faqItems({ cloud: cloudEnabled });
  return (
    <CalculatorProvider>
      <SiteHeader />
      <main id="contenido">
        <Hero />
        <Calculator />
        <HowItWorks />
        <Faq items={faq} />
      </main>
      <SiteFooter />
      <JsonLd faq={faq} />
    </CalculatorProvider>
  );
}
