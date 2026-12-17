#!/usr/bin/env python3
"""Holt die Artikelbeschreibungen aus dem alten Shop (WooCommerce Store API) für tools/serien_import.py.

    python3 tools/beschreibungen_export.py          # englischer Shop (?lang=en, alle ~227.000 Artikel)
    python3 tools/beschreibungen_export.py --de     # deutscher Shop (~53.000 Artikel, fast nur WIMA)

Schreibt tools/export/beschreibungen-<sprache>.json.gz (sku -> Beschreibung). Jede Seite (100 Artikel) wird in
tools/export/store-<sprache>/ zwischengespeichert, ein Abbruch kostet also nichts: einfach neu starten.
Läuft mit 3 parallelen Abrufen etwa 45 Minuten (englisch). Bei "429 Too Many Requests" wartet das Skript und versucht es erneut.
"""
import gzip, html, json, os, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

DE = "--de" in sys.argv
SPRACHE = "de" if DE else "en"
EXPORT = Path(__file__).resolve().parent / "export"
CACHE = EXPORT / f"store-{SPRACHE}"
API = "https://beckmann-elektronik.de/wp-json/wc/store/v1/products?per_page=100&orderby=id&order=asc" + ("" if DE else "&lang=en")


def text(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()


def abruf(url):
    req = urllib.request.Request(url, headers={"User-Agent": "beckmann-site-export"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r), int(r.headers.get("X-WP-TotalPages") or 0)


def seite(p):
    f = CACHE / f"{p:04d}.json"
    if f.exists():
        return
    for versuch in range(8):
        try:
            d, _ = abruf(f"{API}&page={p}")
            rows = [[x["id"], x["sku"], html.unescape(x["name"]), text(x["description"]) or text(x["short_description"]), x["permalink"]] for x in d]
            tmp = f.with_suffix(".tmp")
            tmp.write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
            os.replace(tmp, f)
            return
        except Exception:
            time.sleep(10 * (versuch + 1))
    print("Seite", p, "fehlgeschlagen – Skript einfach noch einmal starten", flush=True)


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    _, seiten = abruf(f"{API}&page=1")
    print(f"{seiten} Seiten à 100 Artikel", flush=True)
    with ThreadPoolExecutor(3) as ex:
        list(ex.map(seite, range(1, seiten + 1)))
    out = {}
    for f in sorted(CACHE.glob("*.json")):
        for _id, sku, name, b, _url in json.loads(f.read_text(encoding="utf-8")):
            if sku and b:
                out[sku] = b
    ziel = EXPORT / f"beschreibungen-{SPRACHE}.json.gz"
    with gzip.open(ziel, "wt", encoding="utf-8") as g:
        json.dump(out, g, ensure_ascii=False)
    print(f"{len(out)} Beschreibungen -> {ziel}")


if __name__ == "__main__":
    main()
