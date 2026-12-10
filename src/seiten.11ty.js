// Eine HTML-Datei je Eintrag in src/_data/seiten.js (Seiten, Blog, Stellen, Produkte, 404)
import { renderPage } from "./_lib/render.js";
export const data = {
  pagination: { data: "seiten", size: 1, alias: "p", addAllPagesToCollections: true },
  permalink: (d) => d.p.url,
  eleventyComputed: { title: (d) => d.p.titel }
};
export function render(d) { return renderPage(d.p); }
