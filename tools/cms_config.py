#!/usr/bin/env python3
"""Erzeugt admin/config.yml (Sveltia CMS) aus dieser Datei.

Warum ein Skript statt einer handgeschriebenen config.yml?
  Die Abschnitt-Typen (hero, seitenkopf, text, karten …) kommen auf vielen Seiten vor.
  Hier ist jeder Typ genau einmal beschrieben; jede Seite nennt nur, welche Typen sie verwendet.
  So bleibt das CMS mit dem Code (src/_lib/render.js → R.<typ>) und content/ deckungsgleich.

Aufbau im CMS = Aufbau von content/:
  Seiten            content/seiten/<name>.json            (+ content/en/seiten/<name>.json)
  Rechtliches       content/seiten/{impressum,datenschutz,…}.json
  Blog              content/blog.json                      (+ content/en/blog.json)
  Karriere          content/jobs.json                      (+ content/en/jobs.json)
  Produktwissen     content/produktwissen.json             (+ content/en/produktwissen.json)
  Bausteine         content/bausteine.json                 (+ content/en/bausteine.json)
  Einstellungen     content/site.json                      (+ content/en/site.json)
Deutsch und Englisch sind zwei Sprach-Reiter desselben Eintrags (i18n), gespeichert wird
weiterhin in die getrennten Dateien unter content/ bzw. content/en/.

Aufruf (nach Änderungen an diesem Skript):  python3 tools/cms_config.py
Keine Zusatzpakete nötig.
"""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
REPO = "musudik/beckmann-elektronik-site"   # nach Übergabe an den Kunden anpassen
SITE_URL = "https://beckmann-elektronik-site.powersolutionsmunich-1c0.workers.dev"

# ---------------------------------------------------------------- Feld-Helfer
def f(name, label, widget="string", hint=None, req=False, **kw):
    d = {"name": name, "label": label, "widget": widget}
    if not req: d["required"] = False
    if hint: d["hint"] = hint
    d.update(kw)
    return d

S = lambda n, l, **kw: f(n, l, "string", **kw)
T = lambda n, l, **kw: f(n, l, "text", **kw)
B = lambda n, l, **kw: f(n, l, "boolean", **kw)
N = lambda n, l, **kw: f(n, l, "number", value_type="int", **kw)
HINWEIS = {"name": "_hinweis", "label": "Hinweis für Entwickler", "widget": "hidden"}

LINK_HINT = ('Interne Seiten mit #/ schreiben, z. B. #/kontakt, #/produkte, #/hersteller/wima, #/blog/<slug>. '
             'Die echte Adresse je Sprache wird beim Bauen eingesetzt. Externe Links mit https://')
def LINK(n="link", l="Link", **kw): return S(n, l, hint=LINK_HINT, **kw)
def BTN(n="button", l="Button"):
    return f(n, l, "object", collapsed="auto", summary="{{fields.label}}",
             fields=[S("label", "Beschriftung"), LINK()])
def BTNS(n="buttons", l="Buttons"):
    return f(n, l, "list", collapsed=True, summary="{{fields.label}}", fields=[S("label", "Beschriftung"), LINK()])
def LS(n, l, item="Punkt", leer_ok=False, **kw):   # Liste einfacher Texte, eine Zeile pro Punkt
    return f(n, l, "list", field=S("punkt", item, req=not leer_ok), **kw)
def ABS(n="absaetze", l="Absätze"):        # Mini-Format wie im Blog
    return f(n, l, "list", collapsed="auto", minimize_collapsed="auto",
             hint='Ein Eintrag pro Absatz. "## " am Anfang = Zwischenüberschrift, "### " = kleine Überschrift, "- " = Aufzählungspunkt.',
             field=T("absatz", "Absatz", req=True))
def IMG(n="bild", l="Bild", ordner="assets/bilder", **kw):
    return f(n, l, "image", media_folder="/" + ordner, public_folder=ordner,
             hint=f"Datei liegt in {ordner}/ (Pfad ohne / am Anfang).", **kw)
ILLUS = ["markt", "engineering", "logistik", "hersteller", "nachwuchs", "hybrid", "lieferkette"]
def ILLU(n="illustration", l="Illustration"):
    return f(n, l, "select", options=ILLUS, hint="Gezeichnete Grafik aus assets/illus.js. Leer lassen = Foto verwenden.")

# ---------------------------------------------------------------- Abschnitt-Typen (= R.<typ> in src/_lib/render.js)
SZENEN = ["kraftwerk", "umspannung", "haus", "geraet", "platine", "bauteile", "bilanz"]
TYPEN = {
    "hero": ("Startseite: Kopf mit Animation", [
        S("ueberschrift", "Überschrift"), S("unterzeile", "Unterzeile"), T("text", "Text"),
        f("suche", "Artikelsuche", "object", collapsed=True, fields=[
            S("label", "Beschriftung"), S("platzhalter", "Platzhalter im Feld"), S("button", "Button-Text"),
            LINK("ziel", "Zielseite")]),
        BTNS(), S("video", "Video-Link", hint="https://… (YouTube o. ä.)"),
        f("kennzahlen", "Kennzahlen", "list", collapsed=True, summary="{{fields.wert}} {{fields.label}}",
          fields=[S("wert", "Wert"), S("label", "Beschriftung")]),
        S("hinweis_werte", "Hinweis unter den Messwerten"),
        S("leistung_label", "Beschriftung Leistungsanzeige"),
        f("szenen", "Animation: Szenen", "list", collapsed=True, minimize_collapsed=True,
          summary="{{fields.titel}}",
          hint="Die Zeichnungen stehen in assets/story.js; hier nur Texte und Messwerte. Reihenfolge = Ablauf.",
          fields=[f("typ", "Zeichnung", "select", options=SZENEN, req=True), S("titel", "Kurztitel (Navigation)"),
                  f("zoom", "Zoom-Punkt (x, y)", "list", field=N("wert", "Wert", req=True),
                    hint="Zwei Zahlen: Mittelpunkt der Zeichnung, in die gezoomt wird."),
                  S("ueberschrift", "Überschrift"), T("text", "Text"),
                  LS("bauteile", "Passende Bauteile", "Bauteil"),
                  f("werte", "Messwerte", "list", collapsed=True, summary="{{fields.label}}: {{fields.von}}–{{fields.bis}} {{fields.einheit}}",
                    fields=[S("label", "Beschriftung"), N("von", "von"), N("bis", "bis"), S("einheit", "Einheit"),
                            N("nachkomma", "Nachkommastellen"), B("leistung", "Ist Leistungswert"),
                            f("stufen", "Stufen", "list", field=N("wert", "Wert", req=True))])]),
    ]),
    "logoband": ("Hersteller-Logos (laufendes Band)", [
        HINWEIS, S("kicker", "Kleine Überschrift"),
        f("link", "Link", "object", collapsed="auto", fields=[S("label", "Beschriftung"), LINK()]),
        S("pause", "Text Pause-Knopf"), S("weiter", "Text Weiter-Knopf"),
    ]),
    "mehrwert": ("Karten mit Grafik (Ihr Mehrwert)", [
        S("kicker", "Kleine Überschrift"), S("ueberschrift", "Überschrift"),
        f("karten", "Karten", "list", collapsed=True, summary="{{fields.titel}}", fields=[
            ILLU(), S("titel", "Titel"), LS("punkte", "Punkte"),
            f("link", "Link", "object", collapsed="auto", required=False, fields=[S("label", "Beschriftung"), LINK()])]),
    ]),
    "kategorien": ("Produktportfolio (aufklappbare Gruppen)", [
        S("kicker", "Kleine Überschrift"), S("ueberschrift", "Überschrift"), T("einleitung", "Einleitung"),
        f("gruppen", "Gruppen", "list", collapsed=True, summary="{{fields.titel}}", fields=[
            S("titel", "Titel"), IMG(), LS("eintraege", "Kategorien", "Kategorie")]),
        S("mehr_label", "Beschriftung 'Mehr'"), ABS(), BTN(),
    ]),
    "kompetenzen": ("Bild mit Kennzahlen", [
        IMG(), S("bild_alt", "Bildbeschreibung (für Screenreader/Google)"),
        f("box", "Box auf dem Bild", "object", collapsed=True, fields=[S("titel", "Titel"), T("text", "Text"), LINK()]),
        S("kicker", "Kleine Überschrift"), S("ueberschrift", "Überschrift"), T("text", "Text"),
        f("zahlen", "Zahlen", "list", collapsed=True, summary="{{fields.wert}} {{fields.label}}",
          fields=[S("wert", "Wert"), S("label", "Beschriftung")]),
        BTN(),
    ]),
    "arbeitsweise": ("Schritte (So arbeiten wir)", [
        S("kicker", "Kleine Überschrift"), S("seitenlabel", "Beschriftung Seitenzähler"),
        f("eintraege", "Schritte", "list", collapsed=True, summary="{{fields.titel}}",
          fields=[S("kurz", "Kurzname"), S("titel", "Titel"), T("text", "Text")]),
        BTN(),
    ]),
    "blog-vorschau": ("Neueste Blogbeiträge", [
        HINWEIS, S("ueberschrift", "Überschrift"), N("anzahl", "Anzahl Beiträge"), S("link_label", "Beschriftung Link"),
        f("titel_uebersetzt", "Kurztitel je Beitrag", "keyvalue", key_label="slug des Beitrags", value_label="Angezeigter Titel",
          hint="Optional: kürzerer Titel für die Kacheln. Schlüssel = deutscher slug des Beitrags."),
    ]),
    "ansprechpartner": ("Ansprechpartner (Foto, Kontakt)", [
        S("kicker", "Kleine Überschrift"), S("name", "Name"), S("funktion", "Funktion"),
        IMG(), S("telefon", "Telefon"), S("email", "E-Mail"), IMG("hintergrund", "Hintergrundbild"), BTN(),
    ]),
    "seitenkopf": ("Seitenkopf (Überschrift + Text)", [
        S("ueberschrift", "Überschrift", req=True), T("text", "Text"), BTN(),
    ]),
    "text": ("Text (mit optionalem Bild)", [
        S("ueberschrift", "Überschrift"), ABS(), IMG(), S("bild_alt", "Bildbeschreibung"), BTN(),
    ]),
    "bild-text": ("Bild und Text im Wechsel", [
        f("eintraege", "Blöcke", "list", collapsed=True, summary="{{fields.titel}}", thumbnail="bild", fields=[
            S("titel", "Titel"), T("text", "Text"), LS("punkte", "Punkte"), IMG()]),
    ]),
    "karten": ("Karten", [
        S("kicker", "Kleine Überschrift"),
        f("eintraege", "Karten", "list", collapsed=True, summary="{{fields.titel}}", fields=[
            S("titel", "Titel"), ABS(), LS("punkte", "Punkte")]),
        BTN(),
    ]),
    "fakten": ("Fakten (Titel + Text)", [
        S("ueberschrift", "Überschrift"),
        f("eintraege", "Fakten", "list", collapsed=True, summary="{{fields.titel}}", fields=[S("titel", "Titel"), T("text", "Text")]),
    ]),
    "zeitleiste": ("Zeitleiste", [
        HINWEIS, S("ueberschrift", "Überschrift"),
        f("eintraege", "Einträge", "list", collapsed=True, summary="{{fields.jahr}} – {{fields.titel}}",
          fields=[S("jahr", "Jahr"), S("titel", "Titel"), T("text", "Text")]),
    ]),
    "personen": ("Personen / Ansprechpartner", [
        S("ueberschrift", "Überschrift"), T("text", "Text"),
        f("eintraege", "Personen", "list", collapsed=True, summary="{{fields.name}} – {{fields.rolle}}", thumbnail="bild", fields=[
            S("name", "Name"), S("rolle", "Rolle"), IMG(), S("video", "Video-Link"), S("region", "Region"),
            S("telefon", "Telefon"), S("email", "E-Mail")]),
    ]),
    "hersteller": ("Herstellerliste (jeder Eintrag = eigene Seite /supplier/<slug>/)", [
        S("ueberschrift", "Überschrift"), T("text", "Text"), BTN(),
        f("eintraege", "Hersteller", "list", collapsed=True, summary="{{fields.name}}", thumbnail="logo", fields=[
            S("name", "Name", req=True),
            S("slug", "URL-Teil", req=True, pattern=["^[a-z0-9-]+$", "Nur Kleinbuchstaben, Ziffern und Bindestriche"],
              hint="Ergibt /supplier/<URL-Teil>/. Wie auf der alten Seite; nach Veröffentlichung nicht mehr ändern."),
            S("uebersetzung_von", "Nur englisch: URL-Teil des deutschen Eintrags",
              hint="Verbindet die englische mit der deutschen Herstellerseite (Sprachumschalter, hreflang)."),
            IMG("logo", "Logo", "assets/hersteller"), S("schwerpunkt", "Schwerpunkt (eine Zeile)"),
            LS("punkte", "Stärken"),
            LS("produktkategorien", "Produktkategorien", item="Kategorie", hint="Wird auf der Herstellerseite als Liste angezeigt."),
            S("industrie", "Industrie"), S("applikation", "Applikation"),
            f("text", "Beschreibung (Herstellerseite)", "list", collapsed="auto",
              hint='Ein Eintrag pro Absatz, "- " am Anfang = Aufzählungspunkt.', field=T("absatz", "Absatz", req=True)),
            T("meta_beschreibung", "Google-Beschreibung (optional)", hint="Sonst aus Schwerpunkt und erstem Absatz gebildet (max. ca. 155 Zeichen)."),
            S("katalog_name", "Name im Katalog (optional)", hint="Nur wenn der Hersteller in katalog.json anders heißt."),
        ]),
    ]),
    "rechtstext": ("Rechtstext (lange Texte)", [
        HINWEIS, S("ueberschrift", "Überschrift", req=True), ABS(),
    ]),
    "katalog": ("Artikelkatalog mit Suche", [
        S("ueberschrift", "Überschrift"), T("text", "Text"),
        S("datei", "Datei", hint="Wird nicht mehr verwendet: der Katalog kommt aus content/katalog.json (tools/serien_import.py aus der Produktliste, nicht im CMS)."),
        S("button_anfrage", "Text Anfrage-Button"),
    ]),
    "baustein": ("Baustein einfügen (aus Bausteine)", [
        f("name", "Baustein", "select", options=["meilensteine"], req=True),
    ]),
    "kontakt-formular": ("Kontaktformular", [S("ueberschrift", "Überschrift")]),
    "produktwissen": ("Produktwissen / FAQ (Inhalt aus Produktwissen)", [S("ueberschrift", "Überschrift")]),
    "jobs": ("Stellenliste (Inhalt aus Karriere)", [S("ueberschrift", "Überschrift")]),
    "blog-liste": ("Blogliste (Inhalt aus Blog)", []),
}

def abschnitte(erlaubt):
    types = []
    for t in erlaubt:
        label, fields = TYPEN[t]
        types.append({"name": t, "label": label, "widget": "object", "fields": fields,
                      **({"summary": "{{fields.ueberschrift}}"} if any(x["name"] == "ueberschrift" for x in fields) else {})})
    return f("abschnitte", "Abschnitte (von oben nach unten)", "list", req=True, typeKey="typ", collapsed=True,
             types=types, i18n=True,
             hint="Reihenfolge = Reihenfolge auf der Seite. Mit + neue Abschnitte einfügen.")

def seite_felder(erlaubt):
    return [
        S("titel", "Seitentitel (Browser-Tab, Google)", req=True, i18n=True),
        T("beschreibung", "Google-Beschreibung (Meta Description)", i18n=True,
          hint="1–2 Sätze, max. ca. 155 Zeichen. Erscheint in den Google-Suchergebnissen."),
        abschnitte(erlaubt),
    ]

ALLGEMEIN = ["seitenkopf", "text", "bild-text", "karten", "fakten", "baustein"]
# Seite: (Dateiname ohne .json, Bezeichnung, Typen, Adresse DE (nur wenn EN gleich + /en), Icon)
SEITEN = [
    ("start", "Startseite", ["hero", "logoband", "mehrwert", "kategorien", "kompetenzen", "arbeitsweise", "blog-vorschau", "ansprechpartner"] + ALLGEMEIN, "/", "home"),
    ("hersteller", "Hersteller (Übersicht + Herstellerseiten)", ["hersteller"] + ALLGEMEIN, "/suppliers/", "factory"),
    ("produkte", "Produkte", ["katalog", "produktwissen"] + ALLGEMEIN, "/our-products/", "memory"),
    ("loesungen", "Lösungen", ["blog-vorschau"] + ALLGEMEIN, "/services/", "build"),
    ("ueber-uns", "Über uns", ["zeitleiste", "personen"] + ALLGEMEIN, "/about/", "groups"),
    ("blog", "Blog (Übersichtsseite)", ["blog-liste"] + ALLGEMEIN, "/publications/", "article"),
    ("kontakt", "Kontakt", ["personen", "kontakt-formular"] + ALLGEMEIN, "/contacts/", "mail"),
    ("karriere", "Karriere (Übersichtsseite)", ["jobs"] + ALLGEMEIN, None, "work"),
    ("faq", "FAQ", ["produktwissen"] + ALLGEMEIN, None, "help"),
]
RECHTLICH = [
    ("impressum", "Impressum", "/impressum/"), ("datenschutz", "Datenschutz", "/privacy-policy/"),
    ("agb", "AGB", None), ("rechtliche-hinweise", "Rechtliche Hinweise", None), ("barrierefreiheit", "Barrierefreiheit", None),
]

def datei(name, label, pfad, fields, preview=None, icon=None):
    d = {"name": name, "label": f"{label} · {pfad.rsplit('/', 1)[-1]}", "file": pfad, "format": "json", "i18n": True, "fields": fields}
    if icon: d["icon"] = icon
    if preview: d["preview_path"] = "/{{locale}}" + preview if preview != "/" else "/{{locale}}/"
    return d

def sprachpfad(p):  # content/seiten/x.json -> content/{{locale}}/seiten/x.json (de = ohne Ordner)
    return "content/{{locale}}/" + p

# ---------------------------------------------------------------- Sammlungen
LISTE_BLOG = [
    HINWEIS,
    f("eintraege", "Beiträge", "list", req=True, i18n=True, collapsed=True, summary="{{fields.datum}} – {{fields.titel}}", thumbnail="bild",
      add_to_top=True, fields=[
        S("titel", "Titel", req=True),
        S("slug", "URL-Teil", req=True, pattern=["^[a-z0-9-]+$", "Nur Kleinbuchstaben, Ziffern und Bindestriche"],
          hint="Ergibt /<URL-Teil>/ (englisch /en/<URL-Teil>/). Nach Veröffentlichung nicht mehr ändern."),
        S("uebersetzung_von", "Nur englisch: URL-Teil des deutschen Beitrags",
          hint="Verbindet die englische mit der deutschen Fassung (Sprachumschalter, hreflang)."),
        f("datum", "Datum", "datetime", req=True, time_format=False, format="YYYY-MM-DD"),
        S("kategorie", "Kategorie"), IMG(), ILLU(),
        f("inhalt", "Absätze", "list", req=True, field=T("absatz", "Absatz", req=True),
          hint='Ein Eintrag pro Absatz. "## " am Anfang = Zwischenüberschrift, "- " = Aufzählungspunkt.'),
      ]),
]
LISTE_JOBS = [
    HINWEIS,
    f("gemeinsam", "Für alle Stellen", "object", req=True, i18n=True, collapsed=True, fields=[
        S("wir_bieten_titel", "Überschrift 'Wir bieten'"), LS("wir_bieten", "Wir bieten"),
        T("bewerben_text", "Bewerbungstext"), T("bewerben_kontakt", "Bewerbungskontakt", hint="E-Mail-Adressen und Links werden automatisch klickbar.")]),
    f("eintraege", "Stellen", "list", req=True, i18n=True, collapsed=True, summary="{{fields.titel}}", fields=[
        S("titel", "Titel", req=True),
        S("slug", "URL-Teil", req=True, pattern=["^[a-z0-9-]+$", "Nur Kleinbuchstaben, Ziffern und Bindestriche"],
          hint="Ergibt /job/<URL-Teil>/ (englisch /en/job/<URL-Teil>/). Nach Veröffentlichung nicht mehr ändern."),
        S("uebersetzung_von", "Nur englisch: URL-Teil der deutschen Stelle",
          hint="Verbindet die englische mit der deutschen Fassung (Sprachumschalter, hreflang)."),
        T("einleitung", "Einleitung"),
        f("listen", "Aufzählungen", "list", collapsed=True, summary="{{fields.titel}}", fields=[S("titel", "Überschrift"), LS("punkte", "Punkte")]),
    ]),
]
LISTE_PW = [
    HINWEIS,
    f("eintraege", "Themen", "list", req=True, i18n=True, collapsed=True, summary="{{fields.gruppe}} · {{fields.titel}}", fields=[
        S("titel", "Frage / Thema", req=True), S("gruppe", "Gruppe", hint="Filter-Chip auf der FAQ-Seite; gleiche Schreibweise = gleiche Gruppe."), ABS()]),
]
BAUSTEINE = [
    HINWEIS,
    f("meilensteine", "Meilensteine (Zahlen-Band)", "object", req=True, i18n=True, fields=[
        {"name": "typ", "label": "Typ", "widget": "hidden", "default": "zahlen"}, S("kicker", "Kleine Überschrift"), S("ueberschrift", "Überschrift"),
        S("unterzeile", "Unterzeile"), ABS(),
        f("eintraege", "Zahlen", "list", collapsed=True, summary="{{fields.wert}} {{fields.label}}", fields=[S("wert", "Wert"), S("label", "Beschriftung")]),
        BTN()]),
]
NAVLINK = [S("label", "Beschriftung"), LINK()]
EINSTELLUNGEN = [
    f("firma", "Firma und Kontakt", "object", req=True, i18n=True, collapsed=True, fields=[
        S("name", "Name"), S("rechtsform", "Rechtsform"), S("slogan", "Slogan"), IMG("logo", "Logo", "assets"),
        S("strasse", "Straße"), S("plz_ort", "PLZ und Ort"), S("telefon", "Telefon"), S("fax", "Fax"),
        S("email", "E-Mail"), S("karriere_email", "E-Mail für Bewerbungen"), S("karte_link", "Link zur Karte")]),
    f("sprache", "Sprache", "object", req=True, i18n=True, collapsed=True, fields=[HINWEIS, S("code", "Sprachcode", hint="de bzw. en")]),
    f("navigation", "Hauptmenü", "list", req=True, i18n=True, collapsed=True, summary="{{fields.label}}",
      fields=NAVLINK + [B("hervorgehoben", "Als Button hervorheben")]),
    f("footer", "Fußzeile", "object", req=True, i18n=True, collapsed=True, fields=[
        S("seiten_titel", "Überschrift Spalte Seiten"),
        f("spalte_links", "Spalte Seiten", "list", collapsed=True, summary="{{fields.label}}", fields=NAVLINK),
        S("rechtliches_titel", "Überschrift Spalte Rechtliches"),
        f("spalte_rechtliches", "Spalte Rechtliches", "list", collapsed=True, summary="{{fields.label}}", fields=NAVLINK),
        S("kontakt_titel", "Überschrift Kontakt"),
        f("downloads", "Downloads (PDF)", "list", collapsed=True, summary="{{fields.label}}",
          fields=[S("label", "Beschriftung"), f("link", "Datei", "file", media_folder="/assets/dokumente", public_folder="assets/dokumente")]),
        S("copyright", "Copyright-Zeile")]),
    f("newsletter", "Newsletter", "object", req=True, i18n=True, collapsed=True, fields=[
        S("titel", "Titel"), T("text", "Text"), S("feld_label", "Feldbeschriftung"), T("einwilligung", "Einwilligungstext"),
        S("button", "Button"), S("action", "Formular-Adresse (Newsletter-Dienst)")]),
    f("formulare", "Kontaktformular", "object", req=True, i18n=True, collapsed=True, fields=[
        S("endpoint", "Formular-Dienst (Adresse)", hint="Leer = Vorschau-Modus, es wird nichts gesendet."),
        T("hinweis_endpoint", "Hinweis für Entwickler"),
        f("anfrage", "Anfrageformular", "object", collapsed=True, fields=[
            S("titel", "Titel"),
            f("felder", "Felder", "list", collapsed=True, summary="{{fields.label}}", fields=[
                S("name", "Technischer Name", hint="Nur a-z, ohne Leerzeichen. Nicht ändern bei bestehenden Feldern."),
                S("label", "Beschriftung"), B("pflicht", "Pflichtfeld"),
                f("typ", "Feldtyp", "select", hint="Leer = einzeilige Eingabe. text = mehrzeiliges Textfeld, auswahl = Auswahlliste.",
                  options=[{"label": "E-Mail", "value": "email"}, {"label": "Telefon", "value": "tel"},
                           {"label": "Mehrzeiliger Text", "value": "text"}, {"label": "Auswahlliste", "value": "auswahl"}]),
                LS("optionen", "Auswahl (nur Feldtyp Auswahlliste)", "Option", leer_ok=True,
                   hint="Erster Eintrag leer = 'Bitte wählen'.")]),
            T("einwilligung", "Einwilligungstext"), S("button", "Button"), T("danke", "Danke-Text"), T("fehler", "Fehler-Text")])]),
    f("url_muster", "Adressmuster (Technik)", "object", req=True, i18n=True, collapsed=True,
      hint="Wie auf der alten WordPress-Seite. Nur nach Rücksprache ändern, sonst gehen Google-Rankings verloren.",
      fields=[S("blog", "Blog"), S("job", "Stellen"), S("produkt", "Produkte"), S("hersteller", "Hersteller")]),
    f("seiten", "Seiten und Adressen (Technik)", "list", req=True, i18n=True, collapsed=True, minimize_collapsed=True,
      summary="{{fields.url}}  ←  {{fields.datei}}",
      hint="Welche Datei unter welcher Adresse erscheint. Nur nach Rücksprache ändern.",
      fields=[S("pfad", "Interner Pfad (#/…)"), S("url", "Adresse"), S("datei", "Datei")]),
]

collections = [
    {"name": "seiten", "label": "Seiten", "icon": "description",
     "description": "content/seiten/*.json · englisch content/en/seiten/*.json",
     "i18n": True, "editor": {"preview": False},
     "files": [datei(n, l, sprachpfad(f"seiten/{n}.json"), seite_felder(t), url, icon) for n, l, t, url, icon in SEITEN]},
    {"name": "rechtliches", "label": "Rechtliches", "icon": "gavel",
     "description": "content/seiten/*.json · englisch content/en/seiten/*.json (englische Fassungen sind Übersetzungen, deutsch ist maßgeblich)",
     "i18n": True, "editor": {"preview": False},
     "files": [datei(n, l, sprachpfad(f"seiten/{n}.json"), seite_felder(["rechtstext", "seitenkopf", "text"]), url, "gavel") for n, l, url in RECHTLICH]},
    {"divider": True},
    {"name": "blog", "label": "Blog", "icon": "article", "description": "content/blog.json · englisch content/en/blog.json",
     "i18n": True, "editor": {"preview": False},
     "files": [datei("beitraege", "Blogbeiträge", sprachpfad("blog.json"), LISTE_BLOG, icon="article")]},
    {"name": "karriere", "label": "Karriere", "icon": "work", "description": "content/jobs.json · englisch content/en/jobs.json",
     "i18n": True, "editor": {"preview": False},
     "files": [datei("stellen", "Stellenanzeigen", sprachpfad("jobs.json"), LISTE_JOBS, icon="work")]},
    {"name": "produktwissen", "label": "Produktwissen / FAQ", "icon": "help",
     "description": "content/produktwissen.json · englisch content/en/produktwissen.json (erscheint auf Produkte und FAQ)",
     "i18n": True, "editor": {"preview": False},
     "files": [datei("themen", "Themen", sprachpfad("produktwissen.json"), LISTE_PW, icon="help")]},
    {"name": "produktgruppen", "label": "Produktgruppen", "icon": "category",
     "description": "content/produktgruppen.json · Seiten /our-products/<slug>/ (deutsch und englisch in einer Datei). Serien und Artikel kommen aus der Produktliste (tools/serien_import.py).",
     "editor": {"preview": False},
     "files": [{"name": "gruppen", "label": "Produktgruppen · produktgruppen.json", "file": "content/produktgruppen.json", "format": "json", "icon": "category", "fields": [
        HINWEIS,
        f("gruppen", "Gruppen", "list", req=True, collapsed=True, summary="{{fields.name}}", allow_add=False, allow_remove=False, allow_reorder=True, fields=[
            S("id", "Name in der Produktliste", req=True, hint="Genau wie Spalte 'Produktgruppe (Seite)' in der Excel-Liste. Nicht ändern."),
            S("name", "Name deutsch", req=True), S("name_en", "Name englisch", req=True),
            S("slug", "URL-Teil deutsch", req=True, pattern=["^[a-z0-9-]+$", "Nur Kleinbuchstaben, Ziffern und Bindestriche"], hint="Ergibt /our-products/<URL-Teil>/. Nach Veröffentlichung nicht mehr ändern."),
            S("slug_en", "URL-Teil englisch", req=True, pattern=["^[a-z0-9-]+$", "Nur Kleinbuchstaben, Ziffern und Bindestriche"]),
            T("text", "Einleitung deutsch", req=False, hint="Leer = automatischer Text mit Anzahl Artikel/Serien."), T("text_en", "Einleitung englisch", req=False),
            f("untergruppen", "Untergruppen", "list", collapsed=True, summary="{{fields.name}}", allow_add=False, allow_remove=False, fields=[
                S("id", "Name in der Produktliste", req=True, hint="Genau wie Spalte 'Untergruppe' in der Excel-Liste. Nicht ändern."),
                S("name", "Name deutsch", req=True), S("name_en", "Name englisch", req=True),
                S("wissen", "Produktwissen-Eintrag (deutscher Titel)", req=False), S("wissen_en", "Produktwissen-Eintrag (englischer Titel)", req=False),
            ]),
        ]),
     ]}]},
    {"name": "bausteine", "label": "Bausteine", "icon": "widgets",
     "description": "content/bausteine.json · Abschnitte, die auf mehreren Seiten erscheinen (Abschnitt-Typ 'Baustein')",
     "i18n": True, "editor": {"preview": False},
     "files": [datei("bausteine", "Bausteine", sprachpfad("bausteine.json"), BAUSTEINE, icon="widgets")]},
    {"divider": True},
    {"name": "einstellungen", "label": "Einstellungen", "icon": "settings",
     "description": "content/site.json · englisch content/en/site.json: Firma, Menü, Fußzeile, Formulare, Adressen",
     "i18n": True, "editor": {"preview": False},
     "files": [datei("site", "Website-Einstellungen", sprachpfad("site.json"), EINSTELLUNGEN, icon="settings")]},
]

config = {
    "backend": {"name": "github", "repo": REPO, "branch": "main",
                "commit_messages": {"update": "CMS: {{path}} geändert", "create": "CMS: {{path}} angelegt", "delete": "CMS: {{path}} gelöscht"}},
    "site_url": SITE_URL,
    "media_folder": "assets/bilder",
    "public_folder": "assets/bilder",
    # leere optionale Felder nicht als null/""/[] speichern (render.js prüft auf "vorhanden")
    "output": {"omit_empty_optional_fields": True},
    "i18n": {"locales": ["de", "en"], "default_locale": "de", "omit_default_locale_from_file_path": True,
             "omit_default_locale_from_preview_path": True},
    "collections": collections,
}

# ---------------------------------------------------------------- YAML ausgeben (ohne Zusatzpakete)
def y(v, ind=0):
    p = "  " * ind
    if isinstance(v, dict):
        if not v: return " {}"
        out = ""
        for k, x in v.items():
            if isinstance(x, (dict, list)) and x:
                out += f"\n{p}{k}:" + y(x, ind + 1)
            else:
                out += f"\n{p}{k}: " + y(x, ind + 1).lstrip()
        return out
    if isinstance(v, list):
        if not v: return " []"
        if all(not isinstance(x, (dict, list)) for x in v):
            return " [" + ", ".join(y(x).strip() for x in v) + "]"
        out = ""
        for x in v:
            body = y(x, ind + 1)
            out += f"\n{p}- " + body.lstrip("\n").lstrip()
        return out
    if isinstance(v, bool): return "true" if v else "false"
    if isinstance(v, (int, float)): return str(v)
    return json.dumps(v.replace("<", "[").replace(">", "]"), ensure_ascii=False)   # <…> würde das CMS als HTML verschlucken

# ---------------------------------------------------------------- Inhalte in CMS-Reihenfolge bringen
# Das CMS speichert die Schlüssel in der Reihenfolge der Felder oben. Damit eine Änderung im CMS
# nur die geänderte Zeile im Git-Diff zeigt, ordnet "--ordnen" die JSON-Dateien einmalig genauso.
def pfade(felder, pre=""):
    """Alle Feldpfade in Definitionsreihenfolge, z. B. abschnitte.*.eintraege.*.titel (wie Sveltia sie sortiert)."""
    for fd in felder:
        p = pre + fd["name"]
        yield p
        if fd.get("types"):
            for tt in fd["types"]: yield from pfade(tt["fields"], p + ".*.")
        elif fd.get("fields"):
            yield from pfade(fd["fields"], p + (".*." if fd["widget"] == "list" else "."))

def feldinfo(felder, pre=""):
    """Pfad -> Felddefinition (bei gleichen Namen in mehreren Typen: erste)."""
    info = {}
    for fd in felder:
        p = pre + fd["name"]
        info.setdefault(p, fd)
        if fd.get("types"):
            for tt in fd["types"]:
                for k, v in feldinfo(tt["fields"], p + ".*.").items(): info.setdefault(k, v)
        elif fd.get("fields"):
            for k, v in feldinfo(fd["fields"], p + (".*." if fd["widget"] == "list" else ".")).items(): info.setdefault(k, v)
    return info

def leer(v): return v is None or v == "" or v == [] or v == {}

def ordnen(wert, felder):
    """Schlüssel so sortieren und leere optionale Felder so behandeln, wie das CMS beim Speichern schreibt."""
    rang = {p: i for i, p in reversed(list(enumerate(pfade(felder))))}
    info = feldinfo(felder)
    def typfelder(pfad, typ):
        fd = info.get(pfad)
        if fd and fd.get("types"):
            tt = next((x for x in fd["types"] if x["name"] == typ), None)
            return tt["fields"] if tt else []
        return None
    def geh(v, pfad, felder_hier):
        if isinstance(v, list):
            return [geh(x, pfad + ".*", None) for x in v]
        if not isinstance(v, dict): return v
        listenpfad = pfad[:-2] if pfad.endswith(".*") else pfad
        fd = info.get(listenpfad)
        typkey = fd.get("typeKey") if fd else None
        out = {}
        if typkey and typkey in v: out[typkey] = v[typkey]
        erlaubt = None
        if typkey and typkey in v:
            erlaubt = {x["name"]: x for x in (typfelder(listenpfad, v[typkey]) or [])}
        def kind(k): return (pfad + "." if pfad else "") + k
        # fehlende Ja/Nein-Felder schreibt das CMS als false
        namen = list(v.keys())
        kandidaten = erlaubt.values() if erlaubt is not None else [x for p, x in info.items() if p.rsplit(".", 1)[0] == pfad] if pfad else felder
        for x in kandidaten:
            if x.get("widget") == "boolean" and x["name"] not in v: namen.append(x["name"]); v = {**v, x["name"]: False}
        for k in sorted((k for k in namen if k != typkey), key=lambda k: rang.get(kind(k), 10**6)):
            x = (erlaubt or {}).get(k) or info.get(kind(k))
            if x and x.get("required") is False and leer(v[k]): continue
            out[k] = geh(v[k], kind(k), None)
        return out
    return geh(wert, "", felder)

def alle_dateien():
    for c in collections:
        for fl in c.get("files", []):
            for lang in ("de", "en"):
                pfad = ROOT / fl["file"].replace("{{locale}}/", "" if lang == "de" else "en/")
                if pfad.exists(): yield pfad, fl["fields"]

import sys
if "--ordnen" in sys.argv:
    n = 0
    for pfad, felder in alle_dateien():
        alt = pfad.read_text(encoding="utf-8")
        neu = json.dumps(ordnen(json.loads(alt), felder), ensure_ascii=False, indent=2) + "\n"
        if neu != alt:
            pfad.write_text(neu, encoding="utf-8"); n += 1; print("geordnet:", pfad.relative_to(ROOT))
    print(n, "Dateien neu geordnet (Inhalt unverändert)")

kopf = ("# NICHT VON HAND BEARBEITEN – erzeugt von tools/cms_config.py.\n"
        "# Änderungen dort machen und neu erzeugen: python3 tools/cms_config.py\n")
(ROOT / "admin" / "config.yml").write_text(kopf + y(config).lstrip("\n") + "\n", encoding="utf-8")
print("admin/config.yml geschrieben:", sum(len(c.get("files", [])) for c in collections), "Dateien in", sum(1 for c in collections if "name" in c), "Bereichen")
