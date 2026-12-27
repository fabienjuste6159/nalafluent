// Écran Réglages : prénom, voix, vitesse, son, parler (micro), installation, changement de téléphone, à propos.
import { speak, hasVoice, voiceInfo, lastSpeech, canRecognize, listenOnce, lastListen, micMessage } from '../speech.js';
import { exportCode, importCode } from '../storage.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VOICES = [['en-GB', 'Britannique'], ['en-US', 'Américaine']];
const RATES = [[0.75, 'Lente'], [0.9, 'Normale'], [1.05, 'Rapide']];
// Phrase d'explication avant d'activer le micro (demandée dans le cahier des charges).
export const MIC_WARNING = 'Pour vérifier la phrase dite, le téléphone envoie la voix à Google ou à Apple, qui la transforment en texte. Il faut internet.';

// ctx : { state, save, onRestore(newState), onChange() }
export function createSettings(ctx) {
  const root = document.getElementById('settings-body');
  let installPrompt = null;
  let pendingImport = null;
  let message = { save: '', restore: '' };
  let micNote = '';

  // Android (Chrome) : le navigateur propose l'installation, on la garde pour le bouton.
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; if (!root.closest('[hidden]')) render(); });

  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);

  function seg(name, items, currentValue) {
    return `<div class="segmented" role="group">${items.map(([value, label]) =>
      `<button data-set="${name}" data-value="${value}" aria-pressed="${String(value) === String(currentValue)}">${label}</button>`).join('')}</div>`;
  }

  function installHTML() {
    if (standalone()) return '<p>NalaFluent est installée sur ton écran d\'accueil. Ta progression est bien gardée.</p>';
    if (installPrompt) return '<p>Installe NalaFluent pour l\'ouvrir comme une vraie appli, même sans connexion.</p><button class="big-button" data-act="install">Installer NalaFluent</button>';
    if (ios) return '<p>Dans Safari, touche <b>Partager</b>, puis <b>Sur l\'écran d\'accueil</b>. Sinon, l\'iPhone peut effacer ta progression après quelques jours sans visite.</p>';
    return '<p>Dans le menu du navigateur, choisis <b>Installer l\'application</b> ou <b>Ajouter à l\'écran d\'accueil</b>.</p>';
  }

  // Parler : exercices à voix haute (activés par défaut) et micro (coupé par défaut, pour un parent).
  function speakHTML(s) {
    const on = s.speak !== false;
    const micOn = s.mic === true;
    const mic = !canRecognize()
      ? '<p class="hint">Ce navigateur ne permet pas le micro : l\'élève dit la phrase à voix haute, écoute Nala et se note lui-même.</p>'
      : `<div class="row">
          <span>Micro (pour un parent)</span>
          <button class="switch" data-act="mic" role="switch" aria-checked="${micOn}"><i></i><span class="sr">Micro</span></button>
        </div>
        <p class="hint">${esc(MIC_WARNING)} Sans micro, l'élève se note lui-même.</p>
        ${micOn ? '<button class="link-button" data-act="mic-test">Tester le micro</button>' : ''}
        ${micNote ? `<p class="hint" id="mic-status">${esc(micNote)}</p>`
          : micOn && lastListen.error ? `<p class="note">${esc(micMessage(lastListen.error))}</p>` : ''}`;
    return `<section class="panel">
        <h3>Parler</h3>
        <div class="row">
          <span>Exercices à voix haute</span>
          <button class="switch" data-act="speak" role="switch" aria-checked="${on}"><i></i><span class="sr">Exercices à voix haute</span></button>
        </div>
        <p class="hint">Nala donne une phrase en français, l'élève la dit en anglais.</p>
        ${on ? mic : ''}
      </section>`;
  }

  function render() {
    const s = ctx.state.settings;
    const missing = !hasVoice(s.voice) && hasVoice(s.voice === 'en-GB' ? 'en-US' : 'en-GB');
    // Diagnostic : quelle voix Nala utilise sur ce téléphone.
    const info = voiceInfo(s.voice);
    const voiceLine = !info.supported ? 'Ce navigateur ne sait pas faire parler Nala : elle écrit dans sa bulle.'
      : info.name ? `Voix utilisée sur ce téléphone : ${info.name}.`
      : info.total ? 'Aucune voix anglaise sur ce téléphone : Nala écrit dans sa bulle sans parler.'
      : '';
    root.innerHTML = `
      <section class="panel">
        <h3>Ton prénom</h3>
        <label class="field"><span>Facultatif : Nala l'utilise pour te saluer. Il reste sur ce téléphone.</span>
          <input id="set-name" type="text" maxlength="20" placeholder="Prénom ou pseudo" value="${esc(ctx.state.name || '')}" autocomplete="off" autocorrect="off" spellcheck="false"></label>
      </section>

      <section class="panel">
        <h3>Voix de Nala</h3>
        ${seg('voice', VOICES, s.voice)}
        ${missing ? '<p class="note">Ce téléphone n\'a pas cette voix : Nala utilise une autre voix anglaise.</p>' : ''}
        <h4>Vitesse</h4>
        ${seg('rate', RATES, s.rate)}
        <div class="row">
          <span>Son</span>
          <button class="switch" data-act="sound" role="switch" aria-checked="${s.sound !== false}"><i></i><span class="sr">Son</span></button>
        </div>
        <button class="link-button" data-act="test">Écouter la voix</button>
        <p class="hint" id="voice-status">${esc(voiceLine)}</p>
      </section>

      ${speakHTML(s)}

      <section class="panel">
        <h3>Installer l'appli</h3>
        ${installHTML()}
      </section>

      <section class="panel">
        <h3>Changer de téléphone</h3>
        <p>Copie ton code et garde-le, par exemple dans tes notes. Sur le nouveau téléphone, colle-le ici.</p>
        <button class="big-button" data-act="export">Copier mon code</button>
        <textarea id="export-code" readonly rows="3" hidden aria-label="Ton code de sauvegarde"></textarea>
        ${message.save ? `<p class="note ok">${esc(message.save)}</p>` : ''}
        <label class="field"><span>Coller un code</span>
          <textarea id="import-code" rows="3" placeholder="Colle ton code ici" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea></label>
        ${pendingImport
          ? `<p class="note">Ta progression actuelle sera remplacée par celle du code (${pendingImport.points || 0} points).</p>
             <div class="c-actions"><button class="big-button" data-act="confirm-import">Oui, remplacer</button><button class="link-button" data-act="cancel-import">Annuler</button></div>`
          : '<button class="link-button" data-act="import">Restaurer ma progression</button>'}
        ${message.restore ? `<p class="note">${esc(message.restore)}</p>` : ''}
      </section>

      <section class="panel about">
        <h3>À propos</h3>
        <p>NalaFluent ne collecte aucune donnée. Pas de compte, pas de publicité, rien n'est envoyé sur internet : ta progression reste sur ce téléphone.</p>
        <p>Seule exception, si un parent active le micro : pendant un exercice à voix haute, la voix passe par Google ou Apple pour être transformée en texte. L'appli ne garde rien.</p>
        <p>La voix de Nala vient de ton téléphone. Les liens de l'écran Idées s'ouvrent dans ton navigateur, en dehors de l'appli.</p>
      </section>`;
  }

  root.addEventListener('input', (e) => {
    if (e.target.id === 'set-name') {
      ctx.state.name = e.target.value.trim().slice(0, 20);
      ctx.save();
      ctx.onChange?.();
    }
  });

  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const s = ctx.state.settings;
    if (btn.dataset.set) {
      s[btn.dataset.set] = btn.dataset.set === 'rate' ? Number(btn.dataset.value) : btn.dataset.value;
      ctx.save();
      render();
      if (s.sound !== false) speak(btn.dataset.set === 'rate' ? 'This is my speed.' : `Hello! This is my ${s.voice === 'en-GB' ? 'British' : 'American'} voice.`, { lang: s.voice, rate: s.rate });
      return;
    }
    const act = btn.dataset.act;
    if (act === 'sound') { s.sound = s.sound === false; ctx.save(); render(); }
    if (act === 'speak') { s.speak = s.speak === false; ctx.save(); render(); }
    if (act === 'mic') {
      // Le micro ne s'allume qu'après la phrase d'explication.
      if (s.mic !== true && !window.confirm(`${MIC_WARNING} Activer le micro ?`)) return;
      s.mic = s.mic !== true;
      micNote = s.mic ? 'Micro activé. Touche « Tester le micro » : le téléphone va demander l\'autorisation.' : '';
      ctx.save();
      render();
    }
    if (act === 'mic-test') {
      micNote = 'Dis « Hello Nala »…';
      render();
      try {
        const heard = await listenOnce({ lang: s.voice });
        lastListen.blocked = false;
        micNote = `Le micro marche. Nala a entendu : « ${heard[0]} ».`;
      } catch (code) {
        micNote = code === 'no-speech' || code === 'aborted' ? 'Nala n\'a rien entendu. Réessaie en parlant près du téléphone.' : micMessage(code);
      }
      if (!root.closest('[hidden]')) render();
    }
    if (act === 'test') {
      speak('Hello! Can you hear me? This is my English voice.', { lang: s.voice, rate: s.rate });
      const status = () => document.getElementById('voice-status');
      status().textContent = 'Écoute bien…';
      // Démarrée mais rien entendu : c'est le volume ou le mode silencieux du téléphone.
      setTimeout(() => {
        if (!status()) return;
        status().textContent = lastSpeech.error
          ? `La voix n'a pas pu démarrer (erreur « ${lastSpeech.error} »).`
          : lastSpeech.started
            ? 'Le téléphone a lancé la voix. Tu n\'entends rien ? Monte le volume et enlève le mode silencieux.'
            : 'La voix n\'a pas démarré. Ferme complètement l\'appli, rouvre-la et réessaie.';
      }, 2500);
    }
    if (act === 'install' && installPrompt) {
      installPrompt.prompt();
      try { await installPrompt.userChoice; } catch { /* ignoré */ }
      installPrompt = null;
      render();
    }
    if (act === 'export') {
      const code = exportCode(ctx.state);
      let copied = false;
      try { await navigator.clipboard.writeText(code); copied = true; } catch { /* copie refusée : on affiche le code */ }
      message = { save: copied ? 'Code copié ! Colle-le dans tes notes pour le garder.' : 'Sélectionne le code ci-dessous et copie-le.', restore: '' };
      render();
      const area = document.getElementById('export-code');
      area.value = code;
      area.hidden = false;
      if (!copied) area.select();
    }
    if (act === 'import') {
      const data = importCode(document.getElementById('import-code').value);
      message = { save: '', restore: data ? '' : 'Ce code ne marche pas. Vérifie qu\'il est complet, sans espace en trop.' };
      pendingImport = data;
      const typed = document.getElementById('import-code').value;
      render();
      document.getElementById('import-code').value = typed;
    }
    if (act === 'cancel-import') { pendingImport = null; render(); }
    if (act === 'confirm-import' && pendingImport) {
      ctx.onRestore(pendingImport);
      pendingImport = null;
      message = { save: '', restore: 'Progression restaurée !' };
      render();
    }
  });

  return { render };
}
