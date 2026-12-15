// Répétition espacée : 5 boîtes de Leitner.
// Bonne réponse = boîte suivante, erreur = retour en boîte 1.
// Un verbe vu pour la première fois part de la boîte 1.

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

// Fiche d'un verbe après une réponse.
// extra = question de complément sur un verbe pas encore à réviser : une bonne réponse ne le fait pas monter.
export function record(card, correct, today, extra = false) {
  const c = card ? { ...card } : { box: 1, due: today, seen: 0, wrong: 0 };
  c.seen += 1;
  if (correct) { if (!extra) c.box = Math.min(MASTERED_BOX, c.box + 1); }
  else { c.box = 1; c.wrong += 1; }
  c.lastWrong = !correct;
  c.due = addDays(today, INTERVALS[c.box]);
  return c;
}

// Choisit les verbes de la séance.
// 1. Les verbes à réviser, les ratés d'abord, puis les boîtes les plus basses.
// 2. Au plus 3 verbes nouveaux, niveau 1 d'abord. Première séance : 10 verbes nouveaux pour démarrer.
// 3. S'il reste de la place : des verbes déjà vus mais pas encore à réviser (complément).
export function pickSession(verbs, progress, today, { n = 10, maxNew = 3, rand = Math.random } = {}) {
  const card = (v) => progress[v.base];
  const seen = verbs.filter(card);
  const due = seen
    .filter((v) => card(v).due <= today)
    .sort((a, b) => (card(b).lastWrong ? 1 : 0) - (card(a).lastWrong ? 1 : 0)
      || card(a).box - card(b).box
      || (card(a).due < card(b).due ? -1 : 1));
  const picked = due.slice(0, n).map((verb) => ({ verb, kind: 'review' }));

  const unseen = verbs.filter((v) => !card(v));
  const fresh = [...shuffle(unseen.filter((v) => v.level === 1), rand), ...shuffle(unseen.filter((v) => v.level !== 1), rand)];
  const newLimit = seen.length === 0 ? n : maxNew;
  const room = Math.min(n - picked.length, newLimit);
  picked.push(...fresh.slice(0, room).map((verb) => ({ verb, kind: 'new' })));

  if (picked.length < n) {
    const extra = seen
      .filter((v) => !picked.some((p) => p.verb === v))
      .sort((a, b) => card(a).box - card(b).box || (card(a).due < card(b).due ? -1 : 1));
    picked.push(...extra.slice(0, n - picked.length).map((verb) => ({ verb, kind: 'extra' })));
  }
  // Tout début (moins de 10 verbes déjà vus) : on complète avec des verbes nouveaux.
  if (picked.length < n) picked.push(...fresh.slice(room, room + n - picked.length).map((verb) => ({ verb, kind: 'new' })));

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
