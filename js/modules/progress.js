// Écran Progression : verbes, phrases et mots maîtrisés, série, points, défis réussis, parcours des niveaux, verbes par boîte.
import { currentStreak, MASTERED_BOX } from '../srs.js';
import { levelStatus } from '../levels.js';

const ICON = {
  done: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
  locked: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
};

// ctx : { state, verbs, words, grams, levels (getters), today(), rewardsHTML() }
export function createProgress(ctx) {
  const root = document.getElementById('progress-body');

  function render() {
    const s = ctx.state;
    const verbs = ctx.verbs;
    const total = verbs.length || 1;
    const boxes = Array(MASTERED_BOX + 1).fill(0); // 0 = pas encore vu
    for (const v of verbs) boxes[s.verbs[v.base]?.box || 0] += 1;
    const streak = currentStreak(s, ctx.today());
    const words = ctx.words;
    const vocab = s.vocab || {};
    const wordsMastered = words.filter((w) => (vocab[w.en]?.box || 0) >= MASTERED_BOX).length;
    const grams = ctx.grams;
    const gramsMastered = grams.filter((g) => (s.gram?.[g.id]?.box || 0) >= MASTERED_BOX).length;
    // Parcours : niveaux réussis, niveau en cours (avec ce qui est déjà su), niveaux à venir.
    const themeName = new Map(words.map((w) => [w.themeId, w.themeName]));
    const L = s.level || 1;
    const path = ctx.levels.map((lv) => {
      const state = lv.n < L || (s.finished && lv.n === L) ? 'done' : lv.n === L ? 'current' : 'locked';
      const st = state === 'current' ? levelStatus(s, lv.n, verbs, words, grams) : null;
      const themes = lv.themes.map((t) => themeName.get(t)).filter(Boolean).join(' · ');
      const right = st ? `${st.total ? Math.round((st.known / st.total) * 100) : 0} %` : `<span class="p-cefr">${lv.cefr}</span>`;
      return `<li class="${state}"${state === 'current' ? ' aria-current="step"' : ''}>
        <span class="p-num">${state === 'current' ? lv.n : ICON[state]}</span>
        <span class="p-text"><b>Niveau ${lv.n} · ${lv.name}</b><span>${themes}</span></span>
        <span class="p-right">${right}</span></li>`;
    }).join('');
    const labels = ['Pas encore vus', 'Boîte 1 · à revoir', 'Boîte 2', 'Boîte 3', 'Boîte 4', 'Boîte 5 · maîtrisés'];
    root.innerHTML = `
      <div class="big-stat">
        <p><b>${boxes[MASTERED_BOX]}</b> / ${verbs.length}</p>
        <span>verbes maîtrisés</span>
        <div class="meter"><i style="width:${(boxes[MASTERED_BOX] / total) * 100}%"></i></div>
      </div>
      ${words.length ? `<div class="big-stat">
        <p><b>${wordsMastered}</b> / ${words.length}</p>
        <span>mots maîtrisés</span>
        <div class="meter"><i style="width:${(wordsMastered / words.length) * 100}%"></i></div>
      </div>` : ''}
      ${grams.length ? `<div class="big-stat">
        <p><b>${gramsMastered}</b> / ${grams.length}</p>
        <span>phrases maîtrisées</span>
        <div class="meter"><i style="width:${(gramsMastered / grams.length) * 100}%"></i></div>
      </div>` : ''}
      <ul class="stats">
        <li><b>${streak}</b><span>jour${streak > 1 ? 's' : ''} de série</span></li>
        <li><b>${s.points}</b><span>points</span></li>
        <li><b>${s.challenges?.done || 0}</b><span>défis réussis</span></li>
      </ul>
      ${ctx.rewardsHTML?.() || ''}
      ${path ? `<h3>Ton parcours</h3><ol class="path">${path}</ol>` : ''}
      <h3>Tes verbes, boîte par boîte</h3>
      <ul class="boxes">
        ${boxes.map((n, i) => `
          <li class="b${i}"><span class="b-label">${labels[i]}</span>
            <span class="b-bar"><i style="width:${(n / total) * 100}%"></i></span>
            <b class="b-count">${n}</b></li>`).join('')}
      </ul>
      <p class="hint">Bonne réponse : le verbe monte d'une boîte. Erreur : il revient en boîte 1. En boîte 5, il est maîtrisé.</p>`;
  }

  return { render };
}
