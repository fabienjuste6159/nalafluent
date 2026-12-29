// Nala : affichage, états et animations, voix + bulle de texte.
import { nalaSVG, NALA_CSS } from './nala-svg.js';
import { speak } from './speech.js';

const css = document.createElement('style');
css.textContent = NALA_CSS + `
.nala-box { position: relative; }
.confetti { position: absolute; inset: 0; pointer-events: none; overflow: visible; }
.confetti i { position: absolute; top: 30%; left: 50%; width: 8px; height: 12px; border-radius: 2px; animation: confetti 1.2s ease-out forwards; }
@keyframes confetti { to { transform: translate(var(--x), var(--y)) rotate(var(--r)); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .confetti { display: none; } }
.nala-box { cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; border-radius: 24px; }
.nala-box:focus-visible { outline: 3px solid #ff4fa3; outline-offset: 4px; }
.hearts { position: absolute; inset: 0; pointer-events: none; overflow: visible; }
.hearts svg { position: absolute; top: 22%; left: calc(50% - 11px); width: 22px; fill: #ff4fa3; animation: heart 1.1s ease-out forwards; }
.slot-small .hearts svg { width: 14px; left: calc(50% - 7px); }
@keyframes heart { from { transform: translate(var(--x), 0) scale(0.6); opacity: 1; } to { transform: translate(var(--x), -70px) scale(1.15); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .hearts { display: none; } }`;
document.head.append(css);

const PHRASES = {
  happy: ['Well done!', 'Great job!', 'Perfect!', 'Brilliant!', 'Yes, that\'s right!'],
  // On passe au verbe suivant après une erreur : pas de « try again » ici.
  encourage: ['Almost!', "Don't worry, you'll get it next time.", 'Good try!', 'Keep going, you can do it!'],
};
// Typographie française dans la bulle : espace insécable dans « … » et avant ? ! : ;
// (la ponctuation ne se retrouve jamais seule en début de ligne).
export const frenchSpaces = (t) => String(t).replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»').replace(/ ([?!:;])/g, '\u00a0$1');
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Caresse : quand on touche Nala, elle réagit avec une petite phrase (jamais deux fois la même de suite).
// Au bout de 8 caresses d'affilée, elle rappelle gentiment qu'on est là pour l'anglais.
export const PET_PHRASES = ['Woof!', 'Woof woof!', 'That tickles!', 'I love you too!', 'More, please!',
  "Who's a good dog? Me!", "Let's play!", 'Do you like my ears?', 'Is it dinner time?'];
export const PET_ENOUGH = "Okay, okay! Let's learn some English now!";
export function petPhrase(count, last, rand = Math.random) {
  if (count > 0 && count % 8 === 0) return PET_ENOUGH;
  const pool = PET_PHRASES.filter((p) => p !== last);
  return pool[Math.floor(rand() * pool.length)];
}
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';

// options.quiet() : vrai quand Nala ne doit pas parler si on la caresse (pendant une question,
// la bulle garde la consigne). options.onPet() : appelé à chaque caresse.
export function createAvatar(box, bubble, getSettings = () => ({}), options = {}) {
  box.classList.add('nala-box');
  box.innerHTML = nalaSVG('contour', 'nala');
  const svg = box.querySelector('svg');
  let mouthTimer = null;

  // Clignement des yeux toutes les 3 à 6 s
  (function blink() {
    svg.classList.remove('blink'); void svg.getBoundingClientRect(); svg.classList.add('blink');
    setTimeout(blink, 3000 + Math.random() * 3000);
  })();

  function setState(name, ms = 1600) {
    svg.classList.remove('happy', 'encourage', 'listen');
    void svg.getBoundingClientRect();
    if (name) svg.classList.add(name);
    if (name && ms) setTimeout(() => svg.classList.remove(name), ms);
  }

  function mouthStart() {
    const shapes = ['half', 'open', 'half', 'closed'];
    let i = 0; clearInterval(mouthTimer);
    mouthTimer = setInterval(() => { svg.dataset.mouth = shapes[i++ % shapes.length]; }, 130);
  }
  function mouthStop() { clearInterval(mouthTimer); svg.dataset.mouth = 'closed'; }

  // Tout ce que dit Nala s'affiche dans la bulle, même son coupé.
  // display : texte de la bulle s'il doit différer de ce qui est dit (exercice d'écoute).
  // Chaque phrase a un numéro : seule la fin de la dernière phrase arrête la bouche
  // (la phrase coupée par une nouvelle signale sa fin en retard, surtout sur iPhone).
  let talkId = 0;
  function say(text, display = text) {
    if (bubble) bubble.textContent = frenchSpaces(display);
    const id = ++talkId;
    const s = getSettings();
    if (s.sound === false) { mouthStop(); return; }
    speak(text, {
      lang: s.voice, rate: s.rate,
      onStart: () => { if (id === talkId) mouthStart(); },
      onEnd: () => { if (id === talkId) mouthStop(); },
    });
  }

  function celebrate() {
    const layer = document.createElement('div');
    layer.className = 'confetti';
    const colors = ['#ff4fa3', '#5b3df5', '#20b26b', '#ffc93c', '#d81b72'];
    layer.innerHTML = Array.from({ length: 28 }, (_, i) => {
      const x = Math.round((Math.random() - 0.5) * 260), y = Math.round(-60 - Math.random() * 140), r = Math.round(Math.random() * 720);
      return `<i style="background:${colors[i % colors.length]};--x:${x}px;--y:${y}px;--r:${r}deg"></i>`;
    }).join('');
    box.append(layer);
    setTimeout(() => layer.remove(), 1400);
    setState('happy');
  }

  // Caresse : oreilles qui bougent, yeux plissés, petits cœurs, et une petite phrase
  // (au plus une toutes les 1,2 s, pour que la voix ne bégaie pas si on tape vite).
  let petCount = 0, petLast = '', petSpoke = 0, petTimer = null, petReset = null;
  function pet() {
    svg.classList.remove('pet'); void svg.getBoundingClientRect(); svg.classList.add('pet');
    clearTimeout(petTimer);
    petTimer = setTimeout(() => svg.classList.remove('pet'), 1200);
    box.querySelector('.hearts')?.remove();
    const layer = document.createElement('div');
    layer.className = 'hearts';
    layer.innerHTML = [-34, 0, 30].map((x, i) => HEART.replace('<svg', `<svg style="--x:${x}px;animation-delay:${i * 0.12}s"`)).join('');
    box.append(layer);
    setTimeout(() => layer.remove(), 1500);
    options.onPet?.();
    if (options.quiet?.()) return;
    petCount += 1;
    clearTimeout(petReset);
    petReset = setTimeout(() => { petCount = 0; }, 4000);
    const now = Date.now();
    const enough = petCount % 8 === 0;
    if (!enough && now - petSpoke < 1200) return;
    petSpoke = now;
    petLast = petPhrase(petCount, petLast);
    say(petLast);
  }
  box.setAttribute('role', 'button');
  box.setAttribute('tabindex', '0');
  box.setAttribute('aria-label', 'Caresser Nala');
  box.removeAttribute('aria-hidden');
  box.addEventListener('click', pet);
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pet(); } });

  return {
    say,
    pet,
    // after : texte ajouté après la phrase de réaction (par exemple la bonne réponse).
    happy(after = '') { setState('happy'); say((pick(PHRASES.happy) + ' ' + after).trim()); },
    encourage(after = '') { setState('encourage'); say((pick(PHRASES.encourage) + ' ' + after).trim()); },
    celebrate(text) { celebrate(); if (text) say(text); },
    listen(on = true) { setState(on ? 'listen' : null, 0); },
    // Accessoires (v5) : un calque par groupe acc-* du dessin (voir outfitLayers dans js/accessories.js).
    wear(layers = {}) {
      for (const k of ['under', 'neck', 'eyes', 'head']) { const g = svg.querySelector(`#nala-acc-${k}`); if (g) g.innerHTML = layers[k] || ''; }
    },
    svg,
  };
}
