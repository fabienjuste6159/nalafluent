// Niveaux du jeu (1 à 10), dans data/levels.json : chaque niveau réunit des verbes,
// deux thèmes de vocabulaire et un chapitre de grammaire.
// On passe au niveau suivant en réussissant le défi du niveau (12 bonnes réponses sur 15).
import { shuffle } from './srs.js';

export const BOSS_SIZE = 15;
export const BOSS_VERBS = 5;
export const READY_SHARE = 0.8; // part de l'essentiel du niveau à savoir pour que Nala propose le défi
export const bossPass = (n) => Math.ceil(n * 0.8);

// Range chaque verbe et chaque mot dans son niveau (champ gl, « game level »).
// Un thème ou un verbe absent de levels.json va au dernier niveau.
export function assignLevels(levels, verbs, words) {
  const ofVerb = new Map(), ofTheme = new Map();
  for (const l of levels) {
    for (const b of l.verbs || []) ofVerb.set(b, l.n);
    for (const t of l.themes || []) ofTheme.set(t, l.n);
  }
  const last = levels.length ? levels[levels.length - 1].n : 1;
  for (const v of verbs) v.gl = ofVerb.get(v.base) || last;
  for (const w of words) w.gl = ofTheme.get(w.themeId) || last;
}

// L'essentiel d'un niveau : tous ses verbes et les mots de niveau 1 de ses thèmes.
// Les autres mots (« pour aller plus loin ») arrivent ensuite, sans bloquer le passage au niveau suivant.
export const essential = (mod, x) => mod === 'verb' || x.level === 1;

// Ordre des nouveautés pour un élève au niveau L (plus petit = plus tôt, Infinity = pas encore ouvert) :
// 1. l'essentiel du niveau L, 2. l'essentiel des niveaux d'avant qui n'a pas été vu
// (niveau passé par le défi, contenu ajouté depuis), 3. les mots pour aller plus loin.
export function rankFor(L) {
  return (mod, x) => {
    const gl = x.gl || 1;
    if (gl > L) return Infinity;
    const e = essential(mod, x);
    const group = e && gl === L ? 0 : e ? 1 : 2;
    return group * 100000 + gl * 1000 + (x.theme || 0);
  };
}

const cardOf = (state, x) => (x.mod === 'verb' ? state.verbs || {} : state.vocab || {})[x.mod === 'verb' ? x.item.base : x.item.en];

// L'essentiel du niveau L : [{ mod, item }].
export function levelContent(L, verbs, words) {
  return [
    ...verbs.filter((v) => v.gl === L).map((item) => ({ mod: 'verb', item })),
    ...words.filter((w) => w.gl === L && essential('word', w)).map((item) => ({ mod: 'word', item })),
  ];
}

// Où en est l'élève dans son niveau : vus, sus (bonne réponse à la dernière question), prêt pour le défi ?
export function levelStatus(state, L, verbs, words) {
  const items = levelContent(L, verbs, words);
  const seen = items.filter((x) => cardOf(state, x)).length;
  const known = items.filter((x) => (cardOf(state, x)?.box || 0) >= 2).length;
  return { total: items.length, seen, known, ready: items.length > 0 && seen === items.length && known >= READY_SHARE * items.length };
}

// Défi du niveau : 15 questions sur l'essentiel du niveau (5 verbes, 10 mots), au hasard.
export function pickBoss(L, verbs, words, rand = Math.random) {
  const items = levelContent(L, verbs, words);
  const v = shuffle(items.filter((x) => x.mod === 'verb'), rand);
  const w = shuffle(items.filter((x) => x.mod === 'word'), rand);
  const picked = [...v.slice(0, BOSS_VERBS), ...w.slice(0, BOSS_SIZE - Math.min(v.length, BOSS_VERBS))];
  picked.push(...v.slice(BOSS_VERBS, BOSS_VERBS + BOSS_SIZE - picked.length));
  return shuffle(picked.map((x) => ({ ...x, kind: 'review' })), rand);
}

// Défi réussi : niveau suivant, ou parcours terminé après le dernier.
export function levelUp(state, maxLevel) {
  if ((state.level || 1) < maxLevel) state.level = (state.level || 1) + 1;
  else state.finished = true;
}
