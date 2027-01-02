// Grammaire et phrases (v3) : que des exercices, un chapitre par niveau (data/grammar.json).
// Les phrases arrivent dans la séance du jour (session.js), mélangées aux verbes et aux mots.
import { shuffle } from '../srs.js';
import { esc, FIELD_ATTRS, onOption } from './verbs.js';
import { frenchSpaces } from '../avatar.js';
import { listenOnce, stopListening, micMessage } from '../speech.js';

// ---------- Logique, sans écran (testée dans tests.html) ----------

// Au-delà, la phrase n'est pas proposée en étiquettes : trop long sur un téléphone.
export const MAX_TILES = 10;
// Mots qui gardent leur majuscule en début de phrase quand on en fait des étiquettes
// (sinon tout commence par une minuscule, pour ne pas trahir le premier mot).
// En ajoutant des phrases, compléter avec les noms propres (vérifié dans tests.html).
export const KEEP_CAPS = ['I', 'Tom', 'Lucy', 'Nala', 'Mum', 'Dad', 'TV', 'T-shirt',
  'English', 'Spanish', 'London', 'Paris', 'New', 'York', 'Scotland', 'England', 'France', 'Spain', 'Italy', 'Greece', 'Japan', 'Canada',
  'Monday', 'Friday', 'Saturday', 'Sundays', 'July', 'December', 'Christmas', 'Easter', 'Halloween',
  'Emma', 'February', 'Brazil', 'China', 'Chinese', 'India', 'Ireland', 'Irish', 'British', 'Switzerland',
  'Year', 'Tuesdays', 'Fridays', 'Oscar', 'November', 'Eve', 'French'];
// Une phrase qui finit par un complément de temps est aussi juste avec le complément devant
// (« Every day my sister plays the piano. », « Last summer we went to Spain. »).
const DAYS = 'Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday';
const TIME_WORDS = `day|morning|afternoon|evening|night|week|weekend|month|year|summer|winter|spring|autumn|time|${DAYS}`;
export const TIME_END = new RegExp('\\s((?:every|last|next|this) (?:' + TIME_WORDS + ')|on (?:' + DAYS + ')s?'
  + '|(?:yesterday|tomorrow)(?: (?:morning|afternoon|evening))?|today|tonight|right now|now|at the moment|at night|at the weekend'
  + '|in the (?:morning|afternoon|evening)|after (?:school|dinner|lunch)'
  + '|(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|a few|\\d+)(?: hundred)? (?:minutes?|hours?|days?|weeks?|months?|years?) ago)$', 'i');
// Pas quand le complément dépend d'un mot devant (« since last week », « until now »).
const TIME_LINKED = ['since', 'until', 'till', 'before', 'after', 'from', 'for', 'of', 'by', 'than', 'during', 'to', 'about'];

// Phrases de data/grammar.json à plat, avec leur chapitre (chapter = identifiant de levels.json),
// le titre du chapitre et le rappel à afficher (tip : celui de la phrase, sinon la ligne de règle indiquée par rule).
export function flattenGrammar(data) {
  return (data?.chapters || []).flatMap((c) => c.items.map((it) => ({
    ...it, chapter: c.id, title: c.title, tip: it.tip || c.rule[it.rule || 0] || '',
  })));
}

// La phrase coupée au trou : [avant, après].
export function gapParts(g) {
  const re = new RegExp(`(^|[^\\w'])${g.gap.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w'])`);
  const m = re.exec(g.en);
  if (!m) return [g.en, ''];
  const at = m.index + m[1].length;
  return [g.en.slice(0, at), g.en.slice(at + g.gap.length)];
}

// Saisie du trou : ignore majuscules, espaces en trop et point final. Accepte les formes de alt
// (does not pour doesn't, What pour Which…), données phrase par phrase.
export function normGap(s) {
  return String(s ?? '').toLowerCase().replace(/[’`]/g, "'").replace(/[.!?]+$/, '').replace(/\s+/g, ' ').trim();
}
export function checkGap(input, g) {
  const s = normGap(input);
  return s.length > 0 && [g.gap, ...(g.alt || [])].some((a) => normGap(a) === s);
}
export const gapOptions = (g, rand = Math.random) => shuffle([g.gap, ...g.wrong], rand);

const keepCaps = (t) => t === 'I' || /^I'/.test(t) || KEEP_CAPS.includes(t) || (t.length > 1 && /[A-Z]/.test(t) && t === t.toUpperCase());
// Les mots d'une phrase en étiquettes : sans ponctuation, minuscule en début de phrase.
export function tiles(sentence) {
  const out = [];
  let start = true;
  for (const raw of String(sentence).replace(/’/g, "'").split(/\s+/)) {
    const t = raw.replace(/[.,!?;:"“”«»]/g, '');
    if (t) out.push(start && !keepCaps(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);
    if (raw) start = /[.!?]["”»]?$/.test(raw);
  }
  return out;
}
const sentenceKey = (s) => tiles(s).join(' ').toLowerCase();

// La même phrase avec le complément de temps de la fin placé devant. Pas pour les questions.
export function frontedTime(en) {
  const s = en.trim();
  if (/\?$/.test(s) || /[.!?]\s/.test(s)) return null;
  const body = s.replace(/[.!]$/, '');
  const m = TIME_END.exec(body);
  if (!m) return null;
  const rest = body.slice(0, m.index);
  if (TIME_LINKED.includes(rest.split(' ').pop().toLowerCase())) return null;
  return `${m[1]} ${rest}.`;
}
// Phrase remise en ordre : la phrase, ses autres ordres justes (orders) ou le complément de temps devant.
export function checkOrder(words, g) {
  const s = words.join(' ').toLowerCase();
  return s.length > 0 && [g.en, ...(g.orders || []), frontedTime(g.en)].filter(Boolean).some((a) => sentenceKey(a) === s);
}

export const orderable = (g) => { const n = tiles(g.en).length; return n >= 3 && n <= MAX_TILES; };
// Étiquettes mélangées. trap : une étiquette en plus, une forme fausse (plays → play) qu'il faut laisser de côté.
export function tileSet(g, { trap = false, rand = Math.random } = {}) {
  const words = tiles(g.en);
  const low = words.map((w) => w.toLowerCase());
  const all = [...words];
  const traps = g.wrong.filter((w) => !/\s/.test(w) && !low.includes(w.toLowerCase()));
  if (trap && traps.length) {
    const t = traps[Math.floor(rand() * traps.length)];
    all.push(keepCaps(t) ? t : t.toLowerCase());
  }
  let mixed = shuffle(all, rand);
  for (let k = 0; k < 5 && mixed.slice(0, words.length).join(' ') === words.join(' '); k++) mixed = shuffle(all, rand);
  return mixed;
}

// ---------- Parler : comparer ce que le micro a entendu à la phrase ----------
// Le micro écrit à sa façon (I will pour I'll, 8:00 pour eight o'clock, favorite pour favourite) :
// on ramène les deux textes à une même forme de mots avant de comparer.
const US_SPELL = { apologise: 'apologize', cancelled: 'canceled', favourite: 'favorite', maths: 'math', mum: 'mom', colour: 'color',
  neighbour: 'neighbor', centre: 'center', theatre: 'theater', grey: 'gray', travelling: 'traveling', practise: 'practice',
  realise: 'realize', programme: 'program', tshirt: 't shirt', okay: 'ok' };
const UNITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const ORDINALS = { first: '1', second: '2', third: '3' };
export function speechWords(text) {
  const t = (' ' + String(text ?? '').toLowerCase().replace(/[’`]/g, "'") + ' ')
    .replace(/(\d{1,2}):00\b/g, '$1 oclock').replace(/o'clock/g, 'oclock').replace(/(\d+)(st|nd|rd|th)\b/g, '$1')
    .replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[\s-](one|two|three|four|five|six|seven|eight|nine)\b/g,
      (m, a, b) => String(TENS[a] + UNITS.indexOf(b)))
    .replace(/\b(a|one) hundred\b/g, 'hundred')
    .replace(/\b(can't|cannot)\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/\bshan't\b/g, 'shall not').replace(/\blet's\b/g, 'let us')
    .replace(/n't\b/g, ' not').replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ll\b/g, ' will')
    .replace(/'ve\b/g, ' have').replace(/'d\b/g, ' would').replace(/'s\b/g, ' is')
    .replace(/[^a-z0-9' ]+/g, ' ').replace(/'/g, '');
  const out = [];
  for (const w of t.split(/\s+/)) {
    if (!w) continue;
    const x = US_SPELL[w] || w;
    const n = UNITS.indexOf(x);
    out.push(...(n >= 0 ? String(n) : TENS[x] ? String(TENS[x]) : x === 'hundred' ? '100' : ORDINALS[x] || x).split(' '));
  }
  return out;
}
// Mots en commun dans le même ordre (plus longue sous-suite commune).
function common(a, b) {
  let prev = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const row = [0];
    for (let j = 1; j <= b.length; j++) row[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], row[j - 1]);
    prev = row;
  }
  return prev[b.length];
}
const hasRun = (words, part) => part.length > 0 && words.some((_, i) => part.every((p, k) => words[i + k] === p));
// Erreurs tolérées (un petit mot mal entendu) : aucune jusqu'à 3 mots, 1 jusqu'à 7, 2 au-delà.
export const speechTolerance = (n) => (n <= 3 ? 0 : n <= 7 ? 1 : 2);
// heard : les transcriptions du micro, la plus probable d'abord. Juste si l'une d'elles redonne la phrase
// (ou un autre ordre accepté) à la tolérance près, avec le morceau à trouver (gap, ou une forme de alt) tel quel.
// Sans gap (phrase d'exemple où le mot est au pluriel ou conjugué), seule la tolérance compte.
// near (Conversation) : les réponses fausses proposées. Ce que le micro a entendu doit être plus près
// de la bonne réponse que de chacune d'elles (I habit in a small town… est refusé, à un mot près).
export function speechMatch(heard, g) {
  const list = (Array.isArray(heard) ? heard : [heard]).filter((h) => String(h || '').trim());
  if (!list.length) return { ok: false, heard: '' };
  const targets = [g.en, ...(g.orders || []), frontedTime(g.en)].filter(Boolean).map(speechWords);
  const gaps = [g.gap, ...(g.alt || [])].filter(Boolean).map(speechWords);
  const same = (a, b) => a.join(' ') === b.join(' ');
  // Une réponse fausse qui s'entend comme une bonne (Yes, it's! / Yes, it is!) ne compte pas : le micro ne les distingue pas.
  const nears = (g.near || []).map(speechWords).filter((n) => !targets.some((t) => same(t, n)));
  const dist = (t, w) => Math.max(t.length, w.length) - common(t, w);
  let best = { ok: false, heard: list[0], errors: Infinity };
  for (const h of list) {
    const w = speechWords(h);
    const errors = Math.min(...targets.map((t) => dist(t, w)));
    const ok = errors <= speechTolerance(targets[0].length) && (!gaps.length || gaps.some((p) => hasRun(w, p)))
      && nears.every((n) => errors < dist(n, w));
    if (ok) return { ok: true, heard: h };
    if (errors < best.errors) best = { ok: false, heard: h, errors };
  }
  return { ok: false, heard: best.heard };
}
// Pas d'exercice à voix haute pour une phrase que la voix lit mal (listen: false, comme Shh!).
export const speakable = (g) => g.listen !== false;
// Part des révisions posées à voix haute, quand les exercices à voix haute sont activés (Réglages).
export const SPEAK_SHARE = 0.25;

// Types de questions :
// gap    : phrase à trou et sa traduction → 4 propositions
// type   : phrase à trou et sa traduction → écrire ce qui manque (le verbe à conjuguer entre parenthèses)
// order  : la traduction → remettre les mots anglais dans l'ordre, avec une étiquette piège
// listen : Nala dit la phrase sans l'écrire → remettre les mots dans l'ordre
// speak  : la traduction → la dire en anglais (au micro, ou à voix haute puis l'élève se note)
// Une phrase nouvelle se découvre toujours par « gap », avec le rappel de la règle.
// En révision, surtout des phrases à construire : à voix haute (SPEAK_SHARE), puis écoute 25 %, étiquettes 35 %, saisie 25 %, trou 15 %.
export function gramQuestion(x, { canListen = true, canSpeak = false, rand = Math.random } = {}) {
  const g = x.item;
  if (x.kind === 'new') return { ...x, type: 'gap', options: gapOptions(g, rand) };
  if (canSpeak && speakable(g) && rand() < SPEAK_SHARE) return { ...x, type: 'speak' };
  const r = rand();
  const ord = orderable(g);
  if (canListen && r < 0.25 && ord && g.listen !== false) return { ...x, type: 'listen', tiles: tileSet(g, { rand }) };
  if (r < 0.6 && ord) return { ...x, type: 'order', tiles: tileSet(g, { trap: true, rand }) };
  if (r < 0.85) return { ...x, type: 'type' };
  return { ...x, type: 'gap', options: gapOptions(g, rand) };
}

// Correction : la phrase entière et sa traduction, plus le rappel de la règle après une erreur.
// Une phrase nouvelle affiche déjà son rappel dans la question : on ne le répète pas.
export function gramAnswer(g, { ok = true, kind = 'review' } = {}) {
  return { main: g.en, fr: g.fr, note: !ok && kind !== 'new' ? g.tip : '', speech: g.en, lang: 'en' };
}

// ---------- Écrans ----------

const fr = (t) => esc(frenchSpaces(t));

// Affiche une question de grammaire dans card, puis appelle done(bonne réponse ?, remarque, options).
// hooks (exercice à voix haute) : mic (micro activé et utilisable), lang (voix de Nala), noSpeak() (« je ne peux pas parler »).
export function renderGram(card, q, nala, done, hooks = {}) {
  const g = q.item;
  const head = `<p class="q-theme">${esc(g.title || '')}</p>`;
  if (q.type === 'order' || q.type === 'listen') return showTiles(card, q, nala, done, head);
  if (q.type === 'speak') return showSpeak(card, q, nala, done, head, hooks);
  const [before, after] = gapParts(g);
  const hint = q.type === 'type' && g.hint ? ` <span class="q-hint">(${esc(g.hint)})</span>` : '';
  const sentence = `<p class="q-sentence" lang="en">${esc(before)}<span class="gap-wrap"><span class="blank" aria-label="mot manquant"></span>${hint}</span>${esc(after)}</p>
    <p class="q-fr">${fr(g.fr)}</p>`;
  const fill = () => { const b = card.querySelector('.blank'); b.textContent = g.gap; b.classList.add('filled'); };

  if (q.type === 'gap') {
    card.innerHTML = `${head}
      <p class="q-label">Complète la phrase</p>
      ${sentence}
      ${q.kind === 'new' && g.tip ? `<p class="q-tip">${fr(g.tip)}</p>` : ''}
      <div class="options">${q.options.map((o) => `<button class="option" data-o="${esc(o)}" lang="en">${esc(o)}</button>`).join('')}</div>`;
    nala.say('Fill in the gap!', 'Complète la phrase.');
    onOption(card, (o) => o === g.gap, (ok) => { fill(); done(ok); });
  } else {
    card.innerHTML = `${head}
      <p class="q-label">Écris ce qui manque</p>
      ${sentence}
      <form class="type-form" novalidate>
        <label><span>Ce qui manque</span>
          <input name="gap" type="text" inputmode="text" lang="en" ${FIELD_ATTRS} enterkeyhint="done"></label>
        <button class="big-button" type="submit">Valider</button>
      </form>`;
    nala.say('Write the missing words!', 'Écris ce qui manque.');
    const form = card.querySelector('form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.gap;
      const ok = checkGap(input.value, g);
      input.classList.add(ok ? 'good' : 'bad');
      input.readOnly = true;
      input.blur();
      form.querySelector('button').remove();
      fill();
      done(ok, ok || !input.value.trim() ? '' : `Tu as écrit « ${input.value.trim()} ».`);
    });
  }
}

// Étiquettes à toucher : un appui place le mot au bout de la phrase, un appui sur un mot placé le remet.
// Aussi pour les phrases d'exemple des mots (vocab.js) : q.item = { en, fr }, q.type = 'listen',
// et pour les réponses à Nala (talk.js) : opts = { label, prompt (HTML sous la consigne), intro() (ce que dit Nala) }.
export function showTiles(card, q, nala, done, head, opts = {}) {
  const g = q.item;
  const listen = q.type === 'listen';
  card.innerHTML = `${head}
    <p class="q-label">${opts.label || (listen ? 'Écoute et remets les mots dans l\'ordre' : 'Remets les mots dans l\'ordre')}</p>
    ${opts.prompt ?? (listen ? '<button class="link-button replay" type="button">Réécouter</button>' : `<p class="q-fr">${fr(g.fr)}</p>`)}
    <div class="build">
      <div class="answer-line" lang="en" aria-label="Ta phrase"></div>
      <div class="tiles" lang="en">${q.tiles.map((t, i) => `<button class="tile" type="button" data-i="${i}">${esc(t)}</button>`).join('')}</div>
    </div>
    <button class="big-button check" type="button" disabled>Valider</button>`;
  const line = card.querySelector('.answer-line');
  const bank = card.querySelector('.tiles');
  const check = card.querySelector('.check');
  if (opts.intro) opts.intro();
  else if (listen) {
    const play = () => { nala.listen(false); nala.say(g.en, 'Écoute bien…'); };
    play();
    card.querySelector('.replay').addEventListener('click', play);
  } else nala.say('Put the words in order!', 'Remets les mots dans l\'ordre.');
  card.querySelector('.build').addEventListener('click', (e) => {
    const t = e.target.closest('.tile');
    if (!t || t.disabled) return;
    if (t.parentElement === bank) line.append(t);
    else bank.insertBefore(t, [...bank.children].find((b) => +b.dataset.i > +t.dataset.i) || null);
    check.disabled = !line.children.length;
  });
  check.addEventListener('click', () => {
    const ok = checkOrder([...line.children].map((b) => b.textContent), g);
    card.querySelectorAll('.tile').forEach((b) => { b.disabled = true; });
    line.classList.add(ok ? 'good' : 'bad');
    check.remove();
    card.querySelector('.replay')?.remove();
    done(ok);
  });
}

// Dire la phrase en anglais. Avec le micro : juste si Nala reconnaît la phrase, sinon l'élève compare lui-même.
// Sans micro : l'élève la dit à voix haute, écoute Nala, puis se note (« Oui » ou « Pas tout à fait »).
const MIC_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"/></svg>';
function showSpeak(card, q, nala, done, head, hooks) {
  const g = q.item;
  speakExercise(card, nala, done, hooks, {
    head, label: 'Dis-le en anglais', prompt: `<p class="q-say">${fr(g.fr)}</p>`, target: g,
    intro: () => nala.say('Say it in English!', 'Dis-le en anglais.'),
    micText: 'Touche le micro, puis dis la phrase.', noMicText: 'Dis la phrase à voix haute, puis écoute la réponse.', revealText: 'Écouter la réponse',
    fallback: () => renderGram(card, { ...q, type: 'gap', options: gapOptions(g) }, nala, done, hooks),
  });
}

// Exercice à voix haute, commun aux phrases (« Dis-le en anglais ») et aux mots (« Répète après Nala », vocab.js).
// opts : head, label, prompt (HTML sous la consigne ; un bouton .prompt-replay y est relié à replay), target ({ en, gap, alt, orders }),
//        intro() (ce que Nala dit d'abord), replay(), micText, noMicText, revealText, fallback() (« Je ne peux pas parler maintenant »).
export function speakExercise(card, nala, done, hooks, opts) {
  const t = opts.target;
  const mic = !!hooks.mic;
  card.innerHTML = `${opts.head}
    <p class="q-label">${opts.label}</p>
    ${opts.prompt}
    <div class="speak-zone">
      ${mic ? `<button class="mic-button" type="button" aria-label="Parler">${MIC_ICON}</button>` : ''}
      <p class="speak-status" aria-live="polite">${fr(mic ? opts.micText : opts.noMicText)}</p>
    </div>
    <button class="big-button reveal" type="button"${mic ? ' hidden' : ''}>${opts.revealText}</button>
    <div class="speak-links">
      ${mic ? '<button class="link-button show-answer" type="button">Voir la réponse</button>' : ''}
      <button class="link-button no-speak" type="button">Je ne peux pas parler maintenant</button>
    </div>`;
  opts.intro();
  card.querySelector('.prompt-replay')?.addEventListener('click', () => opts.replay?.());
  const status = (x) => { const el = card.querySelector('.speak-status'); if (el) el.textContent = frenchSpaces(x); };
  const clear = () => { stopListening({ discard: true }); nala.listen(false); card.querySelectorAll('.speak-zone, .reveal, .speak-links, .prompt-replay').forEach((el) => el.remove()); };

  // La réponse dite par Nala, et l'élève se note lui-même.
  function reveal(heard = '') {
    clear();
    const box = document.createElement('div');
    box.className = 'self-check';
    box.innerHTML = `${heard ? `<p class="heard">${fr('Nala a entendu :')} «\u00a0<span lang="en">${esc(heard)}</span>\u00a0»</p>` : ''}
      <p class="q-sentence" lang="en">${esc(t.en)}</p>
      <button class="link-button replay" type="button">Réécouter</button>
      <p class="q-label">${fr('Tu l\'avais bien dit ?')}</p>
      <div class="self-grade">
        <button class="big-button yes" type="button">Oui</button>
        <button class="big-button soft no" type="button">Pas tout à fait</button>
      </div>`;
    card.append(box);
    nala.say(t.en);
    box.querySelector('.replay').addEventListener('click', () => nala.say(t.en));
    box.querySelector('.self-grade').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      box.remove();
      done(b.classList.contains('yes'), '', { selfCheck: true });
    });
  }
  card.querySelector('.reveal').addEventListener('click', () => reveal());
  card.querySelector('.show-answer')?.addEventListener('click', () => reveal());
  card.querySelector('.no-speak').addEventListener('click', () => {
    clear();
    hooks.noSpeak?.();
    opts.fallback();
  });

  const btn = card.querySelector('.mic-button');
  if (!btn) return;
  let listening = false;
  btn.addEventListener('click', async () => {
    // Deuxième appui : l'écoute s'arrête et le micro rend ce qu'il a entendu.
    if (listening) { stopListening(); return; }
    listening = true;
    btn.classList.add('on');
    btn.setAttribute('aria-label', 'Arrêter');
    status('Je t\'écoute…');
    nala.listen(true);
    let heard = null, code = '';
    try { heard = await listenOnce({ lang: hooks.lang || 'en-GB' }); } catch (e) { code = String(e); }
    if (!card.contains(btn)) return; // question quittée entre-temps
    listening = false;
    btn.classList.remove('on');
    btn.setAttribute('aria-label', 'Parler');
    nala.listen(false);
    if (heard) {
      const m = speechMatch(heard, t);
      if (m.ok) { clear(); done(true, 'Nala t\'a bien compris !'); } else reveal(m.heard);
      return;
    }
    if (code === 'no-speech' || code === 'aborted') { status('Je n\'ai rien entendu. Touche le micro et parle.'); return; }
    // Micro bloqué ou absent : on continue sans, l'élève se note lui-même.
    hooks.micFailed?.(code);
    btn.remove();
    card.querySelector('.show-answer')?.remove();
    card.querySelector('.reveal').hidden = false;
    status(`${micMessage(code)} ${opts.noMicText}`);
  });
}
