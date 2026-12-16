#!/usr/bin/env python3
"""Exportiert den kompletten Artikelkatalog aus dem alten WooCommerce-Shop
nach content/katalog.json.

Aufruf (Python 3.9+, keine Zusatzpakete nötig):
    python3 tools/katalog_export.py

Das Skript liest die öffentliche WooCommerce Store API seitenweise
(100 Artikel pro Seite) und schreibt nr, slug, sku, alte_slugs, hersteller, gruppe, beschreibung.

- nr   = Produktname im Shop (die Artikelnummer, wie sie auf der Seite steht)
- slug = URL-Teil im Shop; die neue Seite nutzt ihn 1:1: /produkt/<slug>/
- sku  = Artikelnummer im Shop mit Herstellerkürzel (z. B. WIMA-MKS4…)
- alte_slugs = Dubletten im Shop (gleiche sku, z. B. "<slug>-2"); diese
  Adressen werden später per 301 auf /produkt/<slug>/ umgeleitet
Es wartet kurz zwischen den Abfragen, weil der alte Server sonst mit
"429 Too Many Requests" antwortet.
"""
import html
import json
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

BASIS = "https://beckmann-elektronik.de/wp-json/wc/store/v1/products"
ZIEL = Path(__file__).resolve().parent.parent / "content" / "katalog.json"
PAUSE = 1.0  # Sekunden zwischen den Seiten
CACHE = Path(__file__).resolve().parent / "export"  # Zwischenspeicher je Seite (in .gitignore), erlaubt Fortsetzen

# Gruppenzuordnung über Stichworte in den WooCommerce-Kategorien
GRUPPEN = [
    ("Kondensatoren", ["kondensator", "capacitor", "elko", "folien", "keramik", "tantal", "superkond"]),
    ("Induktive Bauteile & Ferrite", ["indukt", "spule", "drossel", "ferrit", "inductor", "choke"]),
    ("Schutzbauteile & Sensoren", ["varistor", "ntc", "ptc", "sensor", "schutz", "thermistor", "tvs"]),
]


def text(s):
    s = re.sub(r"<[^>]+>", " ", s or "")
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def gruppe(kategorien):
    namen = " ".join(k.get("name", "") for k in kategorien).lower()
    for g, worte in GRUPPEN:
        if any(w in namen for w in worte):
            return g
    return "Sonstige"


def unterkategorie(kategorien):
    """Feinste Kategorie (die mit dem längsten Namen ist im Shop meist die Unterkategorie)."""
    namen = [text(k.get("name")) for k in kategorien if k.get("name")]
    return max(namen, key=len) if namen else ""


def hersteller(p):
    for a in p.get("attributes", []):
        if a.get("name", "").strip().lower() in ("brand", "marke", "hersteller", "manufacturer") or a.get("taxonomy") == "pa_brand":
            terms = a.get("terms") or []
            if terms:
                return text(terms[0].get("name"))
    for b in p.get("brands", []) or []:
        return text(b.get("name"))
    return ""


def seite(nr):
    c = CACHE / f"seite-{nr:04d}.json"
    if c.exists():
        d = json.loads(c.read_text(encoding="utf-8"))
        return d["daten"], d["seiten"]
    daten, tp = seite_laden(nr)
    if daten:
        CACHE.mkdir(exist_ok=True)
        c.write_text(json.dumps({"daten": daten, "seiten": tp}, ensure_ascii=False), encoding="utf-8")
    return daten, tp


def seite_laden(nr):
    url = f"{BASIS}?per_page=100&page={nr}"
    for versuch in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "katalog-export/1.0"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r), int(r.headers.get("X-WP-TotalPages", "0"))
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(10 * (versuch + 1))
                continue
            if e.code == 400:  # Seite gibt es nicht mehr
                return [], 0
            raise
    raise RuntimeError(f"Seite {nr} konnte nicht geladen werden")


def main():
    artikel, nr, gesamt_seiten = [], 1, None
    while True:
        daten, tp = seite(nr)
        gesamt_seiten = gesamt_seiten or tp
        if not daten:
            break
        for p in daten:
            artikel.append({
                "nr": text(p.get("name")) or text(p.get("sku")),
                "slug": p.get("slug", ""),
                "sku": text(p.get("sku")),
                "hersteller": hersteller(p),
                "gruppe": gruppe(p.get("categories", [])),
                "kategorie": unterkategorie(p.get("categories", [])),
                "beschreibung": text(p.get("short_description")) or text(p.get("description"))[:200],
            })
        print(f"Seite {nr}/{gesamt_seiten or '?'}: {len(artikel)} Artikel", file=sys.stderr)
        if gesamt_seiten and nr >= gesamt_seiten:
            break
        nr += 1
        if not (CACHE / f"seite-{nr:04d}.json").exists():
            time.sleep(PAUSE)  # nur vor echten Abfragen warten

    # Dubletten (gleiche sku bzw. gleicher Name): eine Seite, die übrigen Adressen als alte_slugs
    haupt = {}
    for a in artikel:
        key = (a["sku"] or a["nr"]).upper()
        if key not in haupt:
            haupt[key] = a
            continue
        h = haupt[key]
        # Adresse ohne angehängte "-2", "-3" … gewinnt
        if re.search(r"-\d+$", h["slug"]) and not re.search(r"-\d+$", a["slug"]):
            a, h = h, a
            haupt[key] = h
            h.setdefault("alte_slugs", []).extend(a.pop("alte_slugs", []))
        h.setdefault("alte_slugs", []).append(a["slug"])
    artikel = list(haupt.values())

    # Fehlt die Marke im Shop, über das Kürzel vor der Artikelnummer ergänzen (z. B. "NIC-…" → "NIC Components")
    kuerzel = {}
    for a in artikel:
        if a["hersteller"] and "-" in a["sku"]:
            kuerzel.setdefault(a["sku"].split("-")[0].upper(), {}).setdefault(a["hersteller"], 0)
            kuerzel[a["sku"].split("-")[0].upper()][a["hersteller"]] += 1
    for a in artikel:
        if not a["hersteller"] and "-" in a["sku"]:
            k = kuerzel.get(a["sku"].split("-")[0].upper())
            if k:
                a["hersteller"] = max(k, key=k.get)

    ZIEL.write_text(json.dumps({
        "_hinweis": "Automatisch erzeugt mit tools/katalog_export.py. Nicht von Hand bearbeiten, sondern neu exportieren.",
        "stand": date.today().isoformat(),
        "gesamt_im_alten_shop": len(artikel),
        "artikel": artikel,
    }, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Fertig: {len(artikel)} Artikel nach {ZIEL}", file=sys.stderr)


if __name__ == "__main__":
    main()
