// Zeichen-Bibliothek für die Rezept-Illustrationen (Draufsicht, flacher Editorial-Stil).
// Alle Bausteine zeichnen um (0,0); Platzierung über place()/scatter().

const S = 720, C = 360, K = 1.7;  // K: globale Zutaten-Größe           // Bildgröße und Mitte
const RB = 286, RF = 250;         // Schale außen / Essfläche

let R = () => 0;
function seed(n) { let s = n >>> 0; R = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
const rnd = (a, b) => a + R() * (b - a);
const pick = a => a[Math.floor(R() * a.length)];
const rad = d => d * Math.PI / 180;
const f = n => Math.round(n * 10) / 10;
const at = (x, y, rot = 0, sc = 1, body = '') => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(sc * K * 100) / 100})">${body}</g>`;

// ---------- Geometrie
function smooth(pts) { // geschlossene Catmull-Rom-Kurve
  const n = pts.length; let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}
function blobPts(cx, cy, rx, ry, wob = .08, n = 14, rot = 0) {
  return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + rad(rot), k = 1 + rnd(-wob, wob); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
}
const blob = (cx, cy, rx, ry, wob, n, rot) => smooth(blobPts(cx, cy, rx, ry, wob, n, rot));
// Keil von der Mitte (leicht versetzt) bis über den Rand, mit welliger Kante
function wedge(a0, a1, r = RF + 20, hub = [C, C]) {
  const pts = [[hub[0], hub[1]]], steps = Math.max(4, Math.round((a1 - a0) / 12));
  for (let i = 0; i <= steps; i++) { const a = rad(a0 + (a1 - a0) * i / steps); pts.push([C + Math.cos(a) * r, C + Math.sin(a) * r]); }
  return 'M' + pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';
}
// Zonen-Tests
const Z = {
  bowl: (m = 0) => (x, y) => Math.hypot(x - C, y - C) < RF - m,
  wedge: (a0, a1, r0 = 0, r1 = RF, hub = [C, C]) => (x, y) => {
    const d = Math.hypot(x - C, y - C); if (d < r0 || d > r1) return false;
    let a = Math.atan2(y - hub[1], x - hub[0]) * 180 / Math.PI; while (a < a0) a += 360; while (a > a0 + 360) a -= 360;
    return a <= a1 && Math.hypot(x - hub[0], y - hub[1]) > 6;
  },
  ellipse: (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1,
  and: (...fs) => (x, y) => fs.every(g => g(x, y)),
  not: g => (x, y) => !g(x, y)
};
// Poisson-Streuung ohne Überlappung
function scatter(inside, minD, max, draw, opts = {}) {
  const pts = [], tries = max * 40, taken = opts.avoid || []; minD *= K;
  for (let t = 0; t < tries && pts.length < max; t++) {
    const x = rnd(C - RF, C + RF), y = rnd(C - RF, C + RF);
    if (!inside(x, y)) continue;
    if (pts.some(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 < minD * minD)) continue;
    if (taken.some(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 < (p[2] || minD) ** 2)) continue;
    pts.push([x, y]);
  }
  if (opts.out) opts.out.push(...pts.map(p => [...p, (opts.radius || minD / K) * K]));
  return pts.map((p, i) => draw(p[0], p[1], i)).join('');
}

// ---------- Gemeinsame Definitionen
const DEFS = `
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="1.5" dy="2.5" stdDeviation="1.8" flood-color="#3b2a12" flood-opacity=".32"/></filter>
<filter id="shs" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx=".8" dy="1.2" stdDeviation=".8" flood-color="#3b2a12" flood-opacity=".28"/></filter>
<filter id="blur12"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="blur4"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .4  0 0 0 0 .32  0 0 0 0 .22  0 0 0 .07 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<radialGradient id="gBroc" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#6fae47"/><stop offset="1" stop-color="#2f6a24"/></radialGradient>
<radialGradient id="gBlue" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#7c86c4"/><stop offset=".55" stop-color="#3b417c"/><stop offset="1" stop-color="#22264f"/></radialGradient>
<radialGradient id="gRasp" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#f06a86"/><stop offset="1" stop-color="#b01c41"/></radialGradient>
<radialGradient id="gTom" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#f26a4f"/><stop offset="1" stop-color="#c52f22"/></radialGradient>
<radialGradient id="gYolk" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#ffd25a"/><stop offset="1" stop-color="#ec9a16"/></radialGradient>
<radialGradient id="gBean" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#a8393c"/><stop offset="1" stop-color="#5e1519"/></radialGradient>
<radialGradient id="gChick" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#f0cf96"/><stop offset="1" stop-color="#cf9a52"/></radialGradient>
<radialGradient id="gPot" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#f7d27e"/><stop offset="1" stop-color="#d89637"/></radialGradient>
<radialGradient id="gChicken" cx="35%" cy="30%" r="85%"><stop offset="0" stop-color="#ecc184"/><stop offset="1" stop-color="#c88743"/></radialGradient>
<linearGradient id="gSalmon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6a57d"/><stop offset="1" stop-color="#e57a4d"/></linearGradient>
<linearGradient id="gBeef" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b4123"/><stop offset="1" stop-color="#4e2512"/></linearGradient>
<radialGradient id="gAvo" cx="50%" cy="20%" r="90%"><stop offset="0" stop-color="#eef0a6"/><stop offset=".7" stop-color="#bcd264"/><stop offset="1" stop-color="#8fb446"/></radialGradient>
<radialGradient id="gBowl" cx="42%" cy="38%" r="65%"><stop offset="0" stop-color="#fffdf8"/><stop offset=".86" stop-color="#f3eee3"/><stop offset="1" stop-color="#ddd4c2"/></radialGradient>
<radialGradient id="gIron" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#4a4743"/><stop offset="1" stop-color="#1f1e1c"/></radialGradient>
<radialGradient id="gLight" cx="30%" cy="22%" r="85%"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#4a3416" stop-opacity=".16"/></radialGradient>
<radialGradient id="gDollop" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ece8dd"/></radialGradient>
<linearGradient id="gToast" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0cd93"/><stop offset="1" stop-color="#d9a462"/></linearGradient>
<clipPath id="food"><circle cx="${C}" cy="${C}" r="${RF}"/></clipPath>`;

// ---------- Zutaten
const I = {
  // Reiskorn: kurze Kapsel, cremeweiß
  grain: (x, y) => at(x, y, rnd(0, 180), 1, `<rect x="-5.2" y="-2.3" width="10.4" height="4.6" rx="2.3" fill="${pick(['#fffdf6', '#fbf7ec', '#f6f0e1'])}" stroke="#ddd3bd" stroke-width=".7"/>`),
  orzo: (x, y, tint = '#f2dfa6') => at(x, y, rnd(0, 180), 1, `<path d="M-7 0Q0 -4.2 7 0Q0 4.2 -7 0Z" fill="${tint}" stroke="#cdb57a" stroke-width=".7"/>`),
  couscous: (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rnd(2, 2.8) * K)}" fill="${pick(['#f1d58c', '#e9c875', '#f5df9e'])}"/>`,
  oat: (x, y) => at(x, y, rnd(0, 180), 1, `<ellipse rx="${f(rnd(6, 8))}" ry="${f(rnd(4, 5))}" fill="${pick(['#f0e4cb', '#e8d9b8', '#f4ead6'])}" stroke="#d1bd96" stroke-width=".7"/>`),
  broccoli: (x, y, s = 1) => {
    let g = `<path d="M-5 8 L-6 22 Q0 26 6 22 L5 8Z" fill="#a7c777"/>`;
    const crowns = [[0, -4, 17], [-14, 2, 13], [14, 2, 13], [-8, -15, 12], [9, -15, 12], [0, 8, 11]];
    g += crowns.map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="#2f6a24"/>`).join('') + crowns.map(([a, b, r]) => `<circle cx="${a - 1.5}" cy="${b - 1.5}" r="${r - 2.2}" fill="url(#gBroc)"/>`).join('');
    for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), r = rnd(1, 22); g += `<circle cx="${f(Math.cos(a) * r)}" cy="${f(Math.sin(a) * r * .9 - 3)}" r="${f(rnd(1.4, 2.4))}" fill="${pick(['#25561a', '#4d8c33'])}" opacity=".55"/>`; }
    g += `<circle cx="-6" cy="-12" r="4" fill="#a6d672" opacity=".5"/><circle cx="7" cy="-3" r="3" fill="#a6d672" opacity=".35"/>`;
    return at(x, y, rnd(0, 360), s, `<g filter="url(#sh)">${g}</g>`);
  },
  tofu: (x, y, s = 1) => at(x, y, rnd(-30, 30), s, `<g filter="url(#sh)"><rect x="-14" y="-14" width="28" height="28" rx="5" fill="#d9a453"/><rect x="-11" y="-11" width="22" height="22" rx="4" fill="#f3d99e"/><path d="M-11 -6 L11 -6" stroke="#e8c47c" stroke-width="1.2" opacity=".6"/><circle cx="-5" cy="-5" r="3" fill="#fff4d6" opacity=".7"/></g>`),
  tofuCrumb: (x, y) => at(x, y, rnd(0, 360), rnd(.8, 1.2), `<path d="${blob(0, 0, 6, 5, .25, 7)}" fill="#f1dcae" stroke="#d8b878" stroke-width=".8"/>`),
  salmon: (x, y, rot = -20, s = 1, glaze = false) => {
    const outline = 'M-80 -14 C-78 -36 -40 -42 10 -40 C50 -38 82 -30 84 -6 C86 18 60 36 12 38 C-36 40 -72 32 -80 12 Z';
    let g = `<path d="${outline}" fill="#cf5d33"/><path d="${outline}" transform="scale(.94)" fill="url(#gSalmon)"/>`;
    for (let i = -58; i <= 62; i += 18) g += `<path d="M${i - 6} -33 Q${i + 8} -12 ${i - 2} 2 Q${i + 10} 18 ${i} 33" stroke="#fde3cf" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`;
    g += glaze ? `<path d="${outline}" transform="scale(.94)" fill="#6e2f10" opacity=".55"/><path d="M-52 -22 Q0 -32 56 -20" stroke="#fff" stroke-width="5" opacity=".3" fill="none" stroke-linecap="round"/>`
      : `<path d="${outline}" transform="scale(.94)" fill="none" stroke="#a9481f" stroke-width="8" opacity=".35"/><path d="M-50 -20 Q0 -30 50 -22" stroke="#fff" stroke-width="4" opacity=".22" fill="none" stroke-linecap="round"/>`;
    return at(x, y, rot, s, `<g filter="url(#sh)">${g}</g>`);
  },
  chicken: (x, y, s = 1) => at(x, y, rnd(0, 360), s, `<g filter="url(#sh)"><path d="${blob(0, 0, 21, 14, .12, 9)}" fill="url(#gChicken)"/><path d="M-12 -6 L6 -10 M-10 2 L10 -2 M-6 9 L12 5" stroke="#8a5125" stroke-width="2.6" stroke-linecap="round" opacity=".55"/><ellipse cx="-6" cy="-5" rx="6" ry="3" fill="#fff3d9" opacity=".35"/></g>`),
  chickenStrip: (x, y, rot) => { const c = pick([['#9a5424', '#e3b073'], ['#8a4a1e', '#d9a265'], ['#a65d2a', '#edc287']]); return at(x, y, rot ?? rnd(0, 360), rnd(.9, 1.2), `<g filter="url(#sh)"><path d="${blob(0, 0, 23, 12, .3, 10)}" fill="${c[0]}"/><path d="${blob(-1.5, -1.5, 18, 8, .28, 9)}" fill="${c[1]}"/>${Array.from({ length: 3 }, () => `<ellipse cx="${f(rnd(-13, 13))}" cy="${f(rnd(-3, 3))}" rx="${f(rnd(2.5, 5))}" ry="1.5" fill="#7a3f17" opacity=".5"/>`).join('')}</g>`); },
  beefStrip: (x, y) => at(x, y, rnd(0, 360), 1, `<g filter="url(#sh)"><rect x="-27" y="-7.5" width="54" height="15" rx="6.5" fill="url(#gBeef)"/><path d="M-19 -3.5 Q0 -6 19 -3" stroke="#fff" stroke-width="2.2" opacity=".3" fill="none" stroke-linecap="round"/></g>`),
  mince: (x, y) => at(x, y, rnd(0, 360), 1, `<g filter="url(#shs)">${Array.from({ length: 5 }, () => `<circle cx="${f(rnd(-6, 6))}" cy="${f(rnd(-6, 6))}" r="${f(rnd(3.5, 5.5))}" fill="${pick(['#7c4527', '#663518', '#8d5432'])}"/>`).join('')}</g>`),
  guanciale: (x, y) => at(x, y, rnd(0, 90), 1, `<g filter="url(#shs)"><rect x="-8" y="-8" width="16" height="16" rx="3" fill="#c97b52"/><rect x="-8" y="-1" width="16" height="7" fill="#f5dcc6"/><rect x="-8" y="-8" width="16" height="16" rx="3" fill="none" stroke="#9a4f2a" stroke-width="1.4"/></g>`),
  potato: (x, y, s = 1) => at(x, y, rnd(0, 90), s, `<g filter="url(#sh)"><rect x="-15" y="-14" width="30" height="28" rx="8" fill="url(#gPot)"/><rect x="-15" y="-14" width="30" height="28" rx="8" fill="none" stroke="#b97527" stroke-width="2" opacity=".6"/><ellipse cx="-5" cy="-6" rx="6" ry="3.5" fill="#fff0c4" opacity=".55"/><circle cx="6" cy="6" r="2.2" fill="#a86422" opacity=".5"/></g>`),
  wedge: (x, y, rot) => at(x, y, rot ?? rnd(0, 360), 1.1, `<g filter="url(#sh)"><path d="M-38 7 Q-28 -19 0 -22 Q28 -19 38 7 Q0 13 -38 7Z" fill="url(#gPot)"/><path d="M-38 7 Q-28 -19 0 -22 Q28 -19 38 7" stroke="#8f5420" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-20 -4 Q0 -12 20 -4" stroke="#fff0c4" stroke-width="3.4" fill="none" opacity=".5" stroke-linecap="round"/>${Array.from({ length: 6 }, () => `<circle cx="${f(rnd(-24, 24))}" cy="${f(rnd(-8, 6))}" r="${f(rnd(.9, 1.6))}" fill="#b5401f" opacity=".7"/>`).join('')}</g>`),
  cherryTomato: (x, y, s = 1) => at(x, y, rnd(0, 360), s, `<g filter="url(#sh)"><circle r="15" fill="#c52f22"/><circle r="12.5" fill="url(#gTom)"/>${[0, 120, 240].map(a => `<ellipse cx="${f(Math.cos(rad(a)) * 6)}" cy="${f(Math.sin(rad(a)) * 6)}" rx="4.6" ry="3.2" transform="rotate(${a} ${f(Math.cos(rad(a)) * 6)} ${f(Math.sin(rad(a)) * 6)})" fill="#f8b39a"/><circle cx="${f(Math.cos(rad(a)) * 6.5)}" cy="${f(Math.sin(rad(a)) * 6.5)}" r="1.1" fill="#f6e3a0"/>`).join('')}<circle r="2.6" fill="#f7c2ad"/></g>`),
  tomatoDice: (x, y) => at(x, y, rnd(0, 90), 1, `<g filter="url(#shs)"><rect x="-8" y="-8" width="16" height="16" rx="3.5" fill="url(#gTom)"/><path d="M-4 -2 Q0 3 4 -2" stroke="#f8b39a" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`),
  tomatoSlice: (x, y, s = 1) => at(x, y, rnd(0, 360), s, `<g filter="url(#sh)"><circle r="26" fill="#c52f22"/><circle r="22.5" fill="url(#gTom)"/>${[0, 90, 180, 270].map(a => { const cx = Math.cos(rad(a)) * 11, cy = Math.sin(rad(a)) * 11; return `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="7" ry="4.6" transform="rotate(${a} ${f(cx)} ${f(cy)})" fill="#f7ac92"/><circle cx="${f(cx)}" cy="${f(cy)}" r="1.4" fill="#f4e3a6"/>`; }).join('')}<circle r="4" fill="#f5b7a1"/></g>`),
  cucumber: (x, y, s = 1) => at(x, y, rnd(0, 360), s, `<g filter="url(#sh)"><circle r="17" fill="#3c7a2d"/><circle r="15" fill="#d6ebaa"/><circle r="10" fill="#e9f4cc"/>${[0, 120, 240].map(a => `<ellipse cx="${f(Math.cos(rad(a)) * 5)}" cy="${f(Math.sin(rad(a)) * 5)}" rx="2.6" ry="1.5" transform="rotate(${a} ${f(Math.cos(rad(a)) * 5)} ${f(Math.sin(rad(a)) * 5)})" fill="#fbfde9"/>`).join('')}</g>`),
  cucumberDice: (x, y) => at(x, y, rnd(0, 90), 1, `<g filter="url(#shs)"><rect x="-8" y="-8" width="16" height="16" rx="3" fill="#dcefb4"/><rect x="-8" y="4" width="16" height="4" rx="2" fill="#3f7c2e"/></g>`),
  carrotCoin: (x, y) => at(x, y, 0, rnd(.9, 1.1), `<g filter="url(#shs)"><circle r="11" fill="#e8741f"/><circle r="7.5" fill="#f59a3a"/><circle r="3" fill="#f8b35f"/></g>`),
  carrotStick: (x, y) => at(x, y, rnd(0, 360), 1, `<g filter="url(#shs)"><rect x="-17" y="-3" width="34" height="6" rx="3" fill="#f08a2a"/><rect x="-14" y="-1.5" width="24" height="1.6" rx=".8" fill="#f9b56a"/></g>`),
  zucchini: (x, y) => at(x, y, rnd(0, 360), rnd(.9, 1.1), `<g filter="url(#sh)"><path d="M-17 0 A17 17 0 0 1 17 0Z" fill="#3a6a28"/><path d="M-14.5 0 A14.5 14.5 0 0 1 14.5 0Z" fill="#e5eebf"/><path d="M-8 -1.5 A8 8 0 0 1 8 -1.5" stroke="#cfdc9a" stroke-width="2" fill="none"/>${[-5, 0, 5].map(a => `<circle cx="${a}" cy="-4" r="1" fill="#c7d58f"/>`).join('')}</g>`),
  pepperStrip: (x, y, c) => { const col = c || pick(['#d6362a', '#e9b52b', '#d6362a', '#e46a26']); return at(x, y, rnd(0, 360), 1, `<g filter="url(#shs)"><path d="M-18 4 Q0 -10 18 4" stroke="${col}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-12 -0.5 Q0 -7 12 -0.5" stroke="#fff" stroke-opacity=".3" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`); },
  pepperDice: (x, y) => at(x, y, rnd(0, 90), 1, `<g filter="url(#shs)"><rect x="-6.5" y="-6.5" width="13" height="13" rx="3" fill="${pick(['#d6362a', '#e9b52b', '#3d8a3a'])}"/><rect x="-4" y="-4" width="5" height="2.4" rx="1.2" fill="#fff" opacity=".3"/></g>`),
  onion: (x, y) => at(x, y, rnd(0, 360), 1, `<path d="M-14 0 A14 14 0 0 1 14 0" stroke="#9b3f7f" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-10 1 A10 10 0 0 1 10 1" stroke="#ecd3e4" stroke-width="2.4" fill="none" stroke-linecap="round"/>`),
  corn: (x, y) => at(x, y, rnd(0, 90), 1, `<g filter="url(#shs)"><rect x="-4.6" y="-4.2" width="9.2" height="8.4" rx="3" fill="#f0bd2c"/><rect x="-2.6" y="-2.6" width="3.4" height="2.2" rx="1" fill="#fbe48a"/></g>`),
  kidney: (x, y) => at(x, y, rnd(0, 360), 1, `<g filter="url(#shs)"><path d="M-10 -1 Q-10 -7 -2 -6 Q2 -3 6 -6 Q12 -6 11 1 Q10 7 0 6 Q-10 6 -10 -1Z" fill="url(#gBean)"/><path d="M-5 -3 Q0 -1 4 -3" stroke="#d96a6c" stroke-width="1.4" fill="none" opacity=".7"/></g>`),
  chickpea: (x, y) => at(x, y, rnd(0, 360), 1, `<g filter="url(#shs)"><circle r="7.5" fill="url(#gChick)"/><path d="M-2 -7 Q1 -3 5 -5" stroke="#b9844a" stroke-width="1.2" fill="none"/></g>`),
  whiteBean: (x, y) => at(x, y, rnd(0, 360), 1, `<g filter="url(#shs)"><ellipse rx="8" ry="5.4" fill="#f4eedf" stroke="#d6cbb1" stroke-width=".9"/><ellipse cx="-2" cy="-1.5" rx="3" ry="1.4" fill="#fff" opacity=".7"/></g>`),
  avocado: (x, y, rot) => at(x, y, rot ?? rnd(0, 360), 1, `<g filter="url(#sh)"><path d="M-38 0 Q0 -24 38 0 Q0 18 -38 0Z" fill="url(#gAvo)"/><path d="M-38 0 Q0 18 38 0" stroke="#3d5a1e" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-20 -4 Q0 -12 20 -4" stroke="#f8f8cc" stroke-width="2.6" fill="none" opacity=".7" stroke-linecap="round"/></g>`),
  avocadoHalf: (x, y, rot = 0, s = 1) => at(x, y, rot, s, `<g filter="url(#sh)"><path d="M0 -52 C22 -52 30 -28 34 -6 C40 26 26 50 0 50 C-26 50 -40 26 -34 -6 C-30 -28 -22 -52 0 -52Z" fill="#2f4718"/><path d="M0 -46 C18 -46 25 -26 29 -6 C34 22 22 44 0 44 C-22 44 -34 22 -29 -6 C-25 -26 -18 -46 0 -46Z" fill="url(#gAvo)"/><circle cx="0" cy="14" r="17" fill="#c9a35a"/><circle cx="0" cy="14" r="14" fill="#e7cf8e"/><ellipse cx="-4" cy="9" rx="5" ry="3" fill="#fff6d4" opacity=".6"/></g>`),
  dollop: (x, y, r = 26, flecks = '') => at(x, y, rnd(0, 360), 1, `<g filter="url(#sh)"><path d="${blob(0, 0, r, r * .92, .1, 10)}" fill="url(#gDollop)"/><path d="${blob(r * .08, r * .05, r * .55, r * .5, .12, 8)}" fill="#ffffff" opacity=".8"/><path d="M${-r * .55} ${r * .2} Q${-r * .2} ${-r * .45} ${r * .45} ${-r * .3}" stroke="#e6e0d1" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".8"/>${flecks}</g>`),
  feta: (x, y, s = 1) => at(x, y, rnd(0, 90), s, `<g filter="url(#shs)"><path d="${blob(0, 0, 9, 8, .18, 7)}" fill="#fbfaf3" stroke="#e1dac6" stroke-width="1"/></g>`),
  cottage: (x, y) => at(x, y, 0, rnd(.8, 1.15), `<g filter="url(#shs)"><circle r="5" fill="#fdfcf6" stroke="#e5dfcd" stroke-width=".8"/></g>`),
  shaving: (x, y) => at(x, y, rnd(0, 360), 1, `<path d="M-6 -2 L5 -3 L6 2 L-5 3Z" fill="#f6efd2" stroke="#e1d3a6" stroke-width=".6"/>`),
  spinach: (x, y, s = 1) => at(x, y, rnd(0, 360), s * rnd(.85, 1.15), `<g filter="url(#shs)"><path d="M-22 0 C-12 -14 10 -14 22 0 C10 14 -12 14 -22 0Z" fill="${pick(['#2f6b28', '#3a7a2e', '#285c22'])}"/><path d="M-22 0 L18 0 M-6 0 L2 -7 M-6 0 L2 7 M6 0 L12 -5 M6 0 L12 5" stroke="#6ea455" stroke-width="1.2" fill="none" opacity=".75"/></g>`),
  basil: (x, y, s = 1) => at(x, y, rnd(0, 360), s, `<g filter="url(#shs)"><path d="M-14 0 C-8 -11 8 -11 14 0 C8 11 -8 11 -14 0Z" fill="#4a9a39"/><path d="M-14 0 L11 0" stroke="#86c56c" stroke-width="1.2"/></g>`),
  // Kräuter: kleine dreiteilige Blättchen (keine Striche)
  herb: (x, y, c) => at(x, y, rnd(0, 360), rnd(.8, 1.15), `<g fill="${c || pick(['#4e8b34', '#3f7a2c', '#5d9b3f'])}"><circle cx="0" cy="-2.6" r="2.4"/><circle cx="-2.4" cy="1.2" r="2.2"/><circle cx="2.4" cy="1.2" r="2.2"/></g>`),
  scallion: (x, y) => at(x, y, 0, 1, `<circle r="2.8" fill="#d9efb8" stroke="#4f9433" stroke-width="1.6"/>`),
  sesame: (x, y, c) => at(x, y, rnd(0, 360), 1, `<ellipse rx="2.6" ry="1.5" fill="${c || '#f3e6c4'}" stroke="#c8b07c" stroke-width=".4"/>`),
  pepperGrain: (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rnd(1.2, 2))}" fill="#2c2620" opacity=".8"/>`,
  chiliFlake: (x, y) => at(x, y, rnd(0, 360), 1, `<path d="M-2 -1 L2 -2 L1.5 1.8 L-1.5 1.5Z" fill="#c8321e"/>`),
  mushroom: (x, y, s = 1) => at(x, y, rnd(0, 360), s, `<g filter="url(#sh)"><path d="M-17 2 C-17 -14 17 -14 17 2 L7 2 L6 14 Q0 17 -6 14 L-7 2Z" fill="#a9784c"/><path d="M-14 1 C-14 -10 14 -10 14 1 L5 1 L4.5 12 Q0 14 -4.5 12 L-5 1Z" fill="#ecd7b6"/><path d="M-9 -2 C-6 -7 6 -7 9 -2" stroke="#d6b88f" stroke-width="1.4" fill="none"/></g>`),
  gnocchi: (x, y) => at(x, y, rnd(0, 180), 1, `<g filter="url(#sh)"><ellipse rx="15" ry="11" fill="#e6b45a"/><ellipse rx="13" ry="9" fill="#f3cd7c"/><path d="M-6 -7 Q-8 0 -6 7 M0 -8 Q-2 0 0 8 M6 -7 Q4 0 6 7" stroke="#d29d47" stroke-width="1.5" fill="none"/><ellipse cx="4" cy="-3" rx="4" ry="2.4" fill="#b8742c" opacity=".45"/></g>`),
  penne: (x, y) => at(x, y, rnd(0, 180), 1, `<g filter="url(#sh)"><path d="M-17 -8 L15 -8 L21 8 L-11 8Z" fill="#e8b752"/><path d="M-15 -6 L14 -6 L18.5 5 L-10.5 5Z" fill="#f4cd72"/>${[-9, -3, 3, 9].map(i => `<path d="M${i} -7.5 L${i + 6} 7.5" stroke="#d9a646" stroke-width="1.6"/>`).join('')}<ellipse cx="18" cy="0" rx="3.6" ry="8" transform="rotate(-20 18 0)" fill="#b8822f"/><ellipse cx="18" cy="0" rx="2" ry="5.5" transform="rotate(-20 18 0)" fill="#7a4f19"/><path d="M-12 -5 L10 -5" stroke="#fff3c9" stroke-width="2" opacity=".6" stroke-linecap="round"/></g>`),
  walnut: (x, y) => at(x, y, rnd(0, 360), 1, `<g filter="url(#shs)"><path d="${blob(0, 0, 8, 6, .2, 8)}" fill="#a8743f"/><path d="M-5 0 Q0 -3 5 0 M0 -5 L0 5" stroke="#7a4e24" stroke-width="1.3" fill="none"/></g>`),
  banana: (x, y) => at(x, y, rnd(0, 360), 1.2, `<g filter="url(#sh)"><circle r="15" fill="#f1dc8c"/><circle r="13" fill="#faefc3"/><circle r="6.5" fill="none" stroke="#efe0a6" stroke-width="2"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="${f(Math.cos(rad(a)) * 3)}" cy="${f(Math.sin(rad(a)) * 3)}" r=".9" fill="#b99f59"/>`).join('')}</g>`),
  blueberry: (x, y) => at(x, y, rnd(0, 360), rnd(.9, 1.1), `<g filter="url(#shs)"><circle r="9" fill="url(#gBlue)"/><path d="M-2.4 -6.2 L0 -4.2 L2.4 -6.2 L1.6 -3.4 L3.8 -2.2 L0 -2.6 L-3.8 -2.2 L-1.6 -3.4Z" fill="#1d2045" opacity=".8"/><ellipse cx="-3.5" cy="2.5" rx="2.2" ry="1.4" fill="#aab3e6" opacity=".55"/></g>`),
  raspberry: (x, y) => at(x, y, rnd(0, 360), 1, `<g filter="url(#shs)">${[[0, 0], [-6, -3], [6, -3], [-6, 4], [6, 4], [0, -7], [0, 7], [-3, 0], [3, 0]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="4.3" fill="url(#gRasp)" stroke="#8f1232" stroke-width=".5"/>`).join('')}<circle r="2.2" fill="#7d0f2b"/></g>`),
  strawberry: (x, y) => at(x, y, rnd(0, 360), 1, `<g filter="url(#sh)"><path d="M0 16 C-14 8 -15 -6 -9 -12 C-5 -15 -1 -13 0 -11 C1 -13 5 -15 9 -12 C15 -6 14 8 0 16Z" fill="#d62a3c"/><path d="M0 11 C-8 5 -9 -4 -5 -8 C-2 -9 0 -8 0 -6 C0 -8 2 -9 5 -8 C9 -4 8 5 0 11Z" fill="#f48a8f"/><path d="M0 9 C-3 4 -3 -2 0 -5 C3 -2 3 4 0 9Z" fill="#fde0dc"/>${[[-9, -2], [9, -2], [-7, 7], [7, 7], [0, 13]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx=".9" ry="1.4" fill="#f7e27a"/>`).join('')}<path d="M-7 -13 L0 -9 L7 -13 L3 -16 L0 -12 L-3 -16Z" fill="#3e8a35"/></g>`),
  chia: (x, y) => at(x, y, rnd(0, 180), 1, `<ellipse rx="1.6" ry="1.1" fill="${pick(['#3a3530', '#5a524a', '#8a8075'])}"/>`),
  egg: (x, y, s = 1) => at(x, y, rnd(0, 360), s, `<g filter="url(#sh)"><path d="${blob(0, 0, 30, 26, .12, 10)}" fill="#fffef9"/><circle cx="2" cy="1" r="12" fill="url(#gYolk)"/><ellipse cx="-2" cy="-3" rx="4" ry="2.6" fill="#fff6c8" opacity=".75"/></g>`),
  scramble: (x, y) => at(x, y, rnd(0, 360), rnd(.85, 1.2), `<g filter="url(#shs)"><path d="${blob(0, 0, 15, 12, .28, 8)}" fill="${pick(['#f7d65e', '#f4cd4c', '#f9df7a'])}"/><path d="M-6 -3 Q0 -7 6 -2" stroke="#fff4bc" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`),
  toast: (x, y, rot, s = 1) => at(x, y, rot, s, `<g filter="url(#sh)"><path d="M-48 52 L-48 -18 C-60 -24 -58 -56 -30 -56 C-20 -66 20 -66 30 -56 C58 -56 60 -24 48 -18 L48 52 Q48 58 42 58 L-42 58 Q-48 58 -48 52Z" fill="#9c5a24"/><path d="M-41 48 L-41 -14 C-50 -20 -48 -48 -26 -48 C-16 -57 16 -57 26 -48 C48 -48 50 -20 41 -14 L41 48Z" fill="url(#gToast)"/>${Array.from({ length: 26 }, () => `<ellipse cx="${f(rnd(-34, 34))}" cy="${f(rnd(-40, 42))}" rx="${f(rnd(1, 2.6))}" ry="${f(rnd(.8, 1.8))}" fill="#c48b4c" opacity=".5"/>`).join('')}</g>`),
  pita: (x, y, rot, s = .68) => at(x, y, rot, s, `<g filter="url(#sh)"><path d="M0 -46 L30 34 Q0 44 -30 34Z" fill="#e8bf7d" stroke="#c99550" stroke-width="2" stroke-linejoin="round"/>${Array.from({ length: 7 }, () => `<ellipse cx="${f(rnd(-14, 14))}" cy="${f(rnd(-10, 28))}" rx="${f(rnd(3, 6))}" ry="${f(rnd(2, 4))}" fill="#b9793a" opacity=".45"/>`).join('')}</g>`),
  lettuce: (x, y) => at(x, y, rnd(0, 360), rnd(.9, 1.2), `<g filter="url(#shs)"><path d="${blob(0, 0, 18, 9, .3, 11)}" fill="${pick(['#9ccd62', '#b6dc7f', '#86bf4f'])}"/><path d="M-12 0 Q0 -3 12 0" stroke="#e0f2c0" stroke-width="2" fill="none"/></g>`),
  greenBean: (x, y, rot) => at(x, y, rot ?? rnd(0, 360), 1, `<g filter="url(#shs)"><rect x="-30" y="-4.5" width="60" height="9" rx="4.5" fill="${pick(['#4f8d2f', '#5a9b37', '#46802a'])}"/><rect x="-24" y="-2.5" width="44" height="2" rx="1" fill="#a6d273" opacity=".55"/><circle cx="-30" cy="0" r="2" fill="#3d6d22"/></g>`),
  lemon: (x, y, rot = 0, s = 1, lime = false) => {
    const [a, b2, c] = lime ? ['#5b9a2e', '#b7da6a', '#d9eea0'] : ['#efc531', '#fbe27e', '#fff1ad'];
    let g = `<path d="M-32 0 A32 32 0 0 1 32 0Z" fill="${a}"/><path d="M-28 0 A28 28 0 0 1 28 0Z" fill="${b2}"/>`;
    for (let i = 0; i < 5; i++) { const t0 = rad(180 + i * 36 + 4), t1 = rad(180 + (i + 1) * 36 - 4); g += `<path d="M0 -2 L${f(Math.cos(t0) * 25)} ${f(Math.sin(t0) * 25)} A25 25 0 0 1 ${f(Math.cos(t1) * 25)} ${f(Math.sin(t1) * 25)}Z" fill="${c}"/>`; }
    return at(x, y, rot, s, `<g filter="url(#sh)">${g}</g>`);
  },
  wrapHalf: (x, y, rot, s = .62) => at(x, y, rot, s, `<g filter="url(#sh)"><rect x="-70" y="-30" width="128" height="60" rx="26" fill="#ecd29a"/>${[-44, -16, 12, 38].map(i => `<path d="M${i} -26 L${i + 10} 26" stroke="#c99a52" stroke-width="3" opacity=".45"/>`).join('')}<ellipse cx="58" cy="0" rx="16" ry="30" fill="#e4c482"/><ellipse cx="58" cy="0" rx="12.5" ry="25" fill="#f4e6c4"/><circle cx="56" cy="-10" r="6" fill="#8fc25a"/><circle cx="61" cy="4" r="5.5" fill="#d9a05a"/><circle cx="54" cy="12" r="4.5" fill="#d6362a"/><circle cx="62" cy="-2" r="3" fill="#7a1f24"/></g>`)
};

// ---------- Saucen-Grundflächen mit Textur
function sauce(path, color, dots = [], n = 0) {
  let s = `<path d="${path}" fill="${color}"/>`;
  if (n) s += `<g clip-path="url(#food)">` + Array.from({ length: n }, () => { const [x, y] = [rnd(C - RF, C + RF), rnd(C - RF, C + RF)]; return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rnd(1.5, 4))}" fill="${pick(dots)}" opacity=".55"/>`; }).join('') + `</g>`;
  return s;
}
// Nudelnest: Stränge als zweifarbige Kurven
function noodles(cx, cy, r, n, col = '#f1cf7a', edge = '#d5aa4c', w = 6, wavy = false) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a0 = rnd(0, 360), len = rnd(120, 260), rr = rnd(r * .2, r * .95), pts = [];
    for (let k = 0; k <= 8; k++) {
      const a = rad(a0 + len * k / 8), q = rr + rnd(-r * .12, r * .12);
      pts.push([cx + Math.cos(a) * q + (wavy ? Math.sin(k * 2.2) * 6 : 0), cy + Math.sin(a) * q * .95 + (wavy ? Math.cos(k * 2.2) * 6 : 0)]);
    }
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let k = 1; k < pts.length - 1; k++) d += `Q${f(pts[k][0])} ${f(pts[k][1])} ${f((pts[k][0] + pts[k + 1][0]) / 2)} ${f((pts[k][1] + pts[k + 1][1]) / 2)}`;
    s += `<path d="${d}" stroke="${edge}" stroke-width="${w + 1.8}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  }
  return s;
}
const swirl = (cx, cy, r, color, w = 7) => `<path d="M${cx - r} ${cy} C${cx - r} ${cy - r * 1.1} ${cx + r * .9} ${cy - r * 1.1} ${cx + r * .8} ${cy} C${cx + r * .7} ${cy + r * .7} ${cx - r * .4} ${cy + r * .6} ${cx - r * .3} ${cy} C${cx - r * .2} ${cy - r * .4} ${cx + r * .35} ${cy - r * .3} ${cx + r * .3} ${cy + r * .05}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;

// ---------- Rahmen
const BG = ['#efe6d6', '#ebe2d0', '#f0e8da'];
function frame(food, { vessel = 'bowl', props = '', foodBase = '#efe7d6', tint = 0 } = {}) {
  let v = '';
  if (vessel === 'bowl') v = `<circle cx="${C + 14}" cy="${C + 20}" r="${RB}" fill="#4a3416" opacity=".28" filter="url(#blur12)"/><circle cx="${C}" cy="${C}" r="${RB}" fill="url(#gBowl)" stroke="#d6ccb8" stroke-width="2"/><circle cx="${C}" cy="${C}" r="${RF + 4}" fill="#e6dece"/>`;
  if (vessel === 'plate') v = `<circle cx="${C + 12}" cy="${C + 16}" r="${RB + 14}" fill="#4a3416" opacity=".22" filter="url(#blur12)"/><circle cx="${C}" cy="${C}" r="${RB + 14}" fill="url(#gBowl)" stroke="#d8cfbc" stroke-width="2"/><circle cx="${C}" cy="${C}" r="${RF + 6}" fill="none" stroke="#e7e0d0" stroke-width="3"/>`;
  if (vessel === 'pan') v = `<rect x="${C + 230}" y="${C - 22}" width="150" height="44" rx="20" fill="#2a2826" transform="rotate(-28 ${C} ${C})"/><circle cx="${C + 14}" cy="${C + 20}" r="${RB}" fill="#2a1c0c" opacity=".35" filter="url(#blur12)"/><circle cx="${C}" cy="${C}" r="${RB}" fill="url(#gIron)"/><circle cx="${C}" cy="${C}" r="${RF + 6}" fill="#191817"/>`;
  const base = vessel === 'plate' ? '#f8f4eb' : foodBase;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}"><defs>${DEFS}</defs>
  <rect width="${S}" height="${S}" fill="${BG[tint % 3]}"/><rect width="${S}" height="${S}" filter="url(#paper)" fill="#fff"/>
  <path d="M${S} ${S - 210} Q${S - 110} ${S - 130} ${S - 175} ${S} L${S} ${S}Z" fill="#9aa889"/><path d="M${S} ${S - 186} Q${S - 98} ${S - 116} ${S - 152} ${S}" stroke="#87967a" stroke-width="2.5" fill="none"/><path d="M${S} ${S - 162} Q${S - 84} ${S - 104} ${S - 128} ${S}" stroke="#adbb9c" stroke-width="2" fill="none"/>
  ${v}
  <g clip-path="url(#food)"><circle cx="${C}" cy="${C}" r="${RF}" fill="${base}"/>${food}<circle cx="${C}" cy="${C}" r="${RF}" fill="url(#gLight)"/>${vessel === 'bowl' ? `<circle cx="${C}" cy="${C}" r="${RF}" fill="none" stroke="#4a3416" stroke-opacity=".2" stroke-width="22" filter="url(#blur4)"/>` : ''}</g>
  ${props}</svg>`;
}
// Kleine Dip-Schale außerhalb
const sideBowl = (x, y, inner) => `<circle cx="${x + 6}" cy="${y + 9}" r="66" fill="#4a3416" opacity=".25" filter="url(#blur12)"/><circle cx="${x}" cy="${y}" r="64" fill="url(#gBowl)" stroke="#d6ccb8" stroke-width="2"/><circle cx="${x}" cy="${y}" r="51" fill="#f8f6ef"/>${inner}`;

module.exports = { K, S, C, RB, RF, seed, rnd, pick, rad, f, at, blob, wedge, Z, scatter, I, sauce, noodles, swirl, frame, sideBowl };
