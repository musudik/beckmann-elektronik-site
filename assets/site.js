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

/* Artikelsuche auf der Produktseite (?q=… aus der Suche auf der Startseite wird übernommen) */
/* Katalog (/our-products/): die ersten Artikel stehen im HTML; sobald jemand sucht oder filtert,
   wird /katalog-index.json (alle Artikel) geladen und die Tabelle daraus neu gefüllt (max. 100 Zeilen, "Weitere" lädt nach). */
$$('[data-katalog]').forEach(root => {
  const D = root.dataset, tbody = root.querySelector('tbody'), leer = root.querySelector('.kein-treffer'), count = root.querySelector('.count');
  const mehr = root.querySelector('.mehr'), q = root.querySelector('[name=q]'), h = root.querySelector('[name=h]'), g = root.querySelector('[name=g]');
  const zahl = (n) => n.toLocaleString(D.zahlen), SEITE = 100, kompakt = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  let idx = null, laden = null, treffer = [], gezeigt = 0;
  root.querySelector('form').addEventListener('submit', (e) => e.preventDefault());
  const holen = () => laden || (laden = fetch(D.index).then(r => r.json()).then(j => {
    idx = j;
    /* Suchtext je Artikel einmal vorbereiten */
    idx.s = idx.a.map(r => (r[0] + ' ' + (idx.h[r[2]] || '') + ' ' + (r[4] || '')).toLowerCase());
    /* ohne Leer- und Sonderzeichen, damit z. B. "eks-10035" (alte Adresse) auch "EKS 100/35" findet */
    idx.c = idx.s.map(kompakt);
  }));
  const zeile = (r) => {
    const url = r[1] ? D.url.replace('{slug}', encodeURIComponent(r[1])) : D.kontakt + '?artikel=' + encodeURIComponent(r[0]), tr = document.createElement('tr');
    tr.className = 'z';
    tr.innerHTML = `<td class="nr" data-l="${esc(D.lArtikel)}"><a href="${esc(url)}">${esc(r[0])}</a></td><td data-l="${esc(D.lHersteller)}">${esc(idx.h[r[2]] || '')}</td>`
      + `<td data-l="${esc(D.lBeschreibung)}">${esc(r[4] || '–')}</td><td data-l=""><a class="btn small ghost" href="${esc(r[1] ? url + '#contact-form' : url + '#anfrage')}">${esc(D.anfragen)}</a></td>`;
    return tr;
  };
  const zeigen = () => {
    const frag = document.createDocumentFragment();
    treffer.slice(gezeigt, gezeigt + SEITE).forEach(r => frag.appendChild(zeile(r)));
    gezeigt = Math.min(treffer.length, gezeigt + SEITE);
    tbody.insertBefore(frag, leer);
    mehr.hidden = gezeigt >= treffer.length;
    count.textContent = D.treffer.replace('{n}', zahl(treffer.length)).replace('{m}', zahl(idx.a.length))
      + (gezeigt < treffer.length ? D.erste.replace('{k}', zahl(gezeigt)) : '') + D.auszug;
  };
  const draw = async () => {
    if (!idx) { count.textContent = D.laedt; await holen(); }
    const worte = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const hi = h.value ? idx.h.indexOf(h.value) : -1, gi = g.value ? idx.g.indexOf(g.value) : -1;
    treffer = idx.a.filter((r, i) => (hi < 0 || r[2] === hi) && (gi < 0 || r[3] === gi) && worte.every(w => idx.s[i].includes(w) || (kompakt(w) && idx.c[i].includes(kompakt(w)))));
    $$('tr[data-s], tr.z', tbody).forEach(tr => tbody.removeChild(tr));
    gezeigt = 0; leer.hidden = treffer.length > 0;
    zeigen();
  };
  let timer;
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(draw, 200); });
  [h, g].forEach(el => el.addEventListener('input', draw));
  q.addEventListener('focus', holen, { once: true });
  mehr.querySelector('button').addEventListener('click', zeigen);
  /* ?h=WIMA (Link von der Herstellerseite) bzw. ?q=… (Suche auf der Startseite) */
  const hv = params.get('h');
  if (hv && [...h.options].some(o => o.value === hv)) h.value = hv;
  if (params.get('q')) q.value = params.get('q');
  if (params.get('q') || h.value) { draw(); setTimeout(() => root.scrollIntoView({ block: 'start' }), 60); }
});

/* Kontaktformular: Vorbelegung über ?artikel=… oder ?thema=…, Versand an den Formular-Dienst */
const form = document.getElementById('anfrage');
if (form) {
  const D = form.dataset, msg = document.getElementById('anfrage-msg'), ta = form.querySelector('textarea');
  const vor = params.get('artikel') ? D.vorArtikel.replace('{x}', params.get('artikel')) : params.get('thema') ? D.vorThema.replace('{x}', params.get('thema')) : '';
  if (ta && vor && !ta.value) ta.value = vor;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity?.(); msg.innerHTML = `<div class="msg">${esc(D.pflicht)}</div>`; return; }
    const data = Object.fromEntries(new FormData(form));
    if (data._gotcha) return;
    if (!D.endpoint) { msg.innerHTML = `<div class="msg">${D.vorschau}</div>`; return; }
    try {
      const r = await fetch(D.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
      if (!r.ok) throw 0;
      form.reset(); msg.innerHTML = `<div class="msg">${esc(D.danke)}</div>`;
    } catch { msg.innerHTML = `<div class="msg">${esc(D.fehler)}</div>`; }
  });
}

/* Animationen (Hero, Zähler, Einblenden) aus motion.js / story.js */
window.beckmannMotion?.(document.getElementById('app'));
})();
