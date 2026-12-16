// Sitemap: /sitemap.xml ist ein Index, die Adressen stehen in /sitemap-1.xml, /sitemap-2.xml … (max. 50.000 je Datei erlaubt).
// Nur indexierbare Seiten (ohne 404 und ohne noindex-Artikelseiten), mit Sprachalternativen (hreflang).
import { indexierbar, TEIL } from "./sitemap-teil.11ty.js";
const DOMAIN = "https://beckmann-elektronik.de";
export const data = { permalink: "/sitemap.xml", eleventyExcludeFromCollections: true };
export function render({ seiten }) {
  const n = Math.max(1, Math.ceil(indexierbar(seiten).length / TEIL));
  return `<?xml version="1.0" encoding="utf-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Array.from({ length: n }, (_, i) => `<sitemap><loc>${DOMAIN}/sitemap-${i + 1}.xml</loc></sitemap>`).join("\n")}
</sitemapindex>
`;
}
