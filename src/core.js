// Reine Logik ohne DOM

export const VERSION = '3.0.1';
export const groups = ['Obst & Gemüse', 'Kühlregal', 'Fleisch / Protein', 'Trockenwaren', 'Gewürze', 'Sonstiges'];
export const units = ['g', 'kg', 'ml', 'l', 'Stück', 'Zehe', 'Bund', 'Packung', 'EL', 'TL'];

// Ab diesem Datum gilt ein Rezept als neu (Reihe „Neu dabei“ und Filter „Neu“)
export const NEW_SINCE = '2026-12-01';

export const tags = {
  kraft: 'Nach Krafttraining', lauf: 'Nach dem Lauf', vor: 'Vor dem Training', recovery: 'Ruhetag',
  prep: 'Meal Prep', schnell: 'Wenig Aufwand', comfort: 'Comfort Food', leicht: 'Kleine Mahlzeit',
  protein: 'Proteinreich', carbs: 'Kohlenhydratreich'
};

// Filter in der Rezeptsuche (Reihenfolge = Anzeige)
export const filterDefs = [
  ['favoriten', 'Favoriten'], ['neu', 'Neu'], ['quick', 'Max. 20 Min.'], ['prep', 'Meal Prep'],
  ['protein', 'Proteinreich'], ['vegan', 'Vegan'], ['vegetarisch', 'Vegetarisch'], ['fleisch', 'Fleisch'],
  ['lachs', 'Lachs'], ['fruehstueck', 'Frühstück'], ['kraft', 'Nach Krafttraining'], ['lauf', 'Nach dem Lauf'],
  ['recovery', 'Ruhetag'], ['comfort', 'Comfort Food']
];

// fuel: true -> auch im Abnehm-Modus die normale Version (Läufe kosten zu viel, um dort zu sparen)
// extra: grobe Orientierung, wie viel mehr als an einem Ruhetag gegessen werden sollte
export const dayTypes = {
  ruhe: { label: 'Ruhetag', short: 'Ruhe', icon: 'moon', tags: ['recovery', 'leicht'],
    note: 'Leichtere Gerichte und Recovery-Ideen vorn.', hint: 'Hier spart die Leicht-Version am meisten, ohne dass das Training leidet.',
    extra: 'Grundlinie. Hier darf das Defizit liegen.' },
  lauf: { label: 'Lockerer Lauf', short: 'Lauf', icon: 'run', tags: ['lauf', 'carbs'], fuel: true,
    note: 'Ausgewogene Gerichte mit Kohlenhydraten vorn.', hint: 'Lauftag: normale Version. Der Lauf kostet rund 500 kcal, gespart wird am Ruhetag.',
    extra: 'Etwa +400–500 kcal ggü. Ruhetag, vor allem Kohlenhydrate rund um den Lauf.' },
  intervall: { label: 'Intervalle / Berg', short: 'Tempo', icon: 'bolt', tags: ['lauf', 'carbs'], fuel: true,
    note: 'Gerichte mit Kohlenhydraten vorn.', hint: 'Harte Einheit: Kohlenhydrate heute nicht kürzen, sonst leidet die Qualität.',
    extra: 'Etwa +400–500 kcal ggü. Ruhetag. 1–2 h vorher schnelle Kohlenhydrate.' },
  lang: { label: 'Langer Lauf', short: 'Lang', icon: 'route', tags: ['lauf', 'carbs'], fuel: true,
    note: 'Gerichte mit Kohlenhydraten vorn.', hint: 'Speicher auffüllen – heute lieber die normale Version.',
    extra: 'Etwa +600–800 kcal ggü. Ruhetag, davor und danach Kohlenhydrate.' },
  kraft: { label: 'Krafttraining', short: 'Kraft', icon: 'dumbbell', tags: ['kraft', 'protein'],
    note: 'Proteinreiche Gerichte vorn.', hint: 'Protein zählt – die Leicht-Versionen haben eher mehr davon.',
    extra: 'Etwa +150–250 kcal ggü. Ruhetag, am besten als Protein nach dem Training.' }
};
// Schlüssel = Date.getDay() (0 = Sonntag)
export const defaultRhythm = { 1: 'ruhe', 2: 'intervall', 3: 'kraft', 4: 'ruhe', 5: 'lauf', 6: 'kraft', 0: 'lang' };
export const weekdays = [[1, 'Montag'], [2, 'Dienstag'], [3, 'Mittwoch'], [4, 'Donnerstag'], [5, 'Freitag'], [6, 'Samstag'], [0, 'Sonntag']];

export const fresh = () => ({
  version: 2, theme: 'system', lightMode: false, rhythm: { ...defaultRhythm }, override: null,
  favorites: [], pantry: ['salt', 'blackpepper', 'oil', 'herbs', 'paprika', 'cumin', 'curry', 'cinnamon'], history: {}, plan: [], checks: {}, extras: [], weekStarted: Date.now(),
  custom: {}, hidden: []
});

// Ausgeblendete Rezepte fehlen überall, wo etwas vorgeschlagen oder ausgewählt wird. Daten dazu bleiben erhalten.
export const isHidden = (state, id) => state.hidden.includes(id);
export const visible = (recipes, state) => recipes.filter(r => !isHidden(state, r.id));

export const norm = s => String(s).trim().toLocaleLowerCase('de').replace(/\s+/g, ' ');

const nf = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
const fractions = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
export function qty(n, unit = '') {
  if (['Stück', 'Zehe', 'Bund', 'Packung'].includes(unit)) {
    const whole = Math.floor(n + 1e-9), rest = Math.round((n - whole) * 4) / 4;
    if (rest === 1) return String(whole + 1);
    if (fractions[rest]) return (whole ? whole : '') + fractions[rest];
    return nf.format(Math.round(n * 10) / 10);
  }
  if (unit === 'g' || unit === 'ml') return nf.format(n >= 100 ? Math.round(n / 5) * 5 : Math.round(n));
  return nf.format(n);
}
// Menge + Einheit als Text (große g/ml-Mengen in kg/l)
export function amount(n, unit) {
  if ((unit === 'g' || unit === 'ml') && n >= 1000) return nf.format(Math.round(n / 100) / 10) + '\u202F' + (unit === 'g' ? 'kg' : 'l');
  const plural = { Zehe: 'Zehen', Packung: 'Packungen' };
  return `${qty(n, unit)}\u202F${n > 1 && plural[unit] ? plural[unit] : unit}`;
}

export function base(q, u) {
  const m = { kg: ['g', 1000], l: ['ml', 1000], EL: ['ml', 15], TL: ['ml', 5] };
  return m[u] ? { quantity: q * m[u][1], unit: m[u][0] } : { quantity: q, unit: u };
}

export const ingredientsOf = (r, variant) => (variant === 'light' && r.light ? r.light.ingredients : r.ingredients);
export const scaled = (r, variant, servings) =>
  ingredientsOf(r, variant).map(i => ({ ...i, quantity: i.quantity * servings / r.baseServings }));

// Kochschritte je Version; ml- und g-Angaben im Text werden auf die Portionen umgerechnet
export const scaleText = (text, r, servings) =>
  text.replace(/(\d+) (ml|g)(?![\wäöüß])/g, (_, n, u) => qty(Number(n) * servings / r.baseServings, u) + '\u00A0' + u);
export const stepsOf = (r, variant, servings) =>
  ((variant === 'light' && r.light?.steps) || r.steps).map(t => scaleText(t, r, servings));

export function nutrients(r, foods, variant = 'normal') {
  const n = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const i of ingredientsOf(r, variant)) {
    const f = foods[i.foodId], b = base(i.quantity, i.unit);
    for (const k in n) n[k] += f.per100g[k] * b.quantity * f.gramsPerUnit / 100 / r.baseServings;
  }
  return n;
}

export function dietLabel(r, variant = 'normal') {
  const vegan = variant === 'light' && r.light ? r.light.vegan : r.vegan;
  return vegan ? 'Vegan' : r.diet === 'vegetarisch' ? 'Vegetarisch' : r.diet === 'lachs' ? 'Mit Lachs' : 'Mit Fleisch';
}

// Unterschiede Normal -> Leicht, für die Anzeige
export function lightChanges(r, foods) {
  if (!r.light) return [];
  const out = [], baseMap = new Map(r.ingredients.map(i => [i.foodId, i]));
  for (const i of r.light.ingredients) {
    if (i.replaces) out.push({ type: 'swap', text: `${foods[i.replaces].name} → ${foods[i.foodId].name}` });
    else if (!baseMap.has(i.foodId)) out.push({ type: 'add', text: `+ ${foods[i.foodId].name}` });
    else {
      const b = baseMap.get(i.foodId);
      if (Math.abs(b.quantity - i.quantity) > 1e-6)
        out.push({ type: i.quantity < b.quantity ? 'less' : 'more', text: `${foods[i.foodId].name} ${i.quantity < b.quantity ? 'weniger' : 'mehr'}` });
    }
  }
  const lightIds = new Set(r.light.ingredients.flatMap(i => [i.foodId, i.replaces].filter(Boolean)));
  for (const i of r.ingredients) if (!lightIds.has(i.foodId)) out.push({ type: 'remove', text: `ohne ${foods[i.foodId].name}` });
  return out;
}

// ---------- Eigene Versionen: der Nutzer kann je Rezept und Version die Zutatenliste ändern.
// Gespeichert wird die komplette Liste in Rezept-Grundmengen (baseServings), getrennt nach normal/light.
const dietFrom = (list, foods) => list.some(i => foods[i.foodId]?.kind === 'meat') ? 'fleisch'
  : list.some(i => foods[i.foodId]?.kind === 'fish') ? 'lachs' : 'vegetarisch';
const plantOnly = (list, foods) => !list.some(i => foods[i.foodId]?.kind);

export function applyCustom(base, custom = {}, foods) {
  return base.map(r => {
    const c = custom[r.id];
    if (!c || (!c.normal && !c.light)) return r;
    const out = { ...r, mine: { normal: !!c.normal, light: !!(c.light && r.light) } };
    if (c.normal) {
      out.ingredients = c.normal;
      out.diet = dietFrom(c.normal, foods);
      out.vegan = out.diet === 'vegetarisch' && plantOnly(c.normal, foods);
    }
    if (c.light && r.light) out.light = { ...r.light, ingredients: c.light, vegan: dietFrom(c.light, foods) === 'vegetarisch' && plantOnly(c.light, foods) };
    return out;
  });
}

export const isMine = (r, variant) => !!r.mine?.[variant === 'light' ? 'light' : 'normal'];

export function sameList(a, b) {
  if (a.length !== b.length) return false;
  return a.every((i, n) => i.foodId === b[n].foodId && i.unit === b[n].unit && Math.abs(i.quantity - b[n].quantity) < 1e-6);
}

// Unterschiede eigene Version -> Original, je Zutat: 'mehr' | 'weniger' | 'neu'; dazu entfernte Zutaten
export function mineChanges(list, original) {
  const orig = new Map(original.map(i => [i.foodId, i])), marks = new Map();
  for (const i of list) {
    const o = orig.get(i.foodId);
    if (!o) marks.set(i.foodId, 'von dir');
    else { const a = base(i.quantity, i.unit).quantity, b = base(o.quantity, o.unit).quantity; if (Math.abs(a - b) > 1e-6) marks.set(i.foodId, a > b ? 'mehr' : 'weniger'); }
  }
  const own = new Set(list.map(i => i.foodId));
  return { marks, removed: original.filter(i => !own.has(i.foodId)).map(i => i.foodId) };
}

// Zahl aus einem Eingabefeld ("1,5", " 60 ") -> Number oder NaN
export const parseNum = s => { const t = String(s).trim().replace(',', '.'); return /^\d*\.?\d+$/.test(t) ? Number(t) : NaN; };

function cleanList(v, foods) {
  if (!Array.isArray(v) || !v.length || v.length > 30) return null;
  const seen = new Set(), out = [];
  for (const i of v) {
    if (!i || !isStr(i.foodId) || !foods[i.foodId] || seen.has(i.foodId)) return null;
    if (!Number.isFinite(i.quantity) || i.quantity <= 0 || i.quantity > 100000 || !units.includes(i.unit)) return null;
    seen.add(i.foodId);
    out.push({ foodId: i.foodId, quantity: i.quantity, unit: i.unit, ...(isStr(i.replaces) && foods[i.replaces] ? { replaces: i.replaces } : {}) });
  }
  return out;
}

// Lokales Datum als Schlüssel, z. B. "2026-11-03"
export const dateKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export const rhythmType = (state, date = new Date()) => state.rhythm?.[date.getDay()] || 'ruhe';
// Heute abweichend vom Rhythmus? (gilt nur für den einen Tag)
export const isOverridden = (state, date = new Date()) =>
  !!state.override && state.override.date === dateKey(date) && !!dayTypes[state.override.type];
export const dayType = (state, date = new Date()) => isOverridden(state, date) ? state.override.type : rhythmType(state, date);
export function preferredVariant(state, type) {
  if (!state.lightMode) return 'normal';
  return dayTypes[type]?.fuel ? 'normal' : 'light';
}

const dietFilters = ['vegan', 'vegetarisch', 'fleisch', 'lachs'];
// Ernährungsfilter gelten untereinander als „oder“ (Fleisch + Lachs = beides), alle anderen als „und“
export function matches(r, filters, state, variant = 'normal') {
  const diets = filters.filter(t => dietFilters.includes(t)), isVegan = dietLabel(r, variant) === 'Vegan';
  if (diets.length && !diets.some(t => t === 'vegan' ? isVegan : r.diet === t)) return false;
  return filters.every(t => {
    if (dietFilters.includes(t)) return true;
    if (t === 'favoriten') return state.favorites.includes(r.id);
    if (t === 'neu') return r.addedAt >= NEW_SINCE;
    if (t === 'quick') return r.totalMinutes <= 20;
    if (t === 'prep') return r.mealPrep;
    if (t === 'fruehstueck') return r.meal === 'fruehstueck';
    return r.tags.includes(t);
  });
}

// ---------- Suche: Umlaute, Schreibweisen, gängige Synonyme und kleine Tippfehler
const fold = t => norm(t).replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const loose = t => t.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
const synonyms = {
  moehre: 'karotte', moehren: 'karotte', hackfleisch: 'hack', huhn: 'haehnchen', huehnchen: 'haehnchen', chicken: 'haehnchen',
  eier: 'ei', nudel: 'pasta', nudeln: 'pasta', porree: 'lauch', huettenkaese: 'koerniger',
  champignon: 'pilze', champignons: 'pilze', rind: 'rinder', rindfleisch: 'rinder', fisch: 'lachs', haferflocke: 'hafer', fische: 'lachs'
};
function near(a, b) { // höchstens ein Buchstabe anders, zu viel oder zu wenig
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, diff = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diff > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return diff + (a.length - i) + (b.length - j) <= 1;
}
export function searchText(r, foods) {
  const ids = [...r.ingredients, ...(r.light?.ingredients || [])].map(i => foods[i.foodId].name);
  return fold([r.title, r.description, ...ids].join(' ')).split(/[^a-z0-9]+/).filter(Boolean);
}
// fuzzy: zusätzlich ein Tippfehler je Wort, nur sinnvoll, wenn die genaue Suche nichts findet
export function searchHit(words, query, fuzzy = false) {
  return fold(query).split(/[^a-z0-9]+/).filter(Boolean).every(raw => [raw, synonyms[raw]].filter(Boolean).some(q => {
    const l = loose(q);
    return words.some(w => {
      if (q.length <= 2) return w === q || (q === 'ei' && w === 'eier');
      const lw = loose(w);
      if (lw.startsWith(l) || (l.length >= 4 && lw.includes(l) && !(l === 'lauch' && lw.startsWith('knob')))) return true;
      return fuzzy && l.length >= 5 && l[0] === lw[0] && (near(l, lw) || near(l, lw.slice(0, l.length)));
    });
  }));
}

// Tagesvorschlag: deterministisch pro Tag, bevorzugt passende Tags, lange nicht Gekochtes und Favoriten
export function suggest(recipes, state, seed = 0, date = new Date(), type = dayType(state, date)) {
  const day = Math.floor(date.getTime() / 86400000), want = dayTypes[type]?.tags || [];
  const planned = new Set(state.plan.filter(p => !p.cooked).map(p => p.recipeId));
  const score = r => {
    let n = day + seed * 713;
    for (const c of r.id) n = (Math.imul(n, 31) + c.charCodeAt(0)) | 0;
    const h = state.history[r.id], age = h ? (date.getTime() - h.lastCooked) / 86400000 : 45;
    return Math.abs(n) % 1000 / 1000
      + Math.min(age, 45) / 60
      + (state.favorites.includes(r.id) ? 0.2 : 0)
      + want.filter(t => r.tags.includes(t)).length * 0.25
      - (planned.has(r.id) ? 0.6 : 0)
      - (r.meal === 'fruehstueck' ? 0.5 : 0);
  };
  return [...recipes].sort((a, b) => score(b) - score(a));
}

// ---------- Einkaufsliste: abgeleitet aus Wochenplan + eigene Artikel
export function shoppingLines(state, recipeMap, foods) {
  const map = new Map();
  for (const p of state.plan) {
    if (p.cooked) continue;
    const r = recipeMap[p.recipeId];
    if (!r) continue;
    for (const i of scaled(r, p.variant, p.servings)) {
      const f = foods[i.foodId], b = base(i.quantity, i.unit), key = i.foodId + '|' + b.unit;
      let line = map.get(key);
      if (!line) map.set(key, line = { key, foodId: i.foodId, name: f.name, category: f.category, unit: b.unit, quantity: 0, sources: [], pantry: state.pantry.includes(i.foodId) });
      line.quantity += b.quantity;
      if (!line.sources.includes(r.title)) line.sources.push(r.title);
    }
  }
  const lines = [...map.values()].map(l => ({ ...l, quantity: Math.round(l.quantity * 1000) / 1000, checked: (state.checks[l.key] ?? -1) >= l.quantity - 1e-6, had: state.checks[l.key] || 0 }));
  for (const e of state.extras) lines.push({ ...e, key: 'x:' + e.id, extra: true, sources: [], pantry: false });
  return lines;
}

// Alle Garzeiten eines Schritts in Minuten, bei Spannen die Obergrenze: "3 Minuten … 8–10 Minuten" -> [3, 10]
export function stepTimers(text) {
  const out = [];
  for (const m of text.matchAll(/(\d+)(?:\s*[–-]\s*(\d+))?\s*Min(?:uten|ute|\.)?(?!\s*kürzer)(?![a-zäöü])/g)) out.push(Number(m[2] || m[1]));
  return [...new Set(out)];
}

// ---------- Zustand prüfen / migrieren (v1-Backup der Android-App oder v2)
const isStr = x => typeof x === 'string';
export function normalize(raw, foods, recipeIds) {
  if (!raw || typeof raw !== 'object') throw Error('Unbekanntes Backupformat');
  if (raw.app === 'Tischzeit' && raw.state) raw = raw.state;
  if (![1, 2].includes(raw.version)) throw Error('Unbekannte Backupversion');
  const ids = new Set(recipeIds), s = fresh();
  if (['light', 'dark', 'system'].includes(raw.theme)) s.theme = raw.theme;
  const list = (v, ok) => Array.isArray(v) ? [...new Set(v.filter(x => isStr(x) && ok(x)))] : [];
  s.favorites = list(raw.favorites, x => ids.has(x));
  s.hidden = list(raw.hidden, x => ids.has(x));
  if (Array.isArray(raw.pantry)) s.pantry = list(raw.pantry, x => !!foods[x]);
  if (raw.history && typeof raw.history === 'object' && !Array.isArray(raw.history))
    for (const [k, h] of Object.entries(raw.history))
      if (ids.has(k) && h && Number.isSafeInteger(h.count) && h.count > 0 && Number.isFinite(h.lastCooked)) s.history[k] = { count: h.count, lastCooked: h.lastCooked };
  const item = i => i && isStr(i.name) && i.name.trim() && i.name.length <= 100 && Number.isFinite(i.quantity) && i.quantity > 0 && i.quantity <= 100000 && isStr(i.unit);
  if (raw.version === 1) {
    // "Später kochen" gab es nicht mehr -> als Favorit übernehmen; alte Einkaufsliste -> eigene Artikel
    s.favorites = [...new Set([...s.favorites, ...list(raw.later, x => ids.has(x))])];
    s.extras = (Array.isArray(raw.shopping) ? raw.shopping : []).filter(item).slice(0, 500).map(i => ({
      id: crypto.randomUUID(), name: i.name.trim(), quantity: i.quantity, unit: i.unit,
      category: groups.includes(i.category) ? i.category : 'Sonstiges', checked: !!i.checked
    }));
    return s;
  }
  if (typeof raw.lightMode === 'boolean') s.lightMode = raw.lightMode;
  if (raw.rhythm && typeof raw.rhythm === 'object')
    for (let d = 0; d < 7; d++) if (dayTypes[raw.rhythm[d]]) s.rhythm[d] = raw.rhythm[d];
  if (raw.override && isStr(raw.override.date) && /^\d{4}-\d{2}-\d{2}$/.test(raw.override.date) && dayTypes[raw.override.type])
    s.override = { date: raw.override.date, type: raw.override.type };
  s.plan = (Array.isArray(raw.plan) ? raw.plan : []).filter(p => p && isStr(p.id) && ids.has(p.recipeId)
    && Number.isInteger(p.servings) && p.servings >= 1 && p.servings <= 12).slice(0, 50).map(p => ({
    id: p.id, recipeId: p.recipeId, servings: p.servings, variant: p.variant === 'light' ? 'light' : 'normal',
    cooked: !!p.cooked, addedAt: Number(p.addedAt) || Date.now(), ...(p.prev ? { prev: p.prev } : {})
  }));
  if (raw.checks && typeof raw.checks === 'object')
    for (const [k, v] of Object.entries(raw.checks)) if (isStr(k) && Number.isFinite(v)) s.checks[k] = v;
  s.extras = (Array.isArray(raw.extras) ? raw.extras : []).filter(i => item(i) && isStr(i.id)).slice(0, 500).map(i => ({
    id: i.id, name: i.name.trim(), quantity: i.quantity, unit: i.unit,
    category: groups.includes(i.category) ? i.category : 'Sonstiges', checked: !!i.checked
  }));
  if (Number.isFinite(raw.weekStarted)) s.weekStarted = raw.weekStarted;
  if (raw.custom && typeof raw.custom === 'object' && !Array.isArray(raw.custom))
    for (const [id, c] of Object.entries(raw.custom)) {
      if (!ids.has(id) || !c || typeof c !== 'object') continue;
      const out = {};
      for (const v of ['normal', 'light']) { const l = cleanList(c[v], foods); if (l) out[v] = l; }
      if (out.normal || out.light) s.custom[id] = out;
    }
  return s;
}
