import * as C from './core.js';
import { open, read, write } from './store.js';
import { icon } from './icons.js';

const app = document.querySelector('#app'), dialog = document.querySelector('#dialog');
let catalog, foods, recipes, R = {}, B = {}, baseRecipes = [], state, ed = null;
let route = 'home', current = null, servings = 2, variant = 'normal', query = '', filters = [], sort = 'suggest', heroId = null, heroSeen = new Set();
let queue = Promise.resolve(), toastTimer, lastFocus, pendingRestore, pendingTimer = null, undoState = null, entry = null, installEvent = null, hideDone = false;
let cook = null, timer = null, wakeLock = null;
const memory = new Map(); // je Verlaufseintrag: Scrollposition und Auswahl im Rezept, damit „Zurück“ dort landet, wo man war
const PLACEHOLDER = 'assets/platzhalter.svg';

// ---------------------------------------------------------------- Helfer
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const b = (action, label = '', ic = '', cls = 'button', attrs = '') =>
  `<button type="button" data-action="${action}" class="${cls}" ${attrs}>${ic ? icon(ic) : ''}${label}</button>`;
const did = id => `data-id="${esc(id)}"`;
const num = n => Math.round(n);
const today = () => C.dayType(state);
const prefVariant = () => C.preferredVariant(state, today());
const planned = id => state.plan.find(p => p.recipeId === id && !p.cooked);
const openPlan = () => state.plan.filter(p => !p.cooked);
const lines = () => C.shoppingLines(state, R, foods);
const openLines = () => lines().filter(l => !l.checked && !l.pantry).length;
const shown = () => C.visible(recipes, state);
const kcalFmt = n => new Intl.NumberFormat('de-DE').format(num(n));

function toast(text, undo = false) {
  const t = document.querySelector('#toast');
  t.innerHTML = `<span>${esc(text)}</span>${undo ? b('undo', 'Rückgängig', '', 'toast-action') : ''}`;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.classList.remove('show'); undoState = null; }, undo ? 6000 : 3800);
}

function theme() {
  const dark = state.theme === 'dark' || (state.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = ['recipe', 'cook'].includes(route) ? (dark ? '#1b1314' : '#efe7db') : dark ? '#4d1524' : '#6e1f33';
}

function change(fn, { redraw = true, undo = false } = {}) {
  const task = queue.then(async () => {
    const before = state, next = structuredClone(state);
    fn(next);
    await write(next);
    state = next;
    rebuild();
    // Rückgängig stellt den ganzen Stand wieder her. Kommt danach noch eine Änderung, würde sie mit verschwinden – dann lieber kein Rückgängig mehr.
    if (undo) undoState = before;
    else if (undoState) { undoState = null; document.querySelector('#toast').classList.remove('show'); }
    theme();
    if (redraw) render();
    return true;
  });
  queue = task.catch(e => { toast('Nicht gespeichert: ' + e.message); return false; });
  return queue;
}

// Rezepte inkl. eigener Versionen neu ableiten (Original bleibt in B)
function rebuild() {
  recipes = C.applyCustom(baseRecipes, state.custom, foods);
  R = Object.fromEntries(recipes.map(r => [r.id, r]));
  if (current) current = R[current.id];
  if (cook) cook.recipe = R[cook.recipe.id];
}

const goBack = fallback => { if (history.length > 1) history.back(); else go(fallback); };
function go(hash) { if (location.hash === '#' + hash) { memory.delete(entry); entry = null; routing(); } else location.hash = hash; }

function replaceRoute(hash) { remember(); entry = null; history.replaceState(null, '', '#' + hash); routing(); }
function remember() {
  if (entry) memory.set(entry, { y: scrollY, rails: [...app.querySelectorAll('.horizontal')].map(x => x.scrollLeft), pick: route === 'recipe' && current ? { servings, variant } : null });
}

function routing() {
  if (!state) return; // Hash-Wechsel während des Starts – boot() ruft routing() selbst auf
  remember();
  close();
  let back = null;
  if (history.state?.entry) { entry = history.state.entry; back = memory.get(entry) || null; }
  else { entry = crypto.randomUUID(); history.replaceState({ entry }, ''); }
  const [path, qs = ''] = location.hash.slice(1).split('?');
  const parts = (path || 'home').split('/'), params = new URLSearchParams(qs);
  current = null;
  if (parts[0] === 'recipe' && R[parts[1]]) {
    current = R[parts[1]];
    const p = planned(current.id);
    servings = p ? p.servings : current.baseServings;
    variant = p ? p.variant : prefVariant();
    if (back?.pick) ({ servings, variant } = back.pick);
    route = 'recipe';
  } else if (parts[0] === 'cook' && R[parts[1]]) {
    const p = state.plan.find(x => x.id === params.get('p'));
    cook = {
      recipe: R[parts[1]], step: 0, planId: p?.id || null,
      variant: p?.variant || (params.get('v') === 'light' ? 'light' : 'normal'),
      servings: p?.servings || Math.max(1, Math.min(12, Number(params.get('s')) || R[parts[1]].baseServings))
    };
    route = 'cook';
  } else {
    route = ['home', 'recipes', 'week', 'shopping', 'settings', 'pantry'].includes(parts[0]) ? parts[0] : 'home';
  }
  if (route === 'home' && !back && heroId && planned(heroId)) heroId = null;
  if (route === 'cook') lockScreen(); else releaseScreen();
  render(true);
  theme();
  if (back) { scrollTo(0, back.y); app.querySelectorAll('.horizontal').forEach((x, n) => { x.scrollLeft = back.rails[n] || 0; }); }
}

// ---------------------------------------------------------------- Bausteine
const top = (backTo = '') => `<header class="topbar">${backTo
  ? b('nav', '', 'back', 'icon-button', did(backTo) + ' aria-label="Zurück"')
  : `<a class="brand" href="#home"><img src="assets/mark.svg" width="30" height="30" alt="">tischzeit</a>`}
  ${route === 'settings' ? '' : b('nav', '', 'settings', 'icon-button', did('settings') + ' aria-label="Einstellungen"')}</header>`;
// Weinroter Kopfbereich aller Hauptseiten
const band = (title, { text = '', pre = '', extra = '', backTo = '', cls = '' } = {}) =>
  `<div class="band ${cls}">${top(backTo)}<div class="band-head">${pre ? `<p>${pre}</p>` : ''}<h1>${title}</h1>${text ? `<p>${text}</p>` : ''}</div>${extra}</div>`;

function nav() {
  const badge = n => n ? `<span class="badge">${n}</span>` : '';
  const items = [['home', 'Heute', 'home', 0], ['recipes', 'Rezepte', 'book', 0], ['week', 'Woche', 'calendar', openPlan().length], ['shopping', 'Einkauf', 'bag', openLines()]];
  return `<nav class="bottom-nav" aria-label="Hauptnavigation">${items.map(([id, l, ic, n]) =>
    `<button type="button" data-action="nav" data-id="${id}" class="nav-item ${route === id ? 'active' : ''}" ${route === id ? 'aria-current="page"' : ''}>${icon(ic)}${badge(n)}<span>${l}</span></button>`).join('')}</nav>`;
}

const dietTag = (r, v) => {
  const l = C.dietLabel(r, v);
  return `<span class="image-tag">${l === 'Vegan' || l === 'Vegetarisch' ? icon('leaf') : ''}${l}</span>`;
};

function card(r, { hero = false } = {}) {
  const v = prefVariant(), n = C.nutrients(r, foods, v), fav = state.favorites.includes(r.id), inPlan = !!planned(r.id);
  const H = hero ? 'h2' : 'h3';
  return `<article class="card ${hero ? 'hero' : ''}">
    <a href="#recipe/${r.id}" class="card-link">
      <div class="card-image"><img src="${r.image}" alt="" ${hero ? 'fetchpriority="high"' : 'loading="lazy"'}>
        ${dietTag(r, v)}${v === 'light' ? `<span class="light-tag">${icon('feather')}Leicht</span>` : ''}</div>
      <div class="card-body">
        <${H}>${esc(r.title)}</${H}>
        ${hero ? `<p class="description">${esc(r.description)}</p>` : ''}
        <div class="meta"><span>${icon('clock')}${r.totalMinutes} Min.</span><span>${kcalFmt(n.kcal)} kcal</span><span><b>${num(n.protein)} g</b> Protein</span></div>
      </div>
    </a>
    ${b('favorite', '', 'heart', 'favorite ' + (fav ? 'selected' : ''), did(r.id) + ` aria-label="${fav ? 'Favorit entfernen' : 'Als Favorit merken'}: ${esc(r.title)}" aria-pressed="${fav}"`)}
    ${hero ? `<div class="hero-actions">${inPlan ? b('nav', 'In deiner Woche', 'check', 'primary done', did('week')) : b('quickadd', 'Zur Woche', 'calendar', 'primary', did(r.id))}${b('shuffle', 'Andere Idee', 'shuffle', 'secondary')}</div>`
    : b('quickadd', '', inPlan ? 'check' : 'plus', 'quick-add ' + (inPlan ? 'in' : ''), did(r.id) + ` aria-pressed="${inPlan}" aria-label="${inPlan ? 'Aus der Woche nehmen' : 'Zur Woche hinzufügen'}: ${esc(r.title)}"`)}
  </article>`;
}

function rail(title, desc, list, filter = '') {
  if (!list.length) return '';
  return `<section class="rail"><div class="section-heading"><div><h2>${title}</h2><p>${desc}</p></div>
    ${filter ? b('filter', 'Alle', 'chevron', 'text-button rail-more', did(filter) + ` aria-label="Alle anzeigen: ${title}"`) : ''}</div>
    <div class="horizontal">${list.slice(0, 8).map(r => card(r)).join('')}</div></section>`;
}

const empty = (title, text, action = '') => `<div class="empty">${icon('leaf')}<h2>${title}</h2><p>${text}</p>${action}</div>`;
const thumb = r => `<img class="thumb" src="${r.image}" alt="" loading="lazy">`;

// ---------------------------------------------------------------- Heute
// Der Vorschlag bleibt stehen, bis man einen anderen will, und wiederholt sich erst, wenn alle dran waren
function pickHero(mains) {
  let r = mains.find(x => x.id === heroId);
  if (!r) {
    if (mains.every(x => heroSeen.has(x.id))) heroSeen = new Set();
    r = mains.find(x => !heroSeen.has(x.id));
  }
  if (r) { heroId = r.id; heroSeen.add(r.id); }
  return r;
}

function home() {
  const type = today(), t = C.dayTypes[type], all = shown(), rs = C.suggest(all, state);
  const mains = rs.filter(r => r.meal !== 'fruehstueck'), hero = pickHero(mains);
  const date = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const plan = state.plan, cooked = plan.filter(p => p.cooked).length, next = openPlan()[0];
  const week = next ? `<button type="button" class="week-row" data-action="plancook" ${did(next.id)}>${thumb(R[next.recipeId])}<span><small>Als Nächstes, ${cooked} von ${plan.length} gekocht</small><b>${esc(R[next.recipeId].title)}</b></span><i>${icon('chef')}Kochen</i></button>`
    : `<button type="button" class="week-row plain" data-action="nav" ${did(plan.length ? 'week' : 'recipes')}>${icon(plan.length ? 'check' : 'calendar')}<span><b>${plan.length ? 'Alles gekocht' : 'Deine Woche ist noch leer'}</b><small>${plan.length ? 'Zeit für eine neue Woche.' : 'Such dir zwei, drei Gerichte aus. Die Einkaufsliste entsteht von selbst.'}</small></span>${icon('chevron')}</button>`;
  const chip = `<button type="button" class="day-chip" data-action="daypick" aria-label="Heute: ${esc(t.label)} – Tagestyp ändern">${icon(t.icon)}<span><b>${t.label}${C.isOverridden(state) ? ' <em class="override">angepasst</em>' : ''}</b><small>${state.lightMode ? t.hint : t.note}</small>${state.lightMode ? `<small class="extra">${esc(t.extra)}</small>` : ''}</span>${icon('edit')}</button>`;
  // Reihen sollen sich vorn nicht wiederholen: schon Gezeigtes rutscht nach hinten
  const seen = new Set(hero ? [hero.id] : []);
  const row = list => { const out = [...list.filter(r => !seen.has(r.id)), ...list.filter(r => seen.has(r.id))]; out.slice(0, 3).forEach(r => seen.add(r.id)); return out; };
  const longAgo = all.filter(r => state.history[r.id] && Date.now() - state.history[r.id].lastCooked > 14 * 864e5).sort((a, c) => state.history[a.id].lastCooked - state.history[c.id].lastCooked);
  return `${band('Was darf’s heute sein?', { pre: date, extra: chip, cls: 'overlap' })}<main class="home">
    ${week}
    ${hero ? card(hero, { hero: true }) : empty('Alles ausgeblendet', 'In den Einstellungen holst du Rezepte zurück.', b('nav', 'Zu den Einstellungen', 'arrow', 'primary', did('settings')))}
    ${rail('Neu dabei', 'Frisch in deinem Rezeptkasten.', row(rs.filter(r => r.addedAt >= C.NEW_SINCE)), 'neu')}
    ${rail('Schnell auf dem Tisch', 'Höchstens 20 Minuten.', row(mains.filter(r => r.totalMinutes <= 20)), 'quick')}
    ${rail('Zum Vorkochen', 'Einmal kochen, mehrmals essen.', row(mains.filter(r => r.mealPrep)), 'prep')}
    ${rail('Deine Favoriten', 'Gerichte, auf die du immer Lust hast.', all.filter(r => state.favorites.includes(r.id)), 'favoriten')}
    ${rail('Frühstück', 'Für den Morgen oder vor dem Lauf.', all.filter(r => r.meal === 'fruehstueck'), 'fruehstueck')}
    ${rail('Lange nicht gekocht', 'Vielleicht mal wieder?', longAgo)}
    <p class="footnote">${all.length} Rezepte, alle mit Leicht-Version${all.length < recipes.length ? `, ${recipes.length - all.length} ausgeblendet` : ''}</p>
  </main>`;
}

// ---------------------------------------------------------------- Rezepte
function chips() {
  return `<div class="chips">${b('clear', 'Alle', '', 'chip ' + (!filters.length ? 'on' : ''), `aria-pressed="${!filters.length}"`)}${C.filterDefs.map(([id, l]) =>
    b('togglefilter', (id === 'favoriten' ? icon('heart') : '') + l, '', 'chip ' + (filters.includes(id) ? 'on' : ''), did(id) + ` aria-pressed="${filters.includes(id)}"`)).join('')}</div>`;
}

function results() {
  const v = prefVariant(), q = C.norm(query);
  const pool = shown().filter(r => C.matches(r, filters, state, v)), hit = fuzzy => pool.filter(r => C.searchHit(C.searchText(r, foods), q, fuzzy));
  let list = q ? hit(false) : pool;
  if (q && !list.length) list = hit(true);
  const nu = r => C.nutrients(r, foods, v);
  if (sort === 'kcal') list.sort((a, c) => nu(a).kcal - nu(c).kcal);
  else if (sort === 'protein') list.sort((a, c) => nu(c).protein - nu(a).protein);
  else if (sort === 'time') list.sort((a, c) => a.totalMinutes - c.totalMinutes);
  else list = C.suggest(list, state, 0);
  return `<div class="result-bar"><p class="result-count">${list.length} ${list.length === 1 ? 'Gericht' : 'Gerichte'}${v === 'light' ? ', Werte der Leicht-Version' : ''}</p>
    <label class="sort">${icon('shuffle')}<select id="sort" aria-label="Sortierung">${[['suggest', 'Passend'], ['kcal', 'Wenig kcal'], ['protein', 'Viel Protein'], ['time', 'Schnellste']].map(([id, l]) => `<option value="${id}" ${sort === id ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    ${list.length ? `<div class="grid">${list.map(r => card(r)).join('')}</div>` : empty('Nichts gefunden', 'Wähle weniger Filter oder einen anderen Suchbegriff.', b('reset', 'Zurücksetzen', 'close', 'secondary'))}`;
}

const allRecipes = () => `${band('Worauf hast du Lust?', { cls: 'overlap' })}<main>
  <label class="search-box">${icon('search')}<input id="search" type="search" value="${esc(query)}" aria-label="Gericht oder Zutat suchen" placeholder="Gericht oder Zutat suchen" autocomplete="off"></label>
  <div id="filters">${chips()}</div><div id="results">${results()}</div></main>`;

// ---------------------------------------------------------------- Rezeptdetail
function detail() {
  const r = current, n = C.nutrients(r, foods, variant), nn = C.nutrients(r, foods, 'normal'), nl = C.nutrients(r, foods, 'light');
  const h = state.history[r.id], p = planned(r.id), light = variant === 'light', hidden = C.isHidden(state, r.id);
  const changes = new Map(), mine = C.isMine(r, variant);
  if (light) for (const i of r.light.ingredients) {
    const o = r.ingredients.find(x => x.foodId === i.foodId);
    changes.set(i.foodId, i.replaces ? 'getauscht' : !o ? 'neu' : o.quantity > i.quantity ? 'weniger' : o.quantity < i.quantity ? 'mehr' : '');
  }
  const own = mine ? C.mineChanges(C.ingredientsOf(r, variant), C.ingredientsOf(B[r.id], variant)) : null;
  const delta = k => light && num(nl[k] - nn[k]) !== 0 ? `<em>${num(nl[k] - nn[k]) > 0 ? '+' : ''}${num(nl[k] - nn[k])}</em>` : '';
  const steps = C.stepsOf(r, variant, servings);
  const dt = C.dayTypes[today()];
  return `<main class="detail">
    <div class="detail-photo"><img src="${r.image}" alt="${esc(r.title)}">
      <div class="detail-controls">${b('back', '', 'back', 'glass', 'aria-label="Zurück"')}<span>${b(hidden ? 'unhide' : 'hide', '', hidden ? 'eye' : 'eyeoff', 'glass', did(r.id) + ` aria-label="${hidden ? 'Rezept wieder einblenden' : 'Rezept ausblenden'}"`)}${b('favorite', '', 'heart', 'glass ' + (state.favorites.includes(r.id) ? 'selected' : ''), did(r.id) + ` aria-label="Favorit" aria-pressed="${state.favorites.includes(r.id)}"`)}</span></div></div>
    <div class="detail-title">
      <h1>${esc(r.title)}</h1>
      <p>${esc(r.description)}</p>
      <ul class="facts"><li>${icon('clock')}${r.totalMinutes} Min.${r.activeMinutes < r.totalMinutes ? `, ${r.activeMinutes} aktiv` : ''}</li><li>${icon(r.diet === 'vegetarisch' ? 'leaf' : 'pot')}${C.dietLabel(r, variant)}</li><li>${icon('box')}${r.mealPrep ? 'Gut zum Vorkochen' : 'Lieber frisch'}</li></ul>
    </div>
    <div class="detail-body">
      ${hidden ? `<p class="hint">${icon('eyeoff')}Ausgeblendet: erscheint nicht in Übersicht, Vorschlägen und Wochenplanung.</p>` : ''}
      <div class="variant-switch" role="group" aria-label="Version">
        ${b('variant', `<b>Normal</b><small>${kcalFmt(nn.kcal)} kcal, ${num(nn.protein)} g Protein</small>`, '', !light ? 'on' : '', did('normal') + ` aria-pressed="${!light}"`)}
        ${b('variant', `<b>${icon('feather')}Leicht</b><small>${kcalFmt(nl.kcal)} kcal, ${num(nl.protein)} g Protein</small>`, '', light ? 'on' : '', did('light') + ` aria-pressed="${light}"`)}
      </div>
      ${state.lightMode && dt.fuel && !light ? `<p class="hint">${icon(dt.icon)}${esc(dt.hint)}</p>` : ''}

      <div class="nutrition ${light ? 'is-light' : ''}">${[['kcal', 'kcal', ''], ['protein', 'Protein', 'g'], ['carbs', 'Kohlenh.', 'g'], ['fat', 'Fett', 'g']].map(([k, l, u]) =>
        `<div><b>${num(n[k])}<small>${u ? ' ' + u : ''}</small></b><span>${l}</span>${delta(k)}</div>`).join('')}</div>
      <p class="footnote left">Pro Portion, gerundet. <button type="button" class="link" data-action="explain">Wie gerechnet?</button></p>

      ${light ? `<section class="light-box">${icon('feather')}<div><h3>Das ist anders</h3><p>${esc(C.scaleText(r.light.note, r, servings))}</p>
        <div class="change-chips">${C.lightChanges(r, foods).map(c => `<span class="${c.type}">${esc(c.text)}</span>`).join('')}</div></div></section>` : ''}

      <section><div class="section-heading"><h2>Zutaten${mine ? ' <em class="mine-tag">Deine Version</em>' : ''}</h2><div class="stepper">${b('minus', '', 'minus', 'icon-button', 'aria-label="Weniger Portionen" ' + (servings === 1 ? 'disabled' : ''))}<span aria-live="polite"><b>${servings}</b> ${servings === 1 ? 'Portion' : 'Portionen'}</span>${b('plus', '', 'plus', 'icon-button', 'aria-label="Mehr Portionen" ' + (servings === 12 ? 'disabled' : ''))}</div></div>
        <ul class="ingredients">${C.scaled(r, variant, servings).map(i => {
          const ch = changes.get(i.foodId), m = own?.marks.get(i.foodId);
          return `<li><span>${esc(foods[i.foodId].name)}${m ? `<small class="ch mine">${m}</small>` : ch ? `<small class="ch ${ch}">${ch}</small>` : ''}${state.pantry.includes(i.foodId) ? '<small>im Vorrat</small>' : ''}</span><b>${C.amount(i.quantity, i.unit)}</b></li>`;
        }).join('')}</ul>
        ${own?.removed.length ? `<p class="removed-note">Weggelassen: ${own.removed.map(id => esc(foods[id].name)).join(', ')}</p>` : ''}
        ${b('customize', mine ? 'Deine Version bearbeiten' : 'Mengen & Zutaten anpassen', 'edit', 'text-button customize')}</section>

      <section><h2>So geht’s</h2>
        <ol class="steps">${steps.map((s, i) => `<li><span>${i + 1}</span><p>${esc(s)}</p></li>`).join('')}</ol></section>

      <section class="why">${icon('leaf')}<div><h3>Warum passt das?</h3><p>${esc(r.why)}</p></div></section>
      <section class="tip"><h3>Kleiner Tipp</h3><p>${esc(r.tip)}</p>${r.mealPrep ? '<p>Für später: zügig abkühlen, abgedeckt kalt stellen und innerhalb von 3 Tagen essen. Reis besonders schnell kühlen.</p>' : ''}</section>
      ${h ? `<p class="footnote">${h.count}× gekocht, zuletzt am ${new Date(h.lastCooked).toLocaleDateString('de-DE')}</p>` : ''}
      <p class="footnote">${r.image === PLACEHOLDER ? 'Foto folgt' : 'KI-Foto, Serviervorschlag'}</p>
    </div>
    <div class="add-bar">${b('startcook', 'Kochen', 'chef', 'secondary')}${hidden && !p ? b('unhide', 'Wieder einblenden', 'eye', 'primary', did(r.id)) : p
      ? b('addweek', p.servings === servings && p.variant === variant ? 'In deiner Woche' : 'Woche aktualisieren', p.servings === servings && p.variant === variant ? 'check' : 'calendar', 'primary ' + (p.servings === servings && p.variant === variant ? 'done' : ''))
      : b('addweek', 'Zur Woche', 'calendar', 'primary')}</div>
  </main>`;
}

// ---------------------------------------------------------------- Woche
function week() {
  const plan = state.plan, cooked = plan.filter(p => p.cooked).length;
  const portions = plan.reduce((a, p) => a + p.servings, 0);
  let avg = null;
  if (plan.length) {
    const t = plan.reduce((a, p) => { const n = C.nutrients(R[p.recipeId], foods, p.variant); a.k += n.kcal * p.servings; a.p += n.protein * p.servings; return a; }, { k: 0, p: 0 });
    avg = { k: t.k / portions, p: t.p / portions };
  }
  const row = p => {
    const r = R[p.recipeId], n = C.nutrients(r, foods, p.variant);
    return `<article class="plan-card ${p.cooked ? 'cooked' : ''}">
      <a href="#recipe/${r.id}" class="plan-main">${thumb(r)}<span><b>${esc(r.title)}</b><small>${kcalFmt(n.kcal)} kcal, ${num(n.protein)} g Protein, ${r.totalMinutes} Min.${C.isMine(r, p.variant) ? ', deine Version' : ''}</small></span></a>
      <div class="plan-tools">
        ${b('planvariant', p.variant === 'light' ? icon('feather') + 'Leicht' : 'Normal', '', 'pill ' + (p.variant === 'light' ? 'light' : ''), did(p.id) + ' aria-label="Version wechseln"')}
        <div class="mini-stepper">${b('planminus', '', 'minus', 'icon-button sm', did(p.id) + ' aria-label="Weniger Portionen" ' + (p.servings === 1 ? 'disabled' : ''))}<span>${p.servings}<small> Port.</small></span>${b('planplus', '', 'plus', 'icon-button sm', did(p.id) + ' aria-label="Mehr Portionen" ' + (p.servings === 12 ? 'disabled' : ''))}</div>
        <span class="spacer"></span>
        ${b('plancooked', '', 'check', 'icon-button sm cook-toggle ' + (p.cooked ? 'on' : ''), did(p.id) + ` aria-pressed="${p.cooked}" aria-label="${p.cooked ? 'Doch nicht gekocht' : 'Als gekocht markieren'}"`)}
        ${b('planremove', '', 'trash', 'icon-button sm', did(p.id) + ' aria-label="Aus der Woche entfernen"')}
      </div>
      ${p.cooked ? '' : b('plancook', 'Jetzt kochen', 'chef', 'plan-cook', did(p.id))}
    </article>`;
  };
  const ordered = [...plan.filter(p => !p.cooked), ...plan.filter(p => p.cooked)];
  return `${band('Deine Woche', { text: plan.length ? `${plan.length} ${plan.length === 1 ? 'Gericht' : 'Gerichte'}, ${portions} ${portions === 1 ? 'Portion' : 'Portionen'}, ${cooked} gekocht` : '', cls: plan.length ? 'overlap' : '' })}<main>
    ${plan.length ? `<div class="week-stats"><div><b>${kcalFmt(avg.k)}</b><span>Ø kcal / Portion</span></div><div><b>${num(avg.p)} g</b><span>Ø Protein / Portion</span></div><div><b>${openLines()}</b><span>offen im Einkauf</span></div></div>
      <div class="plan-list">${ordered.map(row).join('')}</div>
      <div class="toolbar stack">${b('nav', 'Gericht hinzufügen', 'plus', 'secondary', did('recipes'))}${b('nav', 'Zur Einkaufsliste', 'bag', 'primary', did('shopping'))}</div>
      ${b('finishweek', 'Woche abschließen & neu starten', 'shuffle', 'text-button center')}`
    : empty('Noch nichts geplant', 'Tippe bei einem Rezept auf <b>+</b> oder „Zur Woche“. Zwei, drei Gerichte mit je zwei Portionen reichen meistens für die Woche.', b('nav', 'Rezepte entdecken', 'arrow', 'primary', did('recipes')))}
  </main>`;
}

// ---------------------------------------------------------------- Einkauf
function shopping() {
  const all = lines(), main = all.filter(l => !l.pantry), pantry = all.filter(l => l.pantry);
  const done = main.filter(l => l.checked).length, plan = openPlan();
  const row = l => `<div class="shopping-row ${l.checked ? 'checked' : ''}">
    ${b('checkline', l.checked ? icon('check') : '', '', 'check-button', `data-key="${esc(l.key)}" aria-pressed="${l.checked}" aria-label="${l.checked ? 'Wieder offen' : 'Abhaken'}: ${esc(l.name)}"`)}
    ${l.extra ? `<button type="button" class="item-label" data-action="edititem" ${did(l.id)}><span>${esc(l.name)}</span><small>eigener Artikel</small></button>`
      : `<div class="item-label"><span>${esc(l.name)}</span><small>${esc(l.sources.join(', '))}</small>${!l.checked && l.had > 0 ? `<small class="had">${C.amount(l.had, l.unit)} davon schon abgehakt</small>` : ''}</div>`}
    <b class="amount">${esc(C.amount(l.quantity, l.unit))}</b></div>`;
  const grouped = C.groups.map(g => {
    const items = main.filter(l => l.category === g && !(hideDone && l.checked)).sort((a, c) => Number(a.checked) - Number(c.checked) || a.name.localeCompare(c.name, 'de'));
    return items.length ? `<section class="shopping-group"><h2>${g}<span>${items.filter(i => !i.checked).length}</span></h2><div class="shopping-items">${items.map(row).join('')}</div></section>` : '';
  }).join('');
  return `${band('Dein Einkauf', { text: main.length ? `${main.length - done} offen, ${done} erledigt` : '', extra: main.length ? `<progress value="${done}" max="${main.length}" aria-label="Einkaufsfortschritt"></progress>` : '' })}<main>
    ${plan.length ? `<section class="for-dishes"><div class="section-heading"><h2>Für diese Gerichte</h2>${b('nav', 'Bearbeiten', 'edit', 'text-button', did('week'))}</div>
      <div class="dish-strip">${plan.map(p => `<a class="dish" href="#recipe/${p.recipeId}">${thumb(R[p.recipeId])}<span><b>${esc(R[p.recipeId].title)}</b><small>${p.servings} ${p.servings === 1 ? 'Portion' : 'Portionen'}${p.variant === 'light' ? ', Leicht' : ''}</small></span></a>`).join('')}</div></section>` : ''}
    <div class="toolbar">${b('newitem', 'Artikel', 'plus', 'secondary')}${main.length ? b('share', 'Teilen', 'share', 'secondary') : ''}${done ? b('hidedone', hideDone ? 'Erledigte zeigen' : 'Erledigte ausblenden', 'check', 'secondary') : ''}</div>
    ${grouped}${main.length && hideDone && done === main.length ? empty('Alles eingekauft', 'Jeder Punkt ist abgehakt. Dann kann gekocht werden.', b('nav', 'Zur Woche', 'arrow', 'primary', did('week'))) : ''}
    ${pantry.length ? `<details class="pantry-lines"><summary>${icon('box')}Vermutlich im Vorrat <span>${pantry.length}</span></summary><div class="shopping-items">${pantry.map(row).join('')}</div><p class="footnote left">Steht in deinen Vorräten. Bei Bedarf trotzdem abhaken oder unter ${b('nav', 'Vorräte', '', 'link', did('pantry'))} ändern.</p></details>` : ''}
    ${!main.length && !pantry.length ? empty(plan.length ? 'Alles erledigt' : 'Noch nichts auf der Liste', plan.length ? 'Für deine Woche ist alles abgehakt.' : 'Plane Gerichte für die Woche – ihre Zutaten landen automatisch hier, zusammengefasst und nach Bereich sortiert.', b('nav', plan.length ? 'Zur Woche' : 'Gerichte auswählen', 'arrow', 'primary', did(plan.length ? 'week' : 'recipes'))) : ''}
    ${state.extras.some(e => e.checked) ? b('cleardone', 'Abgehakte eigene Artikel löschen', 'trash', 'text-button danger center') : ''}
  </main>`;
}

// ---------------------------------------------------------------- Kochmodus
function cookView() {
  const { recipe: r, step, servings: s, variant: v } = cook, steps = C.stepsOf(r, v, s), total = steps.length;
  const text = steps[step], mins = C.stepTimers(text), last = step === total - 1;
  return `<main class="cook">
    <header class="cook-head">${b('cookclose', '', 'close', 'icon-button', 'aria-label="Kochmodus beenden"')}<div><b>${esc(r.title)}</b><small>${s} ${s === 1 ? 'Portion' : 'Portionen'}${v === 'light' ? ', Leicht-Version' : ''}</small></div></header>
    <div class="cook-progress">${steps.map((_, i) => `<span class="${i <= step ? 'on' : ''}"></span>`).join('')}</div>
    <details class="cook-ingredients"><summary>Zutaten <span>${C.scaled(r, v, s).length}</span></summary><ul class="ingredients">${C.scaled(r, v, s).map(i => `<li><span>${esc(foods[i.foodId].name)}</span><b>${C.amount(i.quantity, i.unit)}</b></li>`).join('')}</ul></details>
    <section class="cook-step" aria-live="polite"><p class="eyebrow">Schritt ${step + 1} von ${total}</p><p class="cook-text">${esc(text)}</p>
      ${mins.length ? `<div class="timer-buttons">${mins.map(m => b('timerstart', `${m} Min.`, 'timer', 'secondary', `data-min="${m}" aria-label="Timer ${m} Minuten starten"`)).join('')}</div>` : ''}</section>
    <div class="cook-nav">${b('cookprev', '', 'back', 'icon-button big', 'aria-label="Vorheriger Schritt" ' + (step === 0 ? 'disabled' : ''))}
      ${last ? b('cookdone', 'Fertig – gekocht', 'check', 'primary') : b('cooknext', 'Weiter', 'arrow', 'primary')}</div>
    <p class="footnote">Bildschirm bleibt an, solange der Kochmodus offen ist.</p>
  </main>`;
}

async function lockScreen() {
  try { if ('wakeLock' in navigator && !wakeLock) wakeLock = await navigator.wakeLock.request('screen'); wakeLock?.addEventListener('release', () => { wakeLock = null; }); } catch { /* egal */ }
}
function releaseScreen() { wakeLock?.release().catch(() => {}); wakeLock = null; }

// Der laufende Timer wird gemerkt, damit er Neuladen und Schließen der App übersteht
const TIMER_KEY = 'tischzeit-timer';
function saveTimer() { try { if (timer) localStorage.setItem(TIMER_KEY, JSON.stringify(timer)); else localStorage.removeItem(TIMER_KEY); } catch { /* egal */ } }
function loadTimer() {
  try {
    const t = JSON.parse(localStorage.getItem(TIMER_KEY));
    if (t && Number.isFinite(t.end) && typeof t.label === 'string' && Date.now() - t.end < 36e5) { timer = { end: t.end, label: t.label, done: !!t.done }; tick(); }
  } catch { /* egal */ }
}
function startTimer(min, label) { timer = { end: Date.now() + min * 60000, label }; saveTimer(); tick(); toast(`Timer läuft: ${min} ${min === 1 ? 'Minute' : 'Minuten'}.`); }
function stopTimer() { timer = null; saveTimer(); tick(); }
function tick() {
  const el = document.querySelector('#timer');
  el.hidden = !timer;
  document.body.classList.toggle('has-timer', !!timer);
  if (!timer) return;
  const left = Math.max(0, timer.end - Date.now()), m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60;
  if (left <= 0 && !timer.done) {
    timer.done = true; saveTimer();
    toast(`Timer abgelaufen: ${timer.label}`);
    navigator.vibrate?.([400, 150, 400, 150, 400]);
    try { const a = new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.value = 0.15; o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 0.8); } catch { /* egal */ }
  }
  el.classList.toggle('done', !!timer.done);
  el.setAttribute('aria-label', timer.done ? 'Timer abgelaufen, schließen' : 'Timer stoppen');
  el.innerHTML = `${icon(timer.done ? 'check' : 'timer')}<span><b>${timer.done ? 'Fertig' : `${m}:${String(s).padStart(2, '0')}`}</b><small>${esc(timer.label)}</small></span>${icon('close')}`;
}
setInterval(() => timer && tick(), 1000);

// ---------------------------------------------------------------- Einstellungen & Vorräte
function settings() {
  return `${band('Einstellungen', { backTo: 'home' })}<main>
    <section class="settings-section"><h2>Abnehmen</h2>
      <label class="switch-row"><span><b>Leicht-Versionen bevorzugen</b><small>Vorschläge, Karten und neue Wochengerichte nutzen die Leicht-Version: weniger kcal und Kohlenhydrate, gleich viel oder mehr Protein. An Lauftagen bleibt es bei der normalen Version – das Defizit gehört auf Ruhe- und Krafttage.</small></span>
        <input type="checkbox" role="switch" id="lightmode" ${state.lightMode ? 'checked' : ''}><span class="switch" aria-hidden="true"></span></label></section>
    <section class="settings-section" id="rhythm"><h2>Dein Trainingsrhythmus</h2><p>Danach richten sich die Tagesvorschläge. Weicht ein Tag ab, tippst du auf der Startseite auf „Heute“.</p>
      <div class="rhythm">${C.weekdays.map(([d, l]) => `<label><span>${l}</span><select data-day="${d}">${Object.entries(C.dayTypes).map(([k, t]) => `<option value="${k}" ${state.rhythm[d] === k ? 'selected' : ''}>${t.label}</option>`).join('')}</select></label>`).join('')}</div></section>
    <section class="settings-section"><h2>Erscheinungsbild</h2><div class="segmented">${[['light', 'Hell', 'sun'], ['dark', 'Dunkel', 'moon'], ['system', 'System', 'settings']].map(([id, l, i]) =>
      b('theme', l, i, id === state.theme ? 'active' : '', did(id) + ` aria-pressed="${id === state.theme}"`)).join('')}</div></section>
    <section class="settings-section"><h2>Deine Küche</h2>
      <button type="button" data-action="nav" data-id="pantry" class="setting-link">${icon('box')}<span><b>Vorräte</b><small>${state.pantry.length} Zutaten als vorhanden markiert</small></span>${icon('chevron')}</button>
      ${mineList()}</section>
    ${hiddenList()}
    ${installEvent ? `<section class="settings-section"><h2>App</h2>${b('install', 'Auf dem Startbildschirm installieren', 'install', 'secondary wide')}</section>` : ''}
    <section class="settings-section"><h2>Daten sichern</h2><p>Deine Daten liegen nur auf diesem Gerät. Ein Backup brauchst du vor einem Handywechsel oder wenn du Browserdaten löschst. Backups der alten Android-App werden ebenfalls übernommen.</p>
      <div class="toolbar">${b('export', 'Backup speichern', 'download', 'secondary')}${b('import', 'Backup laden', 'upload', 'secondary')}</div>
      <input type="file" id="import-file" accept="application/json,.json" hidden></section>
    <section class="settings-section"><h2>Gut zu wissen</h2>
      <details><summary>Nährwerte & Kategorien</summary><p>${esc(catalog.nutritionNote)}</p><p>„Proteinreich“ heißt mindestens 30 g Protein pro Portion, „Wenig Aufwand“ höchstens 15 Minuten aktive Arbeit. Die Kategorien sind Orientierung, kein Ernährungsplan.</p></details>
      <details><summary>Wie funktioniert die Leicht-Version?</summary><p>Jedes Rezept hat eine zweite Zutatenliste: meist weniger Reis, Pasta oder Kartoffeln, mehr Gemüse und eine Proteinquelle mehr oder eine magerere. Nährwerte werden für beide Versionen getrennt berechnet.</p><p>Beim Abnehmen mit viel Ausdauertraining gilt: Defizit an ruhigen Tagen, nicht vor oder nach den Schlüsseleinheiten.</p></details>
      <details><summary>Privatsphäre</summary><p>Kein Konto, keine Analytics, keine Werbung. Rezepte und Bilder sind öffentlich auf GitHub; deine Einträge (Plan, Einkauf, Favoriten, Vorräte) liegen nur lokal im Browser dieses Geräts.</p></details></section>
    <div class="about"><img src="assets/mark.svg" width="48" height="48" alt=""><b>Tischzeit</b><span>Version ${C.VERSION}, ${recipes.length} Rezepte</span></div>
  </main>`;
}

function mineList() {
  const list = Object.entries(state.custom).filter(([id]) => R[id]);
  if (!list.length) return '';
  return `<div class="mine-list"><p class="eyebrow">Deine Versionen</p>${list.map(([id, c]) =>
    `<a class="setting-link" href="#recipe/${id}">${thumb(R[id])}<span><b>${esc(R[id].title)}</b><small>${[c.normal && 'Normal', c.light && 'Leicht'].filter(Boolean).join(' & ')} angepasst</small></span>${icon('chevron')}</a>`).join('')}</div>`;
}

function hiddenList() {
  const list = state.hidden.filter(id => R[id]);
  return `<section class="settings-section" id="hidden"><h2>Ausgeblendete Rezepte</h2>${list.length
    ? `<div class="hidden-list">${list.map(id => `<div class="setting-link"><a href="#recipe/${id}">${thumb(R[id])}<span><b>${esc(R[id].title)}</b></span></a>${b('unhide', 'Einblenden', '', 'text-button', did(id) + ` aria-label="Wieder einblenden: ${esc(R[id].title)}"`)}</div>`).join('')}</div>${list.length > 1 ? b('unhideall', 'Alle wieder einblenden', 'eye', 'text-button center') : ''}`
    : `<p>Noch keine. Im Rezept blendest du mit ${icon('eyeoff')} aus, was du nicht magst. Hier holst du es zurück.</p>`}</section>`;
}

const pantry = () => `${band('Vorräte', { backTo: 'settings' })}<main>
  <p class="intro-text">Markierte Zutaten stehen im Einkauf unter „Vermutlich im Vorrat“ statt in der Hauptliste.</p>
  ${C.groups.map(g => {
    const list = Object.values(foods).filter(f => f.category === g).sort((a, c) => a.name.localeCompare(c.name, 'de'));
    return list.length ? `<section class="pantry-group"><h2>${g}</h2>${list.map(f => `<label class="switch-row"><span>${esc(f.name)}</span><input type="checkbox" role="switch" data-pantry="${f.id}" ${state.pantry.includes(f.id) ? 'checked' : ''}><span class="switch" aria-hidden="true"></span></label>`).join('')}</section>` : '';
  }).join('')}</main>`;

// ---------------------------------------------------------------- Rendern & Dialoge
function render(reset = false) {
  const y = scrollY, f = document.activeElement?.closest?.('#app [data-action]');
  const same = f && ['action', 'id', 'key'].filter(k => f.dataset[k] !== undefined).map(k => `[data-${k}="${CSS.escape(f.dataset[k])}"]`).join('');
  const views = { home, recipes: allRecipes, recipe: detail, week, shopping, settings, pantry, cook: cookView };
  app.innerHTML = views[route]() + (['recipe', 'cook'].includes(route) ? '' : nav());
  document.body.dataset.route = route;
  scrollTo(0, reset ? 0 : y);
  if (!reset && same) app.querySelector(same)?.focus({ preventScroll: true });
  if (reset && route !== 'cook') { const h = app.querySelector('h1'); h?.setAttribute('tabindex', '-1'); h?.focus({ preventScroll: true }); }
}

function show(html) {
  lastFocus = document.activeElement;
  dialog.innerHTML = `<div class="dialog-head">${b('close', '', 'close', 'icon-button', 'aria-label="Schließen"')}</div>${html}`;
  const h = dialog.querySelector('h2');
  if (h) { h.id = 'dialog-title'; dialog.setAttribute('aria-labelledby', 'dialog-title'); }
  dialog.showModal();
}
function close() { if (dialog.open) { dialog.close(); lastFocus?.focus?.({ preventScroll: true }); } }
const confirmBox = (title, text, action, id = '', extra = '') =>
  show(`<h2>${title}</h2><p>${text}</p>${extra}<div class="toolbar">${b('close', 'Abbrechen', '', 'secondary')}${b(action, 'Bestätigen', 'check', 'primary', did(id))}</div>`);

// Tagestyp nur für heute ändern – der Wochenrhythmus bleibt unberührt
function dayPicker() {
  const cur = today(), fromRhythm = C.rhythmType(state);
  show(`<h2>Was steht heute an?</h2><p>Gilt nur für heute. Morgen geht es wieder nach deinem Rhythmus.</p>
    <div class="day-options">${Object.entries(C.dayTypes).map(([k, t]) => b('setday',
      `<span><b>${t.label}${k === fromRhythm ? ' <em class="override plain">laut Rhythmus</em>' : ''}</b><small>${esc(state.lightMode ? (t.fuel ? 'Normale Version. ' : 'Leicht-Version. ') + t.extra : t.note)}</small></span>${k === cur ? icon('check') : ''}`,
      t.icon, 'setting-link day-option ' + (k === cur ? 'on' : '') + (t.fuel ? ' fuel' : ''), did(k) + ` aria-pressed="${k === cur}"`)).join('')}</div>
    ${b('rhythm', 'Wochenrhythmus bearbeiten', 'calendar', 'text-button center')}`);
}

function itemForm(id) {
  const i = state.extras.find(x => x.id === id);
  show(`<h2>${i ? 'Artikel bearbeiten' : 'Was fehlt noch?'}</h2><form id="item-form" data-id="${esc(i?.id || '')}">
    <label>Artikel<input name="name" list="food-names" value="${esc(i?.name || '')}" maxlength="100" required autocomplete="off"></label>
    <datalist id="food-names">${Object.values(foods).map(f => `<option value="${esc(f.name)}"></option>`).join('')}</datalist>
    <div class="form-row"><label>Menge<input name="quantity" inputmode="decimal" value="${i ? C.qty(i.quantity) : '1'}" required></label>
      <label>Einheit<select name="unit">${C.units.map(u => `<option ${u === (i?.unit || 'Stück') ? 'selected' : ''}>${u}</option>`).join('')}</select></label></div>
    <label>Bereich<select name="category">${C.groups.map(g => `<option ${g === (i?.category || 'Sonstiges') ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
    <p class="error" role="alert"></p><button type="submit" class="primary">${icon('check')}Speichern</button>
    ${i ? b('deleteitem', 'Artikel löschen', 'trash', 'text-button danger', did(i.id)) : ''}</form>`);
}

// ---------------------------------------------------------------- Eigene Version eines Rezepts
// ed.items enthält Mengen in Rezept-Grundmengen; angezeigt wird für ed.s Portionen.
const edNum = q => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2, useGrouping: false }).format(Math.round(q * 100) / 100);
const edLive = () => ed.items.filter(i => !i.zero);

function openEditor() {
  ed = { id: current.id, v: variant, s: servings, items: structuredClone(C.ingredientsOf(current, variant)).map(({ foodId, quantity, unit, replaces }) => ({ foodId, quantity, unit, ...(replaces ? { replaces } : {}) })) };
  show(`<div id="editor">${editorHtml()}</div>`);
}

function edPreview() {
  const r = R[ed.id], a = C.nutrients(B[ed.id], foods, ed.v), n = C.nutrients({ ...r, ingredients: edLive(), light: null }, foods, 'normal');
  return [['kcal', 'kcal', ''], ['protein', 'Protein', ' g'], ['carbs', 'Kohlenh.', ' g'], ['fat', 'Fett', ' g']].map(([k, l, u]) => {
    const d = num(n[k]) - num(a[k]);
    return `<div><b>${num(n[k])}<small>${u}</small></b><span>${l}</span>${d ? `<em>${d > 0 ? '+' : ''}${d}</em>` : ''}</div>`;
  }).join('');
}

function editorHtml() {
  const r = R[ed.id], k = ed.s / r.baseServings, orig = new Map(C.ingredientsOf(B[ed.id], ed.v).map(i => [i.foodId, i]));
  const used = new Set(ed.items.map(i => i.foodId)), light = ed.v === 'light';
  const options = C.groups.map(g => {
    const l = Object.values(foods).filter(f => f.category === g && !used.has(f.id)).sort((a, c) => a.name.localeCompare(c.name, 'de'));
    return l.length ? `<optgroup label="${g}">${l.map(f => `<option value="${f.id}">${esc(f.name)}</option>`).join('')}</optgroup>` : '';
  }).join('');
  return `<h2>Deine Version</h2>
    <p>${light ? 'Leicht-Version' : 'Normale Version'} von <b>${esc(r.title)}</b>. Trag die Mengen ein, die du wirklich nimmst. <b>0</b> lässt eine Zutat weg.</p>
    <div class="ed-portions"><span>Mengen für</span><div class="stepper">${b('edminus', '', 'minus', 'icon-button', 'aria-label="Weniger Portionen" ' + (ed.s === 1 ? 'disabled' : ''))}<span aria-live="polite"><b>${ed.s}</b> ${ed.s === 1 ? 'Portion' : 'Portionen'}</span>${b('edplus', '', 'plus', 'icon-button', 'aria-label="Mehr Portionen" ' + (ed.s === 12 ? 'disabled' : ''))}</div></div>
    <div class="nutrition ed-preview" id="ed-preview" aria-live="polite">${edPreview()}</div>
    <p class="footnote left">Pro Portion, mit Abweichung zum Original</p>
    <ul class="ed-list">${ed.items.map((i, n) => {
      const f = foods[i.foodId], o = orig.get(i.foodId);
      const val = i.raw !== undefined ? i.raw : i.zero ? '0' : edNum(i.quantity * k);
      return `<li class="${i.zero ? 'off' : ''}"><label for="ed-${n}"><span>${esc(f.name)}</span><small>${o ? `Original: ${edNum(o.quantity * k)} ${o.unit}` : 'von dir ergänzt'}</small></label>
        <span class="ed-qty"><input id="ed-${n}" data-ed="${n}" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="${esc(val)}" ${i.raw !== undefined ? 'aria-invalid="true"' : ''}><span>${i.unit}</span></span>
        ${b('edremove', '', 'trash', 'icon-button sm', `data-n="${n}" aria-label="${esc(f.name)} entfernen"`)}</li>`;
    }).join('')}</ul>
    ${options ? `<label class="ed-add">${icon('plus')}<select id="ed-food" aria-label="Zutat hinzufügen"><option value="">Zutat hinzufügen …</option>${options}</select></label>` : ''}
    <p class="error" role="alert" id="ed-error"></p>
    <div class="toolbar">${b('close', 'Abbrechen', '', 'secondary')}${b('edsave', 'Speichern', 'check', 'primary')}</div>
    ${C.isMine(r, ed.v) ? b('edreset', 'Original wiederherstellen', 'shuffle', 'text-button center') : ''}
    <p class="footnote left">Nährwerte, Einkaufsliste und Kochmodus rechnen ab jetzt mit deinen Mengen. Die Kochschritte bleiben wie im Original. Gilt nur für die ${light ? 'Leicht-Version' : 'normale Version'} – die andere kannst du separat anpassen.</p>`;
}

function redrawEditor(focus) {
  const el = dialog.querySelector('#editor');
  if (!el) return;
  const y = dialog.scrollTop;
  el.innerHTML = editorHtml();
  dialog.scrollTop = y;
  if (focus) { const f = dialog.querySelector(focus); f?.focus(); f?.select?.(); }
}

async function saveEditor() {
  const err = dialog.querySelector('#ed-error');
  if (ed.items.some(i => i.raw !== undefined)) { err.textContent = 'Bitte nur Zahlen eintragen, z. B. 60 oder 1,5.'; dialog.querySelector('[aria-invalid="true"]')?.focus(); return; }
  const list = edLive().map(({ foodId, quantity, unit, replaces }) => ({ foodId, quantity: Math.round(quantity * 1e4) / 1e4, unit, ...(replaces ? { replaces } : {}) }));
  if (!list.length) { err.textContent = 'Mindestens eine Zutat muss bleiben.'; return; }
  const { id, v } = ed, same = C.sameList(list, C.ingredientsOf(B[id], v));
  close(); ed = null;
  if (await change(s => {
    const c = { ...(s.custom[id] || {}) };
    if (same) delete c[v]; else c[v] = list;
    if (c.normal || c.light) s.custom[id] = c; else delete s.custom[id];
  }, { undo: true })) toast(same ? 'Entspricht dem Original.' : 'Deine Version ist gespeichert.', true);
}

async function restore(text) {
  try {
    if (text.length > 2e6) throw Error('Datei zu groß');
    let raw;
    try { raw = JSON.parse(text); } catch { throw Error('Die Datei ist kein gültiges Tischzeit-Backup.'); }
    pendingRestore = C.normalize(raw, foods, baseRecipes.map(r => r.id));
    const v1 = (raw.state || raw).version === 1, nc = Object.keys(pendingRestore.custom).length;
    show(`<h2>Backup übernehmen?</h2><p>${pendingRestore.favorites.length} Favoriten, ${pendingRestore.plan.length} Wochengerichte, ${pendingRestore.extras.length} eigene Einkaufsartikel, ${pendingRestore.hidden.length} ausgeblendete Rezepte, ${Object.keys(pendingRestore.history).length} gekochte Rezepte${nc ? `, ${nc} ${nc === 1 ? 'angepasstes Rezept' : 'angepasste Rezepte'}` : ''}.</p>
      ${v1 ? '<p>Backup der alten Android-App: „Später kochen“ wird zu Favoriten, die alte Einkaufsliste zu eigenen Artikeln.</p>' : ''}<p>Deine aktuellen Einträge werden ersetzt.</p>
      <div class="toolbar">${b('close', 'Abbrechen', '', 'secondary')}${b('restore', 'Übernehmen', 'check', 'primary')}</div>`);
  } catch (e) { toast('Backup nicht geladen: ' + e.message); }
}

function addToWeek(id, s, v) {
  return change(st => {
    const p = st.plan.find(x => x.recipeId === id && !x.cooked);
    if (p) { p.servings = s; p.variant = v; } else st.plan.push({ id: crypto.randomUUID(), recipeId: id, servings: s, variant: v, cooked: false, addedAt: Date.now() });
  }, { undo: true });
}

async function hideRecipe(id, fromWeek) {
  close();
  const leave = route === 'recipe' && current?.id === id;
  if (!await change(s => {
    s.hidden = [...new Set([...s.hidden, id])];
    if (fromWeek) s.plan = s.plan.filter(p => p.recipeId !== id || p.cooked);
  }, { undo: true })) return;
  toast(fromWeek ? 'Ausgeblendet und aus der Woche genommen.' : 'Rezept ausgeblendet.', true);
  if (leave) goBack('recipes');
}

function setCooked(st, planId, on) {
  const p = st.plan.find(x => x.id === planId);
  if (!p || p.cooked === on) return;
  if (on) { p.prev = st.history[p.recipeId] || null; st.history[p.recipeId] = { count: (st.history[p.recipeId]?.count || 0) + 1, lastCooked: Date.now() }; p.cooked = true; }
  else { if (p.prev) st.history[p.recipeId] = p.prev; else delete st.history[p.recipeId]; p.cooked = false; delete p.prev; }
}

function shareText() {
  const main = lines().filter(l => !l.pantry && !l.checked), plan = openPlan();
  let t = 'Einkauf' + (plan.length ? ' für: ' + plan.map(p => R[p.recipeId].title).join(', ') : '') + '\n';
  for (const g of C.groups) {
    const items = main.filter(l => l.category === g);
    if (items.length) t += `\n${g}\n` + items.map(l => `– ${l.name}: ${C.amount(l.quantity, l.unit)}`).join('\n') + '\n';
  }
  return t.trim();
}

// ---------------------------------------------------------------- Events
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const a = el.dataset.action, id = el.dataset.id;
  if (a === 'nav') go(id);
  else if (a === 'back') goBack('recipes');
  else if (a === 'filter') { filters = [id]; query = ''; go('recipes'); }
  else if (a === 'clear' || a === 'togglefilter') {
    filters = a === 'clear' ? [] : filters.includes(id) ? filters.filter(t => t !== id) : [...filters, id];
    const x = document.querySelector('.chips').scrollLeft;
    document.querySelector('#filters').innerHTML = chips();
    document.querySelector('.chips').scrollLeft = x;
    document.querySelector('#results').innerHTML = results();
  }
  else if (a === 'reset') { filters = []; query = ''; render(); }
  else if (a === 'shuffle') { heroId = null; render(); }
  else if (a === 'favorite') {
    const on = !state.favorites.includes(id);
    if (await change(s => { s.favorites = on ? [...s.favorites, id] : s.favorites.filter(x => x !== id); })) toast(on ? 'Als Favorit gemerkt.' : 'Aus Favoriten entfernt.');
  }
  else if (a === 'hide') {
    if (planned(id)) confirmBox('Rezept ausblenden?', `${esc(R[id].title)} steht noch in deiner Woche. Favorit, eigene Version und Kochverlauf bleiben gespeichert.`, 'hide-confirm', id, '<label class="include"><input type="checkbox" id="hide-week" checked>Auch aus der Woche nehmen</label>');
    else await hideRecipe(id, false);
  }
  else if (a === 'hide-confirm') await hideRecipe(id, !!document.querySelector('#hide-week')?.checked);
  else if (a === 'unhide' || a === 'unhideall') {
    if (await change(s => { s.hidden = a === 'unhideall' ? [] : s.hidden.filter(x => x !== id); }, { undo: true })) toast(a === 'unhideall' ? 'Alle Rezepte sind wieder da.' : `${R[id].title} ist wieder da.`, true);
  }
  else if (a === 'quickadd') {
    const open = planned(id);
    if (open) { if (await change(s => { s.plan = s.plan.filter(x => x.id !== open.id); }, { undo: true })) toast(`${R[id].title} aus der Woche genommen.`, true); return; }
    if (await addToWeek(id, R[id].baseServings, prefVariant())) toast(`${R[id].title} ist in deiner Woche.`, true);
  }
  else if (a === 'undo') { if (undoState) { const prev = undoState; undoState = null; await change(s => { for (const k of Object.keys(s)) delete s[k]; Object.assign(s, structuredClone(prev)); }); document.querySelector('#toast').classList.remove('show'); } }
  else if (a === 'variant') { variant = id; render(); }
  else if (a === 'plus' || a === 'minus') { servings = Math.max(1, Math.min(12, servings + (a === 'plus' ? 1 : -1))); render(); }
  else if (a === 'addweek') {
    const p = planned(current.id), same = p && p.servings === servings && p.variant === variant;
    if (same) { go('week'); return; }
    if (await addToWeek(current.id, servings, variant)) toast(p ? 'Woche aktualisiert.' : 'Zur Woche hinzugefügt.', true);
  }
  else if (a === 'startcook') { const p = planned(current.id); go(`cook/${current.id}?v=${variant}&s=${servings}${p && p.servings === servings && p.variant === variant ? '&p=' + p.id : ''}`); }
  else if (a === 'plancook') { const p = state.plan.find(x => x.id === id); go(`cook/${p.recipeId}?p=${p.id}`); }
  else if (a === 'explain') show(`<h2>Wie werden die Werte berechnet?</h2><p>${esc(catalog.nutritionNote)}</p><table><thead><tr><th>Zutat</th><th>kcal / Portion</th></tr></thead><tbody>${C.ingredientsOf(current, variant).map(i => { const f = foods[i.foodId]; return `<tr><td>${esc(f.name)}</td><td>${num(f.per100g.kcal * C.base(i.quantity, i.unit).quantity * f.gramsPerUnit / 100 / current.baseServings)}</td></tr>`; }).join('')}</tbody></table>`);
  else if (a === 'planplus' || a === 'planminus') await change(s => { const p = s.plan.find(x => x.id === id); p.servings = Math.max(1, Math.min(12, p.servings + (a === 'planplus' ? 1 : -1))); });
  else if (a === 'planvariant') await change(s => { const p = s.plan.find(x => x.id === id); p.variant = p.variant === 'light' ? 'normal' : 'light'; });
  else if (a === 'plancooked') { const on = !state.plan.find(x => x.id === id).cooked; if (await change(s => setCooked(s, id, on), { undo: true })) toast(on ? 'Gekocht – guten Appetit!' : 'Wieder als offen markiert.', true); }
  else if (a === 'planremove') { const t = R[state.plan.find(x => x.id === id).recipeId].title; if (await change(s => { s.plan = s.plan.filter(x => x.id !== id); }, { undo: true })) toast(`${t} entfernt.`, true); }
  else if (a === 'finishweek') confirmBox('Woche abschließen?', 'Gekochte Gerichte verlassen den Plan, ihre Häkchen im Einkauf werden zurückgesetzt und abgehakte eigene Artikel gelöscht.', 'finishweek-confirm', '', state.plan.some(p => !p.cooked) ? '<label class="include"><input type="checkbox" id="keep-open" checked>Nicht gekochte Gerichte behalten</label>' : '');
  else if (a === 'finishweek-confirm') {
    const keep = !!document.querySelector('#keep-open')?.checked; close();
    // Was für behaltene Gerichte schon eingekauft ist, bleibt abgehakt, aber nur in der Menge, die sie brauchen
    const needed = new Map(keep ? lines().filter(l => !l.extra).map(l => [l.key, l.quantity]) : []);
    if (await change(s => { s.plan = keep ? s.plan.filter(p => !p.cooked) : []; s.checks = Object.fromEntries(Object.entries(s.checks).filter(([k]) => needed.has(k)).map(([k, v]) => [k, Math.min(v, needed.get(k))])); s.extras = s.extras.filter(x => !x.checked); s.weekStarted = Date.now(); }, { undo: true })) toast('Neue Woche gestartet.', true);
  }
  else if (a === 'checkline') {
    const key = el.dataset.key, l = lines().find(x => x.key === key);
    if (!l) return;
    await change(s => { if (l.extra) { const x = s.extras.find(i => 'x:' + i.id === key); x.checked = !x.checked; } else if (l.checked) delete s.checks[key]; else s.checks[key] = l.quantity; });
  }
  else if (a === 'hidedone') { hideDone = !hideDone; render(); }
  else if (a === 'share') {
    const text = shareText();
    try { if (navigator.share) await navigator.share({ title: 'Einkaufsliste', text }); else { await navigator.clipboard.writeText(text); toast('Liste kopiert.'); } }
    catch (err) { if (err.name !== 'AbortError') { try { await navigator.clipboard.writeText(text); toast('Liste kopiert.'); } catch { toast('Teilen nicht möglich.'); } } }
  }
  else if (a === 'newitem' || a === 'edititem') itemForm(id);
  else if (a === 'deleteitem') { close(); await change(s => { s.extras = s.extras.filter(x => x.id !== id); }); }
  else if (a === 'cleardone') confirmBox('Abgehakte löschen?', 'Abgehakte eigene Artikel werden gelöscht. Zutaten aus Rezepten bleiben, bis du die Woche abschließt.', 'clear-confirm');
  else if (a === 'clear-confirm') { close(); await change(s => { s.extras = s.extras.filter(x => !x.checked); }); }
  else if (a === 'customize') openEditor();
  else if ((a === 'edplus' || a === 'edminus') && ed) { ed.s = Math.max(1, Math.min(12, ed.s + (a === 'edplus' ? 1 : -1))); redrawEditor(); }
  else if (a === 'edremove' && ed) { const n = Number(el.dataset.n); ed.items.splice(n, 1); redrawEditor(ed.items.length ? `#ed-${Math.min(n, ed.items.length - 1)}` : '#ed-food'); }
  else if (a === 'edsave' && ed) await saveEditor();
  else if (a === 'edreset' && ed) {
    const { id, v } = ed; close(); ed = null;
    if (await change(s => { const c = { ...(s.custom[id] || {}) }; delete c[v]; if (c.normal || c.light) s.custom[id] = c; else delete s.custom[id]; }, { undo: true })) toast('Original wiederhergestellt.', true);
  }
  else if (a === 'daypick') dayPicker();
  else if (a === 'setday') {
    close();
    const back = id === C.rhythmType(state);
    heroId = null; heroSeen = new Set();
    if (await change(s => { s.override = back ? null : { date: C.dateKey(), type: id }; }))
      toast(back ? 'Heute wieder wie im Rhythmus.' : `Heute: ${C.dayTypes[id].label}. Gilt nur für heute.`);
  }
  else if (a === 'rhythm') { close(); go('settings'); }
  else if (a === 'theme') await change(s => { s.theme = id; });
  else if (a === 'install') { installEvent?.prompt(); installEvent = null; render(); }
  else if (a === 'close') close();
  else if (a === 'export') {
    const text = JSON.stringify({ app: 'Tischzeit', exportedAt: new Date().toISOString(), state }, null, 2);
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' })), link = document.createElement('a');
    link.href = url; link.download = `Tischzeit-Backup-${new Date().toISOString().slice(0, 10)}.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }
  else if (a === 'import') document.querySelector('#import-file').click();
  else if (a === 'restore') { close(); const next = pendingRestore; pendingRestore = null; if (await change(s => { for (const k of Object.keys(s)) delete s[k]; Object.assign(s, next); })) toast('Backup übernommen.'); }
  else if (a === 'cookclose') goBack('week');
  else if (a === 'cookprev' || a === 'cooknext') { cook.step = Math.max(0, Math.min(C.stepsOf(cook.recipe, cook.variant, cook.servings).length - 1, cook.step + (a === 'cooknext' ? 1 : -1))); render(); }
  else if (a === 'timerstart') {
    const min = Number(el.dataset.min), label = `Schritt ${cook.step + 1}`;
    if (timer && !timer.done) { pendingTimer = { min, label }; confirmBox('Laufenden Timer ersetzen?', `Für „${esc(timer.label)}“ läuft noch ein Timer.`, 'timerreplace'); }
    else startTimer(min, label);
  }
  else if (a === 'timerreplace') { close(); if (pendingTimer) startTimer(pendingTimer.min, pendingTimer.label); pendingTimer = null; }
  else if (a === 'timerstop') { close(); stopTimer(); }
  else if (a === 'cookdone') {
    const c = cook;
    await change(s => {
      if (c.planId) setCooked(s, c.planId, true);
      else s.history[c.recipe.id] = { count: (s.history[c.recipe.id]?.count || 0) + 1, lastCooked: Date.now() };
    }, { redraw: false, undo: true });
    replaceRoute(c.planId ? 'week' : 'recipe/' + c.recipe.id); // ersetzt den Kochmodus im Verlauf, „Zurück“ führt nicht wieder hinein
    toast('Gekocht – guten Appetit!', true);
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'search') { query = e.target.value; document.querySelector('#results').innerHTML = results(); }
  if (e.target.dataset.ed !== undefined && ed) {
    const t = e.target, i = ed.items[Number(t.dataset.ed)], q = C.parseNum(t.value);
    if (!i) return;
    delete i.raw; delete i.zero;
    if (!Number.isFinite(q) || q > 100000) i.raw = t.value;
    else if (q === 0) i.zero = true;
    else i.quantity = q * R[ed.id].baseServings / ed.s;
    t.toggleAttribute('aria-invalid', i.raw !== undefined);
    t.closest('li').classList.toggle('off', !!i.zero);
    dialog.querySelector('#ed-error').textContent = '';
    dialog.querySelector('#ed-preview').innerHTML = edPreview();
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.dataset?.ed !== undefined && ed) { e.preventDefault(); e.target.blur(); }
});

document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'sort') { sort = t.value; document.querySelector('#results').innerHTML = results(); }
  if (t.id === 'ed-food' && t.value && ed) {
    const f = foods[t.value], dq = ['g', 'ml'].includes(f.unit) ? 50 * ed.s : 1;
    ed.items.push({ foodId: f.id, quantity: dq * R[ed.id].baseServings / ed.s, unit: f.unit });
    redrawEditor(`#ed-${ed.items.length - 1}`);
  }
  if (t.dataset.pantry) { const id = t.dataset.pantry, on = t.checked; await change(s => { s.pantry = on ? [...new Set([...s.pantry, id])] : s.pantry.filter(x => x !== id); }, { redraw: false }); }
  if (t.id === 'lightmode') { const on = t.checked; await change(s => { s.lightMode = on; }, { redraw: false }); toast(on ? 'Leicht-Versionen sind jetzt Standard.' : 'Normale Versionen sind wieder Standard.'); }
  if (t.dataset.day) await change(s => { s.rhythm[t.dataset.day] = t.value; }, { redraw: false });
  if (t.id === 'import-file' && t.files[0]) { if (t.files[0].size > 2e6) toast('Datei zu groß.'); else await restore(await t.files[0].text()); t.value = ''; }
  if (t.name === 'name' && t.closest('#item-form')) {
    const f = Object.values(foods).find(x => C.norm(x.name) === C.norm(t.value));
    if (f) { t.form.elements.unit.value = f.unit; t.form.elements.category.value = f.category; }
  }
});

document.addEventListener('submit', async e => {
  if (e.target.id !== 'item-form') return;
  e.preventDefault();
  const form = e.target, v = new FormData(form), q = Number(String(v.get('quantity')).replace(',', '.')), name = String(v.get('name')).trim(), unit = v.get('unit');
  if (!name || !Number.isFinite(q) || q <= 0 || q > 100000) { form.querySelector('.error').textContent = 'Bitte einen Namen und eine gültige Menge angeben (z. B. 1,5).'; return; }
  const f = Object.values(foods).find(x => C.norm(x.name) === C.norm(name)), id = form.dataset.id;
  close();
  if (await change(s => {
    const item = { id: id || crypto.randomUUID(), name, quantity: q, unit, category: f?.category || v.get('category'), checked: false };
    const i = s.extras.findIndex(x => x.id === id);
    if (i >= 0) s.extras[i] = { ...item, checked: s.extras[i].checked }; else s.extras.push(item);
  })) toast('Artikel gespeichert.');
});

// Wischen im Kochmodus
let touchX = null;
document.addEventListener('touchstart', e => { if (route === 'cook' && e.target.closest('.cook-step')) touchX = e.touches[0].clientX; }, { passive: true });
document.addEventListener('touchend', e => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX; touchX = null;
  if (Math.abs(dx) > 60) document.querySelector(`[data-action="${dx < 0 ? 'cooknext' : 'cookprev'}"]`)?.click();
});

document.querySelector('#timer').addEventListener('click', () => {
  if (!timer) return;
  if (timer.done) stopTimer(); else confirmBox('Timer stoppen?', esc(timer.label), 'timerstop');
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && route === 'cook') lockScreen(); });
history.scrollRestoration = 'manual';
window.addEventListener('hashchange', routing);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; if (route === 'settings') render(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => state && theme());

async function boot() {
  try {
    catalog = await (await fetch('catalog.json')).json();
    foods = catalog.foods; baseRecipes = catalog.recipes; B = Object.fromEntries(baseRecipes.map(r => [r.id, r]));
    await open();
    const saved = await read();
    state = saved ? C.normalize(saved, foods, baseRecipes.map(r => r.id)) : C.fresh();
    if (!saved || saved.version !== 2) await write(state);
    rebuild();
    theme(); routing(); loadTimer();
    navigator.storage?.persist?.().catch(() => {});
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      const had = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register('./sw.js').catch(() => {});
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && route !== 'cook') location.reload(); });
    }
  } catch (e) {
    app.innerHTML = `<main class="empty"><h1>Ein kurzer Stopp.</h1><p>Die lokalen Daten konnten nicht geöffnet werden. Es wurde nichts überschrieben.</p><p>${esc(e.message)}</p><button id="retry" class="primary">Erneut versuchen</button></main>`;
    document.querySelector('#retry').onclick = () => location.reload();
  }
}
boot();
