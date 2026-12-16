// NalaFluent : point d'entrée et navigation entre écrans.
import { createAvatar } from './avatar.js';
import { load, save, askPersist } from './storage.js';
import { hasEnglishVoice } from './speech.js';
import { todayStr, updateStreak, currentStreak, masteredCount } from './srs.js';
import { createVerbList } from './modules/verbs.js';
import { flattenVocab } from './modules/vocab.js';
import { createSession, POINTS_PER_ANSWER } from './modules/session.js';
import { createChallenges } from './modules/challenges.js';
import { createProgress } from './modules/progress.js';
import { createSettings } from './modules/settings.js';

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
let verbs = [];
let words = []; // vocabulaire à plat (flattenVocab)
let challengeList = [];

// ---------- Écrans ----------
const SCREENS = ['home', 'session', 'end', 'list', 'defis', 'idees', 'progres', 'reglages'];
const SLOTS = { home: 'home-slot', session: 'session-slot', end: 'end-slot', defis: 'defis-slot' };
// Onglet allumé pour chaque écran (pas de barre d'onglets pendant la séance et à la fin).
const TAB_OF = { home: 'home', list: 'progres', defis: 'defis', idees: 'defis', progres: 'progres', reglages: 'reglages' };
let current = 'home';

// Historique : l'accueil est la racine, chaque écran ouvert ensuite ajoute un niveau
// (history.state.depth). Revenir à l'accueil remonte tous les niveaux d'un coup :
// le bouton retour d'Android quitte alors l'appli du premier coup.
const depth = () => history.state?.depth || 0;
function show(name, push = true) {
  const prev = current;
  current = name;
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
function renderHome() {
  const streak = currentStreak(state, today());
  const doneToday = state.lastDay === today();
  $('stats').innerHTML = `
    <li><b>${streak ? plural(streak, 'jour') : '0'}</b><span>série</span></li>
    <li><b>${state.points}</b><span>points</span></li>
    <li><b>${masteredCount(state.verbs) + masteredCount(state.vocab || {})}</b><span>maîtrisés</span></li>`;
  $('start').textContent = !state.started ? 'Commencer' : doneToday ? 'Encore une séance' : 'Séance du jour';
  $('pet-hint').hidden = !state.started || !!state.petted;
  const name = state.name ? `, ${state.name}` : '';
  $('bubble').textContent = !state.started
    ? 'Appuie sur « Commencer » pour rencontrer Nala.'
    : doneToday ? `Great work today${name}! See you tomorrow.` : `Hi${name}! Ready for today's session?`;
}

// ---------- Modules ----------
const verbList = createVerbList({ get verbs() { return verbs; }, state });

const sessionModule = createSession({
  get verbs() { return verbs; },
  get words() { return words; },
  state, save: persist, nala, today,
  canListen: () => state.settings.sound !== false && hasEnglishVoice(),
  onFinish: ({ good, total }) => {
    state.points += FINISH_BONUS;
    updateStreak(state, today());
    persist();
    $('end-title').textContent = good === total ? 'Parfait, sans faute !' : good >= total / 2 ? 'Séance terminée, bravo !' : 'Séance terminée !';
    $('end-stats').innerHTML = `
      <li><b>${good}/${total}</b><span>bonnes réponses</span></li>
      <li><b>+${good * POINTS_PER_ANSWER + FINISH_BONUS}</b><span>points</span></li>
      <li><b>${plural(state.streak, 'jour')}</b><span>série</span></li>`;
    show('end');
    // Après la séance : le défi du jour, s'il n'est pas encore fait.
    const withChallenge = challenges.renderEnd();
    const cheer = good === total ? 'Perfect! You are amazing!' : 'Great session!';
    nala.celebrate(withChallenge ? `${cheer} Here is your challenge for today.` : `${cheer} See you tomorrow!`);
  },
});

const challenges = createChallenges({
  state, save: persist, nala, today,
  list: () => challengeList,
  onChange: () => { $('defis-badge').hidden = !(state.lastDay === today() && challenges.dailyPending()); },
});

const progress = createProgress({ state, get verbs() { return verbs; }, get words() { return words; }, today });

const settings = createSettings({
  state, save: persist,
  onChange: () => {},
  onRestore: (data) => {
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, data);
    persist();
  },
});

const RENDER = {
  home: renderHome,
  list: () => verbList.renderList(),
  defis: () => challenges.renderDefis(),
  progres: () => progress.render(),
  reglages: () => settings.render(),
};

// ---------- Boutons ----------
// La voix ne peut démarrer qu'après un appui (règle de l'iPhone).
$('start').addEventListener('click', () => {
  askPersist();
  if (!state.started) {
    state.started = true;
    persist();
    nala.celebrate();
    nala.say("Hi, I'm Nala! Let's learn English together!");
    $('start').textContent = 'Séance du jour';
    $('pet-hint').hidden = !!state.petted;
    return;
  }
  if (!verbs.length) return;
  show('session');
  nala.say("Let's go!", "C'est parti !");
  sessionModule.start();
});

$('quit').addEventListener('click', () => show('home'));
$('end-home').addEventListener('click', () => show('home'));
$('open-list').addEventListener('click', () => show('list'));
$('open-ideas').addEventListener('click', () => show('idees'));
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-back]')) { depth() ? history.back() : show('home'); }
  if (e.target.closest('#progress-list')) show('list');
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

// Sans vocabulaire (fichier illisible), la séance se fait avec les verbes seuls.
Promise.all([loadJSON('data/verbs.json'), loadJSON('data/challenges.json'), loadJSON('data/vocab.json').catch(() => null)])
  .then(([v, c, voc]) => { verbs = v; challengeList = c; words = flattenVocab(voc); if (current === 'home') renderHome(); })
  .catch(() => { $('bubble').textContent = 'Le contenu n\'a pas pu être chargé. Vérifie ta connexion puis rouvre l\'appli.'; });

show('home');

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
