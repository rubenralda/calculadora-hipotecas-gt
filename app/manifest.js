import { SITE, withBase } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest() {
  return {
    name: SITE.name,
    short_name: SITE.shortName,
    description: SITE.description,
    lang: "es-GT",
    start_url: withBase("/"),
    scope: withBase("/"),
    display: "standalone",
    background_color: "#f2f4ef",
    theme_color: "#1f3a33",
    icons: [
      { src: withBase("/icon.svg"), sizes: "any", type: "image/svg+xml" },
      { src: withBase("/apple-icon.png"), sizes: "180x180", type: "image/png", purpose: "any" },
    ],
  };
}
