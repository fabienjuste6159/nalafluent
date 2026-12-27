// Vocabulaire (v2) : que des exercices, pas de liste à lire.
// Les mots arrivent dans la séance du jour (session.js), thème par thème.
import { shuffle } from '../srs.js';
import { esc, FIELD_ATTRS, onOption } from './verbs.js';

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

// Types de questions :
// meaning : le mot anglais, écrit et dit par Nala → son sens en français (4 propositions)
// english : le mot français → le bon mot anglais (4 propositions)
// listen  : Nala dit le mot, sans l'écrire → son sens en français
// type    : le mot français → l'écrire en anglais
// Un mot nouveau se découvre toujours par « meaning » : on le voit et on l'entend.
export function wordQuestion(x, words, { canListen = true, rand = Math.random } = {}) {
  const w = x.item;
  if (x.kind === 'new') return { ...x, type: 'meaning', options: wordOptions(w, words, 'fr', rand) };
  const r = rand();
  if (canListen && r < 0.2 && wordListenable(w)) return { ...x, type: 'listen', options: wordOptions(w, words, 'fr', rand) };
  if (r < 0.5) return { ...x, type: 'type' };
  if (r < 0.75) return { ...x, type: 'english', options: wordOptions(w, words, 'en', rand) };
  return { ...x, type: 'meaning', options: wordOptions(w, words, 'fr', rand) };
}

// Correction d'un mot : ce qui s'affiche et ce que Nala dit (le mot puis la phrase d'exemple).
export function wordAnswer(w) {
  const word = w.en.charAt(0).toUpperCase() + w.en.slice(1);
  return { main: w.en, fr: w.fr, example: w.example, note: w.note || '', speech: `${word}. ${w.example}`, lang: 'en' };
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

// Affiche une question sur un mot dans card, puis appelle done(bonne réponse ?).
export function renderWord(card, q, nala, done) {
  const w = q.item;
  const theme = `<p class="q-theme">${esc(w.themeName || '')}</p>`;
  // <wbr> avant « (e) » : la fin peut passer à la ligne, et le mot se coupe proprement (reconnais-sant (e)).
  const label = (o) => esc(o).replace(/([a-zà-ÿœ])\(/gi, '$1<wbr>(');
  const options = (lang) => `<div class="options">${q.options.map((o) => `<button class="option" data-o="${esc(o)}"${lang ? ` lang="${lang}"` : ''}>${label(o)}</button>`).join('')}</div>`;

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
