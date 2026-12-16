// Voix de Nala : synthèse vocale intégrée au téléphone (gratuite, hors connexion).
let voices = [];
const synth = window.speechSynthesis;

function refresh() { voices = synth ? synth.getVoices() : []; }
if (synth) { refresh(); synth.addEventListener?.('voiceschanged', refresh); }

const norm = (l) => String(l || '').replace('_', '-').toLowerCase();
const isEnglish = (v) => norm(v.lang).startsWith('en');

// Voix « fantaisie » d'Apple (chantées, robotiques) : jamais pour Nala.
const NOVELTY = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Fred|Good News|Hysterical|Jester|Junior|Kathy|Organ|Pipe Organ|Princess|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/i;
// Voix anciennes, plus robotiques : seulement s'il n'y a rien d'autre.
const ROBOTIC = /^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/i;

// Choisit la voix dans une liste (fonction testée dans tests.html).
// Priorités : la langue demandée (en-GB ou en-US), puis une voix installée sur l'appareil
// (une voix « en ligne », sur Chrome ordinateur, enverrait le texte sur internet), puis une voix naturelle.
export function chooseVoice(list, lang = 'en-GB') {
  let best = null, bestScore = -1;
  for (const v of list) {
    if (!isEnglish(v) || NOVELTY.test(v.name || '')) continue;
    let score = norm(v.lang) === norm(lang) ? 8 : 2;
    if (v.localService === true) score += 4;
    if (ROBOTIC.test(v.name || '')) score -= 3;
    if (score > bestScore) { best = v; bestScore = score; }
  }
  return best;
}

// Vrai si le téléphone a au moins une voix anglaise utilisable.
export function hasEnglishVoice() {
  if (!voices.length) refresh();
  return !!chooseVoice(voices, 'en-GB');
}

// Vrai si le téléphone a la voix demandée (en-GB ou en-US).
export function hasVoice(lang) {
  if (!voices.length) refresh();
  return voices.some((v) => norm(v.lang) === norm(lang) && !NOVELTY.test(v.name || ''));
}

export function pickVoice(lang = 'en-GB') { return chooseVoice(voices, lang); }

// Pour l'écran Réglages : quelle voix Nala utilise sur ce téléphone.
export function voiceInfo(lang) {
  if (!voices.length) refresh();
  const v = pickVoice(lang);
  return { supported: !!synth, total: voices.length, name: v ? `${v.name} (${v.lang})` : '' };
}

// Dernière phrase : la voix a-t-elle démarré ? Sert au diagnostic des Réglages
// (démarrée mais rien entendu = volume ou mode silencieux du téléphone).
export const lastSpeech = { started: false, error: '' };
let speechId = 0;

// Parle et appelle onStart / onEnd (pour animer la bouche). Sans voix anglaise : texte seul.
export function speak(text, { lang = 'en-GB', rate = 0.9, onStart, onEnd } = {}) {
  const id = ++speechId;
  lastSpeech.started = false; lastSpeech.error = '';
  if (!synth) { lastSpeech.error = 'pas de synthèse vocale'; onEnd?.(); return false; }
  if (!voices.length) refresh();
  const voice = pickVoice(lang);
  if (!voice && voices.length) { lastSpeech.error = 'aucune voix anglaise'; onEnd?.(); return false; }
  // On coupe la phrase en cours seulement s'il y en a une.
  if (synth.speaking || synth.pending) synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voice ? voice.lang : lang;
  if (voice) u.voice = voice;
  u.rate = rate;
  // Sécurité : sur iPhone, l'événement end n'arrive pas toujours. On arrête la bouche au plus tard après ce délai.
  let done = false;
  const finish = () => { if (done) return; done = true; clearTimeout(watchdog); onEnd?.(); };
  const watchdog = setTimeout(finish, 2000 + (text.length * 90) / rate);
  u.onstart = () => { if (id === speechId) lastSpeech.started = true; onStart?.(); };
  u.onend = finish;
  u.onerror = (e) => {
    const code = e?.error || 'inconnue';
    if (id === speechId && code !== 'interrupted' && code !== 'canceled') lastSpeech.error = code;
    finish();
  };
  synth.speak(u);
  return true;
}
