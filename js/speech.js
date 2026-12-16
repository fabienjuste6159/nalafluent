// Voix de Nala : synthèse vocale intégrée au téléphone (gratuite, hors connexion).
let voices = [];
const synth = window.speechSynthesis;

function refresh() { voices = synth ? synth.getVoices() : []; }
if (synth) { refresh(); synth.addEventListener?.('voiceschanged', refresh); }

// Vrai si le téléphone a au moins une voix anglaise.
export function hasEnglishVoice() {
  if (!voices.length) refresh();
  return voices.some((v) => v.lang.toLowerCase().replace('_', '-').startsWith('en'));
}

// Vrai si le téléphone a la voix demandée (en-GB ou en-US).
export function hasVoice(lang) {
  if (!voices.length) refresh();
  return voices.some((v) => v.lang.toLowerCase().replace('_', '-') === lang.toLowerCase());
}

// Les voix installées sur l'appareil d'abord : une voix « en ligne » (Chrome sur ordinateur)
// enverrait le texte sur internet.
export function pickVoice(lang = 'en-GB') {
  const norm = (l) => l.replace('_', '-').toLowerCase();
  const list = [...voices].sort((a, b) => (b.localService === true) - (a.localService === true));
  return list.find((v) => norm(v.lang) === lang.toLowerCase())
      || list.find((v) => norm(v.lang).startsWith('en'))
      || null;
}

// Parle et appelle onStart / onEnd (pour animer la bouche). Sans voix anglaise : texte seul.
export function speak(text, { lang = 'en-GB', rate = 0.9, onStart, onEnd } = {}) {
  if (!synth) { onEnd?.(); return false; }
  if (!voices.length) refresh();
  const voice = pickVoice(lang);
  if (!voice && voices.length) { onEnd?.(); return false; }
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voice ? voice.lang : lang;
  if (voice) u.voice = voice;
  u.rate = rate;
  // Sécurité : sur iPhone, l'événement end n'arrive pas toujours. On arrête la bouche au plus tard après ce délai.
  let done = false;
  const finish = () => { if (done) return; done = true; clearTimeout(watchdog); onEnd?.(); };
  const watchdog = setTimeout(finish, 2000 + (text.length * 90) / rate);
  u.onstart = () => onStart?.();
  u.onend = u.onerror = finish;
  synth.speak(u);
  return true;
}
