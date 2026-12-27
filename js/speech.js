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

// ---------- Écoute de l'élève (micro) ----------
// Reconnaissance vocale du navigateur : bien sur Android avec Chrome, moins sûre sur iPhone.
// La voix part chez Google ou Apple pour être transformée en texte : le micro est coupé par défaut,
// un parent l'active dans Réglages. Rien n'est gardé par l'appli, sauf le dernier code d'erreur.
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canRecognize = () => !!Recognition;
export const lastListen = { error: '' };
let recognizer = null;

// Écoute une phrase. Résout avec les transcriptions possibles (la plus probable d'abord),
// ou rejette avec un code : no-speech, not-allowed, service-not-allowed, network, audio-capture, aborted, unsupported.
export function listenOnce({ lang = 'en-GB', maxMs = 9000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!Recognition) { lastListen.error = 'unsupported'; reject('unsupported'); return; }
    stopListening({ discard: true });
    if (synth && (synth.speaking || synth.pending)) synth.cancel();
    const r = new Recognition();
    recognizer = r;
    r.lang = lang;
    r.interimResults = false;
    r.continuous = false;
    r.maxAlternatives = 5;
    let settled = false;
    // Sécurité : certains téléphones n'envoient jamais la fin de l'écoute.
    const watchdog = setTimeout(() => { try { r.stop(); } catch { /* déjà arrêté */ } setTimeout(() => fail('no-speech'), 1500); }, maxMs);
    function finish() { settled = true; clearTimeout(watchdog); if (recognizer === r) recognizer = null; }
    function fail(code) {
      if (settled) return;
      finish();
      if (code !== 'no-speech' && code !== 'aborted') lastListen.error = code;
      reject(code);
    }
    r.onresult = (e) => {
      if (settled) return;
      const res = e.results[0];
      const out = [];
      for (let i = 0; i < res.length; i++) if (res[i].transcript) out.push(res[i].transcript.trim());
      if (!out.length) { fail('no-speech'); return; }
      finish();
      lastListen.error = '';
      resolve(out);
    };
    r.onerror = (e) => fail(e?.error || 'error');
    r.onend = () => fail('no-speech');
    try { r.start(); } catch { fail('not-allowed'); }
  });
}

// Arrête l'écoute en cours. L'élève retouche le micro : le micro rend ce qu'il a entendu.
// discard (on quitte la question ou l'écran) : ce qui a été entendu est jeté.
export function stopListening({ discard = false } = {}) {
  const r = recognizer;
  recognizer = null;
  if (r) { try { if (discard) r.abort(); else r.stop(); } catch { /* déjà arrêté */ } }
}

// Message en français pour un code d'erreur du micro.
export function micMessage(code) {
  return {
    'not-allowed': 'Le micro est bloqué. Autorise-le dans les réglages du navigateur.',
    'service-not-allowed': 'Le micro ne marche pas ici. Sur iPhone, essaie dans Safari plutôt que dans l\'appli installée.',
    network: 'Il faut internet pour le micro.',
    'audio-capture': 'Aucun micro trouvé sur cet appareil.',
    unsupported: 'Ce navigateur ne permet pas le micro.',
  }[code] || 'Le micro n\'a pas marché.';
}
