// Zeichnet alle Rezept-Illustrationen neu (einheitlicher Stil, siehe tools/art.js).
// Aufruf: node tools/illustrations.js [rezept-id ...]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const A = require('./art.js');
const { C, RF, Z, I, scatter, sauce, noodles, swirl, wedge, blob, frame, sideBowl, rnd, rad, f } = A;

const rice = (a0, a1, base = '#f6f1e4') => sauce(wedge(a0, a1), base) + scatter(Z.wedge(a0, a1, 0, RF + 12), 6.2, 3000, I.grain);
const riceMound = (cx, cy, rx, ry) => `<path d="${blob(cx, cy, rx, ry, .06, 16)}" fill="#f6f1e4" filter="url(#sh)"/>` + scatter(Z.ellipse(cx, cy, rx - 3, ry - 3), 6.2, 2500, I.grain);
const herbs = (zone, n, c) => scatter(zone, 22, n, (x, y) => I.herb(x, y, c));
const all = Z.bowl(), ring = (r0, r1) => (x, y) => { const d = Math.hypot(x - C, y - C); return d > r0 && d < r1; };

const D = {
  'kokos-tofu': () => {
    const z = Z.wedge(-115, 115), av = [];
    return frame(sauce(wedge(-120, 120), '#e8a43a', ['#d68b25', '#f3c45f'], 260) + rice(120, 240)
      + scatter(z, 46, 6, (x, y) => I.broccoli(x, y, .82), { out: av, radius: 34 })
      + scatter(z, 36, 9, (x, y) => I.tofu(x, y, .78), { avoid: av, out: av, radius: 26 })
      + scatter(z, 24, 10, I.carrotCoin, { avoid: av })
      + herbs(z, 22) + scatter(z, 30, 16, I.chiliFlake));
  },
  'tomaten-tofu-pasta': () => {
    const av = [];
    return frame(sauce(`M0 0H720V720H0Z`, '#c4442b', ['#a8321d', '#dc6447'], 300)
      + scatter(all, 25, 95, I.penne)
      + scatter(Z.bowl(20), 40, 12, I.zucchini, { out: av, radius: 22 })
      + scatter(Z.bowl(15), 13, 55, I.tofuCrumb, { avoid: av })
      + scatter(Z.bowl(40), 70, 5, (x, y) => I.basil(x, y, .85)), { tint: 1 });
  },
  'lachs-bowl': () => {
    return frame(rice(85, 215)
      + sauce(wedge(215, 285), '#f2a55a') + scatter(Z.wedge(215, 285, 0, RF + 10), 10, 120, I.carrotStick)
      + sauce(wedge(285, 335), '#d7eab0') + scatter(Z.wedge(285, 335, 0, RF + 6), 28, 20, (x, y) => I.cucumber(x, y, .95))
      + sauce(wedge(-25, 85), '#e6e2cf') + scatter(Z.wedge(-25, 85, 0, RF + 14), 30, 18, (x, y) => I.broccoli(x, y, .82))
      + I.salmon(C + 5, C + 5, -28, 1.08) + I.lemon(C - 20, C + 205, 175, .6)
      + herbs(Z.wedge(105, 215), 10) + scatter(Z.ellipse(C + 5, C + 5, 120, 50), 6, 30, I.pepperGrain));
  },
  'carbonara': () => frame(sauce(`M0 0H720V720H0Z`, '#ecd08a')
    + noodles(C, C, RF, 34, '#f6dd98', '#c99f50', 14)
    + scatter(Z.bowl(25), 34, 20, I.guanciale)
    + scatter(Z.bowl(10), 16, 45, I.shaving)
    + scatter(all, 8, 260, I.pepperGrain), { tint: 2 }),
  'burrito-bowl': () => {
    const av = [[C, C, 68]];
    return frame(rice(150, 222)
      + sauce(wedge(222, 294), '#6e2a22') + scatter(Z.wedge(222, 294, 45, RF + 8), 17, 90, I.kidney)
      + sauce(wedge(294, 366), '#e6b52f') + scatter(Z.wedge(294, 366, 45, RF + 8), 10.5, 400, I.corn)
      + sauce(wedge(6, 78), '#c9402a') + scatter(Z.wedge(6, 78, 45, RF + 8), 17, 90, I.tomatoDice)
      + sauce(wedge(78, 150), '#e2e4b4') + I.avocadoHalf(C - 45, C + 175, 25, 1.25) + I.avocado(C - 125, C + 120, 40) + I.avocado(C - 70, C + 90, 70) + I.avocado(C + 10, C + 205, 10) + I.dollop(C, C, 28) + I.lemon(C + 205, C - 80, 110, .5, true)
      + herbs(Z.wedge(222, 450, 50, RF), 26), { tint: 1 });
  },
  'chicken-potato': () => {
    const av = [[C - 15, C + 10, 66]];
    return frame(sauce(wedge(115, 255), '#e7c27c') + scatter(Z.wedge(115, 255, 50, RF + 8), 33, 22, (x, y) => I.potato(x, y, .82), { avoid: av })
      + sauce(wedge(255, 385), '#e9cf9c') + scatter(Z.wedge(255, 385, 40, RF + 8), 30, 18, (x, y) => I.chicken(x, y, .82), { avoid: av })
      + sauce(wedge(25, 115), '#dfe6b4') + scatter(Z.wedge(25, 115, 40, RF + 8), 25, 18, I.zucchini, { avoid: av, out: av, radius: 18 }) + scatter(Z.wedge(25, 115, 40, RF), 26, 10, (x, y) => I.cherryTomato(x, y, .78), { avoid: av })
      + I.dollop(C - 15, C + 10, 32, scatter(Z.ellipse(C, C, 22, 20), 6, 18, (x, y) => `<circle cx="${f(x - C)}" cy="${f(y - C)}" r="1.8" fill="#5d9b3f"/>`))
      + herbs(Z.wedge(115, 385, 55, RF), 18));
  },
  'ofengnocchi': () => {
    const av = [];
    return frame(sauce(`M0 0H720V720H0Z`, '#d9b26a', ['#c99547', '#e8c886'], 120)
      + scatter(Z.bowl(10), 48, 8, (x, y) => I.spinach(x, y, .8))
      + scatter(Z.bowl(15), 34, 11, (x, y) => I.cherryTomato(x, y, .8), { out: av, radius: 26 })
      + scatter(Z.bowl(10), 31, 46, I.gnocchi, { avoid: av, out: av, radius: 18 })
      + scatter(Z.bowl(15), 30, 12, I.zucchini, { avoid: av })
      + scatter(Z.bowl(20), 22, 26, (x, y) => I.feta(x, y)) + herbs(all, 20), { tint: 2 });
  },
  'chili': () => {
    const z = Z.and(all, Z.not(Z.ellipse(C - 120, C + 15, 105, 140)));
    return frame(sauce(`M0 0H720V720H0Z`, '#8d2e1b', ['#6d2012', '#a9442a'], 380)
      + scatter(z, 16, 110, I.kidney) + scatter(z, 13, 60, I.corn) + scatter(z, 22, 26, I.pepperDice)
      + riceMound(C - 120, C + 15, 105, 140) + herbs(z, 28, '#4d8d31'), { tint: 1 });
  },
  'linsen-bolognese': () => {
    const p = blob(C + 15, C - 5, 135, 120, .1, 14);
    return frame(sauce(`M0 0H720V720H0Z`, '#ecd08a') + noodles(C, C, RF, 32, '#f6dd98', '#c99f50', 14)
      + `<path d="${p}" fill="#a23c24" filter="url(#sh)"/>` + scatter(Z.ellipse(C + 15, C - 5, 125, 110), 6, 420, (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rnd(2.2, 3.4))}" fill="${A.pick(['#c86b3d', '#7d2914', '#b2502c', '#d68a4f'])}"/>`)
      + scatter(Z.ellipse(C + 15, C - 5, 115, 100), 20, 22, (x, y) => `<rect x="${f(x - 4)}" y="${f(y - 4)}" width="8" height="8" rx="2" fill="#ef8a2e"/>`)
      + I.basil(C + 30, C - 30, .95) + I.basil(C + 60, C - 5, .85) + I.basil(C + 10, C + 10, .8)
      + scatter(Z.ellipse(C + 15, C - 5, 120, 100), 12, 30, I.shaving), { tint: 2 });
  },
  'erdnuss-nudeln': () => {
    const av = [];
    return frame(sauce(`M0 0H720V720H0Z`, '#cf9a58') + noodles(C, C, RF, 34, '#ecc884', '#a8763a', 12, true)
      + scatter(Z.bowl(30), 48, 6, (x, y) => I.broccoli(x, y, .82), { out: av, radius: 34 })
      + scatter(Z.bowl(30), 38, 8, (x, y) => I.tofu(x, y, .95), { avoid: av, out: av, radius: 24 })
      + scatter(Z.bowl(20), 24, 16, I.carrotStick, { avoid: av })
      + I.lemon(C + 165, C + 155, 135, .5, true)
      + scatter(all, 13, 110, (x, y) => I.sesame(x, y)) + herbs(all, 18), { tint: 1 });
  },
  'couscous-bowl': () => frame(sauce(`M0 0H720V720H0Z`, '#ecd08b') + scatter(all, 4.4, 5000, I.couscous)
    + scatter(Z.wedge(150, 250, 40, RF), 17, 60, I.chickpea)
    + scatter(Z.wedge(250, 330, 40, RF), 19, 60, I.cucumberDice)
    + scatter(Z.wedge(330, 430, 40, RF), 19, 60, I.tomatoDice)
    + scatter(Z.ellipse(C, C, 70, 70), 20, 18, (x, y) => I.feta(x, y, 1.1))
    + I.lemon(C - 30, C + 200, 160, .55) + herbs(all, 34), { tint: 0 }),
  'doener-bowl': () => {
    const av = [];
    return frame(sauce(wedge(150, 275), '#a9d26f') + scatter(Z.wedge(150, 275, 20, RF + 10), 20, 90, I.lettuce)
      + scatter(Z.wedge(275, 335, 30, RF + 10), 1, 0, () => '') + [0, 1, 2].map(i => I.pita(C + Math.cos(rad(285 + i * 20)) * 170, C + Math.sin(rad(285 + i * 20)) * 170, 285 + i * 20 + 90)).join('')
      + sauce(wedge(-25, 150), '#ece4d0') + scatter(Z.wedge(-25, 150, 0, 170), 17, 60, (x, y) => I.chickenStrip(x, y), { out: av, radius: 16 })
      + scatter(Z.wedge(-25, 150, 165, RF), 21, 26, I.tomatoDice) + scatter(Z.wedge(-25, 150, 170, RF), 21, 18, I.cucumberDice) + scatter(Z.wedge(-25, 150, 150, RF), 40, 6, I.onion)
      + `<path d="M${C - 20} ${C - 70} q20 -10 30 10 t30 10 t30 -10 t30 10 M${C - 10} ${C + 20} q20 -10 30 10 t30 10 t30 -10 t30 10 M${C} ${C + 100} q20 -10 30 10 t30 10 t30 -10" stroke="#fbfaf3" stroke-width="8" fill="none" stroke-linecap="round" filter="url(#shs)"/>`
      + herbs(Z.wedge(-25, 150, 20, RF), 22), { tint: 2 });
  },
  'teriyaki-lachs': () => {
    return frame(rice(115, 250) + sauce(wedge(250, 475), '#7a3a19')
      + scatter(Z.wedge(250, 475, 0, RF + 14), 30, 24, (x, y) => I.broccoli(x, y, .82))
      + I.salmon(C + 30, C - 5, -38, 1.08, true)
      + scatter(Z.ellipse(C + 30, C - 5, 120, 55), 6, 50, (x, y) => I.sesame(x, y)) + scatter(Z.ellipse(C + 30, C - 5, 125, 60), 11, 16, I.scallion), { tint: 1 });
  },
  'shakshuka': () => {
    const eggs = [[C - 75, C - 70], [C + 85, C - 55], [C - 60, C + 85], [C + 70, C + 95]];
    const av = eggs.map(e => [...e, 60]);
    return frame(sauce(`M0 0H720V720H0Z`, '#bd3a24', ['#9c2816', '#d95a3a', '#e47a50'], 500)
      + scatter(all, 24, 26, (x, y) => I.pepperStrip(x, y), { avoid: av })
      + eggs.map(([x, y]) => I.egg(x, y, .8)).join('')
      + herbs(all, 40) + scatter(all, 22, 30, I.chiliFlake), { vessel: 'pan', tint: 0 });
  },
  'pesto-orzo': () => {
    const av = [];
    return frame(sauce(`M0 0H720V720H0Z`, '#c6c37a') + scatter(all, 7.2, 2600, (x, y) => I.orzo(x, y, A.pick(['#e6e0a2', '#eee6b4', '#d8d58c'])))
      + scatter(all, 9, 160, (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rnd(1.5, 3))}" fill="#3f7a28" opacity=".8"/>`)
      + scatter(Z.bowl(20), 44, 10, (x, y) => I.chicken(x, y, .8), { out: av, radius: 30 })
      + scatter(Z.bowl(15), 34, 9, (x, y) => I.cherryTomato(x, y, .78), { avoid: av, out: av, radius: 20 })
      + scatter(Z.bowl(15), 50, 7, (x, y) => I.spinach(x, y), { avoid: av })
      + scatter(Z.bowl(40), 80, 4, (x, y) => I.basil(x, y, .85)), { tint: 2 });
  },
  'hack-kartoffel': () => {
    const av = [];
    return frame(sauce(`M0 0H720V720H0Z`, '#6b3b20', ['#5a2f18', '#8a5432'], 200)
      + scatter(Z.bowl(10), 34, 24, (x, y) => I.potato(x, y, .82), { out: av, radius: 22 })
      + scatter(Z.bowl(5), 17, 70, I.mince, { avoid: av })
      + scatter(Z.bowl(10), 20, 34, I.pepperDice, { avoid: av })
      + scatter(Z.bowl(15), 36, 8, I.zucchini, { avoid: av }) + herbs(all, 30), { vessel: 'pan', tint: 1 });
  },
  'kartoffel-quark': () => {
    const wedgesAt = scatter(Z.and(Z.bowl(30), (x, y) => x < C + 30 || y > C + 90), 30, 26, (x, y) => I.wedge(x, y, rnd(0, 360)));
    return frame(wedgesAt + I.dollop(C + 105, C - 40, 62, scatter(Z.ellipse(C, C, 48, 44), 6, 50, (x, y) => `<circle cx="${f(x - C)}" cy="${f(y - C)}" r="2" fill="#4f8b34"/>`))
      + scatter(Z.wedge(20, 100, 150, RF - 10), 26, 7, (x, y) => I.cucumber(x, y, .95))
      + scatter(Z.bowl(30), 20, 30, (x, y) => I.herb(x, y)) + scatter(all, 18, 40, I.pepperGrain), { vessel: 'plate', tint: 0 });
  },
  'chicken-wrap': () => frame(scatter(Z.bowl(25), 17, 120, I.lettuce)
    + I.wrapHalf(C - 30, C - 62, 18, 1) + I.wrapHalf(C + 30, C + 62, 198, 1)
    + scatter(Z.and(Z.bowl(30), ring(150, 240)), 19, 22, I.tomatoDice) + I.dollop(C - 150, C + 120, 26)
    + herbs(Z.wedge(170, 250, 40, RF - 15), 10), { vessel: 'plate', tint: 2 }),
  'pilz-reis': () => {
    const av = [];
    return frame(sauce(`M0 0H720V720H0Z`, '#eadfc3') + scatter(all, 6.4, 2800, I.grain)
      + scatter(Z.bowl(20), 36, 18, (x, y) => I.mushroom(x, y, 1), { out: av, radius: 28 })
      + scatter(Z.bowl(15), 50, 7, (x, y) => I.spinach(x, y), { avoid: av, out: av, radius: 26 })
      + scatter(Z.bowl(10), 20, 26, I.whiteBean, { avoid: av })
      + herbs(all, 26) + scatter(all, 14, 70, I.pepperGrain), { tint: 1 });
  },
  'porridge': () => {
    const av = [[C - 50, C - 20, 66]];
    return frame(sauce(`M0 0H720V720H0Z`, '#e4d3b2') + scatter(all, 9.5, 950, I.oat)
      + I.dollop(C - 50, C - 20, 34)
      + scatter(Z.and(Z.bowl(25), ring(70, 240)), 33, 11, I.banana, { avoid: av, out: av, radius: 18 })
      + scatter(Z.bowl(20), 30, 12, I.walnut, { avoid: av })
      + scatter(all, 7, 140, (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rnd(.8, 1.6))}" fill="#8a5a2b" opacity=".7"/>`), { tint: 0 });
  },
  'gyros-pfanne': () => {
    const av = [[C + 45, C + 70, 56]];
    return frame(rice(110, 230)
      + sauce(wedge(230, 300), '#e6c6a0') + scatter(Z.wedge(230, 300, 40, RF + 10), 22, 30, (x, y) => I.pepperStrip(x, y)) + scatter(Z.wedge(230, 300, 40, RF), 30, 10, I.onion)
      + sauce(wedge(-60, 110), '#c88a4c') + scatter(Z.wedge(-60, 110, 0, RF + 10), 17, 80, (x, y) => I.chickenStrip(x, y), { avoid: av })
      + I.dollop(C + 45, C + 70, 28, scatter(Z.ellipse(C, C, 20, 18), 5, 25, (x, y) => `<rect x="${f(x - C - 2)}" y="${f(y - C - 1)}" width="4" height="2.4" rx="1.2" fill="#9cc56a"/>`))
      + herbs(Z.wedge(-60, 300, 20, RF), 24),
      { props: sideBowl(620, 92, I.dollop(620, 92, 26, scatter(Z.ellipse(C, C, 20, 18), 5, 25, (x, y) => `<rect x="${f(x - C - 2)}" y="${f(y - C - 1)}" width="4" height="2.4" rx="1.2" fill="#9cc56a"/>`)).replace(/translate\(620 92\)/, 'translate(620 92)')) });
  },
  'beef-brokkoli': () => {
    const av = [];
    return frame(rice(110, 240) + sauce(wedge(240, 470), '#5d2f17')
      + scatter(Z.wedge(240, 470, 20, RF + 5), 46, 9, (x, y) => I.broccoli(x, y, .82), { out: av, radius: 36 })
      + scatter(Z.wedge(240, 470, 15, RF + 5), 22, 40, I.beefStrip, { avoid: av })
      + scatter(Z.wedge(240, 470, 0, RF), 11, 160, (x, y) => I.sesame(x, y)) + scatter(Z.wedge(240, 470, 0, RF), 22, 26, I.scallion), { tint: 2 });
  },
  'ofenlachs': () => {
    const av = [[C + 10, C - 5, 110]];
    return frame(scatter(Z.wedge(105, 255, 0, RF - 12), 28, 40, (x, y) => I.potato(x, y, .95), { avoid: av })
      + scatter(Z.wedge(-80, 100, 0, RF - 12), 15, 60, (x, y) => I.greenBean(x, y, rnd(30, 90)), { avoid: av })
      + I.salmon(C + 10, C - 5, -24, 1.1)
      + I.lemon(C - 40, C + 195, 175, .55) + I.lemon(C + 130, C + 165, 140, .48)
      + herbs(all, 26), { vessel: 'plate', tint: 1 });
  },
  'linsen-dal': () => {
    const z = Z.and(all, Z.not(Z.ellipse(C - 118, C + 15, 102, 138)));
    return frame(sauce(`M0 0H720V720H0Z`, '#e1952e', ['#cf7f1d', '#efb150', '#c76c18'], 420)
      + `<g filter="url(#shs)">${swirl(C + 70, C - 20, 60, '#fbf3e2', 8)}</g>`
      + scatter(z, 46, 11, (x, y) => I.spinach(x, y, .8))
      + riceMound(C - 118, C + 15, 102, 138)
      + herbs(z, 30, '#3f7a2c') + scatter(z, 26, 22, I.chiliFlake), { tint: 0 });
  },
  'overnight-oats': () => {
    const av = [[C, C, 68]];
    return frame(sauce(`M0 0H720V720H0Z`, '#e5d6ba') + scatter(all, 9.5, 950, I.oat)
      + scatter(all, 7, 260, I.chia)
      + I.dollop(C, C, 34) + `<path d="M${C - 18} ${C - 8} Q${C + 2} ${C + 14} ${C + 22} ${C - 6}" stroke="#e5a22b" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>`
      + scatter(Z.and(Z.bowl(20), ring(75, 240)), 36, 7, I.strawberry, { avoid: av, out: av, radius: 22 })
      + scatter(Z.and(Z.bowl(18), ring(72, 240)), 27, 11, I.raspberry, { avoid: av, out: av, radius: 15 })
      + scatter(Z.and(Z.bowl(14), ring(70, 242)), 21, 22, I.blueberry, { avoid: av }), { tint: 2 });
  },
  'huettenkaese-ruehrei': () => {
    const z = Z.ellipse(C + 65, C - 5, 115, 125);
    return frame(I.toast(C - 105, C - 70, -14, .78) + I.toast(C - 120, C + 100, 12, .74)
      + scatter(z, 13, 90, I.scramble)
      + scatter(z, 13, 45, I.cottage) + scatter(Z.ellipse(C + 65, C - 5, 100, 110), 42, 6, (x, y) => I.spinach(x, y, .8))
      + [[C + 150, C + 140], [C + 75, C + 185], [C + 190, C + 60]].map(([x, y]) => I.tomatoSlice(x, y, .62)).join('')
      + scatter(z, 12, 60, I.pepperGrain) + herbs(z, 16), { vessel: 'plate', tint: 0 });
  },
  // ---------------------------------------------------------------- November 2026
  'protein-pancakes': () => {
    const cake = (x, y, r) => `<g filter="url(#sh)"><path d="${blob(x, y, r, r * .95, .05, 14)}" fill="#c98a3c"/><path d="${blob(x - 3, y - 3, r - 7, r * .95 - 7, .06, 14)}" fill="#e2ae5f"/><path d="${blob(x - 8, y - 9, r * .55, r * .5, .1, 10)}" fill="#ebc27a" opacity=".7"/></g>`;
    const top = Z.ellipse(C + 15, C - 5, 95, 85), av = [[C + 5, C - 25, 40]];
    return frame(cake(C - 55, C + 60, 150) + cake(C + 30, C + 15, 145) + cake(C + 15, C - 5, 140)
      + `<path d="${blob(C + 25, C + 10, 92, 80, .18, 12)}" fill="#7b2346" opacity=".88" filter="url(#shs)"/>`
      + I.dollop(C + 5, C - 25, 34)
      + scatter(top, 22, 9, I.blueberry, { avoid: av, out: av, radius: 15 })
      + scatter(top, 26, 6, I.raspberry, { avoid: av, out: av, radius: 15 })
      + scatter(Z.ellipse(C + 15, C - 5, 130, 120), 7, 70, (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rnd(.8, 1.6))}" fill="#8a5a2b" opacity=".6"/>`)
      + I.strawberry(C - 170, C + 150) + I.blueberry(C - 140, C + 185) + I.blueberry(C - 190, C + 110), { vessel: 'plate', tint: 1 });
  },
  'fruehstueckswrap': () => {
    const fill = (cx, cy) => scatter(Z.ellipse(cx, cy, 34, 22), 11, 26, I.scramble) + scatter(Z.ellipse(cx, cy, 30, 18), 9, 10, I.cottage)
      + scatter(Z.ellipse(cx, cy, 30, 18), 14, 6, (x, y) => `<rect x="${f(x - 4)}" y="${f(y - 4)}" width="8" height="8" rx="2" fill="#d23d28"/>`);
    return frame(scatter(Z.and(Z.bowl(30), ring(165, 240)), 40, 9, (x, y) => I.spinach(x, y, .8))
      + I.wrapHalf(C - 35, C - 70, 22, 1) + fill(C - 92, C - 92)
      + I.wrapHalf(C + 35, C + 70, 202, 1) + fill(C + 92, C + 92)
      + [[C + 150, C - 135], [C + 195, C - 60], [C - 175, C + 120]].map(([x, y]) => I.tomatoSlice(x, y, .6)).join('')
      + scatter(Z.and(Z.bowl(30), ring(150, 240)), 18, 26, I.pepperGrain), { vessel: 'plate', tint: 2 });
  },
  'asia-hack-pfanne': () => {
    const z = Z.wedge(235, 465, 15, RF + 5), av = [];
    return frame(rice(105, 235) + sauce(wedge(235, 465), '#5a3018', ['#4a2612', '#73411f'], 160)
      + scatter(z, 22, 30, (x, y) => I.greenBean(x, y), { out: av, radius: 14 })
      + scatter(z, 15, 110, I.mince, { avoid: av })
      + scatter(Z.wedge(235, 465, 0, RF), 11, 55, I.scallion)
      + scatter(Z.wedge(235, 465, 0, RF), 10, 150, (x, y) => I.sesame(x, y)), { tint: 2 });
  },
  'knoblauch-haehnchen-pasta': () => {
    const av = [[C + 5, C - 5, 130]];
    // breite Bandnudeln als gewellte Schleifen
    const ribbon = (x, y) => { const a = rnd(0, 360), l = rnd(110, 160), w = rnd(30, 38), k = rnd(-22, 22);
      const d = `M${f(-l / 2)} ${f(-w / 2)} Q0 ${f(-w / 2 + k)} ${f(l / 2)} ${f(-w / 2)} L${f(l / 2)} ${f(w / 2)} Q0 ${f(w / 2 + k)} ${f(-l / 2)} ${f(w / 2)}Z`;
      return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})" filter="url(#shs)"><path d="${d}" fill="${A.pick(['#ebc76e', '#e6bf62', '#efcf80'])}" stroke="#cfa64d" stroke-width="1.5"/><path d="M${f(-l / 2 + 8)} ${f(-w / 2 + 6)} Q0 ${f(-w / 2 + k + 6)} ${f(l / 2 - 8)} ${f(-w / 2 + 6)}" stroke="#f8e6b0" stroke-width="4" fill="none" opacity=".8"/></g>`; };
    // Hähnchenscheiben: goldbraune Oberseite mit Röststellen, heller Anschnitt
    const slice = (k) => { const x = C - 78 + k * 31, y = C - 8 + (k - 2.5) * (k - 2.5) * 4, a = -14 + k * 6;
      return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})" filter="url(#sh)"><rect x="-21" y="-68" width="42" height="136" rx="19" fill="#f4e6cd"/><rect x="-13" y="-66" width="34" height="132" rx="16" fill="#d49a52"/>`
        + `<ellipse cx="${f(rnd(-2, 10))}" cy="${f(rnd(-45, -25))}" rx="${f(rnd(7, 11))}" ry="${f(rnd(12, 18))}" fill="#9c5824" opacity=".75"/><ellipse cx="${f(rnd(0, 10))}" cy="${f(rnd(10, 40))}" rx="${f(rnd(6, 10))}" ry="${f(rnd(10, 16))}" fill="#a9612a" opacity=".65"/><path d="M-6 -58 Q4 -62 14 -56" stroke="#e8b979" stroke-width="3" fill="none" opacity=".8"/></g>`; };
    const crumb = (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rnd(2, 4.2))}" fill="${A.pick(['#c58a3c', '#d9a45a', '#b07433', '#e2b56a'])}"/>`;
    return frame(sauce(`M0 0H720V720H0Z`, '#e6d2a6', ['#d9c08e', '#f1e1bd'], 140)
      + scatter(all, 22, 70, ribbon)
      + scatter(Z.bowl(25), 34, 14, (x, y) => I.mushroom(x, y, 1.15), { avoid: av })
      + [0, 1, 2, 3, 4, 5].map(slice).join('')
      + scatter(Z.ellipse(C + 5, C - 5, 175, 150), 5, 380, crumb)
      + scatter(all, 9, 140, I.pepperGrain) + herbs(all, 22), { tint: 1 });
  },
  'gebratener-reis': () => {
    const av = [];
    const pea = (x, y) => `<g filter="url(#shs)"><circle cx="${f(x)}" cy="${f(y)}" r="${f(rnd(6, 7.2))}" fill="${A.pick(['#5f9f33', '#6aa83a', '#76b444'])}"/><circle cx="${f(x - 2)}" cy="${f(y - 2.2)}" r="2" fill="#b5dc7d" opacity=".8"/></g>`;
    return frame(sauce(`M0 0H720V720H0Z`, '#d9b57a', ['#c99a55', '#e6c993'], 260) + scatter(all, 6.3, 2600, (x, y) => I.grain(x, y))
      + scatter(Z.bowl(10), 30, 22, I.scramble, { out: av, radius: 16 })
      + scatter(Z.bowl(10), 13, 60, I.tofuCrumb, { avoid: av })
      + scatter(Z.bowl(10), 17, 70, pea, { avoid: av })
      + scatter(Z.bowl(10), 20, 45, (x, y) => `<rect x="${f(x - 5)}" y="${f(y - 5)}" width="10" height="10" rx="2.5" fill="#ee8a2c" filter="url(#shs)"/>`, { avoid: av })
      + scatter(all, 12, 70, I.scallion), { vessel: 'pan', tint: 0 });
  }
};

(async () => {
  const root = path.resolve(__dirname, '..'), cat = JSON.parse(fs.readFileSync(path.join(root, 'catalog.json')));
  const only = process.argv.slice(2), tmp = '/tmp/illu'; fs.mkdirSync(tmp, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: A.S, height: A.S } });
  for (const r of cat.recipes) {
    if (only.length && !only.includes(r.id)) continue;
    if (!D[r.id]) { console.log('FEHLT', r.id); continue; }
    A.seed([...r.id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7));
    await p.setContent(`<style>body{margin:0}</style>${D[r.id]()}`);
    const png = `${tmp}/${r.id}.png`;
    await p.screenshot({ path: png });
    execFileSync('python3', ['-c', `from PIL import Image;Image.open('${png}').convert('RGB').save('${path.join(root, r.image)}','WEBP',quality=86,method=6)`]);
    console.log(r.id, '->', r.image);
  }
  await b.close();
})();
