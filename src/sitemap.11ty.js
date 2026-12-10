// sitemap.xml mit Sprachalternativen (hreflang) – nur indexierbare Seiten
const DOMAIN = "https://beckmann-elektronik.de";
const x = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
export const data = { permalink: "/sitemap.xml", eleventyExcludeFromCollections: true };
export function render({ seiten }) {
  const alt = (p) => ["de", "en"].filter((l) => p.alt[l]).map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${DOMAIN}${x(p.alt[l])}"/>`)
    .concat(p.alt.de ? [`<xhtml:link rel="alternate" hreflang="x-default" href="${DOMAIN}${x(p.alt.de)}"/>`] : []).join("");
  return `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${seiten.filter((p) => p.art !== "404" && !p.noindex).map((p) => `<url><loc>${DOMAIN}${x(p.url)}</loc>${alt(p)}</url>`).join("\n")}
</urlset>
`;
}
