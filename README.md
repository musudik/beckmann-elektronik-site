# Beckmann Elektronik – neue Website (statisch, JSON-gesteuert)

Die Website besteht aus festen Dateien. Es gibt keinen Server, keine Datenbank und kein WordPress.
**Alle Texte, Bilder, Ansprechpartner, Jobs und Blogbeiträge stehen in JSON-Dateien im Ordner `content/`.**
Wer Inhalte ändern will, ändert nur diese Dateien. Am Programmcode (`src/`, `assets/`) muss nichts angepasst werden.

Aus den JSON-Dateien baut **Eleventy** fertige HTML-Seiten mit echten Adressen (z. B. `/contacts/`, `/en/contacts/`, `/produkt/<slug>/`; dieselben Adressen wie auf der alten WordPress-Seite) in den Ordner `_site/`. Alle Texte stehen direkt im HTML; JavaScript sorgt nur noch für Animationen, Filter, Suche und Formular. Einrichtung und Start: siehe `SETUP-LOCAL.md` (`npm install`, dann `npm start`).

## Ordnerübersicht

| Datei | Was steht drin |
|---|---|
| `content/site.json` | Firmendaten (Adresse, Telefon, E-Mail), Menü, Fußzeile, Newsletter, Formular-Einstellungen, Liste aller Seiten (`pfad` = interner Name, `url` = Adresse der Seite) |
| `content/seiten/*.json` | Je eine Datei pro Seite (Startseite, Hersteller, Produkte, Kontakt, Impressum …); `titel` und `beschreibung` werden Seitentitel und Meta-Description für Google |
| `content/bausteine.json` | Blöcke, die auf mehreren Seiten vorkommen (z. B. die Meilenstein-Zahlen) |
| `content/produktwissen.json` | Beschreibungen der 25 Produktgruppen (Produkte-Seite und FAQ) |
| `content/jobs.json` | Stellenanzeigen |
| `content/blog.json` | Blogbeiträge |
| `content/katalog.json` | Artikelkatalog für die Suche (wird per Skript erzeugt, siehe unten) |
| `content/en/` | Englische Fassung: `site.json` (Menü, Fußzeile, Formular), alle Seiten in `seiten/`, dazu `blog.json`, `jobs.json`, `produktwissen.json`, `bausteine.json` |
| `src/` | Eleventy: `src/_lib/render.js` baut aus den Abschnitten das HTML, `src/_data/seiten.js` listet alle Seiten, dazu Sitemap (`sitemap*.11ty.js`), `robots.txt` und der Katalog-Suchindex (`katalog-index.11ty.js`). Normalerweise nicht anfassen. |
| `assets/` | Design (`style.css`), Browser-Helfer (`site.js`), Animationen (`motion.js`, `story.js`), Illustrationen (`illus.js`, werden beim Bauen eingesetzt) und die Schrift Source Sans 3 (lokal, ohne Google-Server). Normalerweise nicht anfassen. |
| `assets/bilder/`, `assets/hersteller/`, `assets/dokumente/` | Fotos, Hersteller-Logos und PDFs (Line Card, ISO-Zertifikat), aus dem OneDrive-Ordner übernommen und verkleinert |
| `tools/katalog_export.py` | Holt den kompletten Katalog aus dem alten Shop |
| `tools/katalog_csv_import.py` | Ergänzt die Artikel, die es nur im englischen Shop gab (`content/katalog-en.json`) |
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

Der Artikelkatalog (`content/katalog.json`, ca. 53.000 Artikel) ist bewusst **nicht** im CMS; er wird per Skript aus dem Shop bzw. der Warenwirtschaft erzeugt.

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

Der Artikelkatalog (`content/katalog.json`) bleibt einsprachig; nur die drei Gruppennamen werden im Programm übersetzt. AGB, Datenschutz und Barrierefreiheit auf Englisch sind Höflichkeitsübersetzungen; rechtlich gilt die deutsche Fassung (steht als Hinweis auf den Seiten).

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
- `katalog_name` (optional), falls der Hersteller in `katalog.json` anders heißt; die Herstellerseite listet seine Artikel und verlinkt den gefilterten Katalog (`/our-products/?h=<Name>`).

**Ansprechpartner ändern:** `content/seiten/kontakt.json` → Abschnitt `personen`.

**Menüpunkt ändern:** `content/site.json` → `navigation`. Eine neue Seite braucht zusätzlich eine Datei in `content/seiten/` und einen Eintrag unter `seiten`.

## Kontaktformular einschalten

Das Formular braucht keinen eigenen Server, sondern einen Formular-Dienst, der die Eingaben per E-Mail weiterleitet.
Geeignet sind z. B. Formspree, Web3Forms, Netlify Forms oder eine kleine Mail-Funktion beim Hoster. Wichtig: einen Anbieter mit Auftragsverarbeitungsvertrag (AVV) und Servern in der EU wählen.

1. Beim Dienst ein Formular anlegen, Empfänger z. B. info@beckmann-elektronik.de.
2. Die Adresse, die der Dienst anzeigt, in `content/site.json` bei `formulare.endpoint` eintragen.
3. Solange das Feld leer ist, läuft das Formular im Vorschau-Modus und sendet nichts.

Die Felder des Formulars stehen in `formulare.anfrage`. `"pflicht": true` macht ein Feld zum Pflichtfeld. Ein unsichtbares Spam-Feld und die Datenschutz-Zustimmung sind schon eingebaut.
Über den Katalog kommt man per Klick auf „Anfragen" direkt ins Formular, mit vorausgefüllter Artikelnummer.

## Artikelkatalog aktualisieren

`content/katalog.json` enthält den kompletten Katalog des alten Shops (ca. 53.000 Artikel, Stand siehe Feld `stand`). Neu erzeugen:

```
python3 tools/katalog_export.py
```

Das Skript liest die Store API des alten Shops (534 Seiten à 100 Artikel, gut 30 Minuten, mit Pausen gegen „429 Too Many Requests"). Jede Seite wird in `tools/export/` zwischengespeichert (steht in `.gitignore`): Bricht der Lauf ab, setzt ein erneuter Aufruf dort fort. Für einen frischen Export den Ordner `tools/export/` vorher löschen.

Felder je Artikel: `nr` (Artikelnummer = Produktname im Shop), `slug` (URL-Teil, 1:1 aus dem Shop: `/produkt/<slug>/`), `sku`, `hersteller` (Shop-Attribut „Brand", sonst aus dem Kürzel der sku), `gruppe` (eine der drei Produktgruppen oder „Sonstige"), `kategorie` (Shop-Kategorie), `beschreibung`, ggf. `alte_slugs` (Dubletten im Shop, werden in M4 per 301 umgeleitet).
Wenn der alte Shop abgeschaltet ist, kommt der Katalog als Export aus der Warenwirtschaft (gleiche Felder).

**Artikel, die es nur im englischen Shop gab** (TDK/EPCOS, NIC, Nippon Chemi-Con, Samwha, Johanson, Exxelia, Thinking … zusammen ca. 174.000): Der deutsche Shop liefert über die Store API fast nur WIMA. Die übrigen Artikel kommen aus einem CSV-Export des Shops nach `content/katalog-en.json` (die Seite liest beide Dateien zusammen):

```
python3 tools/katalog_csv_import.py tools/export/produkte-en.csv.gz
```

Nach jedem `katalog_export.py` erneut ausführen. Diese Artikel haben `"seite": false`: Sie sind in der Suche und auf den Herstellerseiten, bekommen aber **keine eigene Seite**; der Link führt zur Anfrage im Kontaktformular, alte Adressen `/produkt/<slug>/` gehen per 301 auf `/our-products/?q=<slug>` (siehe `data/redirects.csv`). Artikel mit Google-Klicks bekommen eine eigene Seite: Liste der Adressen/slugs (eine pro Zeile, z. B. aus der Search Console) übergeben mit `--seiten klicks.txt`.

**So wird der Katalog gebaut:**
- Jede Artikelnummer bekommt eine eigene Seite (deutsch `/produkt/<slug>/`, englisch `/en/produkt/<slug>/`) mit Anfrageformular und schema.org-Daten (`Product` mit Hersteller, Artikelnummer, Beschreibung; `BreadcrumbList`). Preise gibt es nicht, daher kein `offers`.
- Artikel **ohne Beschreibung** gelten als dünne Seiten: `noindex, follow` und nicht in der Sitemap (Regel `duenn()` in `src/_lib/render.js`).
- Die Seite „Produkte" zeigt die ersten 50 Artikel direkt im HTML. Sobald jemand sucht oder filtert, lädt der Browser `/katalog-index.json` (alle Artikel, kompakt) und zeigt jeweils 100 Treffer, „Weitere Treffer anzeigen" lädt nach. Herstellerseiten zeigen 50 Artikel und verlinken den gefilterten Katalog.
- Die Sitemap ist geteilt: `/sitemap.xml` ist ein Index auf `/sitemap-1.xml`, `/sitemap-2.xml` … (je 20.000 Adressen).
- **Vorschau-Builds** (Cloudflare, `VORSCHAU=1`) bauen nur 6.000 Artikel (jeden n-ten), weil Cloudflare im Gratis-Tarif höchstens 20.000 Dateien je Version erlaubt. Die Umgebungsvariable `KATALOG_MAX` ändert das: `KATALOG_MAX=0` baut alles, `KATALOG_MAX=500` macht lokale Builds schnell.
- Der komplette Build (ca. 107.000 Seiten) braucht etwa 1,7 GB Platz in `_site/` und knapp 5 GB Arbeitsspeicher. Bricht er mit „Aborted“ / „heap out of memory“ ab: vorher `NODE_OPTIONS=--max-old-space-size=6144` setzen (Windows: `set NODE_OPTIONS=--max-old-space-size=6144`).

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

- [ ] **Datenschutzerklärung** aktualisieren: Sie nennt noch Borlabs, Matomo, Google Maps und Sendinblue. Die neue Seite nutzt YouTube-Videos (Schriften liegen lokal, kein Google Fonts mehr), den Formular-Dienst und den Newsletter-Dienst (rapidmail/emailsys).
- [ ] **Bilder** der Blogbeiträge und übrigen Seiten von der alten Domain in `assets/bilder/` kopieren und die Adressen in den JSON-Dateien anpassen (Startseite, Hersteller-Logos und Kontakt-Fotos sind schon lokal).
- [ ] **Zeitleiste** auf „Über uns" füllen: Auf der alten Seite stand dort Platzhaltertext (Lorem ipsum).
- [ ] **Erklärung zur Barrierefreiheit** prüfen.
- [ ] **Formular-Endpoint** eintragen und Testanfrage schicken.
- [x] **Vollständigen Katalog** exportieren (M2).
- [ ] Alte Adressen der WordPress-Seite, die es so nicht mehr gibt, per 301 auf die neuen umleiten (`.htaccess`, Meilenstein M4).
