/* Beckmann Elektronik – Hero-Geschichte „Der Weg des Stroms“.
   Sieben Szenen zoomen immer tiefer hinein: Kraftwerk → Umspannung → Haus → Gerät → Platine → Bauteile → Bilanz.
   Texte und Werte kommen aus content/seiten/start.json (Abschnitt "hero" → "szenen").
   Die Zeichnungen stehen unten in SZENE; dort muss man für Textänderungen nichts anfassen. */
(() => {
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EN = () => document.documentElement.lang === 'en';
const de = (v, d = 0) => Number(v).toLocaleString(EN() ? 'en-US' : 'de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
/* Beschriftungen in den Zeichnungen auf Englisch (Seiten unter #/en/…) */
const EN_LBL = { 'Generator · 21 kV': 'Generator · 21 kV', 'Trafo ↑ 380 kV': 'Transformer ↑ 380 kV', '380.000 V': '380,000 V', 'Trafo 1': 'Transformer 1', 'Trafo 2': 'Transformer 2', 'Trafo 3': 'Transformer 3',
  'zum Haus →': 'to the house →', 'Anschluss': 'Connection', 'Zähler': 'Meter', 'Sicherungen': 'Fuses', 'Lichtschalter': 'Light switch', 'Steckdose': 'Socket', 'Fernseher': 'TV',
  'Sicherung': 'Fuse', 'Gleichrichter': 'Rectifier', 'Elko': 'E-cap', 'Trafo': 'Transformer', 'Drossel': 'Choke', 'Kondensator': 'Capacitor', 'Spule': 'Coil',
  'Steuersignal': 'Control signal', 'schützt vor Überstrom': 'protects against overcurrent', 'speichert Ladung': 'stores charge', 'schaltet 100.000×/s': 'switches 100,000×/s', 'speichert im Magnetfeld': 'stores in a magnetic field' };
const L = (t) => EN() ? (EN_LBL[t] || t) : t;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Bausteine der Zeichnungen ---------- */
function mast(x, h) {
  const t = 262 - h, a = t + 14, b = t + 36;
  let d = `M${x - 20} 262L${x - 5} ${t}H${x + 5}L${x + 20} 262M${x - 32} ${a}H${x + 32}M${x - 24} ${b}H${x + 24}`;
  for (let y = t + 50; y < 250; y += 34) { const w1 = 5 + (y - t) * 15 / h, w2 = 5 + (y + 34 - t) * 15 / h; d += `M${x - w1} ${y}L${x + w2} ${Math.min(262, y + 34)}M${x + w1} ${y}L${x - w2} ${Math.min(262, y + 34)}`; }
  return `<path class="mast" d="${d}"/><path class="ins" d="M${x - 30} ${a}v6M${x + 30} ${a}v6M${x - 22} ${b}v6M${x + 22} ${b}v6"/>`;
}
const trafo = (cx, cy, r = 20) => `<circle class="tf-c" cx="${cx - r * .55}" cy="${cy}" r="${r}"/><circle class="tf-c" cx="${cx + r * .55}" cy="${cy}" r="${r}"/>`;
const heat = (x, y) => `<path class="heat" d="M${x - 8} ${y}q-4-6 0-12t0-12M${x} ${y - 2}q-4-6 0-12t0-12M${x + 8} ${y}q-4-6 0-12t0-12"/>`;
const lbl = (x, y, t, cls = 'lbl') => `<text class="${cls}" x="${x}" y="${y}">${L(t)}</text>`;

/* ---------- die sieben Szenen (Zeichenfläche 600 × 300) ---------- */
const SZENE = {
  kraftwerk: () => `
    <path class="ground" d="M0 262H600"/>
    <g class="steam"><circle cx="72" cy="128" r="13"/><circle cx="94" cy="120" r="16"/><circle cx="84" cy="108" r="12"/></g>
    <path class="bld" d="M40 262Q60 200 50 140H118Q108 200 128 262Z"/><path class="bld-l" d="M52 160H116M46 220H122"/>
    <rect class="bld" x="138" y="178" width="118" height="84"/><path class="bld" d="M138 178L166 156H256V178Z"/>
    <path class="win" d="M150 192h14v10h-14zM174 192h14v10h-14zM198 192h14v10h-14zM222 192h14v10h-14z"/>
    <circle class="part" cx="197" cy="234" r="19"/><g class="rotor"><path d="M197 217V251M180 234H214M185 222L209 246M209 222L185 246"/></g>
    ${lbl(197, 284, 'Generator · 21 kV')}
    <path class="w" d="M216 234H286"/><path class="flow" d="M216 234H286"/>
    <rect class="part" x="286" y="208" width="54" height="54" rx="3"/><path class="part-l" d="M294 216V254M302 216V254M310 216V254M318 216V254M326 216V254M334 216V254"/>
    ${lbl(313, 284, 'Trafo ↑ 380 kV')}
    ${mast(410, 190)}${mast(545, 168)}
    <path class="w" d="M340 214Q360 140 378 86M340 226Q370 170 386 108M442 86Q478 118 513 108M434 108Q472 140 521 130M577 108Q590 114 600 116M569 130Q586 138 600 140"/>
    <path class="flow hv" d="M340 214Q360 140 378 86M442 86Q478 118 513 108M577 108Q590 114 600 116"/>
    <path class="flow hv" style="animation-delay:-.4s" d="M340 226Q370 170 386 108M434 108Q472 140 521 130M569 130Q586 138 600 140"/>
    ${lbl(478, 66, '380.000 V', 'volt')}`,

  umspannung: () => `
    <path class="ground" d="M0 262H600"/>
    <path class="w" d="M0 92H84V150H104M156 150H200V178H274M326 178H382V206H444M496 206H524V262H600"/>
    <path class="flow hv" d="M0 92H84V150H104M156 150H200V178H274M326 178H382V206H444M496 206H524V262H600"/>
    <path class="mast" d="M116 172V262M144 172V262M110 262H150M116 200H144M116 230H144"/>
    <path class="mast" d="M288 200V262M312 200V262M282 262H318M288 230H312"/>
    <path class="bld" d="M434 178H506V262H434Z"/><path class="bld" d="M428 180L470 158L512 180Z"/>
    <g class="tf" style="--d:1.4s">${trafo(130, 150, 22)}${heat(176, 146)}</g>
    <g class="tf" style="--d:3.1s">${trafo(300, 178, 19)}${heat(342, 174)}</g>
    <g class="tf" style="--d:4.8s">${trafo(470, 206, 16)}${heat(470, 250)}</g>
    ${lbl(130, 96, 'Trafo 1', 'lbl strong')}${lbl(130, 110, '380 → 110 kV')}
    ${lbl(300, 128, 'Trafo 2', 'lbl strong')}${lbl(300, 142, '110 → 20 kV')}
    ${lbl(470, 142, 'Trafo 3', 'lbl strong')}${lbl(470, 156, '20 kV → 230 V')}
    ${lbl(40, 84, '380 kV', 'volt')}${lbl(236, 170, '110 kV', 'volt')}${lbl(412, 198, '20 kV', 'volt')}${lbl(562, 254, '230 V', 'volt')}
    ${lbl(562, 284, 'zum Haus →')}`,

  haus: () => `
    <path class="ground" d="M0 262H600"/>
    <path class="bld" d="M150 124H470V262H150Z"/><path class="bld" d="M128 128L310 40L492 128Z"/>
    <path class="bld-l" d="M150 182H470"/>
    <path class="w" d="M0 250H172"/><path class="flow" d="M0 250H172"/>
    <rect class="part" x="172" y="226" width="30" height="30" rx="2"/>${lbl(180, 284, 'Anschluss')}
    <path class="w" d="M202 240H216"/>
    <rect class="part" x="216" y="196" width="42" height="60" rx="3"/><rect class="screen" x="222" y="204" width="30" height="12"/>
    <ellipse class="part-l disc" cx="237" cy="236" rx="13" ry="4"/>${lbl(237, 284, 'Zähler')}
    <path class="w" d="M258 226H274"/>
    <rect class="part" x="274" y="196" width="62" height="60" rx="3"/>
    <path class="brk" d="M284 210h8v18h-8zM298 210h8v18h-8zM312 210h8v18h-8zM326 210h0"/><path class="part-l" d="M282 238H330M282 246H330"/>
    ${lbl(305, 284, 'Sicherungen')}
    <path class="w" d="M336 214H386V176M336 240H438"/><path class="flow" d="M336 214H386V176M336 240H438"/>
    <rect class="part" x="377" y="150" width="18" height="26" rx="2"/><line class="toggle" x1="386" y1="163" x2="386" y2="155"/>
    ${lbl(410, 172, 'Lichtschalter', 'lbl start')}
    <path class="w" d="M386 150V136H300V146"/><path class="flow late" d="M386 150V136H300V146"/>
    <circle class="lamp-glow" cx="300" cy="158" r="44"/><circle class="lamp" cx="300" cy="156" r="10"/>
    <rect class="part" x="438" y="228" width="22" height="26" rx="3"/><path class="part-l" d="M445 237v8M453 237v8"/>
    ${lbl(449, 222, 'Steckdose')}`,

  geraet: () => `
    <path class="ground" d="M0 262H600"/>
    <rect class="part" x="36" y="176" width="26" height="30" rx="3"/><path class="part-l" d="M44 186v10M54 186v10"/>${lbl(49, 168, 'Steckdose')}
    <path class="w" d="M62 196Q96 196 100 230T160 256H300M300 256H522V244"/>
    <path class="flow" d="M62 196Q96 196 100 230T160 256H300M300 256H522V244"/>
    <rect class="part" x="196" y="82" width="230" height="138" rx="5"/><rect class="tv-off" x="204" y="90" width="214" height="118"/>
    <g class="tv-on" clip-path="url(#tvclip)"><rect class="tv-bg" x="204" y="90" width="214" height="118"/>
      <path class="tv-wave" d="M204 160q13-30 27 0t27 0t27 0t27 0t27 0t27 0t27 0t27 0t27 0t27 0"/>
      <text class="tv-txt" x="311" y="122">Beckmann</text></g>
    <path class="part" d="M296 220H326L334 248H288Z"/><circle class="pled" cx="414" cy="214" r="2.5"/>
    ${lbl(311, 72, 'Fernseher', 'lbl strong')}
    <rect class="bld" x="458" y="214" width="132" height="30"/>
    <rect class="part" x="470" y="160" width="108" height="54" rx="6"/><path class="part-l" d="M560 160L580 116"/>
    <circle class="spk" cx="498" cy="187" r="17"/><circle class="part-l" cx="498" cy="187" r="6"/>
    <rect class="screen" x="524" y="174" width="44" height="16"/><text class="fm" x="546" y="186">98,5</text>
    <path class="sound" d="M590 170q8 17 0 34M598 162q12 25 0 50"/>
    ${lbl(524, 152, 'Radio', 'lbl strong')}`,

  platine: () => `
    <rect class="pcb" x="24" y="34" width="552" height="232" rx="8"/>
    <circle class="hole" cx="40" cy="50" r="5"/><circle class="hole" cx="560" cy="50" r="5"/><circle class="hole" cx="40" cy="250" r="5"/><circle class="hole" cx="560" cy="250" r="5"/>
    <path class="trace" d="M60 160H560M168 160V134M246 160V214H404V178"/>
    <path class="pulse" pathLength="1000" d="M60 160H560"/>
    <rect class="part" x="40" y="146" width="20" height="28" rx="2"/>${lbl(50, 196, '230 V~')}
    <g class="hit" style="--d:.3s"><rect class="glass" x="80" y="152" width="50" height="16" rx="8"/><path class="fil" d="M84 160q6-5 10 0t10 0t10 0t10 0"/></g>${lbl(105, 140, 'Sicherung')}
    <g class="hit" style="--d:.55s"><circle class="var" cx="168" cy="120" r="14"/></g>${lbl(168, 98, 'Varistor')}
    <g class="hit" style="--d:.75s"><rect class="ic" x="196" y="144" width="32" height="32" rx="2"/><path class="part-l" d="M204 152l8 8-8 8M220 152l-8 8 8 8"/></g>${lbl(212, 196, 'Gleichrichter')}
    <g class="hit" style="--d:1s"><circle class="cap" cx="270" cy="128" r="22"/><path class="cap-s" d="M256 112A22 22 0 0 0 256 144"/><path class="part-l" d="M262 128h16M270 120v16"/></g>${lbl(270, 96, 'Elko')}
    <g class="hit" style="--d:1.25s"><rect class="hs" x="318" y="92" width="36" height="22"/><path class="part-l" d="M324 92v22M330 92v22M336 92v22M342 92v22M348 92v22"/><rect class="ic" x="322" y="114" width="28" height="32"/><path class="part-l" d="M328 146v14M336 146v14M344 146v14"/>${heat(336, 86)}</g>${lbl(336, 180, 'Transistor')}
    <g class="hit" style="--d:1.5s"><rect class="core" x="380" y="122" width="48" height="56" rx="2"/><path class="wind" d="M386 134h36M386 142h36M386 150h36M386 158h36M386 166h36"/>${heat(404, 114)}</g>${lbl(404, 196, 'Trafo')}
    <g class="hit" style="--d:1.75s"><circle class="toro" cx="462" cy="160" r="15"/></g>${lbl(462, 196, 'Drossel')}
    <g class="hit" style="--d:1.95s"><rect class="ic" x="494" y="138" width="44" height="44" rx="2"/><path class="part-l" d="M490 146h4M490 156h4M490 166h4M490 176h4M538 146h4M538 156h4M538 166h4M538 176h4"/><text class="chip" x="516" y="164">IC</text></g>${lbl(516, 200, 'Chip')}
    ${lbl(560, 150, '12 V', 'volt')}`,

  bauteile: () => {
    const tile = (x, inner, t1, t2) => `<rect class="tile" x="${x}" y="30" width="132" height="240" rx="4"/>${inner}
      <text class="lbl strong" x="${x + 66}" y="226">${t1}</text><text class="lbl" x="${x + 66}" y="244">${t2}</text>`;
    return tile(12, `<path class="w" d="M24 120H132"/><rect class="glass" x="44" y="106" width="68" height="28" rx="14"/><path class="fil hot" d="M48 120q6-7 10 0t10 0t10 0t10 0t10 0t10 0"/><path class="flow" d="M24 120H132"/>`, 'Sicherung', 'schützt vor Überstrom')
      + tile(156, `<path class="w" d="M168 120H210M234 120H276"/><path class="plate" d="M210 86V154M234 86V154"/>
        <g class="chg">${[0, 1, 2, 3].map(i => `<text class="plus" x="200" y="${98 + i * 16}" style="--i:${i}">+</text><text class="minus" x="244" y="${98 + i * 16}" style="--i:${i}">−</text>`).join('')}</g>
        <path class="flow" d="M168 120H210M234 120H276"/>`, 'Kondensator', 'speichert Ladung')
      + tile(300, `<path class="w" d="M352 56V92M352 148V170"/><path class="plate" d="M352 92V148M338 100V140"/><path class="w" d="M314 120H338"/>
        <path class="gate" d="M314 188h10v-14h12v14h10v-14h12v14h10v-14h12v14h10"/>${lbl(366, 204, 'Steuersignal')}
        <path class="flow sw" d="M352 56V170"/>`, 'Transistor', 'schaltet 100.000×/s')
      + tile(444, `<path class="w" d="M452 120H470M550 120H568"/><path class="w coil" d="M470 120a10 10 0 0 1 20 0a10 10 0 0 1 20 0a10 10 0 0 1 20 0a10 10 0 0 1 20 0"/>
        <ellipse class="field" cx="510" cy="116" rx="44" ry="22"/><ellipse class="field" style="animation-delay:.8s" cx="510" cy="116" rx="44" ry="22"/><ellipse class="field" style="animation-delay:1.6s" cx="510" cy="116" rx="44" ry="22"/>`, 'Spule', 'speichert im Magnetfeld');
  },

  bilanz: (z) => {
    const b = z.bilanz || {}, start = +b.start?.wert || 100, ls = b.verluste || [], E = b.einheit || 'W';
    const H = 150, top = 64, k = H / start, xs = ls.map((_, i) => 150 + i * 130);
    let left = start, d = `M40 ${top}`, out = '', bottom = top + H;
    let poly = `M40 ${top}`;
    const rest = start - ls.reduce((s, l) => s + (+l.wert || 0), 0);
    ls.forEach((l, i) => {
      const w = Math.max(2, (+l.wert || 0) * k), x = xs[i];
      out += `<path class="loss" style="--d:${.5 + i * .5}s;stroke-width:${w.toFixed(1)}" d="M${x} ${(bottom - w / 2).toFixed(1)}Q${x + 40} ${(bottom - w / 2).toFixed(1)} ${x + 52} 272"/>
        <text class="loss-t" x="${x + 58}" y="252" style="--d:${.5 + i * .5}s">−${de(l.wert, l.wert % 1 ? 1 : 0)} ${E}</text><text class="lbl start" x="${x + 58}" y="268">${esc(l.label)}</text>`;
      left -= +l.wert || 0; bottom = top + left * k;
    });
    // Hauptstrom als Band, das nach jedem Verlust schmaler wird
    let path = `M40 ${top}H560V${(top + rest * k).toFixed(1)}`;
    let rem = rest;
    for (let i = ls.length - 1; i >= 0; i--) { const before = rem + (+ls[i].wert || 0); path += `H${xs[i] + 10}L${xs[i]} ${(top + before * k).toFixed(1)}`; rem = before; }
    path += `H40Z`;
    return `<defs><clipPath id="bil-clip"><rect class="bil-rev" x="0" y="0" width="600" height="300"/></clipPath></defs>
      <g clip-path="url(#bil-clip)"><path class="band" d="${path}"/>${out}</g>
      <text class="big" x="40" y="34">${de(start)} ${E}</text><text class="lbl start" x="40" y="52">${esc(b.start?.label || '')}</text>
      <text class="big end" x="560" y="34">${de(rest, rest % 1 ? 1 : 0)} ${E}</text>
      <text class="lbl end strong" x="560" y="52">${esc(b.ende?.label || '')} · ${de(rest / start * 100)} %</text>`;
  }
};

/* ---------- HTML der Geschichte ---------- */
window.beckmannStory = function (a) {
  const sz = a.szenen || [];
  if (!sz.length) return '';
  const n = (v) => esc(String(v));
  return `<div class="story" data-story>
    <div class="story-tabs" role="tablist" aria-label="Der Weg des Stroms" style="--n:${sz.length}">${sz.map((z, i) =>
      `<button type="button" role="tab" aria-selected="${i ? 'false' : 'true'}" data-go="${i}"><span class="no">${String(i + 1).padStart(2, '0')}</span><span class="tt">${esc(z.titel)}</span><i class="bar"></i></button>`).join('')}</div>
    <div class="story-meter"><span>${esc(a.leistung_label || 'Leistung unterwegs')}</span><i><b></b></i><strong>–</strong></div>
    <div class="story-stage"><svg viewBox="0 0 600 300" role="img" aria-label="${esc(a.leistung_label || 'Der Weg des Stroms')}">
      <defs><filter id="st-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
        <clipPath id="tvclip"><rect x="204" y="90" width="214" height="118"/></clipPath><linearGradient id="tvg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0482b0"/><stop offset="1" stop-color="#06304a"/></linearGradient></defs>
      ${sz.map((z, i) => `<g class="scene${i ? '' : ' on'}" data-i="${i}" style="--zx:${n((z.zoom || [300, 150])[0])}px;--zy:${n((z.zoom || [300, 150])[1])}px">${(SZENE[z.typ] || (() => ''))(z)}</g>`).join('')}
    </svg></div>
    ${sz.map((z, i) => `<div class="story-vals${i ? '' : ' on'}" data-i="${i}">${(z.werte || []).map(w =>
      `<div class="val${w.leistung ? ' lv' : ''}"><small>${esc(w.label)}</small><b><span data-von="${n(w.von)}" data-bis="${n(w.bis)}" data-dez="${n(w.nachkomma || 0)}"${w.stufen ? ` data-stufen="${n(w.stufen.join(','))}"` : ''}${w.leistung ? ' data-leistung' : ''}>${de(w.bis, w.nachkomma || 0)}</span> <em>${esc(w.einheit || '')}</em></b></div>`).join('')}</div>`).join('')}
    ${sz.map((z, i) => `<div class="story-cap${i ? '' : ' on'}" data-i="${i}"><h3>${esc(z.ueberschrift || z.titel)}</h3><p>${esc(z.text)}</p>
      ${(z.bauteile || []).length ? `<div class="chips">${(z.bauteile || []).map(b => `<a href="${EN() ? '#/en/produkte' : '#/produkte'}">${esc(b)}</a>`).join('')}</div>` : ''}</div>`).join('')}
    <div class="story-ctrl"><button type="button" data-prev aria-label="${EN() ? 'Previous step' : 'Vorheriger Schritt'}">‹</button><button type="button" data-play aria-label="Pause">❚❚</button><button type="button" data-next aria-label="${EN() ? 'Next step' : 'Nächster Schritt'}">›</button>
      ${a.hinweis_werte ? `<span class="story-note">${esc(a.hinweis_werte)}</span>` : ''}</div>
  </div>`;
};

/* ---------- Ablauf ---------- */
window.beckmannStoryFx = function (el) {
  const tabs = [...el.querySelectorAll('[data-go]')], scenes = [...el.querySelectorAll('.scene')];
  const vals = [...el.querySelectorAll('.story-vals')], caps = [...el.querySelectorAll('.story-cap')];
  const meterB = el.querySelector('.story-meter b'), meterT = el.querySelector('.story-meter strong');
  const playBtn = el.querySelector('[data-play]');
  const N = scenes.length, DUR = 8000;
  let cur = 0, t0 = performance.now(), paused = reduce, hover = false, visible = true, raf = 0, last = 0;
  let max = 0;   // Startleistung = höchster Leistungswert aller Szenen
  el.querySelectorAll('[data-leistung]').forEach(s => { max = Math.max(max, +s.dataset.von, +s.dataset.bis); });
  const ease = (k) => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

  function show(i) {
    const prev = cur; cur = (i + N) % N; t0 = performance.now();
    scenes.forEach((s, k) => { s.classList.remove('out'); s.classList.toggle('on', k === cur); });
    if (prev !== cur && (cur === prev + 1)) { scenes[prev].classList.add('out'); setTimeout(() => scenes[prev].classList.remove('out'), 1100); }
    [vals, caps].forEach(list => list.forEach((n, k) => n.classList.toggle('on', k === cur)));
    tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === cur); b.style.setProperty('--p', k < cur ? 1 : 0); });
    frame(performance.now());
  }

  function frame(now) {
    const k = reduce ? 1 : Math.min(1, (now - t0) / (DUR * 0.7)), p = ease(k);
    vals[cur]?.querySelectorAll('[data-von]').forEach(s => {
      let v;
      if (s.dataset.stufen) { const st = s.dataset.stufen.split(',').map(Number); v = st[Math.min(st.length - 1, Math.floor(k * (st.length - 1) + 1e-6))]; }
      else v = +s.dataset.von + (+s.dataset.bis - +s.dataset.von) * p;
      const d = +s.dataset.dez || 0;
      s.textContent = de(v, d);
      if (s.hasAttribute('data-leistung') && max) {
        meterB.style.transform = `scaleX(${(v / max).toFixed(4)})`;
        meterT.textContent = `${de(v, 1)} ${s.parentElement.querySelector('em')?.textContent || ''} · ${de(v / max * 100, 0)} %`;
      }
    });
    tabs[cur]?.style.setProperty('--p', reduce ? 1 : Math.min(1, (now - t0) / DUR).toFixed(3));
  }

  function loop(now) {
    if (!el.isConnected) return;
    const dt = last ? now - last : 0; last = now;
    if (paused || hover) t0 += dt;
    else if (now - t0 >= DUR) show(cur + 1);
    frame(now);
    raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
  }
  const run = () => { if (!raf && visible && !document.hidden && !reduce) { last = 0; raf = requestAnimationFrame(loop); } };

  tabs.forEach(b => b.addEventListener('click', () => show(+b.dataset.go)));
  el.querySelector('[data-prev]').addEventListener('click', () => show(cur - 1));
  el.querySelector('[data-next]').addEventListener('click', () => show(cur + 1));
  playBtn.addEventListener('click', () => { paused = !paused; playBtn.textContent = paused ? '▶' : '❚❚'; playBtn.setAttribute('aria-label', paused ? (EN() ? 'Play' : 'Abspielen') : 'Pause'); el.classList.toggle('paused', paused); });
  el.querySelector('.story-tabs').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { show(cur + (e.key === 'ArrowRight' ? 1 : -1)); tabs[cur].focus(); }
  });
  const stage = el.querySelector('.story-stage');
  stage.addEventListener('pointerenter', () => { hover = true; });
  stage.addEventListener('pointerleave', () => { hover = false; });
  if (reduce) { playBtn.textContent = '▶'; playBtn.disabled = true; }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(el);
  document.addEventListener('visibilitychange', run);
  show(0); run();
};
})();
