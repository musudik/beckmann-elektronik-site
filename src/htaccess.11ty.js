// /.htaccess für den Hetzner-Webspace (Apache): HTTPS, 301-Weiterleitungen der alten WordPress-Adressen, Komprimierung, Cache.
// Regeln aus data/redirects.csv (Zeilen mit leerem Ziel, "OFFEN" oder Platzhaltern <…> werden übersprungen).
// Alte Artikeladressen /produkt/<slug>/ (auch ?lang=en) gehen an /weiterleitung.php, das die Serienseite kennt.
import { readFileSync } from "node:fs";
import { VORSCHAU } from "./_lib/render.js";
export const data = { permalink: "/.htaccess", eleventyExcludeFromCollections: true };
const re = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LANG_EN = "RewriteCond %{QUERY_STRING} (^|&)lang=en(&|$) [NC]";
export function render() {
  const zeilen = readFileSync(new URL("../data/redirects.csv", import.meta.url), "utf8").split(/\r?\n/).slice(1).filter(Boolean)
    .map((z) => z.split(";")).filter(([alt, neu]) => alt && neu && alt.startsWith("/") && !/[<\s]/.test(alt) && !/[<\s]/.test(neu) && neu.startsWith("/"));
  const regel = ([alt, neu]) => {
    const [pfad, qs] = alt.split("?");
    let p = decodeURIComponent(pfad).replace(/^\//, "").replace(/\/$/, "");
    const muster = p === "" ? "^$" : `^${re(p)}/?$`;
    return (qs === "lang=en" ? LANG_EN + "\n" : "") + `RewriteRule ${muster} ${neu} [R=301,L,QSD]`;
  };
  const en = zeilen.filter(([a]) => a.includes("?lang=en")), de = zeilen.filter(([a]) => !a.includes("?"));
  return `# Automatisch erzeugt von src/htaccess.11ty.js – Änderungen in data/redirects.csv bzw. dort vornehmen, nicht auf dem Server.
${VORSCHAU ? "# Vorschau-Build\n" : ""}Options -Indexes
DirectorySlash On
AddDefaultCharset utf-8
ErrorDocument 404 /404.html

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/css text/xml application/javascript application/json image/svg+xml
</IfModule>
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType text/html "access plus 0 seconds"
  ExpiresByType application/json "access plus 1 day"
  ExpiresByType text/css "access plus 1 week"
  ExpiresByType application/javascript "access plus 1 week"
  ExpiresByType image/svg+xml "access plus 1 month"
  ExpiresByType image/png "access plus 1 month"
  ExpiresByType image/jpeg "access plus 1 month"
  ExpiresByType font/woff2 "access plus 1 year"
  ExpiresByType video/mp4 "access plus 1 month"
</IfModule>

RewriteEngine On

# Nur https und ohne www
RewriteCond %{HTTPS} off [OR]
RewriteCond %{HTTP_HOST} ^www\\. [NC]
RewriteRule ^ https://beckmann-elektronik.de%{REQUEST_URI} [R=301,L,NE]

# Daten der Artikel-Weiterleitung nicht direkt abrufbar
RewriteRule ^_weiterleitung/ - [F,L]

# Alte Artikeladressen: /produkt/<slug>/?lang=en und /produkt/<slug>/ ohne eigene Seite -> weiterleitung.php (301 auf Artikel- bzw. Serienseite)
${LANG_EN}
RewriteRule ^produkt/([^/]+)/?$ /weiterleitung.php?s=$1&l=en [L,QSD]
RewriteCond %{REQUEST_FILENAME} !-d
RewriteCond %{REQUEST_FILENAME} !-f
RewriteRule ^(en/)?produkt/([^/]+)/?$ /weiterleitung.php?s=$2&l=$1 [L,QSD]

# Einzelne alte Adressen, englisch (?lang=en) – aus data/redirects.csv
${en.map(regel).join("\n")}

# Alle übrigen englischen Adressen: /<pfad>/?lang=en -> /en/<pfad>/
${LANG_EN}
RewriteCond $1 !^en(/|$)
RewriteRule ^(.*)$ /en/$1 [R=301,L,QSD]

# Einzelne alte Adressen, deutsch – aus data/redirects.csv
${de.map(regel).join("\n")}
`;
}
