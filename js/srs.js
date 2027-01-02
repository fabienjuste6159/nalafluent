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

// Séance du jour : conversation, phrases de grammaire, mots et verbes mélangés, 10 questions, dans un ordre tiré au hasard.
// Chaque sorte de fiche a ses places : 1 verbe, 3 échanges avec Nala, 3 phrases, les mots prennent le reste (au moins 3).
// (Janvier 2027 : place à la pratique, la conversation et les phrases ; avant, 3 verbes, 4 phrases et 3 mots.)
// Dans ses places, une sorte passe d'abord ses révisions, puis au plus 3 nouvelles.
// La première fois qu'une sorte arrive (début du jeu, grammaire ajoutée), ses places sont toutes pour des nouvelles.
// Place restante : les révisions en attente, puis des compléments déjà vus (les plus fragiles d'abord,
// une sorte après l'autre), puis des nouvelles (mots, phrases, verbes).
// rank(mod, item) : ordre des nouveautés, par niveau du jeu (rankFor dans levels.js).
// Chaque fiche : { mod: 'verb' | 'gram' | 'word' | 'talk', item, kind: 'review' | 'new' | 'extra' }.
export const verbKey = (v) => v.base;
export const wordKey = (w) => w.en;
export const gramKey = (g) => g.id;
export const talkKey = (t) => t.id;
export const KEYS = { verb: verbKey, word: wordKey, gram: gramKey, talk: talkKey };
// Où est rangée la progression de chaque sorte de fiche dans la sauvegarde.
export const STORES = { verb: 'verbs', word: 'vocab', gram: 'gram', talk: 'talk' };
const FILL = ['word', 'talk', 'gram', 'verb'];

export function dailyPools(verbs, words, grams = [], talks = []) {
  return [
    { mod: 'verb', list: verbs, slots: 1, maxNew: 1 },
    { mod: 'talk', list: talks, slots: 3, maxNew: 3 },
    { mod: 'gram', list: grams, slots: 3, maxNew: 3 },
    { mod: 'word', list: words, slots: 3, maxNew: 3 },
  ];
}

// pools : [{ mod, list, slots, maxNew }], dans l'ordre. La dernière sorte qui a des fiches prend toute la place restante.
export function pickDaily(pools, state, today, { n = 10, rank = (mod, x) => defaultRank(x), rand = Math.random } = {}) {
  const ps = pools.filter((p) => p.list.length).map((p) => {
    const prog = state[STORES[p.mod]] || {}, key = KEYS[p.mod];
    return {
      ...p, prog, key,
      due: dueItems(p.list, prog, key, today),
      fresh: freshItems(p.list, prog, key, rand, (x) => rank(p.mod, x)),
      first: !p.list.some((x) => prog[key(x)]),
      usedDue: 0, usedNew: 0,
    };
  });
  const picked = [];
  const add = (mod, kind, items) => { for (const item of items) picked.push({ mod, kind, item }); };
  const room = () => Math.max(0, n - picked.length);

  ps.forEach((p, i) => {
    const slots = i === ps.length - 1 ? room() : Math.min(p.slots, room());
    const rev = p.due.slice(0, slots);
    const fresh = p.fresh.slice(0, Math.min(slots - rev.length, p.first ? slots : p.maxNew));
    p.usedDue = rev.length; p.usedNew = fresh.length;
    add(p.mod, 'review', rev); add(p.mod, 'new', fresh);
  });
  for (const p of ps) { const more = p.due.slice(p.usedDue, p.usedDue + room()); p.usedDue += more.length; add(p.mod, 'review', more); }
  // Compléments : les plus fragiles d'abord, une sorte après l'autre.
  const extras = ps.flatMap((p) => extraItems(p.list, p.prog, p.key, today).map((item, i) => ({ mod: p.mod, item, i, box: p.prog[p.key(item)].box })))
    .sort((a, b) => a.box - b.box || a.i - b.i || FILL.indexOf(a.mod) - FILL.indexOf(b.mod));
  for (const x of extras.slice(0, room())) picked.push({ mod: x.mod, kind: 'extra', item: x.item });
  for (const mod of FILL) {
    const p = ps.find((q) => q.mod === mod);
    if (p) add(mod, 'new', p.fresh.slice(p.usedNew, p.usedNew + room()));
  }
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
