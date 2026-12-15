// NalaFluent : point d'entrée et navigation entre écrans (écran d'accueil provisoire, étape 1).
import { createAvatar } from './avatar.js';
import { load, askPersist } from './storage.js';

const state = load();
const bubble = document.getElementById('bubble');

const nala = createAvatar(document.getElementById('avatar'), bubble, () => state.settings);

// La voix ne peut démarrer qu'après un appui (règle de l'iPhone).
document.getElementById('start').addEventListener('click', () => {
  askPersist();
  nala.celebrate();
  nala.say("Hi, I'm Nala! Let's learn English together!");
});

// Invitation à installer l'app (sinon Safari peut effacer la progression).
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (!standalone) {
  const hint = document.getElementById('install-hint');
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  hint.textContent = ios
    ? 'Astuce : touche Partager puis « Sur l\'écran d\'accueil » pour installer NalaFluent.'
    : 'Astuce : installe NalaFluent depuis le menu du navigateur pour l\'avoir sur ton écran d\'accueil.';
  hint.hidden = false;
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
