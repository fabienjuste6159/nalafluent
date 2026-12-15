// Voix de Nala : synthèse vocale intégrée au téléphone (gratuite, hors connexion).
let voices = [];
const synth = window.speechSynthesis;

function refresh() { voices = synth ? synth.getVoices() : []; }
if (synth) { refresh(); synth.addEventListener?.('voiceschanged', refresh); }

export function pickVoice(lang = 'en-GB') {
  const norm = (l) => l.replace('_', '-').toLowerCase();
  return voices.find((v) => norm(v.lang) === lang.toLowerCase())
      || voices.find((v) => norm(v.lang).startsWith('en'))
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
  u.onstart = () => onStart?.();
  u.onend = u.onerror = () => onEnd?.();
  synth.speak(u);
  return true;
}
