// Séance du jour : 10 questions qui mélangent conversation, phrases de grammaire, vocabulaire et verbes irréguliers du niveau de l'élève.
// Défi du niveau : 15 questions sur l'essentiel du niveau, pour passer au suivant.
// Le choix des fiches est dans srs.js (pickDaily) et levels.js (pickBoss), les questions dans verbs.js, grammar.js, vocab.js et talk.js.
import { pickDaily, dailyPools, record, STORES, KEYS } from '../srs.js';
import { rankFor, pickBoss, bossPass } from '../levels.js';
import { verbQuestion, renderVerb, verbAnswer, esc } from './verbs.js';
import { wordQuestion, renderWord, wordAnswer } from './vocab.js';
import { gramQuestion, renderGram, gramAnswer } from './grammar.js';
import { talkQuestion, renderTalk, talkAnswer } from './talk.js';
import { frenchSpaces } from '../avatar.js';

// Texte français : espaces insécables avant ? ! : ; pour ne pas laisser la ponctuation seule en début de ligne.
const fr = (t) => esc(frenchSpaces(t));

export const POINTS_PER_ANSWER = 10;

// Une question par fiche choisie (mod 'verb', 'gram', 'word' ou 'talk').
export function buildDaily(items, verbs, words, opts = {}) {
  return items.map((x) => (x.mod === 'verb' ? verbQuestion(x, verbs, opts)
    : x.mod === 'gram' ? gramQuestion(x, opts) : x.mod === 'talk' ? talkQuestion(x, opts) : wordQuestion(x, words, opts)));
}
const RENDER = { verb: renderVerb, word: renderWord, gram: renderGram, talk: renderTalk };

// ctx : { verbs, words, grams, talks (getters), state, save, nala, today(), canListen(), canSpeak(), canMic(), micFailed(code),
//         onFinish({ good, total, boss }) }
export function createSession(ctx) {
  const card = document.getElementById('question');
  const bar = document.getElementById('progress-bar');
  const counter = document.getElementById('progress-text');
  let session = null;

  // boss : défi du niveau en cours.
  function start({ boss = false } = {}) {
    const level = ctx.state.level || 1;
    const talks = ctx.talks || [];
    const items = boss ? pickBoss(level, ctx.verbs, ctx.words, ctx.grams, Math.random, talks)
      : pickDaily(dailyPools(ctx.verbs, ctx.words, ctx.grams, talks), ctx.state, ctx.today(), { rank: rankFor(level) });
    // Pas d'exercice à voix haute dans le défi du niveau : l'élève s'y noterait lui-même.
    const canSpeak = !boss && !!ctx.canSpeak?.();
    session = { questions: buildDaily(items, ctx.verbs, ctx.words, { canListen: ctx.canListen(), canSpeak }), i: 0, good: 0, boss };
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
    const done = (ok, note, opts) => answer(q, ok, note, opts);
    // data-q : la sorte et le type de question (verb:qcm, word:context…), pour le style et les contrôles automatiques.
    card.dataset.q = `${q.mod}:${q.type}`;
    RENDER[q.mod](card, q, ctx.nala, done, { mic: !!ctx.canMic?.(), lang: ctx.state.settings?.voice, noSpeak, micFailed: ctx.micFailed, words: ctx.words });
  }

  // « Je ne peux pas parler maintenant » : plus d'exercice à voix haute aujourd'hui (phrases à dire, à répéter, réponses à Nala).
  function noSpeak() {
    ctx.state.noSpeak = ctx.today();
    ctx.save();
    // La question en cours devient écrite : elle ne compte pas comme une phrase dite (badge « À voix haute »).
    session.questions[session.i].quiet = true;
    const quiet = (x) => ({ item: x.item, kind: x.kind, mod: x.mod });
    session.questions = session.questions.map((x, k) => (k <= session.i ? x
      : x.type === 'speak' && x.mod === 'talk' ? talkQuestion(quiet(x), { canListen: ctx.canListen() })
        : x.type === 'speak' ? gramQuestion(quiet(x), { canListen: ctx.canListen() })
        : x.type === 'repeat' ? wordQuestion(quiet(x), ctx.words, { canListen: ctx.canListen() }) : x));
  }

  // Correction immédiate : réaction de Nala, bonne réponse dite et affichée, sauvegarde.
  // opts.selfCheck : l'élève s'est noté après avoir écouté Nala, elle ne redit pas la phrase.
  function answer(q, ok, note = '', opts = {}) {
    const s = ctx.state;
    if (!s[STORES[q.mod]]) s[STORES[q.mod]] = {};
    const store = s[STORES[q.mod]];
    const key = KEYS[q.mod](q.item);
    store[key] = record(store[key], ok, ctx.today(), q.kind === 'extra');
    if (ok) { session.good += 1; s.points += POINTS_PER_ANSWER; }
    if (ok && !q.quiet && (q.type === 'speak' || q.type === 'repeat')) s.spoken = (s.spoken || 0) + 1;
    ctx.save();
    try { navigator.vibrate?.(ok ? 20 : [30, 40, 30]); } catch { /* pas de vibration */ }
    const a = q.mod === 'verb' ? verbAnswer(q.item) : q.mod === 'gram' ? gramAnswer(q.item, { ok, kind: q.kind })
      : q.mod === 'talk' ? talkAnswer(q.item, { ok, kind: q.kind }) : wordAnswer(q.item, q.type);
    const speech = opts.selfCheck ? '' : a.speech;
    if (ok) ctx.nala.happy(speech); else ctx.nala.encourage(speech);

    const last = session.i === session.questions.length - 1;
    const lang = a.lang ? ` lang="${a.lang}"` : '';
    const box = document.createElement('div');
    box.className = `feedback ${ok ? 'good' : 'bad'}`;
    box.innerHTML = `
      <p class="fb-title">${fr(ok ? `Bravo ! +${POINTS_PER_ANSWER} points` : 'Presque ! Retiens bien :')}</p>
      ${note ? `<p class="fb-note">${fr(note)}</p>` : ''}
      <p class="fb-forms"${lang}>${esc(a.main)}</p>
      <p class="fb-fr">${fr(a.fr)}</p>
      ${a.example ? `<p class="fb-example" lang="en">${esc(a.example)}</p>` : ''}
      ${a.note ? `<p class="fb-tip">${fr(a.note)}</p>` : ''}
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
