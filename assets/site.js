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
$$('[data-katalog]').forEach(root => {
  const rows = $$('tbody tr[data-s]', root), leer = root.querySelector('.kein-treffer'), count = root.querySelector('.count');
  const q = root.querySelector('[name=q]'), h = root.querySelector('[name=h]'), g = root.querySelector('[name=g]');
  root.querySelector('form').addEventListener('submit', (e) => e.preventDefault());
  const draw = () => {
    const s = q.value.trim().toLowerCase();
    let n = 0;
    rows.forEach(r => {
      const on = (!h.value || r.dataset.h === h.value) && (!g.value || r.dataset.g === g.value) && (!s || r.dataset.s.includes(s));
      r.hidden = !on; if (on) n++;
    });
    leer.hidden = n > 0;
    count.textContent = root.dataset.treffer.replace('{n}', n).replace('{m}', rows.length) + root.dataset.auszug;
  };
  [q, h, g].forEach(el => el.addEventListener('input', draw));
  /* ?h=WIMA (Link von der Herstellerseite) wählt den Hersteller vor */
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
