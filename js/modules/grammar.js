// Grammaire et phrases (v3) : que des exercices, un chapitre par niveau (data/grammar.json).
// Les phrases arrivent dans la séance du jour (session.js), mélangées aux verbes et aux mots.
import { shuffle } from '../srs.js';
import { esc, FIELD_ATTRS, onOption } from './verbs.js';
import { frenchSpaces } from '../avatar.js';

// ---------- Logique, sans écran (testée dans tests.html) ----------

// Au-delà, la phrase n'est pas proposée en étiquettes : trop long sur un téléphone.
export const MAX_TILES = 10;
// Mots qui gardent leur majuscule en début de phrase quand on en fait des étiquettes
// (sinon tout commence par une minuscule, pour ne pas trahir le premier mot).
// En ajoutant des phrases, compléter avec les noms propres (vérifié dans tests.html).
export const KEEP_CAPS = ['I', 'Tom', 'Lucy', 'Nala', 'Mum', 'Dad', 'TV', 'T-shirt',
  'English', 'Spanish', 'London', 'Paris', 'New', 'York', 'Scotland', 'England', 'France', 'Spain', 'Italy', 'Greece', 'Japan', 'Canada',
  'Monday', 'Friday', 'Saturday', 'Sundays', 'July', 'December', 'Christmas', 'Easter', 'Halloween'];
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

// Types de questions :
// gap    : phrase à trou et sa traduction → 4 propositions
// type   : phrase à trou et sa traduction → écrire ce qui manque (le verbe à conjuguer entre parenthèses)
// order  : la traduction → remettre les mots anglais dans l'ordre, avec une étiquette piège
// listen : Nala dit la phrase sans l'écrire → remettre les mots dans l'ordre
// Une phrase nouvelle se découvre toujours par « gap », avec le rappel de la règle.
export function gramQuestion(x, { canListen = true, rand = Math.random } = {}) {
  const g = x.item;
  if (x.kind === 'new') return { ...x, type: 'gap', options: gapOptions(g, rand) };
  const r = rand();
  const ord = orderable(g);
  if (canListen && r < 0.2 && ord && g.listen !== false) return { ...x, type: 'listen', tiles: tileSet(g, { rand }) };
  if (r < 0.5) return { ...x, type: 'type' };
  if (r < 0.8 && ord) return { ...x, type: 'order', tiles: tileSet(g, { trap: true, rand }) };
  return { ...x, type: 'gap', options: gapOptions(g, rand) };
}

// Correction : la phrase entière et sa traduction, plus le rappel de la règle après une erreur.
// Une phrase nouvelle affiche déjà son rappel dans la question : on ne le répète pas.
export function gramAnswer(g, { ok = true, kind = 'review' } = {}) {
  return { main: g.en, fr: g.fr, note: !ok && kind !== 'new' ? g.tip : '', speech: g.en, lang: 'en' };
}

// ---------- Écrans ----------

const fr = (t) => esc(frenchSpaces(t));

// Affiche une question de grammaire dans card, puis appelle done(bonne réponse ?, remarque).
export function renderGram(card, q, nala, done) {
  const g = q.item;
  const head = `<p class="q-theme">${esc(g.title || '')}</p>`;
  if (q.type === 'order' || q.type === 'listen') return showTiles(card, q, nala, done, head);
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
function showTiles(card, q, nala, done, head) {
  const g = q.item;
  const listen = q.type === 'listen';
  card.innerHTML = `${head}
    <p class="q-label">${listen ? 'Écoute et remets les mots dans l\'ordre' : 'Remets les mots dans l\'ordre'}</p>
    ${listen ? '<button class="link-button replay" type="button">Réécouter</button>' : `<p class="q-fr">${fr(g.fr)}</p>`}
    <div class="build">
      <div class="answer-line" lang="en" aria-label="Ta phrase"></div>
      <div class="tiles" lang="en">${q.tiles.map((t, i) => `<button class="tile" type="button" data-i="${i}">${esc(t)}</button>`).join('')}</div>
    </div>
    <button class="big-button check" type="button" disabled>Valider</button>`;
  const line = card.querySelector('.answer-line');
  const bank = card.querySelector('.tiles');
  const check = card.querySelector('.check');
  if (listen) {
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
