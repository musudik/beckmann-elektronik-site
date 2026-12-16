// Teil-Sitemaps /sitemap-1.xml, /sitemap-2.xml … (siehe sitemap.11ty.js)
const DOMAIN = "https://beckmann-elektronik.de";
export const TEIL = 20000; // Adressen je Datei (Google erlaubt 50.000 bzw. 50 MB)
export const indexierbar = (seiten) => seiten.filter((p) => p.art !== "404" && !p.noindex);
const x = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
export const data = {
  pagination: { data: "seiten", size: TEIL, alias: "teil", before: indexierbar },
  permalink: (d) => `/sitemap-${d.pagination.pageNumber + 1}.xml`,
  eleventyExcludeFromCollections: true
};
export function render({ teil }) {
  const alt = (p) => ["de", "en"].filter((l) => p.alt[l]).map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${DOMAIN}${x(p.alt[l])}"/>`)
    .concat(p.alt.de ? [`<xhtml:link rel="alternate" hreflang="x-default" href="${DOMAIN}${x(p.alt.de)}"/>`] : []).join("");
  return `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${teil.map((p) => `<url><loc>${DOMAIN}${x(p.url)}</loc>${alt(p)}</url>`).join("\n")}
</urlset>
`;
}
