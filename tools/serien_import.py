#!/usr/bin/env python3
"""Baut den Produktkatalog aus Janinas Produktliste (Excel) neu auf: Serien, Produktgruppen, eigene Artikelseiten.

Eingaben
  1. die Excel-Liste "Beckmann Produkte Serien und Search Console" (Blätter "Alle Produkte", "Serien", "Behalten",
     "Nicht mehr im Katalog"), z. B. tools/export/produktliste.xlsx
  2. Beschreibungen (optional, sonst bleiben die aus dem bisherigen content/katalog.json):
       tools/export/beschreibungen-en.json.gz  von tools/beschreibungen_export.py (englischer Shop, alle Artikel)
       tools/export/beschreibungen-de.json.gz  von tools/beschreibungen_export.py --de (deutscher Shop, fast nur WIMA)

Ausgaben
  content/katalog.json   alle Artikel, kompakt (Spalten-Liste statt Objekte, damit die Datei klein bleibt)
  content/serien.json    eine Zeile je Serie. "name", "text" und "text_en" darf man im CMS ändern:
                         ein neuer Import übernimmt sie (Schlüssel ist "id").

Regeln
  - Serie, Produktgruppe und Untergruppe kommen 1:1 aus der Liste.
  - Eigene Seite /produkt/<slug>/ nur für Artikel mit Maßnahme "eigene Seite behalten" (Artikel mit Google-Klicks).
  - Alle anderen alten Artikeladressen leiten per 301 auf ihre Serienseite um (weiterleitung.php, siehe src/).
  - Serien mit mehr als TEIL_MAX Artikeln werden nach Spannung aufgeteilt, zu große Spannungsgruppen zusätzlich
    nach Bauform/Rastermaß ("teil"). Jede Teilgruppe bekommt eine eigene Seite unter der Serienseite.
  - Anzeigename der Serie: aus den Beschreibungen (WIMA: "MKS 4 – …" -> "MKS 4"), sonst das Kürzel.

Aufruf
    pip install openpyxl
    python3 tools/serien_import.py tools/export/produktliste.xlsx
"""
import collections, gzip, json, re, sys, unicodedata
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXPORT = ROOT / "tools" / "export"
KATALOG = ROOT / "content" / "katalog.json"
SERIEN = ROOT / "content" / "serien.json"
TEIL_MAX = 1000          # ab dieser Größe wird eine Serie aufgeteilt
TEIL_MIN = 15            # kleinere Spannungsgruppen werden unter "weitere" zusammengefasst
TEIL_MIN_2 = 60          # dasselbe für die zweite Stufe (Bauform/Rastermaß)

# Hersteller laut Liste -> slug der Herstellerseite (content/seiten/hersteller.json); Serienseiten liegen darunter
HERSTELLER_SEITE = {
    "WIMA": "wima", "NIC Components": "nic-components", "TDK / EPCOS": "tdk-corporation", "TDK": "tdk-corporation",
    "Nippon Chemi-Con": "nippon-chemi-con", "Samwha": "samwha", "Johanson Dielectrics": "johanson-dielectrics",
    "Exxelia (SIC Safco)": "exxelia-formerly-sic-safco", "Johanson Technology": "johanson-technology",
    "TKS (Thinking)": "thinking", "Holy Stone": "holy-stone", "Frolyt": "frolyt", "Sungho": "sungho-electronics-corporation",
    "Joyin": "joyin",
}


def einfach(s):
    """Wie slug() in src/_lib/render.js: klein, alles außer a-z0-9 -> '-'"""
    return re.sub(r"[^a-z0-9]+", "-", str(s).lower()).strip("-")


def slugify(s):
    s = unicodedata.normalize("NFKD", str(s).lower().replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss"))
    return re.sub(r"[^a-z0-9]+", "-", s.encode("ascii", "ignore").decode()).strip("-")


def blatt(wb, name):
    rows = wb[name].iter_rows(values_only=True)
    kopf = next(rows)
    for r in rows:
        if any(v is not None for v in r):
            yield dict(zip(kopf, r))


def lade_beschreibungen():
    """sku -> Beschreibung, je Sprache. Fallback: was im bisherigen content/katalog.json steht (alt oder neu)."""
    de, en = {}, {}
    if KATALOG.exists():
        k = json.loads(KATALOG.read_text(encoding="utf-8"))
        if "spalten" in k:
            i = {n: j for j, n in enumerate(k["spalten"])}
            for a in k["artikel"]:
                sku = a[i["sku"]] or (k["hersteller_kuerzel"].get(str(a[i["h"]]), "") + "-" + a[i["nr"]])
                if a[i["b"]]: de[sku] = a[i["b"]]
                if a[i["be"]]: en[sku] = a[i["be"]]
        else:
            for a in k.get("artikel", []):
                if a.get("beschreibung"): de[a["sku"]] = a["beschreibung"]
    for sprache, ziel in (("de", de), ("en", en)):
        f = EXPORT / f"beschreibungen-{sprache}.json.gz"
        if f.exists():
            for sku, b in json.load(gzip.open(f, "rt", encoding="utf-8")).items():
                if b: ziel[sku] = b
    return de, en


# ---------- Werte aus der Beschreibung lesen (für Aufteilung und Seriennamen) ----------
SPANNUNG = re.compile(r"(?<![\w,.])(\d+(?:[.,]\d+)?)\s*(k?V)\s*(AC|DC|~|=)?(?![a-zA-Z])", re.I)
RASTER = re.compile(r"\b(?:RM|PCM)\s?(\d+(?:[.,]\d+)?)", re.I)
BAUFORM = re.compile(r"(?<![\d.,])(0201|0402|0603|0805|1206|1210|1808|1812|2220|2225|3640|01005)(?![\d])")
MASS = re.compile(r"(\d+(?:[.,]\d+)?)\s*[xX×]\s*(\d+(?:[.,]\d+)?)(?:\s*[xX×]\s*(\d+(?:[.,]\d+)?))?")


def zahl(s):
    return float(s.replace(",", "."))


def spannung(b):
    """'0,33µF 400VDC …' -> (400.0, 'DC'); None wenn keine Spannung erkennbar."""
    for m in SPANNUNG.finditer(b or ""):
        v = zahl(m.group(1)) * (1000 if m.group(2).lower() == "kv" else 1)
        art = (m.group(3) or "").upper().replace("~", "AC").replace("=", "DC")
        if 1 <= v <= 100000:
            return v, art
    return None


def v_text(v, art):
    s = (f"{v / 1000:g} kV" if v >= 1000 and v % 100 == 0 else f"{v:g} V")
    return f"{s} {art}".strip()


def bauform(b):
    b = b or ""
    m = RASTER.search(b)
    if m: return f"RM {m.group(1).replace(',', '.')}"
    m = BAUFORM.search(b)
    if m: return m.group(1)
    m = MASS.search(b)
    if m: return " × ".join(g.replace(",", ".") for g in m.groups() if g) + " mm"
    return None


def _sp(b):
    x = spannung(b)
    return v_text(*x) if x else ""


STUFEN = [(_sp, TEIL_MIN), (lambda b: bauform(b) or "", TEIL_MIN_2)]


def aufteilen(artikel, stufe=0, vorne=""):
    """Liste von (index, beschreibung, nr) einer großen Serie -> {index: teil-name}.
    Stufe 1: Spannung, Stufe 2: Rastermaß/Bauform; kleine Gruppen landen unter "weitere".
    Was danach noch zu groß ist, wird nach Artikelnummer in Stücke zu höchstens TEIL_MAX geteilt."""
    teil = {}
    name = lambda k: " · ".join(x for x in (vorne, k) if x)
    if stufe >= len(STUFEN):
        rows = sorted(artikel, key=lambda r: r[2])
        stuecke = [rows[i:i + TEIL_MAX] for i in range(0, len(rows), TEIL_MAX)]
        for r in rows if len(stuecke) == 1 else []:
            teil[r[0]] = vorne or "weitere"
        for st in stuecke if len(stuecke) > 1 else []:
            for r in st:
                teil[r[0]] = name(f"{st[0][2]} … {st[-1][2]}")
        return teil
    key, minimum = STUFEN[stufe]
    gruppen = collections.defaultdict(list)
    for r in artikel:
        gruppen[key(r[1])].append(r)
    for k in [k for k, v in gruppen.items() if k and len(v) < minimum]:
        gruppen[""].extend(gruppen.pop(k))
    if len(gruppen) == 1:   # diese Stufe trennt nichts: nächste Stufe
        return aufteilen(artikel, stufe + 1, vorne)
    for k, rows in gruppen.items():
        if len(rows) > TEIL_MAX:
            teil.update(aufteilen(rows, stufe + 1, name(k) if k else (vorne + " · weitere" if vorne else "weitere") if stufe + 1 >= len(STUFEN) else name(k)))
        else:
            for r in rows:
                teil[r[0]] = name(k) if k else name("weitere")
    return teil


EINHEIT = re.compile(r"\d\s*[µunpm]?[FHV]\b|µ", re.I)
ALLGEMEIN = re.compile(r"thermistor|varistor|^ntc$|^ptc$|^mlcc|^cap\b|inductor|capacitor", re.I)
KAPAZITAET = re.compile(r"^(.+?)\s+(?:–\s*)?\d[\d.,]*\s*[µunpm]F", re.I)


def serienname(code, hersteller, beschr):
    """Anzeigename aus den Beschreibungen, z. B. WIMA 'MKS 4 – 0,1µF …' -> 'MKS 4', 'Snubber MKP 1.0 µF …' -> 'Snubber MKP',
    Nippon Chemi-Con 'LXH-VS; 120µF/400V …' -> 'LXH-VS'. Nur wenn die meisten Artikel denselben Namen tragen und er
    zum Kürzel passt (gleiche ersten zwei Zeichen), sonst bleibt das Kürzel."""
    zaehler, n = collections.Counter(), 0
    for b in beschr:
        if not b:
            continue
        n += 1
        kand = {b.split(" – ")[0] if " – " in b else "", b.split(";")[0], b.split(" ")[0]}
        m = KAPAZITAET.match(b)
        if m: kand.add(m.group(1))
        for k in kand:
            k = k.strip(" ;,-–")
            if 2 <= len(k) <= 30 and not re.search(r"[;,/]", k):
                zaehler[k] += 1
    rein = lambda x: re.sub(r"[^a-z0-9]", "", x.lower())
    rc = rein(code)
    ok = [(k, c) for k, c in zaehler.items() if c >= max(2, n * 0.6) and rein(k)[:2] == rc[:2]
          and not EINHEIT.search(k) and not ALLGEMEIN.search(k)
          and not (rc.startswith(rein(k)) and len(rein(k)) < len(rc))]   # nur gekürzt ("SCC" statt "SCC1808"): Kürzel behalten
    if not ok:
        return code
    best = max(c for _, c in ok)
    return max((k for k, c in ok if c >= best * 0.8), key=len)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    import openpyxl
    wb = openpyxl.load_workbook(sys.argv[1], read_only=True)
    de, en = lade_beschreibungen()
    alt_serien = {s["id"]: s for s in json.loads(SERIEN.read_text(encoding="utf-8"))["serien"]} if SERIEN.exists() else {}

    serien_liste = list(blatt(wb, "Serien"))
    produkte = list(blatt(wb, "Alle Produkte"))
    entfernt = list(blatt(wb, "Nicht mehr im Katalog"))

    hersteller = sorted({p["Hersteller"] for p in produkte})
    gruppen = sorted({p["Produktgruppe (Seite)"] for p in produkte})
    untergruppen = sorted({p["Untergruppe"] for p in produkte})
    hx, gx, ux = ({n: i for i, n in enumerate(l)} for l in (hersteller, gruppen, untergruppen))
    kuerzel = collections.Counter()

    # Serien-ID je (Hersteller, Kürzel)
    sid = {}
    for s in serien_liste:
        seite = HERSTELLER_SEITE.get(s["Hersteller"])
        if not seite:
            continue
        sid[(s["Hersteller"], str(s["Serie (Kürzel)"]))] = f"{seite}/{slugify(s['Serie (Kürzel)'])}"
    if len(set(sid.values())) != len(sid):
        sys.exit("Zwei Serien ergeben dieselbe Adresse – Kürzel prüfen")

    # Artikel ohne Serie (Exxelia: Artikelnummern ohne Serie) bekommen vorerst eine Sammelseite je Untergruppe beim Hersteller
    pg = json.loads((ROOT / "content" / "produktgruppen.json").read_text(encoding="utf-8"))["gruppen"]
    ug_en = {(g["id"], u["id"]): (u["name"], u["name_en"]) for g in pg for u in g["untergruppen"]}
    g_en = {g["id"]: (g["name"], g["name_en"]) for g in pg}
    sammel = {}

    zeilen, je_serie = [], collections.defaultdict(list)
    for p in produkte:
        nr, sku = str(p["Name"]).strip(), str(p["Artikelnummer"] or "").strip()
        slug = p["URL alt"].rstrip("/").split("/")[-1]
        serie = sid.get((p["Hersteller"], str(p["Serie"]))) if p["Serie"] is not None else None
        if not serie and p["Hersteller"].startswith("Exxelia"):
            # Exxelia-Artikelnummern enthalten keine Serie, die Beschreibung beginnt aber damit: "FELSIC85; 330,00µF;…"
            m = re.match(r"^([A-Z][A-Z0-9-]{1,15});", en.get(str(p["Artikelnummer"] or "").strip(), ""))
            if m:
                code = m.group(1)
                serie = f"{HERSTELLER_SEITE[p['Hersteller']]}/{slugify(code)}"
                sammel.setdefault(serie, {"Hersteller": p["Hersteller"], "Serie (Kürzel)": code, "Produktgruppe (Seite)": p["Produktgruppe (Seite)"], "abgeleitet": True})
        if not serie and HERSTELLER_SEITE.get(p["Hersteller"]):
            g, u = p["Produktgruppe (Seite)"], p["Untergruppe"]
            name, name_en = ug_en.get((g, u)) if u != "ohne Untergruppe" and (g, u) in ug_en else g_en.get(g, (g, g))
            serie = f"{HERSTELLER_SEITE[p['Hersteller']]}/{slugify(name)}"
            sammel.setdefault(serie, {"Hersteller": p["Hersteller"], "Serie (Kürzel)": name, "name_en": name_en, "Produktgruppe (Seite)": g, "sammel": True})
        bde, ben = de.get(sku, ""), en.get(sku, "")
        if bde.lower() == nr.lower(): bde = ""
        if ben.lower() == nr.lower(): ben = ""
        if ben == bde: ben = ""
        k = sku.split("-")[0] if "-" in sku else ""
        if k and sku == f"{k}-{nr}":
            kuerzel[(p["Hersteller"], k)] += 1
        z = {"nr": nr, "slug": slug, "sku": sku, "h": hx[p["Hersteller"]], "serie": serie or "", "g": gx[p["Produktgruppe (Seite)"]],
             "u": ux[p["Untergruppe"]], "b": bde, "be": ben, "seite": 1 if p["Maßnahme"] == "eigene Seite behalten" else 0, "teil": ""}
        if serie:
            je_serie[serie].append(len(zeilen))
        zeilen.append(z)

    # Kürzel je Hersteller (EPCO-…, WIMA-…): sku wird nur gespeichert, wenn es nicht "<Kürzel>-<Artikelnummer>" ist
    hk = {}
    for (h, k), n in kuerzel.most_common():
        hk.setdefault(str(hx[h]), k)

    # Serien: Name, Aufteilung
    serien = []
    for s in serien_liste + list(sammel.values()):
        key = (s["Hersteller"], str(s["Serie (Kürzel)"]))
        if s.get("sammel") or s.get("abgeleitet"):
            i = next(k for k, v in sammel.items() if v is s)
        elif key in sid:
            i = sid[key]
        else:
            continue
        idx = je_serie.get(i, [])
        beschr = [zeilen[j]["b"] or zeilen[j]["be"] for j in idx]
        alt = alt_serien.get(i, {})
        e = {"id": i, "hersteller": s["Hersteller"], "code": str(s["Serie (Kürzel)"]),
             "name": alt.get("name") or serienname(str(s["Serie (Kürzel)"]), s["Hersteller"], beschr),
             "gruppe": s["Produktgruppe (Seite)"], "untergruppen": sorted({untergruppen[zeilen[j]["u"]] for j in idx}),
             "anzahl": len(idx), "text": alt.get("text", ""), "text_en": alt.get("text_en", "")}
        if s.get("sammel"):
            e["name"], e["name_en"], e["ohne_serie"] = alt.get("name") or e["code"], alt.get("name_en") or s["name_en"], True
        if s.get("abgeleitet"):
            e["abgeleitet"] = True   # Serie aus der Beschreibung, nicht aus der Produktliste: bitte prüfen
        if len(idx) > TEIL_MAX:
            teil = aufteilen([(j, zeilen[j]["be"] or zeilen[j]["b"], zeilen[j]["nr"]) for j in idx])
            for j, name in teil.items():
                zeilen[j]["teil"] = name
            e["teile"] = len(set(teil.values()))
        serien.append(e)
    # zwei Serien eines Herstellers mit gleichem Anzeigenamen: beide behalten ihr Kürzel
    doppelt = collections.Counter((e["hersteller"], e["name"]) for e in serien)
    for e in serien:
        if doppelt[(e["hersteller"], e["name"])] > 1 and not alt_serien.get(e["id"], {}).get("name"):
            e["name"] = e["code"]
    serien.sort(key=lambda e: (e["hersteller"].lower(), e["name"].lower()))

    spalten = ["nr", "slug", "sku", "h", "serie", "g", "u", "b", "be", "seite", "teil"]
    def kompakt(z):
        if z["slug"] == einfach(z["nr"]): z["slug"] = ""
        if z["sku"] == f"{hk.get(str(z['h']), '')}-{z['nr']}": z["sku"] = ""
        return [z[c] for c in spalten]
    k = {"_hinweis": "Automatisch erzeugt mit tools/serien_import.py aus der Produktliste (Excel). Nicht von Hand bearbeiten. "
                     "slug leer = wie die Artikelnummer (klein, Sonderzeichen -> '-'); sku leer = <Kürzel>-<Artikelnummer>; "
                     "seite 1 = eigene Artikelseite; teil = Teilseite einer großen Serie.",
         "stand": date.today().isoformat(), "quelle": Path(sys.argv[1]).name,
         "hersteller": hersteller, "hersteller_seite": {h: HERSTELLER_SEITE.get(h, "") for h in hersteller}, "gruppen": gruppen, "untergruppen": untergruppen, "hersteller_kuerzel": hk,
         "spalten": spalten, "artikel": [kompakt(z) for z in zeilen],
         "entfernt": [[e["URL DE"].rstrip("/").split("/")[-1], str(e["Artikelnummer (aus URL)"])] for e in entfernt]}
    KATALOG.write_text(json.dumps(k, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    SERIEN.write_text(json.dumps({"_hinweis": "Serien aus tools/serien_import.py. 'name' (Anzeigename), 'text' und 'text_en' (Einleitung "
                                  "auf der Serienseite) dürfen geändert werden und bleiben bei einem neuen Import erhalten.",
                                  "serien": serien}, ensure_ascii=False, indent=1), encoding="utf-8")
    seiten = sum(z["seite"] for z in zeilen)
    ohne = sum(1 for z in zeilen if not z["serie"])
    mit_b = sum(1 for z in zeilen if z["b"] or z["be"])
    print(f"{len(zeilen)} Artikel, {len(serien)} Serien ({sum(1 for s in serien if s.get('teile'))} aufgeteilt), {seiten} eigene Artikelseiten, "
          f"{ohne} ohne Serie, {mit_b} mit Beschreibung, {len(k['entfernt'])} entfernte Adressen")


if __name__ == "__main__":
    main()
