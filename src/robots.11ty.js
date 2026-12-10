import { VORSCHAU } from "./_lib/render.js";
export const data = { permalink: "/robots.txt", eleventyExcludeFromCollections: true };
/* Auf der Vorschau-Adresse alles sperren, live nur /admin/ */
export function render() {
  return VORSCHAU ? "User-agent: *\nDisallow: /\n"
    : "User-agent: *\nDisallow: /admin/\n\nSitemap: https://beckmann-elektronik.de/sitemap.xml\n";
}
