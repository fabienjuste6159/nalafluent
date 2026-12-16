// Répétition espacée : 5 boîtes de Leitner.
// Bonne réponse = boîte suivante, erreur = retour en boîte 1.
// Un verbe ou un mot vu pour la première fois part de la boîte 1.

// Jours avant la prochaine révision, selon la boîte (index 1 à 5).
export const INTERVALS = [0, 0, 2, 4, 7, 14];
export const MASTERED_BOX = 5;

// Date du jour au format AAAA-MM-JJ, en heure locale.
export function todayStr(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function addDays(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  return todayStr(new Date(y, m - 1, d + n));
}
export function daysBetween(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Fiche d'un verbe ou d'un mot après une réponse.
// extra = question de complément sur une fiche pas encore à réviser : une bonne réponse ne le fait pas monter.
export function record(card, correct, today, extra = false) {
  const c = card ? { ...card } : { box: 1, due: today, seen: 0, wrong: 0 };
  c.seen += 1;
  if (correct) { if (!extra) c.box = Math.min(MASTERED_BOX, c.box + 1); }
  else { c.box = 1; c.wrong += 1; }
  c.lastWrong = !correct;
  c.due = addDays(today, INTERVALS[c.box]);
  return c;
}

// Fiches à réviser aujourd'hui : les ratées d'abord, puis les boîtes les plus basses.
function dueItems(list, progress, key, today) {
  const card = (x) => progress[key(x)];
  return list.filter((x) => card(x) && card(x).due <= today)
    .sort((a, b) => (card(b).lastWrong ? 1 : 0) - (card(a).lastWrong ? 1 : 0)
      || card(a).box - card(b).box
      || (card(a).due < card(b).due ? -1 : 1));
}
// Fiches jamais vues, dans l'ordre où on les découvre, donné par rank(x) : plus petit = plus tôt,
// Infinity = pas encore ouverte (niveau pas atteint). Au hasard à l'intérieur d'un même rang.
// Par défaut : le niveau 1 d'abord, thème par thème (champ theme, pour le vocabulaire).
const defaultRank = (x) => (x.level === 1 ? 0 : 1000) + (x.theme || 0);
function freshItems(list, progress, key, rand, rank = defaultRank) {
  const groups = new Map();
  for (const x of list.filter((y) => !progress[key(y)])) {
    const g = rank(x);
    if (g === Infinity) continue;
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(x);
  }
  return [...groups.keys()].sort((a, b) => a - b).flatMap((g) => shuffle(groups.get(g), rand));
}
// Compléments : déjà vues mais pas encore à réviser, les plus fragiles d'abord.
function extraItems(list, progress, key, today) {
  const card = (x) => progress[key(x)];
  return list.filter((x) => card(x) && card(x).due > today)
    .sort((a, b) => card(a).box - card(b).box || (card(a).due < card(b).due ? -1 : 1));
}

// Choisit les fiches d'une séance (verbes seuls).
// 1. Les fiches à réviser, les ratées d'abord, puis les boîtes les plus basses.
// 2. Au plus 3 nouvelles, niveau 1 d'abord. Première séance : que des nouvelles, pour démarrer.
// 3. S'il reste de la place : des fiches déjà vues mais pas encore à réviser (complément).
export function pickSession(list, progress, today, { n = 10, maxNew = 3, key = (x) => x.base, rand = Math.random } = {}) {
  const picked = dueItems(list, progress, key, today).slice(0, n).map((item) => ({ item, kind: 'review' }));
  const fresh = freshItems(list, progress, key, rand);
  const first = !list.some((x) => progress[key(x)]);
  const room = Math.min(n - picked.length, first ? n : maxNew);
  picked.push(...fresh.slice(0, room).map((item) => ({ item, kind: 'new' })));
  picked.push(...extraItems(list, progress, key, today).slice(0, n - picked.length).map((item) => ({ item, kind: 'extra' })));
  // Tout début (moins de n fiches déjà vues) : on complète avec des nouvelles.
  picked.push(...fresh.slice(room, room + n - picked.length).map((item) => ({ item, kind: 'new' })));
  return shuffle(picked, rand);
}

// Séance du jour : verbes et mots mélangés, 10 questions.
// Les verbes prennent au plus 6 places, les mots le reste (au moins 4).
// Au plus 3 verbes nouveaux et 3 mots nouveaux. La première fois, que des nouveaux de niveau 1.
// Place restante : les verbes à réviser en attente, puis des compléments, puis des nouveaux mots.
// rank(mod, item) : ordre des nouveautés, par niveau du jeu (rankFor dans levels.js).
// Chaque fiche : { mod: 'verb' | 'word', item, kind: 'review' | 'new' | 'extra' }.
export const verbKey = (v) => v.base;
export const wordKey = (w) => w.en;
export function pickDaily(verbs, words, state, today, { n = 10, verbSlots = 6, maxNewVerbs = 3, maxNewWords = 3, rank = (mod, x) => defaultRank(x), rand = Math.random } = {}) {
  const pv = state.verbs || {}, pw = state.vocab || {};
  const dueV = dueItems(verbs, pv, verbKey, today), dueW = dueItems(words, pw, wordKey, today);
  const freshV = freshItems(verbs, pv, verbKey, rand, (x) => rank('verb', x));
  const freshW = freshItems(words, pw, wordKey, rand, (x) => rank('word', x));
  const firstV = !verbs.some((v) => pv[verbKey(v)]), firstW = !words.some((w) => pw[wordKey(w)]);
  const picked = [];
  const add = (mod, kind, items) => { for (const item of items) picked.push({ mod, kind, item }); };
  const taken = (item) => picked.some((p) => p.item === item);

  const vRev = dueV.slice(0, verbSlots);
  const vNew = freshV.slice(0, Math.min(verbSlots - vRev.length, firstV ? verbSlots : maxNewVerbs));
  add('verb', 'review', vRev); add('verb', 'new', vNew);
  const wSlots = n - picked.length;
  const wRev = dueW.slice(0, wSlots);
  const wNew = freshW.slice(0, Math.min(wSlots - wRev.length, firstW ? wSlots : maxNewWords));
  add('word', 'review', wRev); add('word', 'new', wNew);

  const room = () => Math.max(0, n - picked.length);
  add('verb', 'review', dueV.slice(vRev.length, vRev.length + room()));
  // Compléments : les plus fragiles d'abord, un mot et un verbe à tour de rôle.
  const extras = [
    ...extraItems(verbs, pv, verbKey, today).map((item, i) => ({ mod: 'verb', item, i, box: pv[verbKey(item)].box })),
    ...extraItems(words, pw, wordKey, today).map((item, i) => ({ mod: 'word', item, i, box: pw[wordKey(item)].box })),
  ].sort((a, b) => a.box - b.box || a.i - b.i || (a.mod === 'word' ? -1 : 1));
  for (const x of extras.slice(0, room())) picked.push({ mod: x.mod, kind: 'extra', item: x.item });
  add('word', 'new', freshW.filter((w) => !taken(w)).slice(0, room()));
  add('verb', 'new', freshV.filter((v) => !taken(v)).slice(0, room()));
  return shuffle(picked, rand);
}

// Série de jours : un jour compte dès qu'une séance est terminée.
export function updateStreak(state, today) {
  if (state.lastDay === today) return;
  state.streak = state.lastDay && daysBetween(state.lastDay, today) === 1 ? state.streak + 1 : 1;
  state.lastDay = today;
}
// Série affichée : 0 si la dernière séance date d'avant-hier ou plus.
export function currentStreak(state, today) {
  if (!state.lastDay) return 0;
  return daysBetween(state.lastDay, today) <= 1 ? state.streak : 0;
}

export function masteredCount(progress) {
  return Object.values(progress).filter((c) => c.box >= MASTERED_BOX).length;
}
