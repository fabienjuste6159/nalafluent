// Écran Progression : verbes maîtrisés, série, points, défis réussis, verbes par boîte.
import { currentStreak, MASTERED_BOX } from '../srs.js';

// ctx : { state, verbs (getter), today() }
export function createProgress(ctx) {
  const root = document.getElementById('progress-body');

  function render() {
    const s = ctx.state;
    const verbs = ctx.verbs;
    const total = verbs.length || 1;
    const boxes = Array(MASTERED_BOX + 1).fill(0); // 0 = pas encore vu
    for (const v of verbs) boxes[s.verbs[v.base]?.box || 0] += 1;
    const streak = currentStreak(s, ctx.today());
    const labels = ['Pas encore vus', 'Boîte 1 · à revoir', 'Boîte 2', 'Boîte 3', 'Boîte 4', 'Boîte 5 · maîtrisés'];
    root.innerHTML = `
      <div class="big-stat">
        <p><b>${boxes[MASTERED_BOX]}</b> / ${verbs.length}</p>
        <span>verbes maîtrisés</span>
        <div class="meter"><i style="width:${(boxes[MASTERED_BOX] / total) * 100}%"></i></div>
      </div>
      <ul class="stats">
        <li><b>${streak}</b><span>jour${streak > 1 ? 's' : ''} de série</span></li>
        <li><b>${s.points}</b><span>points</span></li>
        <li><b>${s.challenges?.done || 0}</b><span>défis réussis</span></li>
      </ul>
      <h3>Tes verbes, boîte par boîte</h3>
      <ul class="boxes">
        ${boxes.map((n, i) => `
          <li class="b${i}"><span class="b-label">${labels[i]}</span>
            <span class="b-bar"><i style="width:${(n / total) * 100}%"></i></span>
            <b class="b-count">${n}</b></li>`).join('')}
      </ul>
      <p class="hint">Bonne réponse : le verbe monte d'une boîte. Erreur : il revient en boîte 1. En boîte 5, il est maîtrisé.</p>
      <button class="big-button" id="progress-list">Voir la liste des verbes</button>`;
  }

  return { render };
}
