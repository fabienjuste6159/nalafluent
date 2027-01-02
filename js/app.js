// NalaFluent : point d'entrée et navigation entre écrans.
import { createAvatar } from './avatar.js';
import { load, save, askPersist } from './storage.js';
import { hasEnglishVoice, canRecognize, stopListening, lastListen } from './speech.js';
import { todayStr, updateStreak, currentStreak, masteredCount } from './srs.js';
import { flattenVocab } from './modules/vocab.js';
import { flattenGrammar } from './modules/grammar.js';
import { flattenTalk } from './modules/talk.js';
import { createSession, POINTS_PER_ANSWER } from './modules/session.js';
import { assignLevels, levelStatus, levelUp, bossPass } from './levels.js';
import { createChallenges } from './modules/challenges.js';
import { createProgress } from './modules/progress.js';
import { createSettings } from './modules/settings.js';
import { createRewards, awardBadges, itemsBetween, newItems } from './modules/rewards.js';
import { unlockLine } from './accessories.js';

const state = load();
const $ = (id) => document.getElementById(id);
const persist = () => save(state);
const today = () => todayStr();
const loadJSON = (url) => fetch(url).then((r) => r.json());

const nala = createAvatar($('avatar'), $('bubble'), () => state.settings, {
  // Pendant une question, Nala ne parle pas quand on la caresse : la bulle garde la consigne.
  quiet: () => current === 'session',
  onPet: () => { if (!state.petted) { state.petted = true; persist(); $('pet-hint').hidden = true; } },
});
const FINISH_BONUS = 20;
const LEVEL_BONUS = 100; // défi du niveau réussi
let verbs = [];
let words = []; // vocabulaire à plat (flattenVocab)
let grams = []; // phrases de grammaire à plat (flattenGrammar)
let talks = []; // échanges de la conversation à plat (flattenTalk)
let levels = []; // data/levels.json
let challengeList = [];

// ---------- Écrans ----------
const SCREENS = ['home', 'session', 'end', 'defis', 'idees', 'nala', 'progres', 'reglages'];
const SLOTS = { home: 'home-slot', session: 'session-slot', end: 'end-slot', defis: 'defis-slot', nala: 'wardrobe-slot' };
// Onglet allumé pour chaque écran (pas de barre d'onglets pendant la séance et à la fin).
const TAB_OF = { home: 'home', defis: 'defis', idees: 'defis', nala: 'progres', progres: 'progres', reglages: 'reglages' };
let current = 'home';

// Historique : l'accueil est la racine, chaque écran ouvert ensuite ajoute un niveau
// (history.state.depth). Revenir à l'accueil remonte tous les niveaux d'un coup :
// le bouton retour d'Android quitte alors l'appli du premier coup.
const depth = () => history.state?.depth || 0;
function show(name, push = true) {
  const prev = current;
  current = name;
  if (prev === 'session' && name !== 'session') stopListening({ discard: true });
  for (const s of SCREENS) $('screen-' + s).hidden = s !== name;
  if (SLOTS[name]) $(SLOTS[name]).append($('nala-wrap'));
  const tab = TAB_OF[name];
  $('tabbar').hidden = !tab;
  document.body.classList.toggle('has-tabbar', !!tab);
  document.querySelectorAll('#tabbar [data-go]').forEach((b) => b.setAttribute('aria-current', b.dataset.go === tab ? 'page' : 'false'));
  $('defis-badge').hidden = !(verbs.length && state.lastDay === today() && challenges.dailyPending());
  window.scrollTo(0, 0);
  // Le bouton retour du téléphone revient à l'écran précédent.
  if (push) {
    if (name === 'home') {
      if (depth()) history.go(-depth());
      else if (location.hash) history.replaceState(null, '', location.pathname);
    } else if (prev === 'session' && name === 'end') history.replaceState({ depth: depth() }, '', '#end');
    else if (location.hash !== '#' + name) history.pushState({ depth: depth() + 1 }, '', '#' + name);
  }
  RENDER[name]?.();
}
window.addEventListener('popstate', () => {
  const name = location.hash.slice(1);
  if (current === 'home' && !name) return; // retour à l'accueil déjà affiché (history.go)
  // On ne revient jamais au milieu d'une séance terminée ou quittée.
  show(SCREENS.includes(name) && name !== 'session' && name !== 'end' ? name : 'home', false);
});

// ---------- Accueil ----------
function plural(n, word) { return `${n} ${word}${n > 1 ? 's' : ''}`; }
// Niveau de l'élève et où il en est : prêt pour le défi quand l'essentiel du niveau est su.
function levelNow() {
  const lv = levels.find((l) => l.n === (state.level || 1));
  if (!lv) return null;
  const st = levelStatus(state, lv.n, verbs, words, grams, talks);
  return { lv, st, ready: st.ready && !state.finished };
}
function renderLevel(now) {
  $('level-card').hidden = !state.started || !now;
  if (!now) return;
  const { lv, st, ready } = now;
  $('lv-num').textContent = state.finished ? 'Parcours terminé !' : `Niveau ${lv.n}`;
  $('lv-cefr').textContent = lv.cefr;
  $('lv-name').textContent = lv.name;
  $('lv-bar').style.width = `${st.total ? (st.known / st.total) * 100 : 0}%`;
  $('lv-count').textContent = state.finished ? 'Tu continues à réviser tout ce que tu as appris.'
    : ready ? 'Prêt pour le défi du niveau !' : `${st.known} sur ${st.total} appris`;
}
function renderHome() {
  const streak = currentStreak(state, today());
  const doneToday = state.lastDay === today();
  const now = levelNow();
  const ready = !!now?.ready;
  renderLevel(now);
  $('stats').innerHTML = `
    <li><b>${streak ? plural(streak, 'jour') : '0'}</b><span>série</span></li>
    <li><b>${state.points}</b><span>points</span></li>
    <li><b>${masteredCount(state.verbs) + masteredCount(state.vocab || {}) + masteredCount(state.gram || {}) + masteredCount(state.talk || {})}</b><span>maîtrisés</span></li>`;
  $('start').textContent = !state.started ? 'Commencer' : ready ? `Défi du niveau ${now.lv.n}` : doneToday ? 'Encore une séance' : 'Séance du jour';
  $('start').dataset.mode = ready ? 'boss' : 'daily';
  // Action secondaire : la séance normale quand le défi est proposé, sinon tenter le défi pour sauter le niveau.
  const alt = $('alt-action');
  alt.hidden = !state.started || !now || state.finished;
  alt.textContent = ready ? 'Plutôt une séance normale' : 'Déjà facile ? Tente le défi du niveau';
  alt.dataset.mode = ready ? 'daily' : 'boss';
  $('pet-hint').hidden = !state.started || !!state.petted;
  $('open-nala').hidden = !state.started;
  const name = state.name ? `, ${state.name}` : '';
  $('bubble').textContent = !state.started
    ? 'Appuie sur « Commencer » pour rencontrer Nala.'
    : ready ? `You're ready for the level ${now.lv.n} challenge${name}!`
      : newItems(state).length ? `I have something new to wear${name}!`
      : doneToday ? `Great work today${name}! See you tomorrow.` : `Hi${name}! Ready for today's session?`;
}

// ---------- Modules ----------
const sessionModule = createSession({
  get verbs() { return verbs; },
  get words() { return words; },
  get grams() { return grams; },
  get talks() { return talks; },
  state, save: persist, nala, today,
  canListen: () => state.settings.sound !== false && hasEnglishVoice(),
  // Exercices à voix haute : activés par défaut, sauf si l'élève a dit « je ne peux pas parler » aujourd'hui.
  canSpeak: () => state.settings.speak !== false && state.noSpeak !== today(),
  // Micro : coupé par défaut, un parent l'active dans Réglages. Bloqué ou absent : l'élève se note lui-même.
  canMic: () => state.settings.mic === true && canRecognize() && !lastListen.blocked,
  micFailed: () => { lastListen.blocked = true; },
  onFinish: ({ good, total, boss }) => {
    const before = pointsAtStart;
    let bonus = FINISH_BONUS;
    let title = good === total ? 'Parfait, sans faute !' : good >= total / 2 ? 'Séance terminée, bravo !' : 'Séance terminée !';
    let cheer = good === total ? 'Perfect! You are amazing!' : 'Great session!';
    let note = '';
    if (boss) {
      const from = state.level || 1;
      const passed = good >= bossPass(total);
      if (passed) { levelUp(state, levels.length || from); bonus += LEVEL_BONUS; }
      title = !passed ? 'Presque !' : state.finished ? 'Parcours terminé, bravo !' : `Niveau ${state.level} débloqué !`;
      note = !passed ? `Il faut ${bossPass(total)} bonnes réponses sur ${total}. Entraîne-toi avec les séances du jour, puis retente le défi quand tu veux.` : '';
      cheer = !passed ? 'Almost! Keep practising, you will get it.'
        : state.finished ? 'You finished all the levels! I am so proud of you!' : `Level up! Welcome to level ${state.level}!`;
    }
    state.points += bonus;
    updateStreak(state, today());
    // Récompenses (v5) : badges gagnés, accessoires débloqués par les points de la séance.
    const newBadges = awardBadges(state, today(), { perfect: good === total });
    const unlocked = itemsBetween(before, state.points);
    // Bulle courte : le premier mot de félicitations, puis l'accessoire (le défi du jour a sa carte juste dessous).
    if (unlocked.length) cheer = `${cheer.split('!')[0]}! ${unlockLine(unlocked[unlocked.length - 1])}`;
    persist();
    $('end-title').textContent = title;
    $('end-note').textContent = note;
    $('end-note').hidden = !note;
    $('end-stats').innerHTML = `
      <li><b>${good}/${total}</b><span>bonnes réponses</span></li>
      <li><b>+${good * POINTS_PER_ANSWER + bonus}</b><span>points</span></li>
      ${boss ? `<li><b>${state.level || 1}</b><span>niveau</span></li>` : `<li><b>${plural(state.streak, 'jour')}</b><span>série</span></li>`}`;
    rewards.renderEnd(newBadges, unlocked);
    rewards.dots();
    show('end');
    // Après la séance : le défi du jour, s'il n'est pas encore fait.
    const withChallenge = challenges.renderEnd();
    nala.celebrate(unlocked.length ? cheer : withChallenge ? `${cheer} Here is your challenge for today.` : `${cheer} See you tomorrow!`);
  },
});

const challenges = createChallenges({
  state, save: persist, nala, today,
  list: () => challengeList,
  onChange: () => { $('defis-badge').hidden = !(state.lastDay === today() && challenges.dailyPending()); },
  // Un défi réussi peut débloquer un accessoire ou un badge : Nala le dit avec ses félicitations.
  onPoints: (before) => {
    const items = itemsBetween(before, state.points);
    const badges = awardBadges(state, today());
    rewards.dots();
    if (!items.length && !badges.length) return null;
    const item = items[items.length - 1];
    const fr = [item ? `Nouveau pour Nala : ${item.name} !` : '', badges.length ? `Nouveau badge : ${badges.map((b) => b.name).join(', ')} !` : ''].filter(Boolean).join(' ');
    return { en: item ? unlockLine(item) : 'You won a new badge!', fr };
  },
});

const rewards = createRewards({ state, save: persist, nala, today, show: (name) => show(name) });

const progress = createProgress({ state, get verbs() { return verbs; }, get words() { return words; }, get grams() { return grams; }, get talks() { return talks; }, get levels() { return levels; }, today, rewardsHTML: () => rewards.progressHTML() });

const settings = createSettings({
  state, save: persist,
  onChange: () => {},
  onRestore: (data) => {
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, data);
    persist();
    rewards.dress();
    rewards.dots();
  },
});

const RENDER = {
  home: renderHome,
  defis: () => challenges.renderDefis(),
  progres: () => { progress.render(); rewards.progressSeen(); },
  nala: () => rewards.renderWardrobe(),
  reglages: () => settings.render(),
};

// ---------- Boutons ----------
// La voix ne peut démarrer qu'après un appui (règle de l'iPhone).
$('start').addEventListener('click', () => {
  askPersist();
  if (!state.started) {
    state.started = true;
    persist();
    renderHome();
    nala.celebrate();
    nala.say("Hi, I'm Nala! Let's learn English together!");
    return;
  }
  play($('start').dataset.mode);
});
$('alt-action').addEventListener('click', () => play($('alt-action').dataset.mode));

// Séance du jour, ou défi du niveau (boss).
let pointsAtStart = 0; // pour savoir ce que la séance a débloqué
function play(mode) {
  if (!verbs.length) return;
  pointsAtStart = state.points;
  show('session');
  sessionModule.start({ boss: mode === 'boss' });
}

$('quit').addEventListener('click', () => show('home'));
$('end-home').addEventListener('click', () => show('home'));
$('open-ideas').addEventListener('click', () => show('idees'));
$('open-nala').addEventListener('click', () => show('nala'));
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-back]')) { depth() ? history.back() : show('home'); }
});
$('tabbar').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-go]');
  if (btn && btn.dataset.go !== current) show(btn.dataset.go);
});

// Invitation à installer l'app (sinon Safari peut effacer la progression).
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (!standalone) {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  $('install-hint').textContent = ios
    ? 'Astuce : touche Partager puis « Sur l\'écran d\'accueil » pour installer NalaFluent.'
    : 'Astuce : installe NalaFluent depuis le menu du navigateur (ou dans Réglages).';
  $('install-hint').hidden = false;
}

// Sans vocabulaire, sans grammaire, sans conversation ou sans niveaux (fichier illisible), la séance se fait avec ce qui reste.
const optional = (url) => loadJSON(url).catch(() => null);
Promise.all([loadJSON('data/verbs.json'), loadJSON('data/challenges.json'), optional('data/vocab.json'), optional('data/levels.json'), optional('data/grammar.json'), optional('data/conversation.json')])
  .then(([v, c, voc, lv, gr, cv]) => {
    verbs = v; challengeList = c; words = flattenVocab(voc); levels = lv?.levels || []; grams = flattenGrammar(gr); talks = flattenTalk(cv);
    assignLevels(levels, verbs, words, grams, talks);
    if (current === 'home') renderHome();
  })
  .catch(() => { $('bubble').textContent = 'Le contenu n\'a pas pu être chargé. Vérifie ta connexion puis rouvre l\'appli.'; });

// Récompenses déjà gagnées (élève qui jouait avant la v5) : données sans fanfare, un point rose les signale.
awardBadges(state, today());
persist();
rewards.dress();
rewards.dots();

show('home');

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
