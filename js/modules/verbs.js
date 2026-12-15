// Quiz des verbes irréguliers : séance du jour (saisie, QCM, écoute) et mode Liste.
import { pickSession, record, shuffle, MASTERED_BOX } from '../srs.js';
import { speak } from '../speech.js';

// ---------- Logique, sans écran (testée dans tests.html) ----------

export function normalize(s) {
  return String(s ?? '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
}

// Vrai si la saisie est une forme acceptée. Ignore majuscules et espaces en trop,
// accepte « to » devant la base, et les deux formes ensemble (« learnt / learned », « was were »).
export function checkForm(input, accepted, { isBase = false } = {}) {
  let s = normalize(input);
  if (isBase) s = s.replace(/^to /, '');
  const parts = s.split(/\s*\/\s*|\s*,\s*|\s+or\s+|\s+ou\s+|\s+/).filter(Boolean);
  return parts.length > 0 && parts.every((p) => accepted.includes(p));
}

// Fautes réalistes : « goed », « cutted », « wented », « goen »…
function doubled(w) { return /(^|[^aeiou])[aeiou][bdgmnprt]$/.test(w) ? w + w.slice(-1) : w; }
function ed(w) {
  if (w.endsWith('e')) return w + 'd';
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ied';
  return doubled(w) + 'ed';
}
function en(w) { return w.endsWith('e') ? w + 'n' : doubled(w) + 'en'; }

// 4 propositions : la bonne réponse et 3 pièges (jamais une autre forme correcte).
export function qcmOptions(verb, which, allVerbs, rand = Math.random) {
  const accepted = verb[which];
  const other = which === 'preterit' ? verb.participle : verb.preterit;
  const candidates = [ed(verb.base), ...other, ed(verb.preterit[0]), verb.base, en(verb.base), en(verb.preterit[0])];
  const traps = [];
  for (const c of candidates) if (!accepted.includes(c) && !traps.includes(c)) traps.push(c);
  const pool = shuffle(allVerbs.flatMap((v) => v[which]), rand);
  while (traps.length < 3 && pool.length) {
    const c = pool.pop();
    if (!accepted.includes(c) && !traps.includes(c)) traps.push(c);
  }
  return shuffle([accepted[0], ...traps.slice(0, 3)], rand);
}

// Écoute : Nala dit une forme (prétérit ou participe différent de la base), l'élève choisit le verbe.
export function listenable(verb) {
  return !verb.noListening && [...verb.preterit, ...verb.participle].some((f) => f !== verb.base);
}
export function listenQuestion(verb, allVerbs, rand = Math.random) {
  const forms = [...new Set([...verb.preterit, ...verb.participle])].filter((f) => f !== verb.base);
  const heard = forms[Math.floor(rand() * forms.length)];
  const others = shuffle(allVerbs.filter((v) => v !== verb && ![v.base, ...v.preterit, ...v.participle].includes(heard)), rand);
  return { heard, options: shuffle([verb, ...others.slice(0, 3)], rand) };
}

// Types de questions : écoute 25 % (si la voix est disponible), puis saisie ou QCM.
// Un verbe nouveau n'a pas de saisie : on le découvre d'abord par QCM ou à l'écoute.
export function buildQuestions(items, allVerbs, { canListen = true, rand = Math.random } = {}) {
  return items.map((item) => {
    const r = rand();
    if (canListen && r < 0.25 && listenable(item.verb)) return { ...item, type: 'listen', ...listenQuestion(item.verb, allVerbs, rand) };
    if (item.kind !== 'new' && r < 0.65) return { ...item, type: 'type' };
    const which = rand() < 0.5 ? 'preterit' : 'participle';
    return { ...item, type: 'qcm', which, options: qcmOptions(item.verb, which, allVerbs, rand) };
  });
}

export const formsText = (v) => `${v.base} · ${v.preterit.join(' / ')} · ${v.participle.join(' / ')}`;
export const formsSpeech = (v) => `${v.base}, ${v.preterit.join(' or ')}, ${v.participle.join(' or ')}.`;

// ---------- Écrans ----------

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const POINTS_PER_ANSWER = 10;
const FIELD_ATTRS = 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';
const LABEL = { preterit: 'Prétérit', participle: 'Participe passé' };

// ctx : { verbs, state, save, nala, today(), canListen(), onExit(), onFinish(result) }
export function createVerbs(ctx) {
  const card = document.getElementById('question');
  const bar = document.getElementById('progress-bar');
  const counter = document.getElementById('progress-text');
  let session = null;

  function start() {
    const items = pickSession(ctx.verbs, ctx.state.verbs, ctx.today());
    session = { questions: buildQuestions(items, ctx.verbs, { canListen: ctx.canListen() }), i: 0, good: 0 };
    show();
  }

  function show() {
    const q = session.questions[session.i];
    const n = session.questions.length;
    bar.style.width = `${(session.i / n) * 100}%`;
    counter.textContent = `${session.i + 1}/${n}`;
    ctx.nala.listen(false);
    if (q.type === 'type') showType(q);
    else if (q.type === 'qcm') showQcm(q);
    else showListen(q);
  }

  // Saisie : les 3 formes à partir du verbe en français.
  function showType(q) {
    const v = q.verb;
    card.innerHTML = `
      <p class="q-label">Les 3 formes de</p>
      <p class="q-word">${esc(v.fr)}</p>
      <form class="type-form" novalidate>
        ${['base', 'preterit', 'participle'].map((k, i) => `
          <label><span>${k === 'base' ? 'Base' : LABEL[k]}</span>
            <input name="${k}" type="text" inputmode="text" ${FIELD_ATTRS} enterkeyhint="${i < 2 ? 'next' : 'done'}"></label>`).join('')}
        <button class="big-button" type="submit">Valider</button>
      </form>`;
    ctx.nala.say('Write the three forms!', `Écris les 3 formes de « ${v.fr} ».`);
    const form = card.querySelector('form');
    const inputs = [...form.querySelectorAll('input')];
    inputs.forEach((input, i) => input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && i < 2) { e.preventDefault(); inputs[i + 1].focus(); }
    }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = {
        base: checkForm(form.base.value, [v.base], { isBase: true }),
        preterit: checkForm(form.preterit.value, v.preterit),
        participle: checkForm(form.participle.value, v.participle),
      };
      inputs.forEach((input) => { input.classList.add(ok[input.name] ? 'good' : 'bad'); input.readOnly = true; input.blur(); });
      form.querySelector('button').remove();
      answer(q, ok.base && ok.preterit && ok.participle);
    });
  }

  // QCM : prétérit ou participe passé, 4 propositions dont des pièges.
  function showQcm(q) {
    const v = q.verb;
    card.innerHTML = `
      <p class="q-label">${LABEL[q.which]} de</p>
      <p class="q-word">to ${esc(v.base)} <small>(${esc(v.fr)})</small></p>
      <div class="options">${q.options.map((o) => `<button class="option" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    ctx.nala.say(`${q.which === 'preterit' ? 'Past tense' : 'Past participle'} of to ${v.base}?`, `${LABEL[q.which]} de « to ${v.base} » ?`);
    card.querySelector('.options').addEventListener('click', (e) => {
      const btn = e.target.closest('.option');
      if (!btn || card.querySelector('.option[disabled]')) return;
      const ok = v[q.which].includes(btn.dataset.o);
      card.querySelectorAll('.option').forEach((b) => {
        b.disabled = true;
        if (v[q.which].includes(b.dataset.o)) b.classList.add('good');
      });
      if (!ok) btn.classList.add('bad');
      answer(q, ok);
    });
  }

  // Écoute : Nala dit une forme, l'élève choisit le verbe entendu.
  function showListen(q) {
    card.innerHTML = `
      <p class="q-label">Quel verbe entends-tu ?</p>
      <button class="link-button replay" type="button">Réécouter</button>
      <div class="options">${q.options.map((v) => `<button class="option" data-b="${esc(v.base)}">${esc(v.base)}<small>${esc(v.fr)}</small></button>`).join('')}</div>`;
    const play = () => { ctx.nala.listen(false); ctx.nala.say(q.heard, 'Écoute bien…'); };
    play();
    card.querySelector('.replay').addEventListener('click', play);
    card.querySelector('.options').addEventListener('click', (e) => {
      const btn = e.target.closest('.option');
      if (!btn || card.querySelector('.option[disabled]')) return;
      const ok = btn.dataset.b === q.verb.base;
      card.querySelectorAll('.option').forEach((b) => {
        b.disabled = true;
        if (b.dataset.b === q.verb.base) b.classList.add('good');
      });
      if (!ok) btn.classList.add('bad');
      card.querySelector('.replay').remove();
      answer(q, ok, `Tu as entendu « ${q.heard} ».`);
    });
  }

  // Correction immédiate : réaction de Nala, bonne réponse dite et affichée, sauvegarde.
  function answer(q, ok, note = '') {
    const v = q.verb;
    const s = ctx.state;
    s.verbs[v.base] = record(s.verbs[v.base], ok, ctx.today(), q.kind === 'extra');
    if (ok) { session.good += 1; s.points += POINTS_PER_ANSWER; }
    ctx.save();
    try { navigator.vibrate?.(ok ? 20 : [30, 40, 30]); } catch { /* pas de vibration */ }
    if (ok) ctx.nala.happy(formsSpeech(v)); else ctx.nala.encourage(formsSpeech(v));

    const last = session.i === session.questions.length - 1;
    const box = document.createElement('div');
    box.className = `feedback ${ok ? 'good' : 'bad'}`;
    box.innerHTML = `
      <p class="fb-title">${ok ? `Bravo ! +${POINTS_PER_ANSWER} points` : 'Presque ! Retiens bien :'}</p>
      ${note ? `<p class="fb-note">${esc(note)}</p>` : ''}
      <p class="fb-forms">${esc(formsText(v))}</p>
      <p class="fb-fr">${esc(v.fr)}</p>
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
    const result = { good: session.good, total: session.questions.length };
    session = null;
    ctx.onFinish(result);
  }

  // ---------- Mode Liste ----------
  const list = document.getElementById('verb-list');
  let filter = 'all';

  const toReview = (c) => c && (c.lastWrong || c.box <= 1);
  function renderList() {
    const progress = ctx.state.verbs;
    const rows = ctx.verbs.filter((v) => filter === 'all' || toReview(progress[v.base]));
    list.innerHTML = rows.length
      ? rows.map((v) => {
        const box = progress[v.base]?.box || 0;
        const dots = Array.from({ length: MASTERED_BOX }, (_, i) => `<i class="${i < box ? 'on' : ''}"></i>`).join('');
        return `<li><button class="verb-row" data-b="${esc(v.base)}">
          <span class="forms"><b>${esc(v.base)}</b> · ${esc(v.preterit.join(' / '))} · ${esc(v.participle.join(' / '))}</span>
          <span class="fr">${esc(v.fr)}</span>
          <span class="dots" aria-label="Boîte ${box} sur ${MASTERED_BOX}">${dots}</span></button></li>`;
      }).join('')
      : '<li class="empty">Rien à revoir pour l\'instant. Bravo !</li>';
  }
  list.addEventListener('click', (e) => {
    const row = e.target.closest('.verb-row');
    if (!row) return;
    const v = ctx.verbs.find((x) => x.base === row.dataset.b);
    list.querySelectorAll('.playing').forEach((r) => r.classList.remove('playing'));
    row.classList.add('playing');
    const s = ctx.state.settings;
    speak(formsSpeech(v), { lang: s.voice, rate: s.rate, onEnd: () => row.classList.remove('playing') });
  });
  document.getElementById('list-filters').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-f]');
    if (!btn) return;
    filter = btn.dataset.f;
    document.querySelectorAll('#list-filters button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    renderList();
  });

  return { start, renderList, active: () => !!session };
}
