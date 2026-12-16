// Verbes irréguliers : questions (saisie, QCM, écoute) et mode Liste.
// La séance du jour, qui mélange verbes et mots, est dans session.js.
import { shuffle, MASTERED_BOX } from '../srs.js';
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
// items : [{ item: verbe, kind }]
export function buildQuestions(items, allVerbs, { canListen = true, rand = Math.random } = {}) {
  return items.map((x) => verbQuestion(x, allVerbs, { canListen, rand }));
}
export function verbQuestion(x, allVerbs, { canListen = true, rand = Math.random } = {}) {
  const r = rand();
  if (canListen && r < 0.25 && listenable(x.item)) return { ...x, type: 'listen', ...listenQuestion(x.item, allVerbs, rand) };
  if (x.kind !== 'new' && r < 0.65) return { ...x, type: 'type' };
  const which = rand() < 0.5 ? 'preterit' : 'participle';
  return { ...x, type: 'qcm', which, options: qcmOptions(x.item, which, allVerbs, rand) };
}

export const formsText = (v) => `${v.base} · ${v.preterit.join(' / ')} · ${v.participle.join(' / ')}`;
export const formsSpeech = (v) => `${v.base}, ${v.preterit.join(' or ')}, ${v.participle.join(' or ')}.`;

// ---------- Écrans ----------

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const FIELD_ATTRS = 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';
const LABEL = { preterit: 'Prétérit', participle: 'Participe passé' };

// Correction d'un verbe : ce qui s'affiche et ce que Nala dit.
export function verbAnswer(v) {
  return { main: formsText(v), fr: v.fr, speech: formsSpeech(v) };
}

// Affiche une question sur un verbe dans card, puis appelle done(bonne réponse ?, remarque).
export function renderVerb(card, q, nala, done) {
  if (q.type === 'type') showType(card, q, nala, done);
  else if (q.type === 'qcm') showQcm(card, q, nala, done);
  else showListen(card, q, nala, done);
}

// Saisie : les 3 formes à partir du verbe en français.
function showType(card, q, nala, done) {
  const v = q.item;
  card.innerHTML = `
    <p class="q-label">Les 3 formes de</p>
    <p class="q-word">${esc(v.fr)}</p>
    <form class="type-form" novalidate>
      ${['base', 'preterit', 'participle'].map((k, i) => `
        <label><span>${k === 'base' ? 'Base' : LABEL[k]}</span>
          <input name="${k}" type="text" inputmode="text" ${FIELD_ATTRS} enterkeyhint="${i < 2 ? 'next' : 'done'}"></label>`).join('')}
      <button class="big-button" type="submit">Valider</button>
    </form>`;
  nala.say('Write the three forms!', `Écris les 3 formes de « ${v.fr} ».`);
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
    done(ok.base && ok.preterit && ok.participle);
  });
}

// QCM : prétérit ou participe passé, 4 propositions dont des pièges.
function showQcm(card, q, nala, done) {
  const v = q.item;
  card.innerHTML = `
    <p class="q-label">${LABEL[q.which]} de</p>
    <p class="q-word">to ${esc(v.base)} <small>(${esc(v.fr)})</small></p>
    <div class="options">${q.options.map((o) => `<button class="option" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
  nala.say(`${q.which === 'preterit' ? 'Past tense' : 'Past participle'} of to ${v.base}?`, `${LABEL[q.which]} de « to ${v.base} » ?`);
  onOption(card, (o) => v[q.which].includes(o), done);
}

// Écoute : Nala dit une forme, l'élève choisit le verbe entendu.
function showListen(card, q, nala, done) {
  card.innerHTML = `
    <p class="q-label">Quel verbe entends-tu ?</p>
    <button class="link-button replay" type="button">Réécouter</button>
    <div class="options">${q.options.map((v) => `<button class="option" data-o="${esc(v.base)}">${esc(v.base)}<small>${esc(v.fr)}</small></button>`).join('')}</div>`;
  const play = () => { nala.listen(false); nala.say(q.heard, 'Écoute bien…'); };
  play();
  card.querySelector('.replay').addEventListener('click', play);
  onOption(card, (o) => o === q.item.base, (ok) => { card.querySelector('.replay')?.remove(); done(ok, `Tu as entendu « ${q.heard} ».`); });
}

// Propositions à toucher : la bonne s'allume en vert, la mauvaise choisie en orange.
export function onOption(card, isRight, done) {
  card.querySelector('.options').addEventListener('click', (e) => {
    const btn = e.target.closest('.option');
    if (!btn || card.querySelector('.option[disabled]')) return;
    const ok = isRight(btn.dataset.o);
    card.querySelectorAll('.option').forEach((b) => {
      b.disabled = true;
      if (isRight(b.dataset.o)) b.classList.add('good');
    });
    if (!ok) btn.classList.add('bad');
    done(ok);
  });
}

// ---------- Mode Liste ----------
// ctx : { verbs (getter), state }
export function createVerbList(ctx) {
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

  return { renderList };
}
