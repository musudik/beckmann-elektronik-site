// Eleventy-Konfiguration: baut aus content/*.json + src/ echte HTML-Seiten nach _site/
// Seitenaufbau: src/_lib/render.js · Seitenliste: src/_data/seiten.js · Browser-Skripte: assets/site.js, motion.js, story.js
export default function (eleventyConfig) {
  // Dateien unverändert übernehmen (illus.js wird nur beim Bauen gebraucht, nicht im Browser)
  eleventyConfig.addPassthroughCopy("assets", { filter: (p) => !/(^|[\\/])illus\.js$/.test(p) });
  eleventyConfig.addPassthroughCopy("admin");   // Sveltia CMS unter /admin/
  // PHP-Skripte für den Hetzner-Webspace: Kontaktformular und Weiterleitung alter Artikeladressen
  eleventyConfig.addPassthroughCopy({ "server/kontakt.php": "kontakt.php", "server/weiterleitung.php": "weiterleitung.php" });
  // Neu bauen, wenn das CMS eine Inhaltsdatei speichert oder sich eine Zeichnung ändert
  eleventyConfig.addWatchTarget("./content/");
  eleventyConfig.addWatchTarget("./assets/story.js");
  eleventyConfig.addWatchTarget("./assets/illus.js");
  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    templateFormats: ["11ty.js"]
  };
}
