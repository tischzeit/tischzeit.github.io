// Erzeugt die Rezept-Illustrationen food-21 … food-26 (Draufsicht, Schale auf Stein).
// Aufruf: node tools/illustrations.js   (benötigt playwright + python3/PIL für webp)
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const W = 640, H = 620, CX = 320, CY = 312;

function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
let R = rng(1);
const rnd = (a, b) => a + R() * (b - a);
const pick = a => a[Math.floor(R() * a.length)];
const deg = a => a * Math.PI / 180;

// Punkt in Kreissektor um die Schalenmitte (Winkel in Grad, 0 = rechts, im Uhrzeigersinn)
function inSector(a0, a1, r0, r1) {
  const a = deg(rnd(a0, a1)), r = Math.sqrt(rnd(r0 * r0, r1 * r1));
  return [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
}
function inBlob(cx, cy, rx, ry) { const a = rnd(0, 6.283), r = Math.sqrt(R()); return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]; }
function fill(n, where, draw) { let s = ''; for (let i = 0; i < n; i++) { const [x, y] = where(); s += draw(x, y, i); } return s; }

const sector = (a0, a1, r, c) => { const p = a => `${CX + Math.cos(deg(a)) * r},${CY + Math.sin(deg(a)) * r}`; return `<path d="M${CX},${CY} L${p(a0)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)}Z" fill="${c}"/>`; };
// ---------- Zutaten
const rice = (n, where) => fill(n, where, (x, y) => `<rect x="${x - 7}" y="${y - 3}" width="14" height="6" rx="3" fill="${pick(['#fbfaf4', '#f4f1e6', '#fffdf8', '#ebe6d6'])}" stroke="#d8d1bd" stroke-width=".4" transform="rotate(${rnd(0, 180)} ${x} ${y})"/>`);
const herbs = (n, where, c = ['#4f7d2c', '#6b9a3a', '#3e6a24']) => fill(n, where, (x, y) => `<path d="M${x} ${y}l${rnd(-5, 5)} ${rnd(-5, 5)}l${rnd(-4, 4)} ${rnd(2, 6)}z" fill="${pick(c)}"/>`);
const seeds = (n, where, c = '#efe2bf') => fill(n, where, (x, y) => `<ellipse cx="${x}" cy="${y}" rx="2.3" ry="1.3" fill="${c}" stroke="#c9b48a" stroke-width=".3" transform="rotate(${rnd(0, 180)} ${x} ${y})"/>`);
function broccoli(x, y, s = 1) {
  let g = `<g transform="translate(${x} ${y}) scale(${s}) rotate(${rnd(0, 360)})">`;
  g += `<path d="M-4 6 L-6 30 Q0 34 6 30 L4 6Z" fill="#9cba5c"/>`;
  for (let i = 0; i < 9; i++) { const a = rnd(0, 6.28), r = rnd(0, 13); g += `<circle cx="${Math.cos(a) * r}" cy="${Math.sin(a) * r - 4}" r="${rnd(8, 12)}" fill="${pick(['#3f7a2c', '#4b8a33', '#356b25', '#5a9a3c'])}"/>`; }
  for (let i = 0; i < 14; i++) g += `<circle cx="${rnd(-16, 16)}" cy="${rnd(-20, 10)}" r="${rnd(1.5, 3)}" fill="#2a5a1c" opacity=".55"/>`;
  return g + '</g>';
}
function strip(x, y, w, h, a, base, sear, gloss = 0) {
  let g = `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2.4}" fill="${base}"/>`;
  for (let i = 0; i < 5; i++) g += `<ellipse cx="${rnd(-w / 2.4, w / 2.4)}" cy="${rnd(-h / 3, h / 3)}" rx="${rnd(3, 8)}" ry="${rnd(1.5, 3)}" fill="${sear}" opacity=".7"/>`;
  if (gloss) g += `<rect x="${-w / 2.6}" y="${-h / 2.8}" width="${w / 1.6}" height="${h / 5}" rx="2" fill="#fff" opacity="${gloss}"/>`;
  return g + '</g>';
}
function pepperStrip(x, y, c) { const a = rnd(0, 360), l = rnd(30, 46); return `<path d="M0 0 q${l / 2} -10 ${l} 0" transform="translate(${x} ${y}) rotate(${a})" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M0 -2 q${l / 2} -10 ${l} 0" transform="translate(${x} ${y}) rotate(${a})" stroke="#fff" stroke-opacity=".25" stroke-width="2" fill="none" stroke-linecap="round"/>`; }
function onionRing(x, y) { const a = rnd(0, 360), r = rnd(10, 18); return `<path d="M${-r} 0 A${r} ${r} 0 0 1 ${r} 0" transform="translate(${x} ${y}) rotate(${a})" stroke="#a24c86" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M${-r + 3} 1 A${r - 3} ${r - 3} 0 0 1 ${r - 3} 1" transform="translate(${x} ${y}) rotate(${a})" stroke="#f1dcea" stroke-width="2" fill="none"/>`; }
function potato(x, y) {
  const s = rnd(22, 30), pts = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.283 + rnd(-.3, .3), r = s * rnd(.8, 1.1); return `${Math.cos(a) * r},${Math.sin(a) * r}`; }).join(' ');
  let g = `<g transform="translate(${x} ${y}) rotate(${rnd(0, 360)})"><polygon points="${pts}" fill="#e7b85a" stroke="#c98d32" stroke-width="1.5" stroke-linejoin="round"/>`;
  for (let i = 0; i < 4; i++) g += `<circle cx="${rnd(-s / 2, s / 2)}" cy="${rnd(-s / 2, s / 2)}" r="${rnd(2, 5)}" fill="#b8742a" opacity=".55"/>`;
  return g + `<circle cx="${-s / 4}" cy="${-s / 4}" r="${s / 4}" fill="#fff4cf" opacity=".35"/></g>`;
}
const bean = (x, y) => { const a = rnd(0, 360), l = rnd(48, 70); return `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="${-l / 2}" y="-4" width="${l}" height="8" rx="4" fill="${pick(['#4f8a2f', '#5c9a36', '#467d29'])}"/><rect x="${-l / 2 + 4}" y="-2.5" width="${l - 12}" height="1.6" rx=".8" fill="#9cc66a" opacity=".6"/></g>`; };
function lemonWedge(x, y, a = 0, s = 1) {
  return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M-32 0 A32 32 0 0 1 32 0Z" fill="#f2cf3c"/><path d="M-27 0 A27 27 0 0 1 27 0Z" fill="#fbe78a"/>${[0, 1, 2, 3, 4].map(i => { const t = deg(180 + 18 + i * 36); return `<line x1="0" y1="0" x2="${Math.cos(t) * 26}" y2="${Math.sin(t) * 26}" stroke="#f6d75c" stroke-width="2"/>`; }).join('')}</g>`;
}
function tomatoSlice(x, y, r = 22) {
  let g = `<g transform="translate(${x} ${y}) rotate(${rnd(0, 360)})"><circle r="${r}" fill="#d8402f"/><circle r="${r - 3}" fill="#e85a45"/>`;
  for (let i = 0; i < 4; i++) { const t = i / 4 * 6.283; g += `<ellipse cx="${Math.cos(t) * r * .5}" cy="${Math.sin(t) * r * .5}" rx="${r * .26}" ry="${r * .17}" fill="#f6a089" transform="rotate(${t * 57} ${Math.cos(t) * r * .5} ${Math.sin(t) * r * .5})"/>`; }
  return g + `<circle r="${r * .16}" fill="#f3b3a0"/></g>`;
}
const spinach = (x, y, s = 1) => `<path d="M0 0 C10 -14 30 -12 34 0 C30 12 10 14 0 0Z" transform="translate(${x} ${y}) rotate(${rnd(0, 360)}) scale(${s})" fill="${pick(['#2f5d1f', '#3a6e25', '#285219'])}"/><path d="M2 0 L30 0" transform="translate(${x} ${y}) rotate(${rnd(0, 360)}) scale(${s})" stroke="#6b9a45" stroke-width="1" opacity=".5"/>`;
const berry = (x, y) => pick([
  () => `<circle cx="${x}" cy="${y}" r="${rnd(8, 11)}" fill="${pick(['#3b3f78', '#2f3466', '#47508c'])}"/><circle cx="${x - 3}" cy="${y - 3}" r="2.5" fill="#9aa3d8" opacity=".6"/><circle cx="${x + 1}" cy="${y + 1}" r="1.6" fill="#1d2048"/>`,
  () => `<g transform="translate(${x} ${y})">${[[-5, -4], [4, -5], [0, 3], [-6, 4], [6, 3], [0, -8], [0, 0]].map(([a, c]) => `<circle cx="${a}" cy="${c}" r="4.2" fill="${pick(['#b8233b', '#c72c45', '#a51d33'])}"/>`).join('')}</g>`,
  () => `<path d="M${x - 9} ${y - 6} Q${x} ${y - 14} ${x + 9} ${y - 6} Q${x + 4} ${y + 12} ${x} ${y + 13} Q${x - 4} ${y + 12} ${x - 9} ${y - 6}Z" fill="#d6283f"/><path d="M${x - 7} ${y - 8} l7 -4 l7 4" stroke="#3f7a2c" stroke-width="3" fill="none"/>`
])();

// ---------- Rahmen: Stein, Schale, Leinentuch
function frame(inner, { plate = false, extras = '', cloth = true, rimTint = '#f3efe6' } = {}) {
  const r = plate ? 278 : 262, ir = plate ? 236 : 236;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <filter id="stone"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="${Math.floor(rnd(1, 99))}"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .47  0 0 0 0 .38  0 0 0 .09 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
    <filter id="drop" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="2" dy="3" stdDeviation="2.2" flood-color="#3a2a10" flood-opacity=".28"/></filter>
    <radialGradient id="rim" cx="45%" cy="40%" r="62%"><stop offset="0" stop-color="#fffdf8"/><stop offset=".85" stop-color="${rimTint}"/><stop offset="1" stop-color="#ddd5c4"/></radialGradient>
    <radialGradient id="light" cx="30%" cy="22%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#5a4020" stop-opacity=".12"/></radialGradient>
    <clipPath id="food"><circle cx="${CX}" cy="${CY}" r="${ir}"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#efe6d6"/><stop offset="1" stop-color="#e2d5c0"/></linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/><rect width="${W}" height="${H}" filter="url(#stone)" fill="#fff"/>
  ${cloth ? `<path d="M${W} ${H - 190} Q${W - 90} ${H - 120} ${W - 150} ${H} L${W} ${H}Z" fill="#8a9a76"/><path d="M${W} ${H - 170} Q${W - 80} ${H - 110} ${W - 130} ${H}" stroke="#7a8a66" stroke-width="3" fill="none"/><path d="M${W} ${H - 150} Q${W - 70} ${H - 100} ${W - 110} ${H}" stroke="#9aab86" stroke-width="2" fill="none"/>` : ''}
  <circle cx="${CX + 16}" cy="${CY + 22}" r="${r}" fill="#5a4220" opacity=".3" filter="url(#soft)"/>
  <circle cx="${CX}" cy="${CY}" r="${r}" fill="url(#rim)" stroke="#d9d0bd" stroke-width="2"/>
  ${plate ? `<circle cx="${CX}" cy="${CY}" r="${ir + 4}" fill="none" stroke="#e6dfcf" stroke-width="3"/>` : `<circle cx="${CX}" cy="${CY}" r="${ir + 3}" fill="#e9e2d2"/>`}
  <g clip-path="url(#food)"><circle cx="${CX}" cy="${CY}" r="${ir}" fill="${plate ? '#f7f3ea' : '#eee6d6'}"/><g filter="url(#drop)">${inner}</g><circle cx="${CX}" cy="${CY}" r="${ir}" fill="url(#light)"/>${plate ? '' : `<circle cx="${CX}" cy="${CY}" r="${ir}" fill="none" stroke="#5a4020" stroke-opacity=".18" stroke-width="18" filter="url(#soft)"/>`}</g>
  ${extras}
  </svg>`;
}

const dishes = {
  // Gyros-Pfanne mit Skyr-Tzatziki
  'food-21': () => {
    R = rng(21);
    let s = sector(100, 260, 240, '#f1ede2') + sector(-100, 100, 240, '#ead9bd') + rice(2200, () => inSector(100, 260, 0, 240));
    s += fill(46, () => inSector(-95, 95, 150, 240), (x, y) => pepperStrip(x, y, pick(['#d23a2a', '#e2b236', '#c8302a', '#e05a2a'])));
    s += fill(22, () => inSector(-95, 95, 140, 235), (x, y) => onionRing(x, y));
    s += fill(90, () => inSector(-100, 100, 0, 175), (x, y) => strip(x, y, rnd(50, 66), rnd(17, 22), rnd(-50, 50), pick(['#c98a4a', '#bd7c3e', '#d39a58', '#b47234']), '#7a4418'));
    s += `<path d="M${CX - 60} ${CY - 80} q40 30 10 70 q-30 40 20 80 q30 30 60 10" stroke="#fbfaf4" stroke-width="15" fill="none" stroke-linecap="round" opacity=".95"/>`;
    s += herbs(70, () => inBlob(CX + 20, CY, 200, 200));
    const extras = `<g><circle cx="560" cy="80" r="66" fill="#5a4220" opacity=".25" filter="url(#soft)"/><circle cx="550" cy="70" r="64" fill="url(#rim)" stroke="#d9d0bd" stroke-width="2"/><circle cx="550" cy="70" r="50" fill="#f8f6ef"/>${herbs(30, () => inBlob(550, 70, 40, 40))}${fill(14, () => inBlob(550, 70, 36, 36), (x, y) => `<rect x="${x}" y="${y}" width="6" height="3" rx="1.5" fill="#b7d08f" opacity=".8"/>`)}</g>`;
    return frame(s, { extras });
  },
  // Beef & Brokkoli
  'food-22': () => {
    R = rng(22);
    let s = sector(95, 265, 240, '#f1ede2') + sector(-95, 95, 240, '#6a3a1c') + rice(2400, () => inSector(95, 265, 0, 240));
    s += fill(34, () => inSector(-95, 95, 30, 225), (x, y) => broccoli(x, y, rnd(1.25, 1.6)));
    s += fill(60, () => inSector(-90, 100, 0, 215), (x, y) => strip(x, y, rnd(48, 64), rnd(13, 17), rnd(0, 180), pick(['#6b3518', '#5e2c12', '#74401f', '#7c4622']), '#3a1a08', .3));
    s += seeds(220, () => inSector(-100, 110, 0, 230));
    s += herbs(25, () => inSector(-100, 110, 0, 230), ['#7fae4a', '#4c7d2a']);
    return frame(s, { cloth: true });
  },
  // Ofenlachs mit Zitronenkartoffeln
  'food-23': () => {
    R = rng(23);
    let s = fill(46, () => inSector(95, 250, 40, 222), (x, y) => potato(x, y));
    s += fill(80, () => inSector(-95, 80, 95, 225), (x, y) => bean(x, y));
    const fx = CX + 10, fy = CY - 10;
    s += `<g transform="translate(${fx} ${fy}) rotate(-28) scale(1.35)"><rect x="-105" y="-52" width="210" height="104" rx="34" fill="#ec8d5d"/><rect x="-100" y="-46" width="200" height="92" rx="30" fill="#f29e70"/>`;
    for (let i = -80; i <= 80; i += 22) s += `<path d="M${i} -44 q12 44 0 88" stroke="#fde3cf" stroke-width="4" fill="none" opacity=".8"/>`;
    s += `<rect x="-96" y="-44" width="192" height="88" rx="28" fill="none" stroke="#c4602f" stroke-width="5" opacity=".45"/>${fill(30, () => [rnd(-90, 90), rnd(-38, 38)], (x, y) => `<circle cx="${x}" cy="${y}" r="${rnd(1, 2.4)}" fill="#3a2410" opacity=".7"/>`)}</g>`;
    s += herbs(60, () => inBlob(CX, CY, 220, 220));
    s += lemonWedge(CX - 40, CY + 120, 200, 1.1) + lemonWedge(CX + 100, CY + 95, 150, .95);
    return frame(s, { plate: true });
  },
  // Rotes Linsen-Dal mit Spinat
  'food-24': () => {
    R = rng(24);
    let s = `<circle cx="${CX}" cy="${CY}" r="236" fill="#e39a3a"/>`;
    s += fill(500, () => inBlob(CX + 30, CY + 10, 200, 200), (x, y) => `<circle cx="${x}" cy="${y}" r="${rnd(2, 5)}" fill="${pick(['#d4862c', '#eaa64a', '#f0b25a', '#c97a24'])}" opacity=".8"/>`);
    s += `<ellipse cx="${CX - 120}" cy="${CY + 10}" rx="118" ry="150" fill="#f1ede2"/>` + rice(1100, () => inBlob(CX - 120, CY + 10, 112, 145));
    s += fill(34, () => inSector(-80, 120, 40, 225), (x, y) => spinach(x, y, rnd(1, 1.35)));
    s += `<path d="M${CX + 10} ${CY - 20} c60 -30 110 20 70 60 c-30 30 -90 10 -70 -20 c15 -20 45 -10 40 10" stroke="#f8eedc" stroke-width="9" fill="none" stroke-linecap="round" opacity=".9"/>`;
    s += herbs(70, () => inBlob(CX + 20, CY, 200, 200), ['#3f7a2c', '#5a9a3c']);
    s += fill(25, () => inBlob(CX + 40, CY, 180, 180), (x, y) => `<circle cx="${x}" cy="${y}" r="2" fill="#a2341d" opacity=".7"/>`);
    return frame(s, { rimTint: '#efe9dc' });
  },
  // Protein-Overnight-Oats
  'food-25': () => {
    R = rng(25);
    let s = `<circle cx="${CX}" cy="${CY}" r="236" fill="#dccdb2"/>`;
    s += fill(1300, () => inBlob(CX, CY, 236, 236), (x, y) => `<ellipse cx="${x}" cy="${y}" rx="${rnd(7, 12)}" ry="${rnd(4, 8)}" fill="${pick(['#e8dcc4', '#d2c2a2', '#efe5d2', '#c9b794'])}" transform="rotate(${rnd(0, 180)} ${x} ${y})"/>`);
    s += `<path d="M${CX - 70} ${CY - 60} c40 -40 120 -30 140 20 c20 50 -30 110 -90 100 c-70 -10 -90 -80 -50 -120Z" fill="#fbfaf5" transform="translate(${CX} ${CY}) scale(1.25) translate(${-CX} ${-CY})"/><path d="M${CX - 40} ${CY - 30} c30 -20 80 -10 90 20" stroke="#ebe7da" stroke-width="5" fill="none"/>`;
    s += fill(80, () => inSector(-200, 160, 100, 228), (x, y) => berry(x, y));
    s += fill(260, () => inBlob(CX, CY, 225, 225), (x, y) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#2b2a28" opacity=".75"/>`);
    s += `<path d="M${CX + 20} ${CY - 10} q20 30 -10 60" stroke="#e0a42c" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>`;
    s += fill(20, () => inBlob(CX - 10, CY, 120, 120), (x, y) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#8b5a2b" opacity=".6"/>`);
    return frame(s, { cloth: false, extras: `<g transform="translate(70 520) rotate(-30)"><rect x="-70" y="-9" width="140" height="18" rx="9" fill="#c7b089"/><ellipse cx="80" cy="0" rx="30" ry="21" fill="#c7b089"/><ellipse cx="80" cy="0" rx="22" ry="14" fill="#b39a70"/></g>` });
  },
  // Cremiges Rührei mit Hüttenkäse
  'food-26': () => {
    R = rng(26);
    let s = '';
    for (const [x, y, a] of [[CX - 95, CY - 90, -14], [CX - 125, CY + 40, 8]]) {
      s += `<g transform="translate(${x} ${y}) rotate(${a}) scale(1.3)"><rect x="-82" y="-62" width="164" height="124" rx="26" fill="#8a5426"/><rect x="-72" y="-52" width="144" height="104" rx="20" fill="#cf9a5e"/>${fill(40, () => [rnd(-66, 66), rnd(-46, 46)], (xx, yy) => `<circle cx="${xx}" cy="${yy}" r="${rnd(1.5, 3.5)}" fill="#a87138" opacity=".5"/>`)}</g>`;
    }
    s += fill(120, () => inBlob(CX + 40, CY - 10, 150, 150), (x, y) => `<path d="M${x - 22} ${y} c0 -16 14 -22 24 -16 c14 -8 26 4 20 16 c6 12 -6 22 -18 18 c-10 10 -28 2 -26 -18Z" fill="${pick(['#f6d65c', '#f3cd4a', '#f9e07a', '#efc540'])}" transform="rotate(${rnd(0, 360)} ${x} ${y})"/>`);
    s += fill(160, () => inBlob(CX + 40, CY - 10, 145, 145), (x, y) => `<circle cx="${x}" cy="${y}" r="${rnd(4, 7)}" fill="#fbf9f1" stroke="#e8e2d0" stroke-width=".8"/>`);
    s += fill(16, () => inBlob(CX + 40, CY - 10, 140, 140), (x, y) => spinach(x, y, rnd(.9, 1.2)));
    for (const [x, y] of [[CX + 60, CY + 150], [CX + 125, CY + 110], [CX - 5, CY + 185], [CX + 175, CY + 45], [CX + 175, CY - 30]]) s += tomatoSlice(x, y, rnd(30, 34));
    s += fill(80, () => inBlob(CX + 30, CY - 10, 160, 150), (x, y) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#333" opacity=".7"/>`);
    s += herbs(40, () => inBlob(CX + 40, CY, 180, 180));
    return frame(s, { plate: true });
  }
};

(async () => {
  const out = path.resolve(__dirname, '..', 'assets'), tmp = '/tmp/illu';
  require('fs').mkdirSync(tmp, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } });
  for (const [name, make] of Object.entries(dishes)) {
    await p.setContent(`<style>body{margin:0}</style>${make()}`);
    await p.screenshot({ path: `${tmp}/${name}.png` });
    execFileSync('python3', ['-c', `from PIL import Image;Image.open('${tmp}/${name}.png').convert('RGB').save('${out}/${name}.webp','WEBP',quality=84,method=6)`]);
    console.log(name);
  }
  await b.close();
})();
