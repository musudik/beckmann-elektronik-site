// Daten für /weiterleitung.php: welche alte Artikeladresse /produkt/<slug>/ wohin führt (aus content/katalog.json).
// Eine PHP-Datei je Anfangsbuchstaben-Paar, damit pro Aufruf nur ein kleiner Teil geladen wird.
import { weiterleitungDaten } from "./_lib/render.js";
let D = null;
const daten = () => D || (D = weiterleitungDaten());
const php = (v) => typeof v === "number" ? String(v) : Array.isArray(v) ? "[" + v.map(php).join(",") + "]"
  : typeof v === "object" ? "[" + Object.entries(v).map(([k, x]) => php(k) + "=>" + php(x)).join(",") + "]"
  : "'" + String(v).replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
export const data = {
  /* Dateiliste aus src/_data/weiterleitungTeile.js: "seiten" plus alle Teile */
  pagination: { data: "weiterleitungTeile", size: 1, alias: "teil" },
  permalink: (d) => `/_weiterleitung/${d.teil}.php`,
  eleventyExcludeFromCollections: true
};
export function render({ teil }) {
  const d = daten();
  return "<?php return " + php(teil === "seiten" ? d.seiten : d.teile[teil]) + ";\n";
}
