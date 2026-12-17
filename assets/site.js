/* Beckmann Elektronik – kleine Helfer im Browser. Alle Inhalte stehen schon im HTML (gebaut von Eleventy);
   dieses Skript ergänzt nur Bedienung: Schritte, Filter, Artikelsuche, Formular, Logo-Band, Animationen. */
(() => {
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const params = new URLSearchParams(location.search);

/* Bilder, die nicht laden, werden durch einen beschrifteten Platzhalter ersetzt */
const platzhalter = (img) => {
  const d = document.createElement('div');
  d.className = 'ph ' + img.className; d.textContent = img.dataset.ph || 'Bild';
  img.replaceWith(d);
};
document.addEventListener('error', (e) => { const t = e.target; if (t.tagName === 'IMG' && t.dataset.ph !== undefined) platzhalter(t); }, true);
$$('img[data-ph]').forEach(i => { if (i.complete && i.naturalWidth === 0 && i.src) platzhalter(i); });

/* Logo-Band anhalten */
document.addEventListener('click', (e) => {
  const b = e.target.closest('.logos-pause'); if (!b) return;
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', on); b.textContent = on ? b.dataset.play : b.dataset.pause;
  b.closest('.logos').classList.toggle('paused', on);
});

/* „So arbeiten wir“: Schritte durchblättern */
$$('[data-aw]').forEach(root => {
  const panels = $$('.aw-panel', root), nav = $$('.aw-nav button[data-i]', root), n = panels.length;
  let cur = 0;
  const show = (k) => {
    cur = (k + n) % n;
    panels.forEach((p, i) => { p.hidden = i !== cur; });
    nav.forEach((b, i) => b.setAttribute('aria-current', i === cur ? 'step' : 'false'));
  };
  nav.forEach(b => b.onclick = () => show(+b.dataset.i));
  root.querySelector('.aw-up').onclick = () => show(cur - 1);
  root.querySelector('.aw-down').onclick = () => show(cur + 1);
});

/* Produktwissen / FAQ: nach Gruppe filtern */
$$('[data-pw]').forEach(root => {
  $$('.chip', root).forEach(c => c.onclick = () => {
    $$('.chip', root).forEach(x => x.setAttribute('aria-pressed', x === c));
    const g = c.dataset.g;
    $$('details', root).forEach(dt => { dt.hidden = !!g && dt.dataset.g !== g; });
  });
});

/* Katalog (/our-products/): sobald jemand sucht oder filtert, wird /katalog-index.json (alle Artikel) geladen
   und die Tabelle daraus gefüllt (max. 100 Zeilen, "Weitere" lädt nach). ?q=… aus der Startseiten-Suche wird übernommen. */
$$('[data-katalog]').forEach(root => {
  const D = root.dataset, tbody = root.querySelector('tbody'), leer = root.querySelector('.kein-treffer'), count = root.querySelector('.count');
  const mehr = root.querySelector('.mehr'), q = root.querySelector('[name=q]'), h = root.querySelector('[name=h]'), g = root.querySelector('[name=g]');
  const zahl = (n) => n.toLocaleString(D.zahlen), SEITE = 100, kompakt = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, ''), en = D.lang === 'en';
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  let idx = null, laden = null, treffer = [], gezeigt = 0;
  root.querySelector('form').addEventListener('submit', (e) => e.preventDefault());
  const holen = () => laden || (laden = fetch(D.index).then(r => r.json()).then(j => {
    idx = j;
    /* Suchtext je Artikel einmal vorbereiten; kompakt = ohne Sonderzeichen, damit "eks-10035" auch "EKS 100/35" findet */
    idx.s = idx.a.map(r => (r[0] + ' ' + (idx.h[r[5]] || '') + ' ' + (r[1] >= 0 ? idx.p[r[1]][0] + ' ' + idx.p[r[1]][5] : '') + ' ' + (r[6] || '')).toLowerCase());
    idx.c = idx.a.map(r => kompakt(r[0]));
  }));
  const ziel = (r) => {
    const sl = r[2] || slug(r[0]);
    if (r[3]) return (en ? '/en' : '') + '/produkt/' + sl + '/';
    return r[1] >= 0 ? idx.p[r[1]][en ? 4 : 3] + '#' + sl : D.kontakt + '?artikel=' + encodeURIComponent(r[0]) + '#anfrage';
  };
  const zeile = (r) => {
    const tr = document.createElement('tr'), p = r[1] >= 0 ? idx.p[r[1]] : null;
    tr.className = 'z';
    tr.innerHTML = `<td class="nr" data-l="${esc(D.lArtikel)}"><a href="${esc(ziel(r))}">${esc(r[0])}</a></td><td data-l="${esc(D.lHersteller)}">${esc(idx.h[r[5]] || '')}</td>`
      + `<td data-l="${esc(D.lSerie)}">${p ? `<a href="${esc(p[en ? 4 : 3])}">${esc(p[en ? 5 : 0])}</a>` : '–'}</td><td data-l="${esc(D.lBeschreibung)}">${esc(r[6] || '–')}</td>`
      + `<td data-l=""><a class="btn small ghost" rel="nofollow" href="${esc(D.kontakt + '?artikel=' + encodeURIComponent(r[0]) + '#anfrage')}">${esc(D.anfragen)}</a></td>`;
    return tr;
  };
  const zeigen = () => {
    const frag = document.createDocumentFragment();
    treffer.slice(gezeigt, gezeigt + SEITE).forEach(r => frag.appendChild(zeile(r)));
    gezeigt = Math.min(treffer.length, gezeigt + SEITE);
    tbody.insertBefore(frag, leer);
    mehr.hidden = gezeigt >= treffer.length;
    count.textContent = D.treffer.replace('{n}', zahl(treffer.length)).replace('{m}', zahl(idx.a.length)) + (gezeigt < treffer.length ? D.erste.replace('{k}', zahl(gezeigt)) : '');
  };
  const draw = async () => {
    if (!idx) { count.textContent = D.laedt; await holen(); }
    const worte = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const hi = h.value ? idx.h.indexOf(h.value) : -1, gi = g.value ? idx.g.indexOf(g.value) : -1;
    if (!worte.length && hi < 0 && gi < 0) treffer = [];
    else treffer = idx.a.filter((r, i) => (hi < 0 || r[5] === hi) && (gi < 0 || r[4] === gi) && worte.every(w => idx.s[i].includes(w) || (kompakt(w) && idx.c[i].includes(kompakt(w)))));
    /* Treffer am Anfang der Artikelnummer zuerst */
    if (worte.length) { const w = kompakt(worte[0]); treffer.sort((x, y) => (kompakt(y[0]).startsWith(w) - kompakt(x[0]).startsWith(w))); }
    $$('tr.z', tbody).forEach(tr => tbody.removeChild(tr));
    gezeigt = 0; leer.hidden = treffer.length > 0 || (!worte.length && hi < 0 && gi < 0);
    root.querySelector('.scroll').hidden = !worte.length && hi < 0 && gi < 0;
    zeigen();
  };
  let timer;
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(draw, 250); });
  [h, g].forEach(el => el.addEventListener('input', draw));
  q.addEventListener('focus', holen, { once: true });
  mehr.querySelector('button').addEventListener('click', zeigen);
  /* ?h=WIMA bzw. ?q=… (Suche auf der Startseite, alte Artikeladressen) */
  const hv = params.get('h');
  if (hv && [...h.options].some(o => o.value === hv)) h.value = hv;
  if (params.get('q')) q.value = params.get('q');
  if (params.get('q') || h.value) { draw(); setTimeout(() => root.scrollIntoView({ block: 'start' }), 60); }
});

/* Tabellen mit Sortier-Knöpfen im Kopf (Serien- und Gruppenseiten): Klick sortiert auf-/absteigend */
const vergleich = new Intl.Collator(document.documentElement.lang, { numeric: true, sensitivity: 'base' });
$$('table[data-sortierbar]').forEach(tab => {
  const tbody = tab.tBodies[0], knoepfe = $$('button.sort', tab);
  knoepfe.forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.sort, th = b.closest('th'), auf = th.getAttribute('aria-sort') !== 'ascending';
    knoepfe.forEach(x => x.closest('th').removeAttribute('aria-sort'));
    th.setAttribute('aria-sort', auf ? 'ascending' : 'descending');
    const wert = (tr) => { const td = tr.cells[i]; return td ? (td.dataset.wert ?? td.textContent.trim()) : ''; };
    const rows = $$('tr', tbody).filter(tr => !tr.classList.contains('kein-treffer'));
    rows.sort((x, y) => (auf ? 1 : -1) * vergleich.compare(wert(x), wert(y)));
    const leer = tbody.querySelector('.kein-treffer');
    rows.forEach(tr => tbody.insertBefore(tr, leer));
  }));
});

/* Suche in der Artikeltabelle einer Serie (alle Zeilen stehen im HTML) */
$$('[data-tabelle]').forEach(root => {
  const D = root.dataset, input = root.querySelector('input[type=search]'), count = root.querySelector('.count');
  const rows = $$('tbody tr', root).filter(tr => !tr.classList.contains('kein-treffer')), leer = root.querySelector('.kein-treffer');
  const text = rows.map(tr => tr.textContent.toLowerCase().replace(/\s+/g, ' ')), kompakt = (s) => s.replace(/[^a-z0-9]/g, ''), kurz = text.map(kompakt);
  const zahl = (n) => n.toLocaleString(D.zahlen);
  let timer;
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => {
    const worte = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    rows.forEach((tr, i) => { const ok = worte.every(w => text[i].includes(w) || (kompakt(w) && kurz[i].includes(kompakt(w)))); tr.hidden = !ok; n += ok; });
    leer.hidden = n > 0;
    count.textContent = D.nVonM.replace('{n}', zahl(n)).replace('{m}', zahl(rows.length));
  }, 150); });
  /* Sprung von einer alten Artikeladresse (#slug): Zeile hervorheben */
  const ziel = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (ziel && root.contains(ziel)) { ziel.classList.add('ziel'); setTimeout(() => ziel.scrollIntoView({ block: 'center' }), 60); }
});

/* Kontaktformular: Vorbelegung über ?artikel=… oder ?thema=…, Versand an den Formular-Dienst */
const form = document.getElementById('anfrage');
if (form) {
  const D = form.dataset, msg = document.getElementById('anfrage-msg'), ta = form.querySelector('textarea');
  /* Zeitprüfung gegen Bots: kontakt.php nimmt nur Anfragen an, die frühestens ein paar Sekunden nach dem Laden kommen
     (gemessen im Browser, damit eine falsch gestellte Uhr beim Besucher nicht stört) */
  const geladen = performance.now();
  const vor = params.get('artikel') ? D.vorArtikel.replace('{x}', params.get('artikel')) : params.get('thema') ? D.vorThema.replace('{x}', params.get('thema')) : '';
  if (ta && vor && !ta.value) ta.value = vor;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity?.(); msg.innerHTML = `<div class="msg">${esc(D.pflicht)}</div>`; return; }
    const data = new FormData(form);
    if (data.get('_gotcha')) return;
    if (!D.endpoint) { msg.innerHTML = `<div class="msg">${D.vorschau}</div>`; return; }
    /* Anhang zu groß? (Grenze aus data-max-mb, prüft kontakt.php noch einmal) */
    const datei = form.querySelector('input[type=file]');
    if (datei && datei.files[0] && datei.files[0].size > (+D.maxMb || 5) * 1048576) { msg.innerHTML = `<div class="msg">${esc(D.zuGross)}</div>`; return; }
    data.append('_ms', Math.round(performance.now() - geladen)); data.append('_lang', document.documentElement.lang);
    const knopf = form.querySelector('button[type=submit]'); knopf.disabled = true;
    try {
      /* multipart/form-data an kontakt.php (eigener Server, kein externer Dienst) */
      const r = await fetch(D.endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: data });
      knopf.disabled = false;
      if (!r.ok) throw 0;
      form.reset(); msg.innerHTML = `<div class="msg">${esc(D.danke)}</div>`;
    } catch { knopf.disabled = false; msg.innerHTML = `<div class="msg">${esc(D.fehler)}</div>`; }
  });
}

/* Animationen (Hero, Zähler, Einblenden) aus motion.js / story.js */
window.beckmannMotion?.(document.getElementById('app'));
})();
