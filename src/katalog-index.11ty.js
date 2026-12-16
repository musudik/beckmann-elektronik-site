// Suchindex für die Katalogseite (/our-products/): alle Artikel kompakt als JSON, wird von assets/site.js geladen.
// Format: { h: [Hersteller], g: [Gruppen], a: [[nr, slug, hersteller-index, gruppen-index, beschreibung], …] } (slug leer = keine eigene Seite)
import { katalog } from "./_lib/render.js";
export const data = { permalink: "/katalog-index.json", eleventyExcludeFromCollections: true };
export function render() {
  const artikel = katalog().artikel;
  const h = [...new Set(artikel.map((r) => r.hersteller || ""))], g = [...new Set(artikel.map((r) => r.gruppe || ""))];
  const hi = new Map(h.map((x, i) => [x, i])), gi = new Map(g.map((x, i) => [x, i]));
  const a = artikel.map((r) => {
    const b = r.beschreibung && r.beschreibung.toLowerCase() !== String(r.nr).toLowerCase() ? r.beschreibung : "";
    const slug = r.seite === false ? "" : r.slug;   // leer = keine eigene Seite, Link geht zur Anfrage
    return b ? [r.nr, slug, hi.get(r.hersteller || ""), gi.get(r.gruppe || ""), b] : [r.nr, slug, hi.get(r.hersteller || ""), gi.get(r.gruppe || "")];
  });
  return JSON.stringify({ h, g, a });
}
