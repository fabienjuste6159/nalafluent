// Sauvegarde locale : une seule clé versionnée, toujours dans un try/catch.
const KEY = 'nalafluent.v1';

const DEFAULTS = { version: 1, started: false, petted: false, name: '', points: 0, streak: 0, lastDay: null, level: 1, finished: false, verbs: {}, vocab: {}, gram: {}, talk: {}, challenges: {}, badges: {}, outfit: {}, seenItems: 0, seenBadges: [], spoken: 0, settings: { voice: 'en-GB', rate: 0.9, sound: true, speak: true, mic: false } };

// Données lues complétées par les valeurs par défaut (réglages compris, s'il en manque un).
// JSON plutôt que structuredClone, absent des iPhone sous iOS 15.3 ou avant.
function withDefaults(data = {}) {
  const base = JSON.parse(JSON.stringify(DEFAULTS));
  return { ...base, ...data, settings: { ...base.settings, ...(data.settings || {}) } };
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return withDefaults(raw ? JSON.parse(raw) : {});
  } catch { return withDefaults(); }
}

export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}

// Export / import : un code à copier-coller pour changer de téléphone.
export function exportCode(state) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
}
export function importCode(code) {
  try {
    const data = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    if (!data || data.version !== 1) return null;
    return withDefaults(data);
  } catch { return null; }
}

// Demande au navigateur de ne pas effacer les données (utile sur iPhone).
export function askPersist() {
  try { navigator.storage?.persist?.(); } catch { /* rien */ }
}
