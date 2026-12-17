# Beckmann Elektronik – neue Website (statisch, JSON-gesteuert)

Die Website besteht aus festen Dateien. Es gibt keinen Server, keine Datenbank und kein WordPress.
**Alle Texte, Bilder, Ansprechpartner, Jobs und Blogbeiträge stehen in JSON-Dateien im Ordner `content/`.**
Wer Inhalte ändern will, ändert nur diese Dateien. Am Programmcode (`src/`, `assets/`) muss nichts angepasst werden.

Aus den JSON-Dateien baut **Eleventy** fertige HTML-Seiten mit echten Adressen (z. B. `/contacts/`, `/en/contacts/`, Serienseiten `/supplier/<hersteller>/<serie>/`; dieselben Adressen wie auf der alten WordPress-Seite, wo es sie noch gibt) in den Ordner `_site/`. Alle Texte stehen direkt im HTML; JavaScript sorgt nur noch für Animationen, Filter, Suche und Formular. Einrichtung und Start: siehe `SETUP-LOCAL.md` (`npm install`, dann `npm start`).

## Ordnerübersicht

| Datei | Was steht drin |
|---|---|
| `content/site.json` | Firmendaten (Adresse, Telefon, E-Mail), Menü, Fußzeile, Newsletter, Formular-Einstellungen, Liste aller Seiten (`pfad` = interner Name, `url` = Adresse der Seite) |
| `content/seiten/*.json` | Je eine Datei pro Seite (Startseite, Hersteller, Produkte, Kontakt, Impressum …); `titel` und `beschreibung` werden Seitentitel und Meta-Description für Google |
| `content/bausteine.json` | Blöcke, die auf mehreren Seiten vorkommen (z. B. die Meilenstein-Zahlen) |
| `content/produktwissen.json` | Beschreibungen der 25 Produktgruppen (Produkte-Seite und FAQ) |
| `content/jobs.json` | Stellenanzeigen |
| `content/blog.json` | Blogbeiträge |
| `content/katalog.json` | Alle ~227.000 Artikel mit Serie, Produktgruppe und Beschreibung (wird per Skript aus der Produktliste erzeugt, siehe unten) |
| `content/serien.json` | Eine Zeile je Serie (~2.000); Anzeigename und Einleitung dürfen geändert werden |
| `content/produktgruppen.json` | Die 8 Produktgruppen-Seiten unter `/our-products/<slug>/` mit Untergruppen (auch im CMS) |
| `content/en/` | Englische Fassung: `site.json` (Menü, Fußzeile, Formular), alle Seiten in `seiten/`, dazu `blog.json`, `jobs.json`, `produktwissen.json`, `bausteine.json` |
| `src/` | Eleventy: `src/_lib/render.js` baut aus den Abschnitten das HTML, `src/_data/seiten.js` listet alle Seiten, dazu Sitemap (`sitemap*.11ty.js`), `robots.txt` und der Katalog-Suchindex (`katalog-index.11ty.js`). Normalerweise nicht anfassen. |
| `assets/` | Design (`style.css`), Browser-Helfer (`site.js`), Animationen (`motion.js`, `story.js`), Illustrationen (`illus.js`, werden beim Bauen eingesetzt) und die Schrift Source Sans 3 (lokal, ohne Google-Server). Normalerweise nicht anfassen. |
| `assets/bilder/`, `assets/hersteller/`, `assets/dokumente/` | Fotos, Hersteller-Logos und PDFs (Line Card, ISO-Zertifikat), aus dem OneDrive-Ordner übernommen und verkleinert |
| `tools/serien_import.py` | Baut `katalog.json` und `serien.json` aus der Produktliste (Excel) |
| `tools/beschreibungen_export.py` | Holt die Artikelbeschreibungen aus dem alten Shop (für `serien_import.py`) |
| `server/` | PHP für den Hetzner-Webspace: `kontakt.php` (Formular) und `weiterleitung.php` (alte Artikeladressen) |
| `tools/cms_config.py` | Erzeugt `admin/config.yml` (Aufbau des CMS). Änderungen am CMS nur hier, dann `python3 tools/cms_config.py` |
| `admin/` | Sveltia CMS unter `/admin/`; `config.yml` wird erzeugt, nicht von Hand bearbeiten |

## Bearbeiten im CMS (/admin/)

Das CMS unter `…/admin/` zeigt dieselbe Ordnung wie `content/`:

| Bereich im CMS | Datei(en) |
|---|---|
| **Seiten** (Startseite, Hersteller, Produkte, Lösungen, Über uns, Blog-, Kontakt-, Karriere-Übersicht, FAQ) | `content/seiten/<name>.json` |
| **Rechtliches** (Impressum, Datenschutz, AGB, Rechtliche Hinweise, Barrierefreiheit) | `content/seiten/<name>.json` |
| **Blog** | `content/blog.json` |
| **Karriere** | `content/jobs.json` |
| **Produktwissen / FAQ** | `content/produktwissen.json` |
| **Bausteine** | `content/bausteine.json` |
| **Einstellungen** (Firma, Menü, Fußzeile, Newsletter, Formular, Adressen) | `content/site.json` |

Jeder Eintrag hat links **Deutsch** und rechts **Englisch** (gespeichert in `content/…` bzw. `content/en/…`). „Translate“ übersetzt ein Feld vorab, danach bitte prüfen. Jede Seite besteht aus **Abschnitten**; ihre Reihenfolge im CMS ist die Reihenfolge auf der Seite, mit „+“ kommen neue Abschnitte dazu (nur die Typen, die auf diese Seite passen). „View on Live Site“ öffnet die Seite in der Vorschau.

**Anmelden:** online mit einem GitHub-Token (Fine-grained, nur dieses Repository, „Contents: Read and write“) über „Sign In Using Access Token“. Jedes Speichern ist ein Commit auf `main`; die Vorschau ist nach ca. 2 Minuten aktuell. Lokal (`npm start`, dann `localhost:8080/admin/` in Chrome/Edge) geht es ohne Token mit „Work with Local Repository“. Vor lokaler Arbeit immer `git pull`, damit CMS-Änderungen nicht überschrieben werden.

**CMS anpassen (Entwickler):** `tools/cms_config.py` beschreibt jeden Abschnitt-Typ genau einmal (dieselben Namen wie in `src/_lib/render.js`), jede Seite nennt ihre erlaubten Typen. Nach Änderungen `python3 tools/cms_config.py` ausführen. Kommt ein neues Feld dazu, einmal `python3 tools/cms_config.py --ordnen` laufen lassen: Das bringt die JSON-Dateien in die Reihenfolge, in der das CMS speichert, damit Git-Diffs nach einer CMS-Änderung nur die geänderte Zeile zeigen (Inhalt bleibt gleich). Leere optionale Felder speichert das CMS nicht; der Code geht damit um.

Der Artikelkatalog (`content/katalog.json`, ca. 227.000 Artikel) ist bewusst **nicht** im CMS; er wird per Skript aus der Produktliste erzeugt. Im CMS stehen nur die Produktgruppen (Namen, URL-Teile, Einleitungstexte).

## So ist eine Seite aufgebaut

Jede Seite ist eine Liste von Abschnitten (`abschnitte`). Jeder Abschnitt hat einen `typ`, der bestimmt, wie er aussieht:

```json
{
  "titel": "Über uns",
  "abschnitte": [
    { "typ": "seitenkopf", "titel": "Über uns", "text": "Seit 1991 …" },
    { "typ": "text", "titel": "Unsere Geschichte", "text": "Erster Absatz\n\nZweiter Absatz" }
  ]
}
```

Abschnitte kann man **verschieben** (Reihenfolge in der Liste ändern), **löschen** (Block entfernen) oder **kopieren** (Block duplizieren und Text anpassen).

Verfügbare Typen: `hero`, `logoband`, `mehrwert`, `kompetenzen`, `arbeitsweise`, `ansprechpartner`, `seitenkopf`, `teaser`, `kategorien`, `schritte`, `zahlen`, `baustein`, `hersteller`, `produktwissen`, `katalog`, `bild-text`, `karten`, `text`, `fakten`, `zeitleiste`, `personen`, `kontakt-formular`, `jobs`, `blog-liste`, `blog-vorschau`, `rechtstext`.
Am einfachsten schaut man sich einen vorhandenen Abschnitt desselben Typs an und kopiert ihn.

## Textformat in Absätzen

In allen längeren Texten gilt:

- Leerzeile (`\n\n`) = neuer Absatz, einfacher Umbruch (`\n`) = neue Zeile
- `## Überschrift` = Zwischenüberschrift, `### Überschrift` = kleinere Überschrift
- `- Punkt` = Aufzählungspunkt
- Web-Adressen und E-Mail-Adressen werden automatisch zu Links

## Startseite: Animation „Der Weg des Stroms“

Die Animation im Kopfbereich (unverändert, eigene Schrift Chakra Petch) zoomt in fünf Schritten immer tiefer hinein: Kraftwerk → Netz mit drei Transformatoren → Haus (Zähler, Sicherungen, Lichtschalter) → Fernseher und Radio → Platine im Netzteil. (Zwei weitere Zeichnungen, `bauteile` und `bilanz`, sind in `assets/story.js` vorhanden, aber nicht eingebunden.) Die Leiste „Leistung unterwegs“ zeigt, wie viel von den 100 W aus dem Kraftwerk noch übrig ist.
Alle Texte stehen in `content/seiten/start.json` beim Abschnitt `hero` unter `szenen`:

- `titel` (Reiter), `ueberschrift`, `text`, `bauteile` (Links zum Produktbereich)
- `werte`: je Anzeige `label`, `von`, `bis`, `einheit`, optional `nachkomma`. Die Zahl läuft während des Schritts von `von` nach `bis`. `stufen` lässt sie stattdessen in Sprüngen laufen (z. B. 380.000 → 110.000 → 20.000 → 230 V). `"leistung": true` steuert die Leiste „Leistung unterwegs“.
- Szene `bilanz`: unter `bilanz` stehen Startwert, die einzelnen Verluste und die Beschriftung. Die Grafik und der Endwert werden daraus berechnet.
- `typ` legt die Zeichnung fest (`kraftwerk`, `umspannung`, `haus`, `geraet`, `platine`, `bauteile`, `bilanz`) und sollte nicht geändert werden. Szenen lassen sich weglassen oder umsortieren. `zoom` ist der Punkt, in den beim Weiterschalten hineingezoomt wird.
- Die kleinen Beschriftungen in den Zeichnungen (z. B. „Zähler“) stehen in `assets/story.js`.

## Startseite: Aufbau

Reihenfolge in `content/seiten/start.json`: Kopfbereich mit Animation und Artikelnummer-Suche (`hero`, Feld `suche`), Hersteller-Logos (`logoband`), Ihr Mehrwert (`mehrwert`, 4 Karten), Produktportfolio (`kategorien`, aufklappbar), Was wir erreicht haben (`kompetenzen`), So arbeiten wir (`arbeitsweise`, 6 Schritte), Publikationen (`blog-vorschau`) und Ansprechpartner (`ansprechpartner`).

- **Hersteller-Logos:** kommen automatisch aus `content/seiten/hersteller.json` (Feld `logo`). Neuer Hersteller = dort eintragen, Logo als PNG in `assets/hersteller/` legen.
- **Mehrwert-Karten und Publikationen:** Das Feld `illustration` wählt die Zeichnung (`markt`, `engineering`, `logistik`, `hersteller`, `nachwuchs`, `hybrid`, `lieferkette`). Blogbeiträge ohne `illustration` zeigen ihr Foto (`bild`).
- **Produktportfolio:** Die erste Gruppe ist aufgeklappt. `bild` zeigt ein Foto neben den Kategorien.
- **Ansprechpartner:** Name, Funktion, Foto, Telefon und E-Mail direkt im Abschnitt `ansprechpartner`.
- **Karriere-Button:** In `content/site.json` hat der Menüpunkt `"hervorgehoben": true` und erscheint deshalb orange.

## Logo und Browser-Symbol (Favicon)

- `assets/favicon.svg` ist das Browser-Symbol (Logo-Zeichen auf Dunkelblau), `assets/icon-32.png` die Ersatzgröße für ältere Browser, `assets/icon-180.png` das Symbol für iPhone/iPad.
- Beim Laden und beim Zurückkehren in den Tab läuft ein kurzer Lichtimpuls über das Symbol (Chrome, Edge, Firefox; Safari zeigt es ohne Bewegung). Das Logo oben links bekommt alle paar Sekunden einen Lichtreflex. Beides ist aus, wenn „Bewegung reduzieren“ eingestellt ist.

## Deutsch und Englisch

Die **Adressen sind dieselben wie auf der alten WordPress-Seite**: deutsch z. B. `/suppliers/`, `/about/`, `/contacts/`, `/agb/`, Blogbeiträge unter `/<slug>/`, Stellen unter `/job/<slug>/`, Herstellerseiten unter `/supplier/<slug>/`, Produkte unter `/produkt/<slug>/`. Englisch steht `/en` davor, gefolgt von der alten englischen Adresse ohne `?lang=en` (z. B. `/en/suppliers/`, `/en/terms-and-conditions/`); alte `?lang=en`-Adressen werden später per 301 dorthin umgeleitet. Ausnahme: die Karriereseite heißt `/karriere/` statt der alten kyrillischen Adresse. Die Adresse jeder Seite steht in `content/site.json` bzw. `content/en/site.json` unter `seiten` → `url`, die Muster für Blog, Stellen und Produkte unter `url_muster`. Englische Blogbeiträge und Stellen haben eigene slugs; das Feld `uebersetzung_von` nennt den deutschen slug, damit Sprachumschalter und hreflang die richtige Seite finden. Der Schalter DE | EN oben rechts führt zur selben Seite in der anderen Sprache; jede Seite nennt ihre Sprachfassungen per `hreflang`.

Links in den JSON-Dateien schreibt man weiter in der kurzen Form `#/kontakt`, `#/produkte`, `#/blog/<slug>` usw. Beim Bauen werden sie automatisch zur richtigen Adresse der jeweiligen Sprache (`/contacts/` bzw. `/en/contacts/`). Alle Seiten haben eine englische Fassung in `content/en/` mit **gleichem Dateinamen und gleichem Aufbau** wie die deutsche Datei:

- `content/en/site.json` – Menü, Fußzeile, Newsletter, Kontaktformular; unter `seiten` zeigt jede `datei` auf `content/en/seiten/…`
- `content/en/seiten/*.json` – alle Seiten (Start, Hersteller, Produkte, Lösungen, Über uns, Blog, Kontakt, Karriere, FAQ, Impressum, Datenschutz, AGB, Rechtliche Hinweise, Barrierefreiheit)
- `content/en/blog.json`, `jobs.json`, `produktwissen.json`, `bausteine.json` – Blogartikel, Stellen, Produktbeschreibungen, Meilensteine

**Wichtig:** Wer einen deutschen Text ändert (z. B. eine neue Stelle in `content/jobs.json`), muss die englische Datei mit ändern. Fehlt eine englische Datei, zeigt die Seite automatisch den deutschen Text. `slug`, Bilder und Datum bleiben in beiden Sprachen gleich.

Der Artikelkatalog hat deutsche Beschreibungen (fast nur WIMA) und englische (alle Artikel); jede Sprache zeigt ihre, sonst die andere. Gruppen- und Untergruppennamen stehen in `content/produktgruppen.json` in beiden Sprachen. AGB, Datenschutz und Barrierefreiheit auf Englisch sind Höflichkeitsübersetzungen; rechtlich gilt die deutsche Fassung (steht als Hinweis auf den Seiten).

## Startseite: Kennzahlen und Produktkacheln

- Die vier Kennzahlen unten im großen Kopfbereich stehen in `content/seiten/start.json` beim Abschnitt `hero` unter `kennzahlen` (`wert` und `label`). Zahlen zählen beim Laden automatisch hoch; Zusätze wie `+` oder ` h` bleiben stehen.
- Die Produktkacheln kommen aus dem Abschnitt `kategorien` (Gruppen und ihre Einträge, aufklappbar). Das Schaltzeichen jeder Kachel wird automatisch aus dem Namen gewählt (z. B. „Varistor", „Drossel", „Transformator"). Neue Einträge brauchen also nur den Namen.
- Animationen schalten sich ab, wenn im Betriebssystem „Bewegung reduzieren" eingestellt ist.

## Häufige Aufgaben

**Telefonnummer oder Adresse ändern:** `content/site.json` → Block `firma`. Wirkt überall (Kopf, Fußzeile, Kontakt).

**Neue Stellenanzeige:** In `content/jobs.json` unter `eintraege` einen vorhandenen Job kopieren, `slug` (Teil der Adresse, nur Kleinbuchstaben und Bindestriche), Titel und Listen anpassen. Löschen = Block entfernen.

**Neuer Blogbeitrag:** In `content/blog.json` unter `eintraege` einen Beitrag oben einfügen (`slug`, `titel`, `datum` im Format JJJJ-MM-TT, `kategorie`, `bild`, `inhalt`). Er erscheint automatisch in der Blogliste und auf der Startseite.

**Neuer Hersteller:** `content/seiten/hersteller.json` → Abschnitt `hersteller` → `eintraege`, Eintrag kopieren und anpassen; dasselbe in `content/en/seiten/hersteller.json`. Jeder Eintrag bekommt automatisch eine eigene Seite unter `/supplier/<slug>/` (englisch `/en/supplier/<slug>/`):
- `slug` = URL-Teil (nach dem Veröffentlichen nicht mehr ändern). Im englischen Eintrag nennt `uebersetzung_von` den deutschen slug.
- `text` = Beschreibung als Absätze (Mini-Format wie im Blog: `- ` für Aufzählungen).
- `meta_beschreibung` (optional) = eigener Text für Google; sonst aus Schwerpunkt und erstem Absatz gebildet.
- Die Herstellerseite listet automatisch alle Serien des Herstellers, geordnet nach Produktgruppe. Welcher Hersteller der Liste zu welcher Herstellerseite gehört, steht in `tools/serien_import.py` (`HERSTELLER_SEITE`).

**Ansprechpartner ändern:** `content/seiten/kontakt.json` → Abschnitt `personen`.

**Menüpunkt ändern:** `content/site.json` → `navigation`. Eine neue Seite braucht zusätzlich eine Datei in `content/seiten/` und einen Eintrag unter `seiten`.

## Kontaktformular

Das Formular schickt Anfragen an `/kontakt.php` auf dem eigenen Webspace (Hetzner), **ohne externen Dienst**. Das Skript (`server/kontakt.php`) sendet jede Anfrage per E-Mail an info@beckmann-elektronik.de, mit Anhang, falls einer hochgeladen wurde. **Gespeichert wird nichts** (keine Datenbank, keine Datei).

- Spam-Schutz ohne Drittanbieter: unsichtbares Feld (Honeypot) und Zeitprüfung (wer in unter 3 Sekunden absendet, ist ein Bot; dann wird still nichts gesendet).
- Datenschutz-Häkchen ist Pflicht, mit Link zur Datenschutzerklärung.
- Anhang optional: PDF, Excel, Word, CSV oder Bild, höchstens 5 MB (`formulare.max_mb` in `site.json` und `MAX_MB` in `kontakt.php`).
- **Versandweg** wählt die Umgebungsvariable `KONTAKT_MAIL` (oder `profil` in `kontakt.config.php`): `gmail` = über smtp.gmail.com mit Gmail-Adresse und App-Passwort (zum Testen / Notlösung), `beckmann` = eigener SMTP-Server, `php` = `mail()` des Webspace (Standard).
- **Zugangsdaten nie ins Git:** Vorlage `server/kontakt.config.example.php` nach `kontakt.config.php` **eine Ebene über dem Web-Ordner** kopieren (lokal in den Projektordner neben `_site/`, auf Hetzner neben `public_html/`; die Datei steht in `.gitignore`). Umgebungsvariablen (`SMTP_USER`, `SMTP_PASS`, `KONTAKT_EMPFAENGER` …) haben Vorrang.
- Bei Gmail ist der Absender immer die Gmail-Adresse; bei `beckmann` muss er eine Adresse der eigenen Domain sein, sonst landen die Mails im Spam. SMTP-Fehler stehen im PHP-Fehlerlog, Besucher sehen nur die Fehlermeldung aus `site.json`.

**Lokal testen (Windows):** PHP installieren (z. B. `winget install PHP.PHP.8.3`; in `php.ini` die Zeile `extension=openssl` aktivieren), `kontakt.config.php` im Projektordner anlegen, dann `npm run build`, `cd _site`, `php -S localhost:8080` und http://localhost:8080/contacts/ öffnen. Wichtig: ohne `VORSCHAU=1` bauen, sonst sendet das Formular nichts.
- Auf der Vorschau-Adresse (Cloudflare, kein PHP) wird nie gesendet, es erscheint der Vorschau-Hinweis.

Die Felder des Formulars stehen in `formulare.anfrage` (`"typ": "datei"` = Datei-Upload). `"pflicht": true` macht ein Feld zum Pflichtfeld; neue Felder auch in `FELDER` in `kontakt.php` eintragen, sonst fehlen sie in der Mail.
Über den Katalog kommt man per Klick auf „Anfragen" direkt ins Formular, mit vorausgefüllter Artikelnummer.

## Artikelkatalog aktualisieren

Grundlage ist die **Produktliste** (Excel „Beckmann Produkte Serien und Search Console“, Blätter „Alle Produkte“, „Serien“, „Behalten“, „Nicht mehr im Katalog“): ~227.000 Artikel, je mit Hersteller, Serie, Produktgruppe und Untergruppe. Neu erzeugen:

```
pip install openpyxl
python3 tools/beschreibungen_export.py          # englische Beschreibungen aus dem alten Shop (~45 Min., Zwischenspeicher in tools/export/)
python3 tools/beschreibungen_export.py --de     # deutsche Beschreibungen (fast nur WIMA)
python3 tools/serien_import.py tools/export/produktliste.xlsx
```

Die Beschreibungen müssen nur einmal geholt werden, solange der alte Shop läuft; danach reicht `serien_import.py` (er übernimmt die Beschreibungen aus dem bisherigen `katalog.json`). Ergebnis: `content/katalog.json` und `content/serien.json`. In `serien.json` darf man `name` (Anzeigename, z. B. „MKS 4“ statt „MKS4“), `text` und `text_en` (Einleitung) ändern; ein neuer Import behält diese Änderungen.

**So wird der Katalog gebaut:**
- **Produktgruppen** (`/our-products/<slug>/`, englisch `/en/our-products/<slug_en>/`): Untergruppen mit ihren Serien (sortierbar) und dem Text aus Produktwissen.
- **Serienseiten** unter der Herstellerseite: `/supplier/wima/mks4/` (englisch `/en/supplier/wima/mks4/`). Tabelle aller Artikel mit Suchfeld und Sortierung; die Artikelnummern stehen als Text im HTML, damit Google sie findet. Jede Zeile hat die alte Artikeladresse als Anker (`#mks4…`).
- **Große Serien** (über 1.000 Artikel) werden nach Spannung aufgeteilt, zu große Spannungsgruppen zusätzlich nach Rastermaß bzw. Bauform: `/supplier/wima/mks4/400-v-dc/`. Die Serienseite zeigt dann die Liste der Ausführungen.
- **Eigene Artikelseiten** (`/produkt/<slug>/`) nur für die ~1.350 Artikel mit Google-Klicks (Liste „Behalten“), mit Link zur Serie und schema.org `Product`.
- Artikel ohne Serie (Exxelia: Artikelnummern ohne Serienkennung) stehen vorerst auf einer Sammelseite je Untergruppe beim Hersteller, bis eine Serienliste kommt.
- Die Seite „Produkte“ zeigt die Produktgruppen und eine Suche über alle Artikel: Der Browser lädt `/katalog-index.json` erst beim Suchen.
- `KATALOG_MAX=500` baut für schnelle lokale Tests nur einen Teil der Serien.

## Weiterleitungen (alte Adressen, `.htaccess`)

Der Build erzeugt `/.htaccess` (aus `src/htaccess.11ty.js` und `data/redirects.csv`) und `/weiterleitung.php` mit den Daten in `/_weiterleitung/`:
- `/produkt/<slug>/` und `/produkt/<slug>/?lang=en` → 301 auf die eigene Artikelseite oder auf die Zeile des Artikels auf seiner Serienseite (englisch unter `/en/`). Dubletten `…-2` wie ohne `-2`. Unbekannte Artikel → Katalogsuche `?q=<slug>`.
- Artikel, die nicht mehr im Katalog sind (Liste „Nicht mehr im Katalog“), → ihre TDK-Serie (B + 5 Ziffern), sonst die Herstellerseite.
- Alte Produktkategorien (`/supp_products/…`, `/produkt-kategorien/…`) → Produktgruppen-Seite.
- Jede andere `?lang=en`-Adresse → `/en/<pfad>/`; Seiten mit anderer englischer Adresse stehen einzeln in `data/redirects.csv`.

## Fehler finden

Wenn eine Seite nach einer Änderung nicht mehr lädt, zeigt die Website einen Hinweis mit dem Dateinamen.
Fast immer fehlt ein Komma zwischen zwei Einträgen, ein Anführungszeichen ist nicht geschlossen, oder nach dem letzten Eintrag steht ein überzähliges Komma.
Prüfen kann man eine Datei z. B. auf jsonlint.com. Ein Editor wie VS Code markiert solche Fehler sofort.

## Veröffentlichen

Schritt für Schritt (lokal, Vorschau über Git/Cloudflare, Live-Server Hetzner) mit Ablaufdiagrammen: siehe `DEPLOY.md`.

`npm run build` erzeugt die fertige Website im Ordner `_site/`; nur dieser Ordner kommt auf den Webspace (später automatisch per GitHub Actions auf Hetzner).
**Lokal ansehen (Windows):** im Ordner `npm start` ausführen und http://localhost:8080 öffnen. Nach jeder Änderung an einer JSON-Datei baut Eleventy die Seiten neu und lädt den Browser automatisch neu.

Mit GitHub und Netlify geht es noch bequemer: JSON-Datei direkt auf github.com bearbeiten, speichern, und die Website ist eine Minute später aktualisiert.

## Vor dem Start erledigen

- [ ] **Datenschutzerklärung** aktualisieren: Sie nennt noch Borlabs, Matomo, Google Maps und Sendinblue. Die neue Seite nutzt YouTube-Videos (Schriften liegen lokal, kein Google Fonts mehr), das eigene Kontaktformular (E-Mail an info@, keine Speicherung) und den Newsletter-Dienst (rapidmail/emailsys).
- [ ] **Bilder** der Blogbeiträge und übrigen Seiten von der alten Domain in `assets/bilder/` kopieren und die Adressen in den JSON-Dateien anpassen (Startseite, Hersteller-Logos und Kontakt-Fotos sind schon lokal).
- [ ] **Zeitleiste** auf „Über uns" füllen: Auf der alten Seite stand dort Platzhaltertext (Lorem ipsum).
- [ ] **Erklärung zur Barrierefreiheit** prüfen.
- [ ] **Kontaktformular** auf Hetzner testen (Testanfrage mit Anhang an info@), Absender-Adresse in `server/kontakt.php` prüfen.
- [x] **Vollständigen Katalog** aus der Produktliste aufgebaut (Serien, Produktgruppen, eigene Seiten für Artikel mit Klicks).
- [x] Alte Adressen per 301 umleiten (`.htaccess` + `weiterleitung.php`). Offen: Zeilen mit „OFFEN“ in `data/redirects.csv`.
