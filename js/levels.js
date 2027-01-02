// Niveaux du jeu (1 à 10), dans data/levels.json : chaque niveau réunit des verbes, deux thèmes de vocabulaire,
// un chapitre de grammaire (data/grammar.json) et deux scènes de conversation (data/conversation.json).
// On passe au niveau suivant en réussissant le défi du niveau (12 bonnes réponses sur 15).
import { shuffle, STORES, KEYS } from './srs.js';

export const BOSS_SIZE = 15;
export const BOSS_VERBS = 5; // sans grammaire : 5 verbes et 10 mots
export const BOSS_MIX = { talk: 4, gram: 4, word: 4, verb: 3 }; // avec la grammaire du niveau (et sa conversation)
export const READY_SHARE = 0.8; // part de l'essentiel du niveau à savoir pour que Nala propose le défi
export const bossPass = (n) => Math.ceil(n * 0.8);

// Range chaque verbe, chaque mot, chaque phrase de grammaire et chaque échange dans son niveau (champ gl, « game level »).
// Un thème, un verbe, un chapitre ou une scène absent de levels.json va au dernier niveau.
export function assignLevels(levels, verbs, words, grams = [], talks = []) {
  const ofVerb = new Map(), ofTheme = new Map(), ofChapter = new Map(), ofScene = new Map();
  for (const l of levels) {
    for (const b of l.verbs || []) ofVerb.set(b, l.n);
    for (const t of l.themes || []) ofTheme.set(t, l.n);
    if (l.grammar) ofChapter.set(l.grammar, l.n);
    for (const s of l.talk || []) ofScene.set(s, l.n);
  }
  const last = levels.length ? levels[levels.length - 1].n : 1;
  for (const v of verbs) v.gl = ofVerb.get(v.base) || last;
  for (const w of words) w.gl = ofTheme.get(w.themeId) || last;
  for (const g of grams) g.gl = ofChapter.get(g.chapter) || last;
  for (const t of talks) t.gl = ofScene.get(t.scene) || last;
}

// L'essentiel d'un niveau : ses verbes, les phrases de son chapitre de grammaire, ses échanges et les mots de niveau 1 de ses thèmes.
// Les autres mots (« pour aller plus loin ») arrivent ensuite, sans bloquer le passage au niveau suivant.
export const essential = (mod, x) => mod !== 'word' || x.level === 1;

// Ordre des nouveautés pour un élève au niveau L (plus petit = plus tôt, Infinity = pas encore ouvert) :
// 1. l'essentiel du niveau L, 2. l'essentiel des niveaux d'avant qui n'a pas été vu
// (niveau passé par le défi, contenu ajouté depuis), 3. les mots pour aller plus loin.
// Dans un niveau : les mots thème par thème, les phrases règle par règle (champ rule du chapitre), les échanges scène par scène.
export function rankFor(L) {
  return (mod, x) => {
    const gl = x.gl || 1;
    if (gl > L) return Infinity;
    const e = essential(mod, x);
    const group = e && gl === L ? 0 : e ? 1 : 2;
    return group * 100000 + gl * 1000 + ((mod === 'gram' ? x.rule : mod === 'talk' ? x.part : x.theme) || 0);
  };
}

const cardOf = (state, x) => (state[STORES[x.mod]] || {})[KEYS[x.mod](x.item)];

// L'essentiel du niveau L : [{ mod, item }].
export function levelContent(L, verbs, words, grams = [], talks = []) {
  return [
    ...verbs.filter((v) => v.gl === L).map((item) => ({ mod: 'verb', item })),
    ...grams.filter((g) => g.gl === L).map((item) => ({ mod: 'gram', item })),
    ...talks.filter((t) => t.gl === L).map((item) => ({ mod: 'talk', item })),
    ...words.filter((w) => w.gl === L && essential('word', w)).map((item) => ({ mod: 'word', item })),
  ];
}

// Où en est l'élève dans son niveau : vus, sus (bonne réponse à la dernière question), prêt pour le défi ?
export function levelStatus(state, L, verbs, words, grams = [], talks = []) {
  const items = levelContent(L, verbs, words, grams, talks);
  const seen = items.filter((x) => cardOf(state, x)).length;
  const known = items.filter((x) => (cardOf(state, x)?.box || 0) >= 2).length;
  return { total: items.length, seen, known, ready: items.length > 0 && seen === items.length && known >= READY_SHARE * items.length };
}

// Défi du niveau : 15 questions sur l'essentiel du niveau, au hasard : 4 échanges, 4 phrases, 4 mots et 3 verbes
// (5 verbes et 10 mots si le niveau n'a pas encore sa grammaire). S'il en manque d'une sorte, les autres complètent.
export function pickBoss(L, verbs, words, grams = [], rand = Math.random, talks = []) {
  const items = levelContent(L, verbs, words, grams, talks);
  const mix = items.some((x) => x.mod === 'gram') ? BOSS_MIX : { verb: BOSS_VERBS, word: BOSS_SIZE - BOSS_VERBS };
  const pools = Object.keys(mix).map((mod) => shuffle(items.filter((x) => x.mod === mod), rand));
  const quota = Object.values(mix);
  const picked = pools.flatMap((p, i) => p.slice(0, quota[i]));
  picked.push(...shuffle(pools.flatMap((p, i) => p.slice(quota[i])), rand).slice(0, BOSS_SIZE - picked.length));
  return shuffle(picked.map((x) => ({ ...x, kind: 'review' })), rand);
}

// Défi réussi : niveau suivant, ou parcours terminé après le dernier.
export function levelUp(state, maxLevel) {
  if ((state.level || 1) < maxLevel) state.level = (state.level || 1) + 1;
  else state.finished = true;
}
