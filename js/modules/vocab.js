// Vocabulaire (v2) : que des exercices, pas de liste à lire.
// Les mots arrivent dans la séance du jour (session.js), thème par thème.
// Depuis janvier 2027, un mot déjà vu se travaille surtout dans sa phrase d'exemple : à compléter, à reconstruire, à répéter.
import { shuffle } from '../srs.js';
import { esc, FIELD_ATTRS, onOption } from './verbs.js';
import { tileSet, showTiles, speakExercise } from './grammar.js';

// ---------- Logique, sans écran (testée dans tests.html) ----------

// Mots de data/vocab.json à plat, avec le numéro (theme), l'identifiant (themeId) et le nom (themeName) de leur thème.
export function flattenVocab(vocab) {
  return (vocab?.themes || []).flatMap((t, i) => t.words.map((w) => ({ ...w, theme: i, themeId: t.id, themeName: t.name })));
}

// Nature du mot, pour que les pièges lui ressemblent : un verbe parmi des verbes, un nom parmi des noms.
// Sinon « to cook » se reconnaîtrait tout de suite au milieu de noms.
export function wordKind(w) {
  if (/^to /.test(w.en)) return 'verb';
  if (/^(le|la|les|un|une|des|du|le\/la) |^l['’]/i.test(w.fr)) return 'noun';
  return 'other';
}

// Saisie : ignore majuscules, espaces en trop, tirets, points, ! ? et apostrophes (« Happy birthday! »),
// et l'article ou le « to » du début (« the kitchen », « to cook »).
export function normWord(s) {
  return String(s ?? '').toLowerCase().replace(/[’`'.!?]/g, '').replace(/-/g, ' ')
    .replace(/\s+/g, ' ').trim().replace(/^(to|the|a|an) /, '');
}
// Accepte le mot et ses autres formes (alt : américain, synonymes).
// Pas de tolérance singulier / pluriel : « short » pour « le short » est justement l'erreur à corriger.
export function checkWord(input, w) {
  const s = normWord(input);
  return s.length > 0 && [w.en, ...(w.alt || [])].some((a) => normWord(a) === s);
}

// 4 propositions : la bonne et 3 autres mots, du même thème et de la même nature si possible.
// dir 'fr' : propositions en français (« Que veut dire… ? »), 'en' : en anglais (« Comment dit-on… ? »).
export function wordOptions(w, words, dir, rand = Math.random) {
  const kind = wordKind(w);
  const others = words.filter((x) => x.en !== w.en);
  const tiers = [
    others.filter((x) => x.theme === w.theme && wordKind(x) === kind),
    others.filter((x) => x.theme !== w.theme && wordKind(x) === kind),
    others,
  ];
  const right = w[dir];
  const banned = new Set([right, ...(dir === 'en' ? w.alt || [] : [])].map((x) => x.toLowerCase()));
  const traps = [];
  for (const tier of tiers) {
    for (const x of shuffle(tier, rand)) {
      if (traps.length === 3) break;
      if (!banned.has(x[dir].toLowerCase()) && !traps.includes(x[dir])) traps.push(x[dir]);
    }
  }
  return shuffle([right, ...traps], rand);
}

// Écoute : pas de sigles (la voix les lit mal) ni de mots qui se prononcent comme un autre mot de la liste.
// En ajoutant des mots, compléter HOMOPHONES si besoin (board / bored, son / sun, Wales / whales…).
export const HOMOPHONES = ['board', 'bored', 'son', 'sun', 'flour', 'flower', 'Wales'];
export function wordListenable(w) {
  return !HOMOPHONES.includes(w.en) && w.en !== w.en.toUpperCase();
}

// ---------- Le mot dans sa phrase d'exemple ----------
const reEsc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Le mot sans « to » ni article, comme il s'écrit dans une phrase (to get up → get up).
export const bareWord = (en) => en.replace(/^(to|the|a|an) /i, '');
// Où est le mot dans sa phrase d'exemple : { text, at }, ou null s'il y est au pluriel ou conjugué (rooms, failed).
export function wordInExample(w) {
  const m = new RegExp(`(^|[^\\w'])(${reEsc(bareWord(w.en))})(?![\\w'])`, 'i').exec(w.example || '');
  return m ? { text: m[2], at: m.index + m[1].length } : null;
}
export const contextable = (w) => !!wordInExample(w);
// Phrase à compléter : le mot et 3 autres mots anglais du même thème et de même nature, sans « to » ni article.
export const contextOptions = (w, words, rand = Math.random) => wordOptions(w, words, 'en', rand).map(bareWord);

// Types de questions :
// meaning   : le mot anglais, écrit et dit par Nala → son sens en français (4 propositions)
// english   : le mot français → le bon mot anglais (4 propositions)
// listen    : Nala dit le mot, sans l'écrire → son sens en français
// type      : le mot français → l'écrire en anglais
// context   : la phrase d'exemple avec un trou, le mot français en indice → 4 mots anglais
// dictation : Nala dit la phrase d'exemple sans l'écrire → la reconstruire avec les étiquettes
// repeat    : Nala dit la phrase d'exemple sans l'écrire → la répéter à voix haute (micro, ou l'élève se note)
// Un mot nouveau se découvre toujours par « meaning » : on le voit et on l'entend.
// Un mot déjà vu : surtout dans sa phrase (context 35 %, dictation 20 %, repeat 10 %), sinon saisie 15 %, écoute et QCM.
export function wordQuestion(x, words, { canListen = true, canSpeak = false, rand = Math.random } = {}) {
  const w = x.item;
  if (x.kind === 'new') return { ...x, type: 'meaning', options: wordOptions(w, words, 'fr', rand) };
  const r = rand();
  if (r < 0.35 && contextable(w)) return { ...x, type: 'context', options: contextOptions(w, words, rand) };
  if (canListen && r < 0.55) return { ...x, type: 'dictation', tiles: tileSet({ en: w.example, wrong: [] }, { rand }) };
  if (canListen && canSpeak && r < 0.65) return { ...x, type: 'repeat' };
  if (r < 0.8) return { ...x, type: 'type' };
  if (canListen && r < 0.85 && wordListenable(w)) return { ...x, type: 'listen', options: wordOptions(w, words, 'fr', rand) };
  if (r < 0.93) return { ...x, type: 'english', options: wordOptions(w, words, 'en', rand) };
  return { ...x, type: 'meaning', options: wordOptions(w, words, 'fr', rand) };
}
export const IN_SENTENCE = ['context', 'dictation', 'repeat'];

// Correction d'un mot : ce qui s'affiche et ce que Nala dit (le mot puis la phrase d'exemple).
// Question dans la phrase (type dans IN_SENTENCE) : Nala redit seulement la phrase, le mot y est déjà.
export function wordAnswer(w, type = '') {
  const word = w.en.charAt(0).toUpperCase() + w.en.slice(1);
  return { main: w.en, fr: w.fr, example: w.example, note: w.note || '', speech: IN_SENTENCE.includes(type) ? w.example : `${word}. ${w.example}`, lang: 'en' };
}

// ---------- Écrans ----------

// Un mot plus large qu'un bouton (cyberharcèlement, remboursement) : les 4 propositions passent ensemble
// en plus petit, jusqu'aux trois quarts, pour ne pas couper le mot. Au-delà, la césure du CSS prend le relais.
let measure = null;
export function fitOptions(card) {
  const btns = [...card.querySelectorAll('.option')];
  if (!btns.length || !btns[0].clientWidth) return;
  btns.forEach((b) => { b.style.fontSize = ''; });
  const cs = getComputedStyle(btns[0]);
  const inner = btns[0].clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  measure = measure || document.createElement('canvas').getContext('2d');
  if (!measure) return;
  measure.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  // Les coupures déjà possibles comptent : après un tiret, avant « (e) ».
  const tokens = btns.flatMap((b) => b.textContent.replace(/-/g, '- ').replace(/([a-zà-ÿœ])\(/gi, '$1 (').split(/\s+/));
  const widest = Math.max(...tokens.map((t) => measure.measureText(t).width));
  const room = inner - 2; // un peu de marge : le navigateur arrondit autrement que le canvas
  if (widest <= room) return;
  const size = parseFloat(cs.fontSize) * Math.max(0.75, room / widest);
  btns.forEach((b) => { b.style.fontSize = `${size.toFixed(1)}px`; });
}

// Affiche une question sur un mot dans card, puis appelle done(bonne réponse ?, remarque, options).
// hooks (Répète après Nala) : ceux de l'exercice à voix haute des phrases (mic, lang, noSpeak, micFailed).
export function renderWord(card, q, nala, done, hooks = {}) {
  const w = q.item;
  const theme = `<p class="q-theme">${esc(w.themeName || '')}</p>`;
  // <wbr> avant « (e) » : la fin peut passer à la ligne, et le mot se coupe proprement (reconnais-sant (e)).
  const label = (o) => esc(o).replace(/([a-zà-ÿœ])\(/gi, '$1<wbr>(');
  const options = (lang) => `<div class="options">${q.options.map((o) => `<button class="option" data-o="${esc(o)}"${lang ? ` lang="${lang}"` : ''}>${label(o)}</button>`).join('')}</div>`;

  if (q.type === 'context') {
    const m = wordInExample(w);
    const right = bareWord(w.en);
    card.innerHTML = `${theme}
      <p class="q-label">Complète la phrase</p>
      <p class="q-sentence" lang="en">${esc(w.example.slice(0, m.at))}<span class="gap-wrap"><span class="blank" aria-label="mot manquant"></span> <span class="q-hint" lang="fr">(${esc(w.fr)})</span></span>${esc(w.example.slice(m.at + m.text.length))}</p>
      ${options('en')}`;
    fitOptions(card);
    nala.say('Fill in the gap!', 'Complète la phrase.');
    onOption(card, (o) => o === right, (ok) => {
      const b = card.querySelector('.blank');
      b.textContent = m.text;
      b.classList.add('filled');
      done(ok);
    });
    return;
  }
  if (q.type === 'dictation') {
    showTiles(card, { ...q, type: 'listen', item: { en: w.example, fr: '' } }, nala, done, theme);
    return;
  }
  if (q.type === 'repeat') {
    const m = wordInExample(w);
    const play = () => { nala.listen(false); nala.say(w.example, 'Écoute bien…'); };
    speakExercise(card, nala, done, hooks, {
      head: theme, label: 'Écoute et répète la phrase',
      prompt: '<button class="link-button replay prompt-replay" type="button">Réécouter</button>',
      target: { en: w.example, gap: m ? m.text : '' }, intro: play, replay: play,
      micText: 'Touche le micro, puis répète la phrase.', noMicText: 'Répète la phrase à voix haute, puis regarde-la.', revealText: 'Voir la phrase',
      // « Je ne peux pas parler maintenant » : la même phrase, à compléter ou à reconstruire.
      fallback: () => renderWord(card, contextable(w) ? { ...q, type: 'context', options: contextOptions(w, hooks.words || [w]) }
        : { ...q, type: 'dictation', tiles: tileSet({ en: w.example, wrong: [] }) }, nala, done, hooks),
    });
    return;
  }
  if (q.type === 'meaning') {
    card.innerHTML = `${theme}
      <p class="q-label">Que veut dire</p>
      <p class="q-word" lang="en">${esc(w.en)}</p>
      ${options('')}`;
    fitOptions(card);
    nala.say(w.en, `Que veut dire « ${w.en} » ?`);
    onOption(card, (o) => o === w.fr, done);
  } else if (q.type === 'english') {
    card.innerHTML = `${theme}
      <p class="q-label">Comment dit-on en anglais</p>
      <p class="q-word">${esc(w.fr)}</p>
      ${options('en')}`;
    fitOptions(card);
    nala.say('How do you say it in English?', `Comment dit-on « ${w.fr} » en anglais ?`);
    onOption(card, (o) => o === w.en, done);
  } else if (q.type === 'listen') {
    card.innerHTML = `${theme}
      <p class="q-label">Quel mot entends-tu ?</p>
      <button class="link-button replay" type="button">Réécouter</button>
      ${options('')}`;
    fitOptions(card);
    const play = () => { nala.listen(false); nala.say(w.en, 'Écoute bien…'); };
    play();
    card.querySelector('.replay').addEventListener('click', play);
    onOption(card, (o) => o === w.fr, (ok) => { card.querySelector('.replay')?.remove(); done(ok); });
  } else {
    card.innerHTML = `${theme}
      <p class="q-label">Écris en anglais</p>
      <p class="q-word">${esc(w.fr)}</p>
      <form class="type-form" novalidate>
        <label><span>En anglais</span>
          <input name="word" type="text" inputmode="text" lang="en" ${FIELD_ATTRS} enterkeyhint="done"></label>
        <button class="big-button" type="submit">Valider</button>
      </form>`;
    nala.say('Write it in English!', `Écris « ${w.fr} » en anglais.`);
    const form = card.querySelector('form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.word;
      const ok = checkWord(input.value, w);
      input.classList.add(ok ? 'good' : 'bad');
      input.readOnly = true;
      input.blur();
      form.querySelector('button').remove();
      done(ok);
    });
  }
}
