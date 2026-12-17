/* Beckmann Elektronik – baut aus content/*.json fertige HTML-Seiten (läuft beim Build in Node, nicht im Browser).
   Die Abschnitt-Typen (R) sind 1:1 aus der früheren assets/app.js übernommen; Inhalte werden NICHT hier geändert,
   sondern in den JSON-Dateien unter content/ (englisch: content/en/). */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ROOT = new URL('../../', import.meta.url);
const DOMAIN = 'https://beckmann-elektronik.de';

/* ---------- Inhalte laden (bei jedem Build neu, damit Änderungen im CMS sofort sichtbar sind) ---------- */
let STORE = {};
const load = (f) => STORE[f] || (STORE[f] = (() => {
  const txt = readFileSync(new URL(f, ROOT), 'utf8');
  try { return JSON.parse(txt); } catch (e) { throw new Error(`${f}: ${e.message} – bitte die JSON-Datei prüfen (fehlt ein Komma oder Anführungszeichen?)`); }
})());
const exists = (f) => { try { readFileSync(new URL(f, ROOT)); return true; } catch { return false; } };
/* Englische Fassung: content/X.json wird als content/en/X.json gesucht; fehlt die Datei, gilt die deutsche */
const NUR_DE = ['content/katalog.json', 'content/katalog-en.json'];
const loadL = (f) => LANG === 'en' && f.startsWith('content/') && !f.startsWith('content/en/') && !NUR_DE.includes(f) && exists('content/en/' + f.slice(8)) ? load('content/en/' + f.slice(8)) : load(f);

/* ---------- Artikelkatalog ----------
   content/katalog.json   alle ~227.000 Artikel (kompakt, von tools/serien_import.py aus der Produktliste)
   content/serien.json    eine Zeile je Serie (Anzeigename und Einleitung im CMS änderbar)
   content/produktgruppen.json  die Produktgruppen-Seiten unter /our-products/<slug>/
   Seiten: je Serie eine Seite unter der Herstellerseite (/supplier/wima/mks4/), große Serien zusätzlich je Teil
   (/supplier/wima/mks4/400-v-dc/); eigene Artikelseiten (/produkt/<slug>/) nur für Artikel mit "seite" = 1.
   KATALOG_MAX=500 baut für schnelle lokale Tests nur jede n-te Serie. */
const KATALOG_MAX = Number(process.env.KATALOG_MAX || 0);
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const katalog = () => STORE.__katalog || (STORE.__katalog = (() => {
  const d = load('content/katalog.json'), sp = Object.fromEntries(d.spalten.map((n, j) => [n, j]));
  const pg = load('content/produktgruppen.json').gruppen;
  let sl = load('content/serien.json').serien;
  if (KATALOG_MAX) { const n = Math.max(1, Math.round(sl.length / Math.max(1, KATALOG_MAX / 100))); sl = sl.filter((s, i) => i % n === 0); console.warn(`[katalog] KATALOG_MAX: ${sl.length} Serien gebaut`); }
  const serien = new Map(sl.map(s => [s.id, { ...s, artikel: [], teile: new Map() }]));
  const gruppen = new Map(pg.map(g => [g.id, { ...g, serien: [], artikel: 0 }]));
  const artikel = [];
  for (const a of d.artikel) {
    const nr = a[sp.nr], hi = a[sp.h], s = serien.get(a[sp.serie]);
    if (KATALOG_MAX && a[sp.serie] && !s) continue;
    const r = { nr, slug: a[sp.slug] || slug(nr), sku: a[sp.sku] || `${d.hersteller_kuerzel[hi] || ''}-${nr}`, hersteller: d.hersteller[hi],
      hseite: d.hersteller_seite[d.hersteller[hi]] || '', serie: s || null, gruppe: d.gruppen[a[sp.g]], untergruppe: d.untergruppen[a[sp.u]],
      b: a[sp.b] || '', be: a[sp.be] || '', seite: a[sp.seite] === 1, teil: a[sp.teil] || '' };
    if (s) {
      s.artikel.push(r);
      if (r.teil) { const k = slug(r.teil); if (!s.teile.has(k)) s.teile.set(k, { slug: k, name: r.teil, artikel: [] }); s.teile.get(k).artikel.push(r); }
    }
    const g = gruppen.get(r.gruppe); if (g) g.artikel++;
    artikel.push(r);
  }
  for (const s of serien.values()) {
    /* Teile nach Spannung sortieren ("weitere" zuletzt) */
    const zahl = (n) => { const m = /^([\d.]+)\s*(k?)V/.exec(n); return m ? parseFloat(m[1]) * (m[2] ? 1000 : 1) : 1e12; };
    s.teile = new Map([...s.teile].sort((x, y) => zahl(x[1].name) - zahl(y[1].name) || x[1].name.localeCompare(y[1].name, 'de', { numeric: true })));
    const g = gruppen.get(s.gruppe); if (g && s.artikel.length) g.serien.push(s);
  }
  return { artikel, serien, gruppen, entfernt: d.entfernt || [], stand: d.stand, gesamt: artikel.length };
})());
/* Beschreibung in der Sprache der Seite (deutsch gibt es fast nur für WIMA) */
const beschr = (r) => (LANG === 'en' ? r.be || r.b : r.b || r.be) || '';

/* ---------- Zeichnungen aus assets/story.js und assets/illus.js (dieselben Dateien wie im Browser) ---------- */
const sandbox = { document: { documentElement: { lang: 'de' } }, matchMedia: () => ({ matches: false }), performance: { now: () => 0 } };
sandbox.window = sandbox;
vm.createContext(sandbox);
const loadArt = () => {
  for (const f of ['assets/story.js', 'assets/illus.js']) vm.runInContext(readFileSync(new URL(f, ROOT), 'utf8'), sandbox, { filename: f });
};
const story = (a) => { sandbox.document.documentElement.lang = LANG; return sandbox.beckmannStory ? sandbox.beckmannStory(a) : ''; };
const illu = (n) => { sandbox.document.documentElement.lang = LANG; return sandbox.beckmannIllu ? sandbox.beckmannIllu(n) : ''; };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const linkify = (s) => esc(s).replace(/(https?:\/\/[^\s<]+[^\s<.,;:)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
  .replace(/([\w.+-]+@[\w-]+\.[\w.]+)/g, '<a href="mailto:$1">$1</a>').replace(/\n/g, '<br>');
let LANG = 'de';
/* Vorschau-Build (Cloudflare Workers/Pages, Netlify oder VORSCHAU=1): Google soll die Testadresse nicht aufnehmen */
export const VORSCHAU = process.env.VORSCHAU === '1' || process.env.CF_PAGES === '1' || process.env.NETLIFY === 'true' || process.env.WORKERS_CI === '1';
const T = {
  de: { kategorien: 'Kategorien', alle_artikel: 'Alle Artikel', menue: 'Menü', mehr_lesen: 'Mehr lesen', suchen: 'Suchen', sprache: 'Sprache', schritt_vor: 'Nächster Schritt', schritt_zurueck: 'Vorheriger Schritt',
    alle: 'Alle', industrie: 'Industrie', applikation: 'Applikation', beratung: 'Beratung anfragen', alle_hersteller: 'Alle Hersteller', alle_gruppen: 'Alle Gruppen',
    treffer: '{n} von {m} Artikeln', auszug: (n) => ` (Auszug, vollständiger Katalog: ${n} Artikel)`, erste: ' – die ersten {k} werden angezeigt', mehr_zeigen: 'Weitere Treffer anzeigen',
    katalog_laedt: 'Katalog wird geladen …', erste_artikel: 'Die ersten {k} von {m} Artikeln. Nutzen Sie die Suche, um alle Artikel zu durchsuchen.', alle_x: 'Alle {m} Artikel ansehen',
    artikel: 'Artikel', hersteller: 'Hersteller', beschreibung: 'Beschreibung', anfragen: 'Anfragen', kein_treffer: 'Kein Treffer. Fragen Sie uns trotzdem – wir finden das passende Bauteil.',
    suche_bsp: 'z. B. MKS4, Varistor, 470V', suche: 'Suche', gruppe: 'Gruppe', telefon: 'Telefon', fax: 'Fax', video: 'Video ansehen', karte: 'Auf Karte ansehen',
    anfrage_artikel: 'Anfrage zu Artikel {x}: Bitte um Preis und Verfügbarkeit.\nMenge: ', anfrage_thema: 'Beratung zu: {x}\n', datenschutz: 'Datenschutzerklärung',
    pflicht: 'Bitte alle Pflichtfelder (*) ausfüllen und die Datenschutzerklärung bestätigen.', vorschau: '<strong>Vorschau-Modus:</strong> Auf der Vorschau-Adresse (oder ohne "formulare" → "endpoint" in content/site.json) wird nichts gesendet. Live geht die Anfrage über kontakt.php an info@.',
    karriere_kicker: 'Karriere @ Beckmann', bewerben: 'Bewerben', jetzt_bewerben: 'Jetzt bewerben', bewerbung: 'Bewerbung: ', alle_stellen: 'Alle Stellen',
    nicht_gefunden: 'Seite nicht gefunden', nicht_gefunden_text: 'Diese Seite gibt es nicht (mehr).', zur_startseite: 'Zur Startseite', zahlenformat: 'de-DE',
    artikelnummer: 'Artikelnummer', produktgruppe: 'Produktgruppe', alle_produkte: 'Alle Produkte', von: 'von', preis_anfragen: 'Preis und Verfügbarkeit anfragen',
    produkt_text: 'Preise, Verfügbarkeit, Datenblatt und Alternativen erhalten Sie auf Anfrage – meist noch am selben Arbeitstag.',
    distributor: 'Autorisierter Distributor', distributor_titel: 'autorisierter Distributor in Deutschland', mehr_ueber: 'Mehr über {x}', alle_hersteller_link: 'Alle Hersteller',
    produkte_von: 'Produkte von {x}', katalog_von: 'Alle {x}-Artikel im Katalog', schwerpunkte: 'Schwerpunkte', produktkategorien: 'Produktkategorien', ueber: 'Über {x}',
    hersteller_cta: 'Sie suchen ein Bauteil von {x}?', hersteller_cta_text: 'Wir prüfen Preis, Verfügbarkeit und Alternativen und beraten Sie zur passenden Serie – meist noch am selben Arbeitstag.',
    zu_gross: 'Der Anhang ist zu groß (maximal {n} MB).', weitere: 'weitere', serie: 'Serie', serien: 'Serien', teil: 'Ausführung', artikel_n: 'Artikel', alle_serien: 'Alle Serien', serien_von: 'Serien von {x}', serien_in: 'Serien: {x}',
    serie_suche: 'In dieser Serie suchen, z. B. 470 oder 400V', serie_text: '{x} von {h}: {n} Artikel. Preise, Verfügbarkeit und Datenblätter erhalten Sie auf Anfrage – meist noch am selben Arbeitstag.',
    teile_text: 'Die Serie hat {n} Artikel und ist nach Spannung und Bauform aufgeteilt. Wählen Sie eine Ausführung:', zur_serie: 'Zur Serie {x}', serie_von: 'Serie {x} von {h}',
    sortieren: 'Sortieren nach {x}', n_von_m: '{n} von {m} Artikeln', untergruppe: 'Untergruppe', produktgruppen: 'Produktgruppen', zur_gruppe: 'Alle {x}',
    gruppe_text: '{n} Artikel in {s} Serien von {h} Herstellern. Wählen Sie eine Serie oder suchen Sie direkt nach der Artikelnummer.', ohne_serie: 'Artikel ohne Serienzuordnung',
    weitere_artikel: 'Weitere Artikel der Serie {x}', anfrage_serie: 'Anfrage zur Serie {x}: ' },
  en: { kategorien: 'categories', alle_artikel: 'All articles', menue: 'Menu', mehr_lesen: 'Read more', suchen: 'Search', sprache: 'Language', schritt_vor: 'Next step', schritt_zurueck: 'Previous step',
    alle: 'All', gruppen: { 'Kondensatoren': 'Capacitors', 'Induktive Bauteile & Ferrite': 'Inductive components & ferrites', 'Schutzbauteile & Sensoren': 'Protection components & sensors' }, industrie: 'Industry', applikation: 'Application', beratung: 'Ask for advice', alle_hersteller: 'All manufacturers', alle_gruppen: 'All groups',
    treffer: '{n} of {m} items', auszug: (n) => ` (excerpt, full catalogue: ${n} items)`, erste: ' – showing the first {k}', mehr_zeigen: 'Show more results',
    katalog_laedt: 'Loading catalogue …', erste_artikel: 'The first {k} of {m} items. Use the search to browse all items.', alle_x: 'View all {m} items',
    artikel: 'Part', hersteller: 'Manufacturer', beschreibung: 'Description', anfragen: 'Enquire', kein_treffer: 'No match. Ask us anyway – we will find the right component.',
    suche_bsp: 'e.g. MKS4, varistor, 470V', suche: 'Search', gruppe: 'Group', telefon: 'Phone', fax: 'Fax', video: 'Watch video', karte: 'View on map',
    anfrage_artikel: 'Enquiry for part {x}: please send price and availability.\nQuantity: ', anfrage_thema: 'Advice on: {x}\n', datenschutz: 'Privacy policy',
    pflicht: 'Please fill in all required fields (*) and confirm the privacy policy.', vorschau: '<strong>Preview mode:</strong> nothing is sent on the preview address (or without "formulare" → "endpoint" in content/site.json). On the live site the enquiry goes to info@ via kontakt.php.',
    karriere_kicker: 'Careers @ Beckmann', bewerben: 'Apply', jetzt_bewerben: 'Apply now', bewerbung: 'Application: ', alle_stellen: 'All vacancies',
    nicht_gefunden: 'Page not found', nicht_gefunden_text: 'This page does not exist (any more).', zur_startseite: 'To the home page', zahlenformat: 'en-US',
    artikelnummer: 'Part number', produktgruppe: 'Product group', alle_produkte: 'All products', von: 'from', preis_anfragen: 'Ask for price and availability',
    produkt_text: 'Prices, availability, datasheet and alternatives on request – usually on the same working day.',
    distributor: 'Authorised distributor', distributor_titel: 'authorised distributor in Germany', mehr_ueber: 'More about {x}', alle_hersteller_link: 'All suppliers',
    produkte_von: 'Products from {x}', katalog_von: 'All {x} parts in the catalogue', schwerpunkte: 'Key strengths', produktkategorien: 'Product categories', ueber: 'About {x}',
    hersteller_cta: 'Looking for {x} components?', hersteller_cta_text: 'We check price, availability and alternatives and advise you on the right series – usually on the same working day.',
    zu_gross: 'The attachment is too large (maximum {n} MB).', weitere: 'other', serie: 'Series', serien: 'Series', teil: 'Version', artikel_n: 'Parts', alle_serien: 'All series', serien_von: 'Series from {x}', serien_in: 'Series: {x}',
    serie_suche: 'Search this series, e.g. 470 or 400V', serie_text: '{x} from {h}: {n} parts. Prices, availability and datasheets on request – usually on the same working day.',
    teile_text: 'This series has {n} parts and is split by voltage and package. Choose a version:', zur_serie: 'To the {x} series', serie_von: '{x} series from {h}',
    sortieren: 'Sort by {x}', n_von_m: '{n} of {m} parts', untergruppe: 'Subgroup', produktgruppen: 'Product groups', zur_gruppe: 'All {x}',
    gruppe_text: '{n} parts in {s} series from {h} manufacturers. Choose a series or search directly for the part number.', ohne_serie: 'Parts without a series',
    weitere_artikel: 'More parts of the {x} series', anfrage_serie: 'Enquiry about the {x} series: ' }
};
const t = (k) => (T[LANG] || T.de)[k] ?? T.de[k];
const gname = (id) => gruppeName(gruppeVon(id));

/* ---------- Adressen: "#/kontakt" aus den JSON-Dateien wird zur echten URL der jeweiligen Sprache ---------- */
const site = (lang = LANG) => load(lang === 'en' ? 'content/en/site.json' : 'content/site.json');
const seitenUrl = (pfad, lang = LANG) => {
  const s = site(lang).seiten.find(x => x.pfad === pfad);
  return s ? (s.url || (pfad === '/' ? '/' : pfad + '/')) : null;
};
/* Adressmuster aus site.json → "url_muster" (wie im alten WordPress: Blog unter /<slug>/, Stellen unter /job/<slug>/) */
const MUSTER = { blog: '/{slug}/', job: '/job/{slug}/', produkt: '/produkt/{slug}/', hersteller: '/supplier/{slug}/' };
const muster = (art, slug, lang) => ((site(lang).url_muster || {})[art] || (lang === 'en' ? '/en' : '') + MUSTER[art]).replace('{slug}', slug);
const blogUrl = (slug, lang = LANG) => muster('blog', slug, lang);
const jobUrl = (slug, lang = LANG) => muster('job', slug, lang);
const produktUrl = (slug, lang = LANG) => muster('produkt', slug, lang);
const herstellerUrl = (slug, lang = LANG) => muster('hersteller', slug, lang);
/* Serienseite liegt unter der Herstellerseite: /supplier/wima/mks4/ bzw. /en/supplier/wima/mks4/, Teile darunter */
const serieUrl = (s, lang = LANG, teil = '') => {
  const [h, k] = s.id.split('/');
  return herstellerUrl(herstellerPendant(h, lang) || h, lang) + k + '/' + (teil ? teil + '/' : '');
};
const gruppeUrl = (g, lang = LANG) => seitenUrl('/produkte', lang) + (lang === 'en' ? g.slug_en : g.slug) + '/';
const gruppeName = (g) => (LANG === 'en' ? g.name_en : g.name) || g.id;
const ugName = (g, u) => { const x = (g.untergruppen || []).find(e => e.id === u); return x ? (LANG === 'en' ? x.name_en : x.name) || u : u; };
const gruppeVon = (id) => katalog().gruppen.get(id) || { id, name: id, name_en: id, slug: slug(id), slug_en: slug(id), untergruppen: [] };
/* Teilname: "1.6 kV DC · RM 27.5" -> deutsch mit Komma; "weitere" übersetzt */
const teilName = (n) => { n = String(n).replace(/weitere/g, t('weitere')); return LANG === 'de' ? n.replace(/(\d)\.(\d)/g, '$1,$2') : n; };
const sn = (s) => (LANG === 'en' && s.name_en) || s.name;
const serieTitel = (s) => `${s.hersteller} ${sn(s)}`;
/* Wohin ein Artikel verlinkt: eigene Seite, sonst seine Zeile auf der Serien- bzw. Teilseite, sonst die Herstellerseite */
const artikelLink = (r, lang = LANG) => r.seite ? produktUrl(r.slug, lang)
  : r.serie ? serieUrl(r.serie, lang, r.teil ? slug(r.teil) : '') + '#' + r.slug
  : r.hseite ? herstellerUrl(herstellerPendant(r.hseite, lang) || r.hseite, lang) : seitenUrl('/produkte', lang);
const anfrageLink = (r) => link('#/kontakt') + '?artikel=' + encodeURIComponent(r.nr) + '#anfrage';
/* Englische Blogbeiträge und Stellen haben eigene slugs; "uebersetzung_von" nennt den deutschen slug */
const enDatei = (f) => exists('content/en/' + f) ? load('content/en/' + f) : null;
const deSlug = (e) => e.uebersetzung_von || e.slug;
const pendant = (f, slugDe, lang) => {
  if (lang === 'de') return (load('content/' + f).eintraege.find(x => x.slug === slugDe) || {}).slug || null;
  const en = enDatei(f); return en ? ((en.eintraege.find(x => deSlug(x) === slugDe) || {}).slug || null) : null;
};
/* Hersteller stehen in content/(en/)seiten/hersteller.json im Abschnitt "hersteller" */
const herstellerListe = (lang = LANG) => (load(lang === 'en' && exists('content/en/seiten/hersteller.json') ? 'content/en/seiten/hersteller.json' : 'content/seiten/hersteller.json')
  .abschnitte.find(x => x.typ === 'hersteller') || { eintraege: [] }).eintraege;
const herstellerPendant = (slugDe, lang) => (herstellerListe(lang).find(x => deSlug(x) === slugDe) || {}).slug || null;
const herstellerLink = (e, lang = LANG) => e.slug ? herstellerUrl(e.slug, lang) : null;
export const slugify = (s) => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

function link(l) {
  l = l || '#/';
  if (/^assets\//.test(l)) return '/' + l;
  if (!l.startsWith('#/')) return l;
  let [path, qs] = l.slice(1).split('?');
  let lang = LANG;
  if (path === '/en' || path.startsWith('/en/')) { lang = 'en'; path = path.slice(3) || '/'; }
  if (path.length > 1) path = path.replace(/\/$/, '');
  let url = seitenUrl(path, lang);
  if (!url && path.startsWith('/blog/')) url = blogUrl(pendant('blog.json', path.slice(6), lang) || path.slice(6), lang);
  if (!url && path.startsWith('/karriere/')) url = jobUrl(pendant('jobs.json', path.slice(10), lang) || path.slice(10), lang);
  if (!url && path.startsWith('/produkt/')) url = produktUrl(path.slice(9), lang);
  if (!url && path.startsWith('/hersteller/')) url = herstellerUrl(herstellerPendant(path.slice(12), lang) || path.slice(12), lang);
  if (!url) url = (lang === 'en' ? '/en' : '') + path + '/';
  return url + (qs ? '?' + qs : '');
}
const href = (l) => esc(link(l));
const src = (s) => /^assets\//.test(s || '') ? '/' + s : s;

const img = (s, alt, cls = '') => s
  ? `<img src="${esc(src(s))}" alt="${esc(alt)}" loading="lazy" class="${cls}" data-ph="${esc(alt)}">`
  : `<div class="ph ${cls}">${esc(alt)}</div>`;
const btn = (b, cls = '') => b ? `<a class="btn ${cls}" href="${href(b.link)}">${esc(b.label)}</a>` : '';
const datum = (d) => { const [y, m, tg] = String(d).split('-'); return tg ? `${tg}.${m}.${y}` : esc(d); };

/* Mini-Format für Absätze: "## " Überschrift, "### " Unterüberschrift, "- " Aufzählung */
function absaetze(list = []) {
  let out = '', ul = false;
  for (const raw of list) {
    const a = String(raw);
    if (a.startsWith('- ')) { if (!ul) { out += '<ul>'; ul = true; } out += `<li>${linkify(a.slice(2))}</li>`; continue; }
    if (ul) { out += '</ul>'; ul = false; }
    if (a.startsWith('### ')) out += `<h4>${esc(a.slice(4))}</h4>`;
    else if (a.startsWith('## ')) out += `<h3>${esc(a.slice(3))}</h3>`;
    else if (a.trim()) out += `<p>${linkify(a)}</p>`;
  }
  return out + (ul ? '</ul>' : '');
}

/* ---------- Schaltzeichen für die Produktkacheln ---------- */
const SYM = {
  cap: '<path d="M3 16H13M19 16H29M13 7V25M19 7V25"/>',
  capp: '<path d="M3 16H13M13 7V25M21 7Q16.5 16 21 25M18.6 16H29M6 9H10M8 7V11"/>',
  ind: '<path d="M2 19H5a2.75 2.75 0 0 1 5.5 0a2.75 2.75 0 0 1 5.5 0a2.75 2.75 0 0 1 5.5 0a2.75 2.75 0 0 1 5.5 0H30"/>',
  core: '<path d="M2 21H5a2.75 2.75 0 0 1 5.5 0a2.75 2.75 0 0 1 5.5 0a2.75 2.75 0 0 1 5.5 0a2.75 2.75 0 0 1 5.5 0H30M5 13H27M5 10H27"/>',
  choke: '<path d="M2 12H5a2.75 2.75 0 0 1 5.5 0a2.75 2.75 0 0 1 5.5 0a2.75 2.75 0 0 1 5.5 0a2.75 2.75 0 0 1 5.5 0H30M5 15H27M5 17H27M2 20H5a2.75 2.75 0 0 0 5.5 0a2.75 2.75 0 0 0 5.5 0a2.75 2.75 0 0 0 5.5 0a2.75 2.75 0 0 0 5.5 0H30"/>',
  bead: '<path d="M2 16H9M23 16H30"/><rect x="9" y="11" width="14" height="10" fill="currentColor" fill-opacity=".25"/><path d="M12 24L20 8"/>',
  xfmr: '<path d="M10 2V6a2.5 2.5 0 0 0 0 5a2.5 2.5 0 0 0 0 5a2.5 2.5 0 0 0 0 5a2.5 2.5 0 0 0 0 5V30M22 2V6a2.5 2.5 0 0 1 0 5a2.5 2.5 0 0 1 0 5a2.5 2.5 0 0 1 0 5a2.5 2.5 0 0 1 0 5V30M15 4V28M17 4V28"/>',
  coil: '<path d="M16 16m-2 0a2 2 0 1 1 4 0a4 4 0 1 1-8 0a6 6 0 1 1 12 0a8 8 0 1 1-16 0a10 10 0 1 1 20 0"/>',
  ntc: '<path d="M2 16H9M23 16H30"/><rect x="9" y="12" width="14" height="8"/><path d="M5 26H9L25 6"/><text x="25" y="29" font-size="8" fill="currentColor" stroke="none" font-family="sans-serif">ϑ</text>',
  var: '<path d="M2 16H9M23 16H30"/><rect x="9" y="12" width="14" height="8"/><path d="M5 26H9L25 6"/><text x="24" y="29" font-size="8" fill="currentColor" stroke="none" font-family="sans-serif">U</text>',
  tvs: '<path d="M2 16H8M24 16H30M8 9L16 16L8 23ZM24 9L16 16L24 23ZM14 8L16 9V23L18 24"/>',
  gdt: '<circle cx="16" cy="16" r="9"/><path d="M2 16H12.5M19.5 16H30"/><circle cx="16" cy="16" r="1" fill="currentColor"/>'
};
const SYM_REGELN = [[/transformator|übertrager|transformer/i, 'xfmr'], [/ladespule|charging coil/i, 'coil'], [/stromkompensiert|datenleitung|common mode|data line/i, 'choke'], [/ferrit/i, 'bead'],
  [/pfc/i, 'core'], [/drossel|spule|induktiv|inductor|choke|coil/i, 'ind'], [/tvs/i, 'tvs'], [/ableiter|arrester/i, 'gdt'], [/varistor/i, 'var'], [/ntc|ptc|thermistor|temperatur/i, 'ntc'],
  [/elektrolyt|electrolytic|tantal|polymer|doppelschicht|double-layer/i, 'capp'], [/kondensator|capacitor/i, 'cap']];
const GRUPPEN_SYM = [[/kondensator|capacitor/i, 'cap'], [/indukt|ferrit/i, 'ind'], [/schutz|sensor|protection/i, 'var']];
const symbol = (name, regeln = SYM_REGELN, fallback = 'cap') => {
  const k = (regeln.find(([re]) => re.test(name)) || [0, fallback])[1];
  return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SYM[k]}</svg>`;
};

/* ---------- Abschnitt-Typen ---------- */
const R = {
  hero(a) {
    const zeilen = String(a.ueberschrift || '').split(/(?<=[.!?])\s+/);
    return `<section class="hero"><canvas class="hero-fx" aria-hidden="true"></canvas><div class="wrap hero-grid">
      <div class="hero-copy">${a.unterzeile ? `<p class="hero-kicker"><span class="led"></span>${esc(a.unterzeile)}</p>` : ''}
      <h1>${zeilen.map((z, i) => `<span class="ln"><span style="--i:${i}">${esc(z)}</span></span>`).join('')}</h1>
      <p class="hero-text">${esc(a.text)}</p>
      ${a.suche ? `<form class="hero-search" role="search" action="${href(a.suche.ziel || '#/produkte')}" method="get">
        <label for="hero-q">${esc(a.suche.label)}</label>
        <div class="hs-row"><input id="hero-q" name="q" type="search" placeholder="${esc(a.suche.platzhalter)}" autocomplete="off">
        <button type="submit" aria-label="${esc(a.suche.button || t('suchen'))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg></button></div></form>` : ''}
      <div class="btns">${(a.buttons || []).map((b, i) => btn(b, i ? 'ghost' : '')).join('')}</div></div>
      <div class="fig">${story(a)}</div></div>
      ${(a.kennzahlen || []).length ? `<div class="wrap"><ul class="hero-stats">${(a.kennzahlen || []).map((k, i) =>
        `<li style="--i:${i}"><b data-count>${esc(k.wert)}</b><small>${esc(k.label)}</small></li>`).join('')}</ul></div>` : ''}
    </section>`;
  },
  seitenkopf(a) {
    return `<section class="pagehead"><div class="wrap"><h1>${esc(a.ueberschrift)}</h1>${a.text ? `<p>${esc(a.text)}</p>` : ''}${a.button ? `<div class="btns">${btn(a.button, 'ghost')}</div>` : ''}</div></section>`;
  },
  teaser(a) {
    return `<section class="band alt"><div class="wrap"><div class="grid teaser">${(a.eintraege || []).map(e =>
      `<a class="card" href="${href(e.link)}"><h3>${esc(e.titel)}</h3><p class="muted">${esc(e.text)}</p><span class="arrow">Mehr →</span></a>`).join('')}</div></div></section>`;
  },
  kategorien(a) {
    const gsym = (g) => (GRUPPEN_SYM.find(([re]) => re.test(g.titel)) || [0, 'cap'])[1];
    return `<section class="band pf" id="produkte"><div class="wrap">
      <div class="sec-head center">${a.kicker ? `<p class="kick">${esc(a.kicker)}</p>` : ''}<h2>${esc(a.ueberschrift)}</h2>${a.einleitung ? `<p class="lead">${esc(a.einleitung)}</p>` : ''}</div>
      <div class="pf-acc">${(a.gruppen || []).map((g, gi) => `<details class="pf-grp"${gi ? '' : ' open'}>
        <summary><span class="pf-ic sym-${gsym(g)}">${symbol(g.titel, GRUPPEN_SYM)}</span><span class="pf-t">${esc(g.titel)}</span>
          <span class="pf-n">${g.eintraege.length} ${esc(t('kategorien'))}</span><span class="pf-pm" aria-hidden="true"></span></summary>
        <div class="pf-body">${g.bild ? `<div class="pf-photo">${img(g.bild, g.titel)}</div>` : ''}
          <ul class="pf-tiles">${(g.eintraege || []).map(e => `<li><span class="ic">${symbol(e, SYM_REGELN, gsym(g))}</span><span class="t">${esc(e)}</span></li>`).join('')}</ul></div>
      </details>`).join('')}</div>
      <div class="pf-foot">${(a.absaetze || []).length ? `<details class="pf-more"><summary>${esc(a.mehr_label || 'Mehr')}</summary><div class="cols">${absaetze(a.absaetze)}</div></details>` : '<span></span>'}
        ${a.button ? btn(a.button) : ''}</div>
    </div></section>`;
  },
  logoband(a) {
    const h = loadL('content/seiten/hersteller.json');
    const list = (h.abschnitte.find(x => x.typ === 'hersteller') || { eintraege: [] }).eintraege.filter(e => e.logo);
    const tiles = list.map(e => { const im = `<img src="${esc(src(e.logo))}" alt="${esc(e.name)}" loading="lazy" data-ph="${esc(e.name)}">`, u = herstellerLink(e);
      return `<li>${u ? `<a href="${esc(u)}">${im}</a>` : im}</li>`; }).join('');
    const label = a.link ? `${esc(a.link.label)} (${list.length})` : '';
    return `<section class="logos" aria-label="${esc(a.kicker)}"><div class="wrap logos-head"><p class="kick">${esc(a.kicker)}</p>
      <div class="logos-ctl"><button class="logos-pause" type="button" aria-pressed="false" data-pause="${esc(a.pause || 'Pause')}" data-play="${esc(a.weiter || 'Weiter')}">${esc(a.pause || 'Pause')}</button>
      ${a.link ? `<a class="arrow" href="${href(a.link.link)}">${label} →</a>` : ''}</div></div>
      <div class="logos-track"><ul class="logos-run">${tiles}</ul><ul class="logos-run" aria-hidden="true">${tiles}</ul></div></section>`;
  },
  mehrwert(a) {
    return `<section class="band light mw"><div class="wrap"><div class="sec-head"><p class="kick">${esc(a.kicker)}</p><h2>${esc(a.ueberschrift)}</h2></div>
      <div class="mw-grid">${(a.karten || []).map((k, i) => `<article class="mw-card reveal" style="--i:${i}">
        <div class="illu">${illu(k.illustration)}</div>
        <h3>${esc(k.titel)}</h3><ul>${(k.punkte || []).map(p => `<li>${esc(p)}</li>`).join('')}</ul>
        ${k.link ? `<a class="arrow" href="${href(k.link.link)}">${esc(k.link.label)} →</a>` : ''}</article>`).join('')}</div></div></section>`;
  },
  kompetenzen(a) {
    return `<section class="band white komp"><div class="wrap komp-grid">
      <div class="komp-media">${img(a.bild, a.bild_alt || '')}
        ${a.box ? `<a class="komp-box" href="${href(a.box.link)}"><strong>${esc(a.box.titel)}</strong><span>${esc(a.box.text)}</span><i aria-hidden="true">→</i></a>` : ''}</div>
      <div class="komp-copy"><p class="kick">${esc(a.kicker)}</p><h2>${esc(a.ueberschrift)}</h2><p>${esc(a.text)}</p>
        <div class="komp-stats">${(a.zahlen || []).map(z => `<div><b data-count>${esc(z.wert)}</b><span>${esc(z.label)}</span></div>`).join('')}</div>
        ${a.button ? btn(a.button, 'line') : ''}</div></div></section>`;
  },
  arbeitsweise(a) {
    return `<section class="band aw"><div class="wrap aw-grid" data-aw>${a.seitenlabel ? `<span class="aw-side" aria-hidden="true">${esc(a.seitenlabel)}</span>` : ''}
      <div class="aw-main"><p class="kick">${esc(a.kicker)}</p>${(a.eintraege || []).map((e, i) => `<div class="aw-panel"${i ? ' hidden' : ''}>
        <div class="aw-no">${String(i + 1).padStart(2, '0')}<i>.</i></div><h2>${esc(e.titel)}</h2><p>${esc(e.text)}</p></div>`).join('')}
        ${a.button ? `<div class="btns">${btn(a.button)}</div>` : ''}</div>
      <nav class="aw-nav" aria-label="${esc(a.kicker)}"><button class="aw-up" type="button" aria-label="${esc(t('schritt_zurueck'))}">︿</button>
        <ol>${(a.eintraege || []).map((e, i) => `<li><button type="button" data-i="${i}"${i ? '' : ' aria-current="step"'}><span>${String(i + 1).padStart(2, '0')} · ${esc(e.kurz || e.titel)}</span><i></i></button></li>`).join('')}</ol>
        <button class="aw-down" type="button" aria-label="${esc(t('schritt_vor'))}">﹀</button></nav>
    </div></section>`;
  },
  ansprechpartner(a) {
    const tel = (a.telefon || '').replace(/[^\d+]/g, '').replace('+490', '+49');
    return `<section class="ap"${a.hintergrund ? ` style="background-image:linear-gradient(90deg,rgba(7,22,38,.94),rgba(7,22,38,.78)),url('${esc(src(a.hintergrund))}')"` : ''}><div class="wrap"><div class="ap-card">
      <div class="ap-photo">${img(a.bild, a.name)}</div>
      <div class="ap-who"><p class="kick">${esc(a.kicker)}</p><h2>${esc(a.name)}</h2><p>${esc(a.funktion)} · Beckmann Elektronik</p></div>
      <div class="ap-how"><a class="ap-tel" href="tel:${esc(tel)}">${esc(a.telefon)}</a><a href="mailto:${esc(a.email)}">${esc(a.email)}</a>
        ${a.button ? btn(a.button) : ''}</div></div></div></section>`;
  },
  schritte(a) {
    return `<section class="band alt"><div class="wrap"><h2>${esc(a.ueberschrift)}</h2><div class="steps">${(a.eintraege || []).map((e, i) =>
      `<div class="step"><span class="n">${String(i + 1).padStart(2, '0')}</span><div><h3>${esc(e.titel)}</h3><p>${esc(e.text)}</p>${a.link ? `<a class="arrow" href="${href(a.link.link)}">${esc(a.link.label)} →</a>` : ''}</div></div>`).join('')}</div></div></section>`;
  },
  zahlen(a) {
    return `<section class="band dark"><div class="wrap split">
      <div>${a.kicker ? `<div class="kicker">${esc(a.kicker)}</div>` : ''}<h2>${esc(a.ueberschrift)}</h2>${a.unterzeile ? `<h3>${esc(a.unterzeile)}</h3>` : ''}<div class="muted">${absaetze(a.absaetze)}</div>${a.button ? btn(a.button, 'ghost') : ''}</div>
      <div class="stats">${(a.eintraege || []).map(e => `<div class="stat"><b data-count>${esc(e.wert)}</b><span>${esc(e.label)}</span></div>`).join('')}</div>
    </div></section>`;
  },
  baustein(a) {
    const def = loadL('content/bausteine.json')[a.name];
    return def ? render(def) : '';
  },
  hersteller(a) {
    return `<section class="band"><div class="wrap">
      <div class="split" style="margin-bottom:28px"><h2>${esc(a.ueberschrift)}</h2><div><p>${esc(a.text)}</p>${btn(a.button)}</div></div>
      <div class="mfr">${(a.eintraege || []).map(e => `<article class="card">
        <div class="logo">${e.logo ? `<img src="${esc(src(e.logo))}" alt="${esc(e.name)}" data-ph="${esc(e.name)}" loading="lazy">` : `<div class="ph">${esc(e.name)}</div>`}</div>
        <h3>${herstellerLink(e) ? `<a href="${esc(herstellerLink(e))}">${esc(e.name)}</a>` : esc(e.name)}</h3>${e.schwerpunkt ? `<p class="muted" style="margin:0">${esc(e.schwerpunkt)}</p>` : ''}
        <ul class="ticks">${(e.punkte || []).map(p => `<li>${esc(p)}</li>`).join('')}</ul>
        <dl class="kv"><dt>${esc(t('industrie'))}</dt><dd>${esc(e.industrie)}</dd><dt>${esc(t('applikation'))}</dt><dd>${esc(e.applikation)}</dd></dl>
        ${herstellerLink(e) ? `<a class="arrow" style="margin-top:auto" href="${esc(herstellerLink(e))}">${esc(t('mehr_ueber').replace('{x}', e.name))} →</a>` : ''}
      </article>`).join('')}</div></div></section>`;
  },
  produktwissen(a) {
    const d = loadL('content/produktwissen.json');
    const gruppen = [...new Set(d.eintraege.map(e => e.gruppe))];
    return `<section class="band alt"><div class="wrap" data-pw>${a.ueberschrift ? `<h2>${esc(a.ueberschrift)}</h2>` : ''}
      <div class="filters"><button class="chip" aria-pressed="true" data-g="">${esc(t('alle'))}</button>${gruppen.map(g => `<button class="chip" aria-pressed="false" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>
      <div class="acc">${(d.eintraege || []).map(e => `<details data-g="${esc(e.gruppe)}"><summary>${esc(e.titel)}<span class="grp">${esc(e.gruppe)}</span></summary><div class="body">${absaetze(e.absaetze)}<a class="arrow" href="${href('#/kontakt?thema=' + encodeURIComponent(e.titel))}">${esc(t('beratung'))} →</a></div></details>`).join('')}</div>
    </div></section>`;
  },
  /* Katalog (/our-products/): Produktgruppen als Kacheln, darunter die Artikelsuche über alle Artikel.
     Die Suche lädt /katalog-index.json erst, wenn jemand tippt (siehe assets/site.js). */
  katalog(a) {
    const K = katalog(), zahl = (n) => n.toLocaleString(t('zahlenformat'));
    const gs = [...K.gruppen.values()].filter(g => g.artikel), hs = [...new Set(K.artikel.map(r => r.hersteller))].filter(h => h && h !== 'unbekannt').sort((x, y) => x.localeCompare(y));
    return `<section class="band"><div class="wrap"><h2>${esc(t('produktgruppen'))}</h2>
      <div class="grid gruppen">${gs.map(g => `<a class="card gruppe" href="${esc(gruppeUrl(g))}"><h3>${esc(gruppeName(g))}</h3>
        <p class="muted">${esc(g.untergruppen.filter(u => u.id !== 'ohne Untergruppe').map(u => LANG === 'en' ? u.name_en : u.name).join(' · '))}</p>
        <p class="count">${esc(zahl(g.artikel))} ${esc(t('artikel_n'))} · ${esc(zahl(g.serien.length))} ${esc(t('serien'))}</p></a>`).join('')}</div></div></section>
    <section class="band alt"><div class="wrap" id="katalog" data-katalog data-index="/katalog-index.json" data-kontakt="${esc(link('#/kontakt'))}" data-zahlen="${esc(t('zahlenformat'))}" data-lang="${LANG}"
      data-treffer="${esc(t('treffer'))}" data-erste="${esc(t('erste'))}" data-laedt="${esc(t('katalog_laedt'))}" data-anfragen="${esc(a.button_anfrage || t('anfragen'))}"
      data-l-artikel="${esc(t('artikel'))}" data-l-hersteller="${esc(t('hersteller'))}" data-l-serie="${esc(t('serie'))}" data-l-beschreibung="${esc(t('beschreibung'))}"><h2>${esc(a.ueberschrift)}</h2><p class="muted">${esc(a.text)}</p>
      <form class="search" role="search" action="" method="get"><input name="q" id="katalog-suche" type="search" placeholder="${esc(t('suche_bsp'))}" aria-label="${esc(t('suche'))}">
        <select name="h" id="katalog-hersteller" aria-label="${esc(t('hersteller'))}"><option value="">${esc(t('alle_hersteller'))}</option>${hs.map(h => `<option>${esc(h)}</option>`).join('')}</select>
        <select name="g" id="katalog-gruppe" aria-label="${esc(t('gruppe'))}"><option value="">${esc(t('alle_gruppen'))}</option>${gs.map(g => `<option value="${esc(g.id)}">${esc(gruppeName(g))}</option>`).join('')}</select></form>
      <p class="count" aria-live="polite">${esc(zahl(K.gesamt))} ${esc(t('artikel_n'))}</p>
      <div class="scroll" hidden><table class="stack"><thead><tr><th>${esc(t('artikel'))}</th><th>${esc(t('hersteller'))}</th><th>${esc(t('serie'))}</th><th>${esc(t('beschreibung'))}</th><th></th></tr></thead><tbody>
        <tr class="kein-treffer" hidden><td colspan="5">${esc(t('kein_treffer'))}</td></tr></tbody></table></div>
      <p class="mehr" hidden><button type="button" class="btn ghost">${esc(t('mehr_zeigen'))}</button></p>
    </div></section>`;
  },
  'bild-text'(a) {
    return `<section class="band"><div class="wrap rows">${(a.eintraege || []).map(e => `<div class="row">
      <div class="media">${img(e.bild, e.titel)}</div>
      <div><h2>${esc(e.titel)}</h2><p>${esc(e.text)}</p>${e.punkte?.length ? `<ul class="ticks">${(e.punkte || []).map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}</div></div>`).join('')}</div></section>`;
  },
  karten(a) {
    return `<section class="band alt"><div class="wrap">${a.kicker ? `<h2>${esc(a.kicker)}</h2>` : ''}<div class="grid">${(a.eintraege || []).map(e =>
      `<div class="card"><h3>${esc(e.titel)}</h3>${absaetze(e.absaetze)}${e.punkte?.length ? `<ul class="ticks">${(e.punkte || []).map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}</div>`).join('')}</div>
      ${a.button ? `<div style="margin-top:22px">${btn(a.button)}</div>` : ''}</div></section>`;
  },
  text(a) {
    return `<section class="band"><div class="wrap ${a.bild ? 'row' : ''}">
      <div class="prose">${a.ueberschrift ? `<h2>${esc(a.ueberschrift)}</h2>` : ''}${absaetze(a.absaetze)}${btn(a.button)}</div>
      ${a.bild ? `<div class="media">${img(a.bild, a.bild_alt || '')}</div>` : ''}</div></section>`;
  },
  fakten(a) {
    return `<section class="band alt"><div class="wrap"><h2>${esc(a.ueberschrift)}</h2><div class="grid">${(a.eintraege || []).map(e =>
      `<div class="card"><h3>${esc(e.titel)}</h3><p class="muted">${esc(e.text)}</p></div>`).join('')}</div></div></section>`;
  },
  zeitleiste(a) {
    return `<section class="band"><div class="wrap"><h2>${esc(a.ueberschrift)}</h2><div class="tl">${(a.eintraege || []).map(e =>
      `<div><b>${esc(e.jahr)}</b><h4>${esc(e.titel)}</h4>${e.text ? `<p class="muted">${esc(e.text)}</p>` : ''}</div>`).join('')}</div></div></section>`;
  },
  personen(a) {
    return `<section class="band"><div class="wrap"><h2>${esc(a.ueberschrift)}</h2>${a.text ? `<p class="muted">${esc(a.text)}</p>` : ''}
      <div class="people">${(a.eintraege || []).map(p => `<div class="person">${img(p.bild, p.name)}
        ${p.region ? `<div class="region">${esc(p.region)}</div>` : ''}<h3>${esc(p.name)}</h3>${p.rolle ? `<p class="muted">${esc(p.rolle)}</p>` : ''}
        ${p.telefon ? `<p>${esc(t('telefon'))}: <a href="tel:${esc(p.telefon.replace(/[^\d+]/g, '').replace('+490', '+49'))}">${esc(p.telefon)}</a></p>` : ''}
        ${p.email ? `<p><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></p>` : ''}
        ${p.video ? `<p><a class="arrow" href="${esc(src(p.video))}" target="_blank" rel="noopener">${esc(t('video'))} →</a></p>` : ''}</div>`).join('')}</div></div></section>`;
  },
  'kontakt-formular'(a) {
    const s = site(); const f = s.firma;
    return `<section class="band alt"><div class="wrap contact-grid">
      <div class="addr"><h2>${esc(a.ueberschrift)}</h2><h4>${esc(f.rechtsform)}</h4><p>${esc(f.strasse)}<br>${esc(f.plz_ort)}</p>
        <p>${esc(t('telefon'))}: ${esc(f.telefon)}<br>${esc(t('fax'))}: ${esc(f.fax)}</p><p><a href="mailto:${esc(f.email)}">${esc(f.email)}</a></p>
        <p><a class="arrow" href="${esc(f.karte_link)}" target="_blank" rel="noopener">${esc(t('karte'))} →</a></p></div>
      <div>${formular(s)}</div></div></section>`;
  },
  jobs(a) {
    const j = loadL('content/jobs.json');
    return `<section class="band"><div class="wrap"><h2>${esc(a.ueberschrift)}</h2><div class="grid">${(j.eintraege || []).map(e =>
      `<a class="card" href="${esc(jobUrl(e.slug))}"><h3>${esc(e.titel)}</h3><p class="muted">${esc(e.einleitung.slice(0, 140))} …</p><span class="arrow">${esc(t('mehr_lesen'))} →</span></a>`).join('')}</div></div></section>`;
  },
  'blog-liste'() {
    const b = loadL('content/blog.json');
    return `<section class="band"><div class="wrap"><div class="posts">${(b.eintraege || []).map(postCard).join('')}</div></div></section>`;
  },
  'blog-vorschau'(a) {
    const b = loadL('content/blog.json'), tr = a.titel_uebersetzt || {};
    const card = (p) => `<a class="pub" href="${esc(blogUrl(p.slug))}">${p.illustration ? `<div class="illu">${illu(p.illustration)}</div>` : img(p.bild, p.titel)}
      <div class="in"><div class="meta">${datum(p.datum)} · ${esc(p.kategorie)}</div><h3>${esc(tr[deSlug(p)] || tr[p.slug] || p.titel)}</h3></div></a>`;
    return `<section class="band light"><div class="wrap"><div class="sec-row"><h2>${esc(a.ueberschrift)}</h2><a class="arrow" href="${href('#/blog')}">${esc(a.link_label || t('alle_artikel'))} →</a></div>
      <div class="pubs">${b.eintraege.slice(0, a.anzahl || 3).map(card).join('')}</div></div></section>`;
  },
  rechtstext(a) {
    return `<section class="pagehead"><div class="wrap"><h1>${esc(a.ueberschrift)}</h1></div></section>
      <section class="band"><div class="wrap prose">${a._hinweis ? `<div class="note">${esc(a._hinweis)}</div>` : ''}${absaetze(a.absaetze)}</div></section>`;
  }
};

const postCard = (p) => `<a class="post" href="${esc(blogUrl(p.slug))}">${img(p.bild, p.titel)}<div class="in"><div class="meta">${datum(p.datum)} · ${esc(p.kategorie)}</div><h3>${esc(p.titel)}</h3></div></a>`;

/* Kontaktformular: Vorbelegung (?artikel=… / ?thema=…) und Versand macht assets/site.js im Browser */
function formular(s, vor = '') {
  const F = s.formulare, A = F.anfrage;
  const field = (x) => {
    const req = x.pflicht ? ' required' : '', star = x.pflicht ? '*' : '', id = 'f-' + x.name;
    if (x.typ === 'text') return `<label class="full" for="${id}">${esc(x.label)}${star}<textarea id="${id}" name="${esc(x.name)}"${req}>${esc(vor)}</textarea></label>`;
    if (x.typ === 'datei') return `<label class="full" for="${id}">${esc(x.label)}${star}<input id="${id}" name="${esc(x.name)}" type="file"${x.formate ? ` accept="${esc(x.formate)}"` : ''}${req}>${x.hinweis ? `<small class="muted">${esc(x.hinweis)}</small>` : ''}</label>`;
    if (x.typ === 'auswahl') return `<label for="${id}">${esc(x.label)}${star}<select id="${id}" name="${esc(x.name)}"${req}>${(x.optionen || []).map(o => `<option>${esc(o)}</option>`).join('')}</select></label>`;
    return `<label for="${id}">${esc(x.label)}${star}<input id="${id}" name="${esc(x.name)}" type="${esc(x.typ || 'text')}"${req}></label>`;
  };
  /* Vorschau-Adresse (Cloudflare) hat kein PHP: dort nichts senden, sondern den Vorschau-Hinweis zeigen */
  const endpoint = VORSCHAU ? '' : (F.endpoint || '');
  return `<h3>${esc(A.titel)}</h3><form class="form" id="anfrage" novalidate method="post" enctype="multipart/form-data" action="${esc(endpoint)}" data-endpoint="${esc(endpoint)}" data-max-mb="${esc(F.max_mb || 5)}" data-zu-gross="${esc(t('zu_gross').replace('{n}', F.max_mb || 5))}" data-danke="${esc(A.danke)}" data-fehler="${esc(A.fehler)}"
    data-pflicht="${esc(t('pflicht'))}" data-vorschau="${esc(t('vorschau'))}" data-vor-artikel="${esc(t('anfrage_artikel'))}" data-vor-thema="${esc(t('anfrage_thema'))}">
    ${A.felder.map(field).join('')}
    <input class="hp" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">
    <label class="check full" for="f-consent"><input id="f-consent" type="checkbox" name="einwilligung" required><span>${esc(A.einwilligung)} <a href="${href('#/datenschutz')}">${esc(t('datenschutz'))}</a>*</span></label>
    <div class="full"><button class="btn" type="submit">${esc(A.button)}</button></div>
    <div class="full" id="anfrage-msg" aria-live="polite"></div></form>`;
}

function render(abschnitt) {
  const fn = R[abschnitt.typ];
  if (!fn) throw new Error(`Unbekannter Abschnitt-Typ "${abschnitt.typ}"`);
  return fn(abschnitt);
}

/* ---------- Katalog-Bausteine: Brotkrumen, sortierbare Artikeltabelle ---------- */
const sortKopf = (label, i) => `<button type="button" class="sort" data-sort="${i}" aria-label="${esc(t('sortieren').replace('{x}', label))}">${esc(label)}</button>`;
/* Artikeltabelle einer Serie: Suche + Sortierung im Browser (assets/site.js), ohne JavaScript vollständig lesbar.
   Jede Zeile hat id="<alter slug>", damit die Weiterleitung von /produkt/<slug>/ direkt auf die Zeile springt. */
const artikelTabelle = (rows) => {
  const zahl = (n) => n.toLocaleString(t('zahlenformat'));
  return `<div data-tabelle data-n-von-m="${esc(t('n_von_m'))}" data-zahlen="${esc(t('zahlenformat'))}">
    <div class="search eins"><input type="search" placeholder="${esc(t('serie_suche'))}" aria-label="${esc(t('suche'))}"></div>
    <p class="count" aria-live="polite">${esc(zahl(rows.length))} ${esc(t('artikel_n'))}</p>
    <div class="scroll"><table class="stack" data-sortierbar><thead><tr><th>${sortKopf(t('artikel'), 0)}</th><th>${sortKopf(t('beschreibung'), 1)}</th><th></th></tr></thead><tbody>${rows.map(r => `<tr id="${esc(r.slug)}">
      <td class="nr" data-l="${esc(t('artikel'))}">${r.seite ? `<a href="${esc(produktUrl(r.slug))}">${esc(r.nr)}</a>` : esc(r.nr)}</td><td data-l="${esc(t('beschreibung'))}">${esc(beschr(r) || '–')}</td>
      <td data-l=""><a class="btn small ghost" href="${esc(anfrageLink(r))}" rel="nofollow">${esc(t('anfragen'))}</a></td></tr>`).join('')}
      <tr class="kein-treffer" hidden><td colspan="3">${esc(t('kein_treffer'))}</td></tr></tbody></table></div></div>`;
};
/* Brotkrumen (sichtbar + BreadcrumbList in jsonLd) */
const krumenListe = (p) => {
  const k = [[t('alle_produkte'), seitenUrl('/produkte')]];
  const r = p.artikel, s = p.serie || (r && r.serie), g = p.gruppe || gruppeVon((s || r).gruppe);
  k.push([gruppeName(g), gruppeUrl(g)]);
  if (s) k.push([serieTitel(s), serieUrl(s)]);
  if (p.teil) k.push([teilName(s.teile.get(p.teil).name), serieUrl(s, LANG, p.teil)]);
  if (r) k.push([r.nr, produktUrl(r.slug)]);
  return k;
};
const krumen = (p) => `<nav class="krumen" aria-label="Breadcrumb"><div class="wrap"><a href="${esc(seitenUrl('/'))}">${esc(site().firma.name)}</a>${krumenListe(p).map(([n, u], i, a) => ` › ${i === a.length - 1 ? `<span aria-current="page">${esc(n)}</span>` : `<a href="${esc(u)}">${esc(n)}</a>`}`).join('')}</div></nav>`;

/* ---------- Seiteninhalte, die nicht aus content/seiten/ kommen ---------- */
const BODY = {
  seite: (p) => loadL(p.datei).abschnitte.map(render).join(''),
  blog: (p) => {
    const b = loadL('content/blog.json').eintraege.find(x => x.slug === p.slug);
    return `<section class="pagehead"><div class="wrap"><p>${datum(b.datum)} · ${esc(b.kategorie)}</p><h1>${esc(b.titel)}</h1></div></section>
      <section class="band"><div class="wrap"><div class="article-hero">${img(b.bild, b.titel)}</div><article class="prose">${absaetze(b.inhalt)}</article>
      <p style="margin-top:28px"><a class="arrow" href="${href('#/blog')}">← ${esc(t('alle_artikel'))}</a></p></div></section>`;
  },
  job: (p) => {
    const j = loadL('content/jobs.json'), e = j.eintraege.find(x => x.slug === p.slug), g = j.gemeinsam, s = site();
    return `<section class="pagehead"><div class="wrap"><p>${esc(t('karriere_kicker'))}</p><h1>${esc(e.titel)}</h1></div></section>
      <section class="band"><div class="wrap"><p class="prose">${esc(e.einleitung)}</p>
      <div class="job-lists">${(e.listen || []).map(l => `<div class="card"><h3>${esc(l.titel)}</h3><ul class="ticks">${(l.punkte || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
      <h3>${esc(g.wir_bieten_titel)}</h3><div class="benefits">${(g.wir_bieten || []).map(b => `<span>${esc(b)}</span>`).join('')}</div>
      <div class="card"><h3>${esc(t('bewerben'))}</h3><p>${esc(g.bewerben_text)}</p><p>${linkify(g.bewerben_kontakt)}</p>
      <a class="btn" href="mailto:${esc(s.firma.karriere_email)}?subject=${encodeURIComponent(t('bewerbung') + e.titel)}">${esc(t('jetzt_bewerben'))}</a></div>
      <p style="margin-top:28px"><a class="arrow" href="${href('#/karriere')}">← ${esc(t('alle_stellen'))}</a></p></div></section>`;
  },
  /* Artikelseite /produkt/<slug>/ – nur für Artikel mit Google-Klicks ("seite" = 1 in katalog.json); schema.org-Daten siehe jsonLd() */
  produkt: (p) => {
    const r = p.artikel, s = r.serie, b = beschr(r), g = gruppeVon(r.gruppe);
    const nachbarn = s ? s.artikel.filter(x => x !== r && (!r.teil || x.teil === r.teil)).slice(0, 12) : [];
    return `${krumen(p)}<section class="pagehead"><div class="wrap"><p>${esc(r.hersteller)} · ${esc(s ? sn(s) : gruppeName(g))}</p><h1>${esc(r.nr)}</h1>${b ? `<p>${esc(b)}</p>` : ''}</div></section>
      <section class="band"><div class="wrap"><div class="card prose">
        <dl class="kv"><dt>${esc(t('artikelnummer'))}</dt><dd class="nr">${esc(r.nr)}</dd><dt>${esc(t('hersteller'))}</dt><dd>${esc(r.hersteller)}</dd>
          ${s ? `<dt>${esc(t('serie'))}</dt><dd><a href="${esc(serieUrl(s))}">${esc(sn(s))}</a></dd>` : ''}
          <dt>${esc(t('produktgruppe'))}</dt><dd><a href="${esc(gruppeUrl(g))}">${esc(gruppeName(g))}</a> · ${esc(ugName(g, r.untergruppe))}</dd><dt>${esc(t('beschreibung'))}</dt><dd>${esc(b || '–')}</dd></dl>
        <p style="margin-top:18px">${esc(t('produkt_text'))}</p>
        <div class="btns"><a class="btn" href="#contact-form">${esc(t('preis_anfragen'))}</a>${s ? `<a class="btn ghost" href="${esc(serieUrl(s))}">${esc(t('zur_serie').replace('{x}', sn(s)))}</a>` : ''}</div></div>
      ${nachbarn.length ? `<h2 style="margin-top:36px">${esc(t('weitere_artikel').replace('{x}', sn(s)))}</h2>
        <div class="scroll"><table class="stack"><thead><tr><th>${esc(t('artikel'))}</th><th>${esc(t('beschreibung'))}</th></tr></thead><tbody>${nachbarn.map(x => `<tr>
          <td class="nr" data-l="${esc(t('artikel'))}"><a href="${esc(artikelLink(x))}">${esc(x.nr)}</a></td><td data-l="${esc(t('beschreibung'))}">${esc(beschr(x) || '–')}</td></tr>`).join('')}</tbody></table></div>
        <p style="margin-top:12px"><a class="arrow" href="${esc(serieUrl(s))}">${esc(t('zur_serie').replace('{x}', sn(s)))} →</a></p>` : ''}
      </div></section>
      <section class="band alt" id="contact-form" style="scroll-margin-top:72px"><div class="wrap contact-grid">
        <div class="addr"><h2>${esc(t('preis_anfragen'))}</h2><p>${esc(t('artikelnummer'))}: <strong class="nr">${esc(r.nr)}</strong><br>${esc(t('hersteller'))}: ${esc(r.hersteller)}</p>
          <p>${esc(t('telefon'))}: ${esc(site().firma.telefon)}<br><a href="mailto:${esc(site().firma.email)}">${esc(site().firma.email)}</a></p></div>
        <div>${formular(site(), t('anfrage_artikel').replace('{x}', r.nr))}</div></div></section>`;
  },
  /* Serienseite /supplier/<hersteller>/<serie>/ und Teilseite /supplier/<hersteller>/<serie>/<teil>/:
     Tabelle aller Artikel mit Suche und Sortierung (assets/site.js); Artikelnummern stehen als Text im HTML */
  serie: (p) => {
    const s = p.serie, teil = p.teil ? s.teile.get(p.teil) : null, g = gruppeVon(s.gruppe), zahl = (n) => n.toLocaleString(t('zahlenformat'));
    const text = (LANG === 'en' ? s.text_en : s.text) || t('serie_text').replace('{x}', sn(s)).replace('{h}', s.hersteller).replace('{n}', zahl((teil || s).artikel.length));
    const uebersicht = s.teile.size && !teil;
    return `${krumen(p)}<section class="pagehead"><div class="wrap"><p>${esc(s.hersteller)} · ${esc(gruppeName(g))}</p>
        <h1>${esc(serieTitel(s))}${teil ? ` <span class="teil">${esc(teilName(teil.name))}</span>` : ''}</h1><p>${esc(text)}</p></div></section>
      <section class="band"><div class="wrap">
      ${uebersicht ? `<p>${esc(t('teile_text').replace('{n}', zahl(s.artikel.length)))}</p>
        <div class="scroll"><table class="stack"><thead><tr><th>${esc(t('teil'))}</th><th>${esc(t('artikel_n'))}</th><th>${esc(t('beschreibung'))}</th></tr></thead><tbody>${[...s.teile.values()].map(x => `<tr>
          <td data-l="${esc(t('teil'))}"><a href="${esc(serieUrl(s, LANG, x.slug))}">${esc(teilName(x.name))}</a></td><td data-l="${esc(t('artikel_n'))}">${esc(zahl(x.artikel.length))}</td>
          <td data-l="${esc(t('beschreibung'))}">${esc(beschr(x.artikel[0]) || '–')}${x.artikel.length > 1 ? ' …' : ''}</td></tr>`).join('')}</tbody></table></div>`
      : artikelTabelle(teil ? teil.artikel : s.artikel)}
      ${teil ? `<p style="margin-top:18px"><a class="arrow" href="${esc(serieUrl(s))}">← ${esc(t('zur_serie').replace('{x}', sn(s)))}</a></p>` : ''}
      </div></section>
      <section class="band alt"><div class="wrap"><div class="card"><h2>${esc(t('hersteller_cta').replace('{x}', serieTitel(s)))}</h2><p>${esc(t('hersteller_cta_text'))}</p>
        <div class="btns"><a class="btn" href="${esc(link('#/kontakt') + '?thema=' + encodeURIComponent(serieTitel(s)))}#anfrage">${esc(t('beratung'))}</a></div></div>
        <p style="margin-top:28px"><a class="arrow" href="${esc(gruppeUrl(g))}">← ${esc(t('zur_gruppe').replace('{x}', gruppeName(g)))}</a> &nbsp; <a class="arrow" href="${esc(herstellerUrl(herstellerPendant(s.id.split('/')[0], LANG) || s.id.split('/')[0]))}">${esc(t('serien_von').replace('{x}', s.hersteller))} →</a></p></div></section>`;
  },
  /* Produktgruppe /our-products/<slug>/: Untergruppen mit ihren Serien und dem Text aus produktwissen.json */
  gruppe: (p) => {
    const g = p.gruppe, zahl = (n) => n.toLocaleString(t('zahlenformat')), pw = loadL('content/produktwissen.json').eintraege;
    const hs = new Set(g.serien.map(s => s.hersteller));
    const text = (LANG === 'en' ? g.text_en : g.text) || t('gruppe_text').replace('{n}', zahl(g.artikel)).replace('{s}', zahl(g.serien.length)).replace('{h}', zahl(hs.size));
    const ugs = g.untergruppen.map(u => ({ u, serien: g.serien.filter(s => s.untergruppen.includes(u.id)).sort((x, y) => y.artikel.length - x.artikel.length) })).filter(x => x.serien.length);
    return `${krumen(p)}<section class="pagehead"><div class="wrap"><p>${esc(t('produktgruppe'))}</p><h1>${esc(gruppeName(g))}</h1><p>${esc(text)}</p></div></section>
      ${ugs.map(({ u, serien }, i) => {
        const w = pw.find(e => e.titel === (LANG === 'en' ? u.wissen_en : u.wissen));
        return `<section class="band${i % 2 ? ' alt' : ''}"><div class="wrap"><h2>${esc((LANG === 'en' ? u.name_en : u.name) || u.id)}</h2>
          ${w ? `<details class="wissen"><summary>${esc(t('mehr_lesen'))}</summary><div class="prose">${absaetze(w.absaetze)}</div></details>` : ''}
          <div class="scroll"><table class="stack serien" data-sortierbar><thead><tr><th>${sortKopf(t('serie'), 0)}</th><th>${sortKopf(t('hersteller'), 1)}</th><th>${sortKopf(t('artikel_n'), 2)}</th></tr></thead><tbody>${serien.map(s => `<tr>
            <td data-l="${esc(t('serie'))}"><a href="${esc(serieUrl(s))}">${esc(sn(s))}</a></td><td data-l="${esc(t('hersteller'))}">${esc(s.hersteller)}</td><td data-l="${esc(t('artikel_n'))}" data-wert="${s.artikel.length}">${esc(zahl(s.artikel.length))}</td></tr>`).join('')}</tbody></table></div>
        </div></section>`;
      }).join('')}
      <section class="band"><div class="wrap"><p><a class="arrow" href="${href('#/produkte')}">← ${esc(t('alle_produkte'))}</a></p></div></section>`;
  },
  /* Herstellerseite /supplier/<slug>/ (Inhalt aus hersteller.json, Serien aus serien.json) */
  hersteller: (p) => {
    const e = herstellerListe().find(x => x.slug === p.slug), name = e.name, deS = deSlug(e);
    const K = katalog(), zahl = (n) => n.toLocaleString(t('zahlenformat'));
    const serien = [...K.serien.values()].filter(s => s.id.split('/')[0] === deS && s.artikel.length);
    const gruppen = [...K.gruppen.values()].map(g => ({ g, serien: serien.filter(s => s.gruppe === g.id) })).filter(x => x.serien.length);
    const n = serien.reduce((a, s) => a + s.artikel.length, 0);
    return `<section class="pagehead"><div class="wrap"><p>${esc(t('distributor'))}</p><h1>${esc(name)}</h1>${e.schwerpunkt ? `<p>${esc(e.schwerpunkt)}</p>` : ''}</div></section>
      <section class="band"><div class="wrap"><div class="split">
        <div class="card" style="display:flex;flex-direction:column;gap:12px;align-self:start">
          <div class="logo">${e.logo ? `<img src="${esc(src(e.logo))}" alt="${esc(name)}" data-ph="${esc(name)}">` : `<div class="ph">${esc(name)}</div>`}</div>
          ${(e.punkte || []).length ? `<h3 style="margin:0">${esc(t('schwerpunkte'))}</h3><ul class="ticks">${(e.punkte || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
          ${(e.produktkategorien || []).length ? `<h3 style="margin:0">${esc(t('produktkategorien'))}</h3><ul class="ticks">${e.produktkategorien.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
          <dl class="kv"><dt>${esc(t('industrie'))}</dt><dd>${esc(e.industrie || '–')}</dd><dt>${esc(t('applikation'))}</dt><dd>${esc(e.applikation || '–')}</dd></dl>
        </div>
        <article class="prose"><h2>${esc(t('ueber').replace('{x}', name))}</h2>${absaetze(e.text || [])}</article>
      </div></div></section>
      ${gruppen.length ? `<section class="band alt"><div class="wrap"><h2>${esc(t('serien_von').replace('{x}', name))}</h2><p class="muted">${esc(zahl(n))} ${esc(t('artikel_n'))} · ${esc(zahl(serien.length))} ${esc(t('serien'))}</p>
        ${gruppen.map(({ g, serien }) => `<h3 style="margin-top:24px"><a href="${esc(gruppeUrl(g))}">${esc(gruppeName(g))}</a></h3>
          <ul class="serienliste">${serien.map(s => `<li><a href="${esc(serieUrl(s))}">${esc(sn(s))}</a> <span class="muted">${esc(zahl(s.artikel.length))}</span></li>`).join('')}</ul>`).join('')}
      </div></section>` : ''}
      <section class="band"><div class="wrap"><div class="card"><h2>${esc(t('hersteller_cta').replace('{x}', name))}</h2><p>${esc(t('hersteller_cta_text'))}</p>
        <div class="btns"><a class="btn" href="${esc(link('#/kontakt') + '?thema=' + encodeURIComponent(name))}">${esc(t('beratung'))}</a></div></div>
      <p style="margin-top:28px"><a class="arrow" href="${href('#/hersteller')}">← ${esc(t('alle_hersteller_link'))}</a></p></div></section>`;
  },
  404: () => `<section class="pagehead"><div class="wrap"><h1>${esc(t('nicht_gefunden'))}</h1><p>${esc(t('nicht_gefunden_text'))}</p>
    <div class="btns"><a class="btn" href="${href('#/')}">${esc(t('zur_startseite'))}</a></div></div></section>`
};

/* ---------- Kopf & Fuß ---------- */
function header(s, p) {
  const f = s.firma;
  const nav = (s.navigation || []).map(n => {
    const pf = n.link.slice(1), on = pf === p.bereich;
    return `<a href="${href(n.link)}"${n.hervorgehoben ? ' class="nav-cta"' : ''}${on ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`;
  }).join('');
  return `<header class="top" id="top"><div class="wrap">
    <a class="brand" href="${href('#/')}">${f.logo ? `<img src="${esc(src(f.logo))}" alt="${esc(f.name)}" width="196" height="48">` : esc(f.name)}</a>
    <nav class="nav" aria-label="${esc(t('menue'))}">${nav}</nav>${sprachwahl(p)}
    <details class="menu"><summary>${esc(t('menue'))}</summary><nav class="nav" aria-label="${esc(t('menue'))}">${nav}</nav></details></div></header>`;
}
const sprachwahl = (p) => `<div class="lang" role="group" aria-label="${esc(t('sprache'))}"><a href="${esc(p.alt.de || '/')}" hreflang="de" lang="de"${LANG === 'de' ? ' aria-current="true"' : ''}>DE</a><span aria-hidden="true">|</span><a href="${esc(p.alt.en || '/en/')}" hreflang="en" lang="en"${LANG === 'en' ? ' aria-current="true"' : ''}>EN</a></div>`;
function footer(s, p) {
  const f = s.firma, ft = s.footer, nl = s.newsletter;
  const list = (l) => `<ul>${l.map(x => `<li><a href="${href(x.link)}">${esc(x.label)}</a></li>`).join('')}</ul>`;
  return `<footer id="foot"><div class="wrap cols">
    <div><h4>${esc(f.name)}</h4><p>${esc(f.slogan)}</p>
      <h4>${esc(nl.titel)}</h4><form class="nl" action="${esc(nl.action)}" method="post" target="_blank">
      <input type="email" name="email" id="nl-email" placeholder="${esc(nl.feld_label)}" aria-label="${esc(nl.feld_label)}" required>
      <label class="check" for="nl-ok"><input type="checkbox" id="nl-ok" name="OPT_IN" value="1" required><span>${esc(nl.einwilligung)}</span></label>
      <button class="btn small" type="submit">${esc(nl.button)}</button></form></div>
    <div><h4>${esc(ft.kontakt_titel)}</h4><p>${esc(f.telefon)}<br>${esc(f.fax)} (Fax)<br>${esc(f.strasse)}<br>${esc(f.plz_ort)}<br><a href="mailto:${esc(f.email)}">${esc(f.email)}</a></p>${list(ft.downloads)}</div>
    <div><h4>${esc(ft.seiten_titel || 'Seiten')}</h4>${list(ft.spalte_links)}</div>
    <div><h4>${esc(ft.rechtliches_titel || 'Rechtliches')}</h4>${list(ft.spalte_rechtliches)}</div></div>
    <div class="wrap legal"><span>${esc(ft.copyright.replace('{jahr}', new Date().getFullYear()))}</span>${sprachwahl(p)}</div></footer>`;
}

/* Verbliebene "#/…"-Links (z. B. in den Zeichnungen der Hero-Geschichte) in echte Adressen umschreiben */
const fixLinks = (html) => html.replace(/href="(#\/[^"]*)"/g, (m, l) => `href="${esc(link(l.replace(/&amp;/g, '&')))}"`);

/* ---------- Ganze Seite ---------- */
export function renderPage(p) {
  LANG = p.lang;
  const s = site();
  const body = fixLinks(BODY[p.art](p));
  const name = s.firma.name;
  const title = p.titel.includes(name) ? p.titel : `${p.titel} | ${name}`;
  const canonical = DOMAIN + p.url;
  const alts = p.art === '404' ? '' : [p.alt.de && `<link rel="alternate" hreflang="de" href="${DOMAIN}${esc(p.alt.de)}">`,
    p.alt.en && `<link rel="alternate" hreflang="en" href="${DOMAIN}${esc(p.alt.en)}">`,
    p.alt.de && `<link rel="alternate" hreflang="x-default" href="${DOMAIN}${esc(p.alt.de)}">`].filter(Boolean).join('\n');
  return `<!doctype html>
<html lang="${LANG}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
${p.beschreibung ? `<meta name="description" content="${esc(p.beschreibung)}">` : ''}
${p.art === '404' || VORSCHAU ? '<meta name="robots" content="noindex, nofollow">' : p.noindex ? '<meta name="robots" content="noindex, follow">' : ''}${p.art === '404' ? '' : `<link rel="canonical" href="${esc(canonical)}">`}
${alts}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(name)}">
<meta property="og:title" content="${esc(title)}">
${p.beschreibung ? `<meta property="og:description" content="${esc(p.beschreibung)}">` : ''}
${p.art === '404' ? '' : `<meta property="og:url" content="${esc(canonical)}">`}
<meta property="og:locale" content="${LANG === 'en' ? 'en_GB' : 'de_DE'}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/icon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/assets/icon-180.png">
<meta name="theme-color" content="#071626">
<link rel="stylesheet" href="/assets/fonts.css">
<link rel="stylesheet" href="/assets/style.css">
${jsonLd(p, canonical)}</head>
<body>
${header(s, p)}
<main id="app">${body}</main>
${footer(s, p)}
<script src="/assets/motion.js" defer></script>
${p.story ? '<script src="/assets/story.js" defer></script>\n' : ''}<script src="/assets/site.js" defer></script>
</body>
</html>
`;
}

/* ---------- schema.org (JSON-LD) für Artikelseiten: Product + BreadcrumbList; ohne Preis, daher ohne "offers" ---------- */
function jsonLd(p, canonical) {
  if (!['produkt', 'serie', 'gruppe'].includes(p.art)) return '';
  const st = site(), data = [];
  if (p.art === 'produkt') {
    const r = p.artikel, b = beschr(r);
    data.push({ '@context': 'https://schema.org', '@type': 'Product', name: r.nr, mpn: r.nr, sku: r.sku || r.nr, url: canonical,
      ...(r.hersteller ? { brand: { '@type': 'Brand', name: r.hersteller } } : {}), ...(b ? { description: b } : {}), category: gname(r.gruppe) });
  }
  data.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [[st.firma?.name || 'Beckmann Elektronik', seitenUrl('/')], ...krumenListe(p)]
    .map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: DOMAIN + u })) });
  return data.map(d => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>\n`).join('');
}

/* ---------- Liste aller Seiten (DE + EN) mit URL, Titel, Beschreibung und Sprachalternativen ---------- */
const kurz = (txt, n = 155) => { txt = String(txt || '').replace(/\s+/g, ' ').trim(); if (txt.length <= n) return txt; const c = txt.slice(0, n - 1); return c.slice(0, c.lastIndexOf(' ')) + ' …'; };
const ersterAbsatz = (list = []) => (list.find(a => a.trim() && !a.startsWith('#') && !a.startsWith('- ')) || '');

export function buildPages() {
  STORE = {};
  loadArt();
  const pages = [];
  for (const lang of ['de', 'en']) {
    LANG = lang;
    const s = site(lang);
    for (const sx of s.seiten) {
      const d = loadL(sx.datei);
      const kopf = d.abschnitte[0] || {};
      pages.push({ art: 'seite', lang, url: seitenUrl(sx.pfad), bereich: sx.pfad, datei: sx.datei, titel: d.titel,
        beschreibung: d.beschreibung || kurz(kopf.text || ersterAbsatz(kopf.absaetze)), story: d.abschnitte.some(a => a.typ === 'hero'),
        alt: { de: seitenUrl(sx.pfad, 'de'), en: seitenUrl(sx.pfad, 'en') } });
    }
    const paar = (f, e) => {
      const d = pendant(f, deSlug(e), 'de'), en = pendant(f, deSlug(e), 'en'), fn = f === 'blog.json' ? blogUrl : jobUrl;
      return { de: d && fn(d, 'de'), en: en && fn(en, 'en') };
    };
    for (const b of loadL('content/blog.json').eintraege) {
      pages.push({ art: 'blog', lang, url: blogUrl(b.slug), bereich: '/blog', slug: b.slug, titel: b.titel, beschreibung: kurz(ersterAbsatz(b.inhalt)), datum: b.datum, alt: paar('blog.json', b) });
    }
    for (const j of loadL('content/jobs.json').eintraege) {
      pages.push({ art: 'job', lang, url: jobUrl(j.slug), bereich: '/karriere', slug: j.slug, titel: j.titel, beschreibung: kurz(j.einleitung), alt: paar('jobs.json', j) });
    }
    for (const e of herstellerListe(lang)) {
      if (!e.slug) continue;
      const d = herstellerPendant(deSlug(e), 'de'), en = herstellerPendant(deSlug(e), 'en');
      pages.push({ art: 'hersteller', lang, url: herstellerUrl(e.slug), bereich: '/hersteller', slug: e.slug,
        titel: `${e.name} – ${t('distributor_titel')}`,
        beschreibung: e.meta_beschreibung || kurz(`${e.name}: ${e.schwerpunkt ? e.schwerpunkt + '. ' : ''}${ersterAbsatz(e.text)}`),
        alt: { de: d && herstellerUrl(d, 'de'), en: en && herstellerUrl(en, 'en') } });
    }
    /* Katalog: Produktgruppen, Serien (+ Teile großer Serien), eigene Artikelseiten */
    const K = katalog(), zahl = (n) => n.toLocaleString(t('zahlenformat'));
    for (const g of K.gruppen.values()) {
      if (!g.artikel) continue;
      pages.push({ art: 'gruppe', lang, url: gruppeUrl(g), bereich: '/produkte', gruppe: g, titel: `${gruppeName(g)} – ${t('alle_produkte')}`,
        beschreibung: kurz((lang === 'en' ? g.text_en : g.text) || `${gruppeName(g)}: ${t('gruppe_text').replace('{n}', zahl(g.artikel)).replace('{s}', zahl(g.serien.length)).replace('{h}', zahl(new Set(g.serien.map(s => s.hersteller)).size))}`),
        alt: { de: gruppeUrl(g, 'de'), en: gruppeUrl(g, 'en') } });
    }
    for (const s of K.serien.values()) {
      if (!s.artikel.length) continue;
      const g = gruppeVon(s.gruppe), bsp = s.artikel.slice(0, 3).map(r => r.nr).join(', ');
      pages.push({ art: 'serie', lang, url: serieUrl(s), bereich: '/produkte', serie: s, titel: `${serieTitel(s)} – ${gruppeName(g)}`,
        beschreibung: kurz(`${t('serie_von').replace('{x}', sn(s)).replace('{h}', s.hersteller)}: ${zahl(s.artikel.length)} ${t('artikel_n')}, z. B. ${bsp}. ${t('produkt_text')}`.replace('z. B.', lang === 'en' ? 'e.g.' : 'z. B.')),
        alt: { de: serieUrl(s, 'de'), en: serieUrl(s, 'en') } });
      for (const x of s.teile.values()) {
        pages.push({ art: 'serie', lang, url: serieUrl(s, lang, x.slug), bereich: '/produkte', serie: s, teil: x.slug, titel: `${serieTitel(s)} ${teilName(x.name)} – ${gruppeName(g)}`,
          beschreibung: kurz(`${t('serie_von').replace('{x}', sn(s)).replace('{h}', s.hersteller)}, ${teilName(x.name)}: ${zahl(x.artikel.length)} ${t('artikel_n')}, ${x.artikel.slice(0, 3).map(r => r.nr).join(', ')}. ${t('produkt_text')}`),
          alt: { de: serieUrl(s, 'de', x.slug), en: serieUrl(s, 'en', x.slug) } });
      }
    }
    const seen = new Set();
    for (const r of K.artikel) {
      if (!r.seite) continue;   /* alle anderen alten /produkt/-Adressen leiten auf ihre Serie um (weiterleitung.php) */
      if (seen.has(r.slug)) throw new Error(`katalog.json: slug "${r.slug}" kommt doppelt vor`);
      seen.add(r.slug);
      const b = beschr(r);
      pages.push({ art: 'produkt', lang, url: produktUrl(r.slug), bereich: '/produkte', artikel: r,
        titel: `${r.nr} – ${r.serie ? serieTitel(r.serie) : r.hersteller} | ${gname(r.gruppe)}`,
        beschreibung: kurz(`${r.nr} ${t('von')} ${r.hersteller}${b ? ': ' + b : ''}. ${t('produkt_text')}`),
        alt: { de: produktUrl(r.slug, 'de'), en: produktUrl(r.slug, 'en') } });
    }
  }
  pages.push({ art: '404', lang: 'de', url: '/404.html', bereich: '', titel: T.de.nicht_gefunden, beschreibung: '', alt: { de: '/', en: '/en/' } });
  const urls = new Set();
  for (const p of pages) { if (urls.has(p.url)) throw new Error('Doppelte URL: ' + p.url); urls.add(p.url); }
  return pages;
}

/* ---------- Suchindex /katalog-index.json (src/katalog-index.11ty.js) ---------- */
export function indexDaten() {
  const K = katalog(), h = [], hi = new Map(), g = [...K.gruppen.keys()], gi = new Map(g.map((x, i) => [x, i])), p = [], pi = new Map();
  const hNr = (x) => { if (!hi.has(x)) { hi.set(x, h.length); h.push(x); } return hi.get(x); };
  const seite = (r) => {
    if (!r.serie) return -1;
    const s = r.serie, k = s.id + '|' + r.teil;
    if (!pi.has(k)) {
      const ts = r.teil ? slug(r.teil) : '';
      const name = (l) => { LANG = l; return sn(s) + (r.teil ? ' · ' + teilName(r.teil) : ''); };
      pi.set(k, p.length);
      p.push([name('de'), hNr(s.hersteller), gi.get(s.gruppe) ?? -1, (LANG = 'de', serieUrl(s, 'de', ts)), (LANG = 'en', serieUrl(s, 'en', ts)), name('en')]);
    }
    return pi.get(k);
  };
  const a = K.artikel.map(r => {
    hNr(r.hersteller);
    const z = [r.nr, seite(r), r.slug === slug(r.nr) ? '' : r.slug, r.seite ? 1 : 0, gi.get(r.gruppe) ?? -1, hi.get(r.hersteller)];
    const b = r.be || r.b; if (b) z.push(b.length > 90 ? b.slice(0, 89) + "…" : b);
    return z;
  });
  return { h, g, p, a };
}

/* ---------- Daten für /weiterleitung.php (src/weiterleitung.11ty.js) ----------
   seiten: Liste [URL deutsch, URL englisch] der Ziele (Serien-, Teil-, Hersteller-, Katalogseite);
   teile:  { "ab": { "<slug>": Zielnummer, … }, … } nach den ersten zwei Zeichen des slugs; -1 = eigene Artikelseite */
export function weiterleitungDaten() {
  const K = katalog(), seiten = [], si = new Map(), teile = {};
  const ziel = (de, en) => { const k = de + '|' + en; if (!si.has(k)) { si.set(k, seiten.length); seiten.push([de, en]); } return si.get(k); };
  const teil = (s) => { const k = s.slice(0, 2).replace(/[^a-z0-9]/g, '_'); return teile[k] || (teile[k] = {}); };
  const fuer = (r) => r.seite ? -1 : ziel(...['de', 'en'].map(l => { LANG = l; return artikelLink(r, l).split('#')[0]; }));
  ziel(seitenUrl('/produkte', 'de'), seitenUrl('/produkte', 'en'));   /* Nr. 0 = Katalog (Fallback) */
  for (const r of K.artikel) teil(r.slug)[r.slug] = fuer(r);
  /* alte Adressen, die nicht mehr im Katalog sind: TDK B-Nummern auf ihre Serie (B + 5 Ziffern), sonst die TDK-Herstellerseite */
  for (const [sl, nr] of K.entfernt) {
    if (teil(sl)[sl] !== undefined) continue;
    const s = /^B\d{5}/i.test(nr) && K.serien.get('tdk-corporation/' + nr.slice(0, 6).toLowerCase());
    teil(sl)[sl] = s ? ziel(serieUrl(s, 'de'), serieUrl(s, 'en')) : /^B\d{5}/i.test(nr) ? ziel(herstellerUrl('tdk-corporation', 'de'), herstellerUrl(herstellerPendant('tdk-corporation', 'en') || 'tdk-corporation', 'en')) : 0;
  }
  return { seiten, teile };
}
