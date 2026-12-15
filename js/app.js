// NalaFluent : point d'entrée et navigation entre écrans.
import { createAvatar } from './avatar.js';
import { load, save, askPersist } from './storage.js';
import { hasEnglishVoice } from './speech.js';
import { todayStr, updateStreak, currentStreak, masteredCount } from './srs.js';
import { createVerbs } from './modules/verbs.js';

const state = load();
const $ = (id) => document.getElementById(id);
const persist = () => save(state);
const today = () => todayStr();

const nala = createAvatar($('avatar'), $('bubble'), () => state.settings);
const FINISH_BONUS = 20;

// ---------- Écrans ----------
const SCREENS = { home: 'screen-home', session: 'screen-session', end: 'screen-end', list: 'screen-list' };
const SLOTS = { home: 'home-slot', session: 'session-slot', end: 'end-slot' };
let current = 'home';

function show(name) {
  current = name;
  for (const [key, id] of Object.entries(SCREENS)) $(id).hidden = key !== name;
  if (SLOTS[name]) $(SLOTS[name]).append($('nala-wrap'));
  window.scrollTo(0, 0);
  // Le bouton retour du téléphone ramène à l'accueil.
  if (name !== 'home' && location.hash !== '#' + name) history.pushState(null, '', '#' + name);
  if (name === 'home') { if (location.hash) history.replaceState(null, '', location.pathname); renderHome(); }
}
window.addEventListener('popstate', () => { if (!location.hash && current !== 'home') show('home'); });

// ---------- Accueil ----------
function plural(n, word) { return `${n} ${word}${n > 1 ? 's' : ''}`; }
function renderHome() {
  const streak = currentStreak(state, today());
  const doneToday = state.lastDay === today();
  $('stats').innerHTML = `
    <li><b>${streak ? plural(streak, 'jour') : '0'}</b><span>série</span></li>
    <li><b>${state.points}</b><span>points</span></li>
    <li><b>${masteredCount(state.verbs)}/${verbs.length || 91}</b><span>maîtrisés</span></li>`;
  $('start').textContent = !state.started ? 'Commencer' : doneToday ? 'Encore une séance' : 'Séance du jour';
  const name = state.name ? `, ${state.name}` : '';
  $('bubble').textContent = !state.started
    ? 'Appuie sur « Commencer » pour rencontrer Nala.'
    : doneToday ? `Great work today${name}! See you tomorrow.` : `Hi${name}! Ready for today's session?`;
}

// ---------- Verbes ----------
let verbs = [];
const verbsModule = createVerbs({
  get verbs() { return verbs; },
  state, save: persist, nala, today,
  canListen: () => state.settings.sound !== false && hasEnglishVoice(),
  onFinish: ({ good, total }) => {
    state.points += FINISH_BONUS;
    updateStreak(state, today());
    persist();
    $('end-title').textContent = good === total ? 'Parfait, sans faute !' : good >= total / 2 ? 'Séance terminée, bravo !' : 'Séance terminée !';
    $('end-stats').innerHTML = `
      <li><b>${good}/${total}</b><span>bonnes réponses</span></li>
      <li><b>+${good * 10 + FINISH_BONUS}</b><span>points</span></li>
      <li><b>${plural(state.streak, 'jour')}</b><span>série</span></li>`;
    show('end');
    nala.celebrate(good === total ? 'Perfect! You are amazing!' : 'Great session! See you tomorrow!');
  },
});

// La voix ne peut démarrer qu'après un appui (règle de l'iPhone).
$('start').addEventListener('click', () => {
  askPersist();
  if (!state.started) {
    state.started = true;
    persist();
    nala.celebrate();
    nala.say("Hi, I'm Nala! Let's learn irregular verbs together!");
    $('start').textContent = 'Séance du jour';
    return;
  }
  if (!verbs.length) return;
  show('session');
  nala.say("Let's go!", "C'est parti !");
  verbsModule.start();
});

$('quit').addEventListener('click', () => show('home'));
$('end-home').addEventListener('click', () => show('home'));
$('open-list').addEventListener('click', () => { verbsModule.renderList(); show('list'); });
$('list-back').addEventListener('click', () => show('home'));

// Test de la voix : dit une phrase et signale s'il n'y a pas de voix anglaise sur le téléphone.
$('test-voice').addEventListener('click', () => {
  nala.say('Hello! Can you hear me? This is my English voice.');
  setTimeout(() => {
    if (!hasEnglishVoice()) $('bubble').textContent = 'Pas de voix anglaise sur ce téléphone : Nala parlera par écrit, dans cette bulle.';
  }, 600);
});

// Invitation à installer l'app (sinon Safari peut effacer la progression).
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (!standalone) {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  $('install-hint').textContent = ios
    ? 'Astuce : touche Partager puis « Sur l\'écran d\'accueil » pour installer NalaFluent.'
    : 'Astuce : installe NalaFluent depuis le menu du navigateur pour l\'avoir sur ton écran d\'accueil.';
  $('install-hint').hidden = false;
}

fetch('data/verbs.json').then((r) => r.json()).then((data) => { verbs = data; renderHome(); }).catch(() => {
  $('bubble').textContent = 'Les verbes n\'ont pas pu être chargés. Vérifie ta connexion puis rouvre l\'appli.';
});

show('home');

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
