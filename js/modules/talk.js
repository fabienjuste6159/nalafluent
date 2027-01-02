// Conversation (janvier 2027) : Nala parle comme une amie anglaise, l'élève lui répond.
// Des échanges de la vie de tous les jours (data/conversation.json), un anglais naturel, avec les pièges des francophones
// (I have fourteen years, I go well…). Les échanges arrivent dans la séance du jour (session.js), mélangés au reste.
import { shuffle } from '../srs.js';
import { esc, onOption } from './verbs.js';
import { frenchSpaces } from '../avatar.js';
import { tileSet, showTiles, speakExercise, orderable } from './grammar.js';

// ---------- Logique, sans écran (testée dans tests.html) ----------

// Échanges de data/conversation.json à plat, avec leur scène (scene = identifiant de levels.json, title = son nom)
// et le numéro de la scène dans le fichier (part), pour l'ordre d'arrivée.
export function flattenTalk(data) {
  return (data?.scenes || []).flatMap((s, i) => s.items.map((it) => ({ ...it, scene: s.id, title: s.title, part: i })));
}

// 4 réponses au choix : la bonne et les 3 fausses.
export const talkOptions = (t, rand = Math.random) => shuffle([t.reply, ...t.wrong], rand);
// La réponse en étiquettes : de 3 à 10 mots.
export const replyOrderable = (t) => orderable({ en: t.reply });
// Ce que le micro doit reconnaître : la réponse ou une autre réponse juste (alt), plus près d'elles que des réponses fausses.
export const talkTarget = (t) => ({ en: t.reply, orders: [...(t.orders || []), ...(t.alt || [])], near: t.wrong });
// Pas d'exercice à voix haute ni d'écoute pour une réplique que la voix lit mal (listen: false).
export const talkListenable = (t) => t.listen !== false;
// Part des révisions posées à voix haute, quand les exercices à voix haute sont activés (Réglages).
export const TALK_SPEAK_SHARE = 0.3;

// Types de questions :
// choose : Nala dit sa réplique, écrite → 4 réponses au choix
// listen : Nala dit sa réplique sans l'écrire → 4 réponses au choix
// order  : la réplique écrite et le sens de la réponse en français → construire la réponse avec les étiquettes
// speak  : la réplique écrite et le sens de la réponse → la dire (au micro, ou à voix haute puis l'élève se note)
// Un échange nouveau se découvre toujours par « choose ».
// En révision : à voix haute (TALK_SPEAK_SHARE), puis étiquettes 40 %, écoute 35 %, choix 25 %.
export function talkQuestion(x, { canListen = true, canSpeak = false, rand = Math.random } = {}) {
  const t = x.item;
  const choose = () => ({ ...x, type: 'choose', options: talkOptions(t, rand) });
  if (x.kind === 'new') return choose();
  if (canSpeak && talkListenable(t) && rand() < TALK_SPEAK_SHARE) return { ...x, type: 'speak' };
  const r = rand();
  if (r < 0.4 && replyOrderable(t)) return { ...x, type: 'order', tiles: tileSet({ en: t.reply, wrong: [] }, { rand }) };
  if (canListen && r < 0.75 && talkListenable(t)) return { ...x, type: 'listen', options: talkOptions(t, rand) };
  return choose();
}

// Correction : la bonne réponse et son sens, dits et affichés. La remarque (pièges) après une erreur,
// et toujours pour un échange nouveau : c'est là qu'on l'apprend.
export function talkAnswer(t, { ok = true, kind = 'review' } = {}) {
  return { main: t.reply, fr: t.fr, note: t.tip && (!ok || kind === 'new') ? t.tip : '', speech: t.reply, lang: 'en' };
}

// ---------- Écrans ----------

const fr = (t) => esc(frenchSpaces(t));

// La réplique de Nala, comme dans une messagerie. hidden : pas écrite (écoute), un bouton pour la réentendre.
function chat(t, hidden = false) {
  return `<div class="chat"><p class="chat-nala"${hidden ? '' : ' lang="en"'}>${hidden
    ? '<button class="link-button replay" type="button">Réécouter</button>' : esc(t.nala)}</p></div>`;
}
// Après la réponse : la réplique écrite (si elle était cachée) et son sens en français.
function revealChat(card, t) {
  const bubble = card.querySelector('.chat-nala');
  if (!bubble) return;
  if (bubble.querySelector('.replay')) { bubble.textContent = t.nala; bubble.lang = 'en'; }
  if (!card.querySelector('.chat-fr')) bubble.insertAdjacentHTML('afterend', `<p class="chat-fr">${fr(t.nalaFr)}</p>`);
}

// Affiche un échange dans card, puis appelle done(bonne réponse ?, remarque, options).
// hooks (réponse à voix haute) : ceux des phrases (mic, lang, noSpeak, micFailed).
export function renderTalk(card, q, nala, done, hooks = {}) {
  const t = q.item;
  const head = `<p class="q-theme">${esc(t.title || '')}</p>`;
  const finish = (ok, note, opts) => { revealChat(card, t); done(ok, note, opts); };
  const say = () => { nala.listen(false); nala.say(t.nala); };

  if (q.type === 'order') {
    showTiles(card, { ...q, item: { en: t.reply, fr: t.fr, orders: t.orders } }, nala, finish, head, {
      label: 'Réponds avec les étiquettes', prompt: `${chat(t)}<p class="q-fr">${fr(t.fr)}</p>`, intro: say,
    });
    return;
  }
  if (q.type === 'speak') {
    speakExercise(card, nala, finish, hooks, {
      head, label: 'Réponds à voix haute', prompt: `${chat(t)}<p class="q-say">${fr(t.fr)}</p>`, target: talkTarget(t),
      intro: say, micText: 'Touche le micro, puis réponds en anglais.', noMicText: 'Réponds à voix haute, puis écoute la réponse.',
      revealText: 'Écouter la réponse',
      // « Je ne peux pas parler maintenant » : le même échange, en étiquettes ou au choix.
      fallback: () => renderTalk(card, replyOrderable(t) ? { ...q, type: 'order', tiles: tileSet({ en: t.reply, wrong: [] }) }
        : { ...q, type: 'choose', options: talkOptions(t) }, nala, done, hooks),
    });
    return;
  }
  // choose, listen : 4 réponses au choix.
  const listen = q.type === 'listen';
  card.innerHTML = `${head}
    <p class="q-label">${listen ? 'Écoute Nala et réponds-lui' : 'Réponds à Nala'}</p>
    ${chat(t, listen)}
    ${listen ? '' : '<button class="link-button see-fr" type="button">Voir en français</button>'}
    <div class="options replies">${q.options.map((o) => `<button class="option" data-o="${esc(o)}" lang="en">${esc(o)}</button>`).join('')}</div>`;
  if (listen) {
    const play = () => { nala.listen(false); nala.say(t.nala, 'Écoute bien…'); };
    play();
    card.querySelector('.replay').addEventListener('click', play);
  } else {
    say();
    card.querySelector('.see-fr').addEventListener('click', (e) => { e.currentTarget.remove(); revealChat(card, t); });
  }
  onOption(card, (o) => o === t.reply, (ok) => { card.querySelector('.see-fr')?.remove(); finish(ok); });
}
