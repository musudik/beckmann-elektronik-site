/* Beckmann Elektronik – Illustrationen im Stil der Hero-Animation
   (feine hellblaue Linien auf Dunkelblau, orange Akzente).
   Aufruf: window.beckmannIllu('markt' | 'engineering' | 'logistik' | 'hersteller' | 'nachwuchs' | 'hybrid' | 'lieferkette')
   Die Namen werden in den JSON-Dateien beim Feld "illustration" eingetragen. */
(() => {
const L = {
  de: { trend: 'Markttrend', elko: 'Elko', drossel: 'Drossel', lager: 'Lager', rueck: '100 % rückverfolgbar', hersteller: 'Hersteller', kunde: 'Kunde', ideen: 'Ideen für morgen', polymer: 'Polymer', elektrolyt: 'Elektrolyt', hybrid: 'Hybrid' },
  en: { trend: 'Market trend', elko: 'E-cap', drossel: 'Choke', lager: 'Warehouse', rueck: '100 % traceable', hersteller: 'Manufacturer', kunde: 'Customer', ideen: 'Ideas for tomorrow', polymer: 'Polymer', elektrolyt: 'Electrolytic', hybrid: 'Hybrid' }
};
const t = (k) => (L[document.documentElement.lang] || L.de)[k];
const grid = '<rect class="il-bg" width="320" height="180"/><rect width="320" height="180" fill="url(#il-dots)"/>';
const defs = '<defs><pattern id="il-dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#7fa9cb" opacity=".16"/></pattern>'
  + '<radialGradient id="il-glow"><stop offset="0" stop-color="#f39c33" stop-opacity=".55"/><stop offset="1" stop-color="#f39c33" stop-opacity="0"/></radialGradient></defs>';
const tx = (x, y, s, cls = '') => `<text class="il-t ${cls}" x="${x}" y="${y}">${s}</text>`;

const ART = {
  markt: () => `
    <rect class="il-l" x="78" y="30" width="164" height="104" rx="5"/><rect class="il-d" x="86" y="38" width="148" height="88" rx="2"/>
    <path class="il-l" d="M148 134v14M172 134v14M128 150h64"/>
    <path class="il-dim" d="M98 116h128M98 96h128M98 76h128M98 56h128"/>
    <g class="il-dim-f"><rect x="160" y="98" width="10" height="18"/><rect x="176" y="90" width="10" height="26"/><rect x="192" y="82" width="10" height="34"/><rect x="208" y="70" width="10" height="46"/></g>
    <path class="il-flow" d="M98 110L118 102L134 106L152 92L170 94L190 76L216 58"/>
    <g class="il-dotline"><circle cx="118" cy="102" r="2.2"/><circle cx="152" cy="92" r="2.2"/><circle cx="190" cy="76" r="2.2"/></g>
    <circle class="il-pulse" cx="216" cy="58" r="9"/><circle class="il-o" cx="216" cy="58" r="3.4"/>
    <path class="il-o-l" d="M209 52l7-6 7 6"/>
    ${tx(160, 24, t('trend'), 'mid')}`,

  engineering: () => `
    <rect class="il-l" x="44" y="24" width="232" height="132" rx="8"/>
    <g class="il-hole"><circle cx="58" cy="38" r="3.5"/><circle cx="262" cy="38" r="3.5"/><circle cx="58" cy="142" r="3.5"/><circle cx="262" cy="142" r="3.5"/></g>
    <path class="il-trace" d="M44 92H86M116 92H140M180 92H206M236 92H276M160 60V40H236"/>
    <path class="il-flow slow" d="M44 92H86M116 92H140M180 92H206M236 92H276"/>
    <circle class="il-l" cx="101" cy="92" r="13"/><path class="il-l" d="M95 92h12M101 86v12"/>
    <rect class="il-l fill" x="140" y="72" width="40" height="40" rx="3"/><path class="il-dim" d="M146 72v-6M154 72v-6M162 72v-6M170 72v-6M146 118v-6M154 118v-6M162 118v-6M170 118v-6"/>
    <text class="il-t mid" x="160" y="96">IC</text>
    <g class="il-spin-o"><circle class="il-o-l" cx="221" cy="92" r="13"/><circle class="il-o-l dash" cx="221" cy="92" r="8"/></g>
    <g class="il-scan"><circle class="il-l" cx="168" cy="84" r="24"/><path class="il-l" d="M185 101l14 14" stroke-width="4"/></g>
    ${tx(101, 124, t('elko'), 'mid')}${tx(221, 124, t('drossel'), 'mid')}`,

  logistik: () => `
    <path class="il-l" d="M30 150V40M98 150V40M30 70H98M30 104H98M30 138H98"/>
    <g class="il-box"><rect x="38" y="50" width="20" height="18"/><rect x="64" y="56" width="16" height="12"/><rect x="38" y="84" width="26" height="18"/><rect x="70" y="88" width="20" height="14"/><rect x="44" y="118" width="22" height="18"/></g>
    ${tx(30, 32, t('lager'), 'start')}
    <path class="il-flow" d="M104 132H200"/>
    <g class="il-truck"><rect class="il-l fill" x="186" y="98" width="72" height="40" rx="2"/><path class="il-l" d="M258 112h20l12 14v12h-32z"/>
      <circle class="il-l fill" cx="204" cy="142" r="7"/><circle class="il-l fill" cx="272" cy="142" r="7"/>
      <path class="il-bar" d="M200 108v20M204 108v20M207 108v20M212 108v20M215 108v20M220 108v20M224 108v20M227 108v20M232 108v20"/></g>
    <path class="il-dim" d="M10 150H310"/>
    <circle class="il-pulse" cx="232" cy="66" r="13"/><circle class="il-o-l" cx="232" cy="66" r="11"/><path class="il-o-l" d="M226 66l4 4 8-8"/>
    ${tx(232, 92, t('rueck'), 'mid')}`,

  hersteller: () => `
    <path class="il-l" d="M28 140V86l18-12v12l18-12v12l18-12v66z"/><path class="il-l" d="M70 74V50h8v28"/>
    <g class="il-win"><rect x="38" y="104" width="9" height="8"/><rect x="54" y="104" width="9" height="8"/><rect x="70" y="104" width="9" height="8"/></g>
    <path class="il-l" d="M136 140V92l24-20 24 20v48zM152 140v-22h16v22"/>
    <path class="il-flow" d="M92 120H128M192 120H232"/>
    <circle class="il-l" cx="262" cy="86" r="10"/><path class="il-l" d="M244 140v-26a18 18 0 0 1 36 0v26"/>
    <rect class="il-o-l" x="272" y="104" width="16" height="12" rx="1"/>
    <path class="il-dim" d="M10 140H310"/>
    ${tx(56, 160, t('hersteller'), 'mid')}${tx(160, 160, 'Beckmann', 'mid strong')}${tx(262, 160, t('kunde'), 'mid')}`,

  nachwuchs: () => `
    <circle cx="214" cy="76" r="52" fill="url(#il-glow)" class="il-glowc"/>
    <circle class="il-ring" cx="214" cy="76" r="40"/><circle class="il-ring" cx="214" cy="76" r="54"/>
    <path class="il-flow slow" d="M214 0V26"/>
    <path class="il-l" d="M200 102c0-10-14-14-14-32a28 28 0 0 1 56 0c0 18-14 22-14 32z"/>
    <path class="il-l" d="M202 110h24M204 117h20M208 124h12"/>
    <path class="il-fil" d="M206 96V80l8-8 8 8v16"/><circle class="il-o" cx="214" cy="68" r="7"/>
    <path class="il-l" d="M70 92l28-12 28 12-28 12z"/><path class="il-l" d="M84 98v12c8 6 20 6 28 0V98M124 93v16"/>
    <circle class="il-l" cx="98" cy="122" r="9"/><path class="il-l" d="M80 160v-12a18 18 0 0 1 36 0v12"/>
    <path class="il-dim" d="M10 160H310"/>
    ${tx(214, 150, t('ideen'), 'mid strong')}`,

  hybrid: () => `
    <path class="il-flow slow" d="M10 92H110M210 92H310"/>
    <circle class="il-l" cx="130" cy="92" r="58"/>
    <circle class="il-o-l dash il-spin" cx="190" cy="92" r="58"/>
    <circle class="il-l fill" cx="160" cy="92" r="24"/><path class="il-l" d="M150 92h20M160 82v20" stroke-width="2.4"/>
    ${tx(88, 30, t('polymer'), 'mid')}${tx(236, 30, t('elektrolyt'), 'mid')}${tx(160, 168, t('hybrid'), 'mid strong')}`,

  lieferkette: () => `
    <circle class="il-l fill" cx="160" cy="88" r="52"/>
    <ellipse class="il-dim" cx="160" cy="88" rx="24" ry="52"/><path class="il-dim" d="M108 88H212M114 64H206M114 112H206M160 36V140"/>
    <path class="il-route" d="M128 72C150 56 176 60 190 76S176 112 150 112"/>
    <g class="il-o"><circle cx="128" cy="72" r="4.5"/><circle cx="190" cy="78" r="4.5"/><circle cx="150" cy="112" r="4.5"/></g>
    <circle class="il-travel" r="3" cx="0" cy="0"><animateMotion dur="4s" repeatCount="indefinite" path="M128 72C150 56 176 60 190 76S176 112 150 112"/></circle>
    <path class="il-l" d="M96 44a78 78 0 0 1 100-22M224 132a78 78 0 0 1-100 22"/><path class="il-l" d="M188 16l9 6-7 9M132 160l-9-6 7-9"/>
    ${tx(40, 160, t('hersteller'), 'start')}${tx(280, 160, t('kunde'), 'end')}`
};

window.beckmannIllu = (name) => {
  const f = ART[name];
  if (!f) return '';
  return `<svg class="illu-svg" viewBox="0 0 320 180" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice">${defs}${grid}${f()}</svg>`;
};
})();
