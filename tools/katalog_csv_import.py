#!/usr/bin/env python3
"""Schreibt content/katalog-en.json: die Artikel, die es im alten Shop nur auf Englisch gab.

Der deutsche Shop (Store API, tools/katalog_export.py) liefert ~53.000 Artikel, fast nur WIMA.
TDK/EPCOS, NIC, Nippon Chemi-Con, Samwha usw. gab es nur im englischen Shop (?lang=en).
Die Seite liest katalog.json und katalog-en.json zusammen (render.js katalog()).
Diese Artikel kommen aus einem CSV-Export des Shops (Spalten Produkt_ID, Name, Artikelnummer,
Bestand_Status, Kategorien, Datum) und bekommen "seite": false:
  - sie sind in der Suche auf /our-products/ und auf den Herstellerseiten,
  - sie bekommen KEINE eigene Seite (Link führt zur Anfrage im Kontaktformular),
  - alte Adressen /produkt/<slug>/ werden per 301 auf /our-products/?q=<slug> umgeleitet.
Artikel mit Google-Klicks bekommen später eine eigene Seite: Option --seiten (Liste mit slugs).

Aufruf (nach jedem katalog_export.py, sonst fehlen die Artikel wieder):
    python3 tools/katalog_csv_import.py tools/export/produkte-en.csv.gz [--seiten slugs.txt]
"""
import csv, gzip, json, re, sys, unicodedata
from datetime import date
from pathlib import Path

KATALOG = Path(__file__).resolve().parent.parent / "content" / "katalog.json"
ZIEL = Path(__file__).resolve().parent.parent / "content" / "katalog-en.json"
# Kürzel der Artikelnummer -> Herstellername wie in katalog.json / hersteller.json (katalog_name)
HERSTELLER = {"WIMA": "WIMA", "NIC": "NIC Components", "EPCO": "TDK", "TDK": "TDK", "NIPP": "Nippon Chemi-Con",
              "SAMW": "Samwha", "JOHA": "Johanson Dielectrics", "JOHT": "Johanson Technology", "SICS": "Exxelia",
              "THIN": "Thinking", "HOLY": "Holy Stone", "FROL": "Frolyt", "SUNG": "Sungho", "JOYI": "Joyin"}
GRUPPEN = {"Capacitors": "Kondensatoren", "Inductive Components & Ferrites": "Induktive Bauteile & Ferrite",
           "Protection Components & Sensors": "Schutzbauteile & Sensoren"}


def wp_slug(name):
    """Nachbau von WordPress sanitize_title (für Artikel ohne slug im Export)."""
    s = unicodedata.normalize("NFKD", name.replace("\xa0", " ")).encode("ascii", "ignore").decode().lower().strip()
    s = s.replace(".", "-")
    s = re.sub(r"[^a-z0-9 _-]", "", s)
    s = re.sub(r"\s+", "-", s)
    return re.sub(r"-+", "-", s).strip("-")


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    quelle = Path(sys.argv[1])
    seiten = set()
    if "--seiten" in sys.argv:
        seiten = {l.strip().strip("/").split("/")[-1] for l in open(sys.argv[sys.argv.index("--seiten") + 1], encoding="utf-8") if l.strip()}
    roh = gzip.open(quelle, "rt", encoding="utf-8") if quelle.suffix == ".gz" else open(quelle, encoding="utf-8")
    alt = json.loads(KATALOG.read_text(encoding="utf-8"))["artikel"]
    skus = {a.get("sku") for a in alt}
    slugs = {a["slug"] for a in alt} | {s for a in alt for s in a.get("alte_slugs", [])}
    neu, ohne = [], 0
    for r in csv.DictReader(roh):
        sku = (r.get("Artikelnummer") or "").strip()
        kurz = sku.split("-")[0].upper()
        if not sku or sku in skus or kurz not in HERSTELLER:
            ohne += not sku or kurz not in HERSTELLER
            continue
        nr = r["Name"].replace("\xa0", " ").strip()
        kats = [k.strip() for k in (r.get("Kategorien") or "").split(",") if k.strip()]
        top = next((k for k in kats if k in GRUPPEN), "")
        unter = [k for k in kats if k not in GRUPPEN and k != "Supplier products"]
        slug = wp_slug(nr) or wp_slug(sku)
        basis, i = slug, 2
        while slug in slugs:
            slug, i = f"{basis}-{i}", i + 1
        slugs.add(slug); skus.add(sku)
        a = {"nr": nr, "slug": slug, "sku": sku, "hersteller": HERSTELLER[kurz], "gruppe": GRUPPEN.get(top, "Sonstige"),
             "kategorie": unter[0] if unter else top}
        if slug not in seiten:
            a["seite"] = False
        neu.append(a)
    d = {"_hinweis": "Automatisch erzeugt mit tools/katalog_csv_import.py: Artikel, die es im alten Shop nur auf Englisch gab. "
                     "\"seite\": false = keine eigene Seite, nur in der Suche. Nicht von Hand bearbeiten.",
         "stand": date.today().isoformat(), "anzahl": len(neu), "artikel": neu}
    ZIEL.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    mit = sum(1 for a in neu if a.get("seite") is not False)
    print(f"{len(alt)} Artikel in katalog.json, {len(neu)} nach katalog-en.json ({mit} mit eigener Seite), {ohne} ohne Hersteller übersprungen")


if __name__ == "__main__":
    main()
