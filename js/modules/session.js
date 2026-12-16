// Séance du jour : 10 questions qui mélangent verbes irréguliers et vocabulaire du niveau de l'élève.
// Défi du niveau : 15 questions sur l'essentiel du niveau, pour passer au suivant.
// Le choix des fiches est dans srs.js (pickDaily) et levels.js (pickBoss), les questions dans verbs.js et vocab.js.
import { pickDaily, record, verbKey, wordKey } from '../srs.js';
import { rankFor, pickBoss, bossPass } from '../levels.js';
import { verbQuestion, renderVerb, verbAnswer, esc } from './verbs.js';
import { wordQuestion, renderWord, wordAnswer } from './vocab.js';

export const POINTS_PER_ANSWER = 10;

// Une question par fiche choisie (mod 'verb' ou 'word').
export function buildDaily(items, verbs, words, opts = {}) {
  return items.map((x) => (x.mod === 'verb' ? verbQuestion(x, verbs, opts) : wordQuestion(x, words, opts)));
}

// ctx : { verbs, words (getters), state, save, nala, today(), canListen(), onFinish({ good, total, boss }) }
export function createSession(ctx) {
  const card = document.getElementById('question');
  const bar = document.getElementById('progress-bar');
  const counter = document.getElementById('progress-text');
  let session = null;

  // boss : défi du niveau en cours.
  function start({ boss = false } = {}) {
    const level = ctx.state.level || 1;
    const items = boss ? pickBoss(level, ctx.verbs, ctx.words)
      : pickDaily(ctx.verbs, ctx.words, ctx.state, ctx.today(), { rank: rankFor(level) });
    session = { questions: buildDaily(items, ctx.verbs, ctx.words, { canListen: ctx.canListen() }), i: 0, good: 0, boss };
    const n = session.questions.length;
    document.getElementById('boss-tag').textContent = boss ? `Défi du niveau ${level} · ${bossPass(n)} sur ${n} pour passer` : '';
    show();
  }

  function show() {
    const q = session.questions[session.i];
    const n = session.questions.length;
    bar.style.width = `${(session.i / n) * 100}%`;
    counter.textContent = `${session.i + 1}/${n}`;
    ctx.nala.listen(false);
    const done = (ok, note) => answer(q, ok, note);
    if (q.mod === 'verb') renderVerb(card, q, ctx.nala, done);
    else renderWord(card, q, ctx.nala, done);
  }

  // Correction immédiate : réaction de Nala, bonne réponse dite et affichée, sauvegarde.
  function answer(q, ok, note = '') {
    const s = ctx.state;
    if (!s.vocab) s.vocab = {};
    const store = q.mod === 'verb' ? s.verbs : s.vocab;
    const key = q.mod === 'verb' ? verbKey(q.item) : wordKey(q.item);
    store[key] = record(store[key], ok, ctx.today(), q.kind === 'extra');
    if (ok) { session.good += 1; s.points += POINTS_PER_ANSWER; }
    ctx.save();
    try { navigator.vibrate?.(ok ? 20 : [30, 40, 30]); } catch { /* pas de vibration */ }
    const a = q.mod === 'verb' ? verbAnswer(q.item) : wordAnswer(q.item);
    if (ok) ctx.nala.happy(a.speech); else ctx.nala.encourage(a.speech);

    const last = session.i === session.questions.length - 1;
    const lang = a.lang ? ` lang="${a.lang}"` : '';
    const box = document.createElement('div');
    box.className = `feedback ${ok ? 'good' : 'bad'}`;
    box.innerHTML = `
      <p class="fb-title">${ok ? `Bravo ! +${POINTS_PER_ANSWER} points` : 'Presque ! Retiens bien :'}</p>
      ${note ? `<p class="fb-note">${esc(note)}</p>` : ''}
      <p class="fb-forms"${lang}>${esc(a.main)}</p>
      <p class="fb-fr">${esc(a.fr)}</p>
      ${a.example ? `<p class="fb-example" lang="en">${esc(a.example)}</p>` : ''}
      ${a.note ? `<p class="fb-tip">${esc(a.note)}</p>` : ''}
      <button class="big-button next" type="button">${last ? 'Terminer' : 'Suivant'}</button>`;
    card.append(box);
    bar.style.width = `${((session.i + 1) / session.questions.length) * 100}%`;
    const next = box.querySelector('.next');
    next.addEventListener('click', () => {
      if (last) return finish();
      session.i += 1;
      show();
      card.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
    next.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function finish() {
    const result = { good: session.good, total: session.questions.length, boss: session.boss };
    session = null;
    ctx.onFinish(result);
  }

  return { start, active: () => !!session };
}
