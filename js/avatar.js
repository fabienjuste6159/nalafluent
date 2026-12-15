// Nala : affichage, états et animations, voix + bulle de texte.
import { nalaSVG, NALA_CSS } from './nala-svg.js';
import { speak } from './speech.js';

const css = document.createElement('style');
css.textContent = NALA_CSS + `
.nala-box { position: relative; }
.confetti { position: absolute; inset: 0; pointer-events: none; overflow: visible; }
.confetti i { position: absolute; top: 30%; left: 50%; width: 8px; height: 12px; border-radius: 2px; animation: confetti 1.2s ease-out forwards; }
@keyframes confetti { to { transform: translate(var(--x), var(--y)) rotate(var(--r)); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .confetti { display: none; } }`;
document.head.append(css);

const PHRASES = {
  happy: ['Well done!', 'Great job!', 'Perfect!', 'Brilliant!', 'Yes, that\'s right!'],
  encourage: ["Almost! Let's try again.", "Don't worry, you'll get it next time.", 'Good try!', 'Keep going, you can do it!'],
};
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function createAvatar(box, bubble, getSettings = () => ({})) {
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
  function say(text) {
    if (bubble) bubble.textContent = text;
    const s = getSettings();
    if (s.sound === false) return;
    speak(text, { lang: s.voice, rate: s.rate, onStart: mouthStart, onEnd: mouthStop });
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

  return {
    say,
    happy(text) { setState('happy'); say(text || pick(PHRASES.happy)); },
    encourage(text) { setState('encourage'); say(text || pick(PHRASES.encourage)); },
    celebrate(text) { celebrate(); if (text) say(text); },
    listen(on = true) { setState(on ? 'listen' : null, 0); },
    svg,
  };
}
