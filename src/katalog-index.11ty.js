// Suchindex für die Katalogseite (/our-products/): alle Artikel kompakt als JSON, wird von assets/site.js erst beim Suchen geladen.
// Format: { h: [Hersteller], g: [Produktgruppen-IDs], p: [[Seitenname, h, g, URL de, URL en]], a: [[Artikelnummer, p, slug, eigeneSeite, Beschreibung]] }
// p = Serien- bzw. Teilseite des Artikels (-1 = keine); slug leer = wie die Artikelnummer; Link = eigene Seite oder Zeile auf der Serienseite
import { katalog, indexDaten } from "./_lib/render.js";
export const data = { permalink: "/katalog-index.json", eleventyExcludeFromCollections: true };
export function render() {
  return JSON.stringify(indexDaten());
}
