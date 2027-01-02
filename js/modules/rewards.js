// Récompenses (v5) : accessoires de Nala débloqués avec les points, badges pour les grandes étapes.
// Les points ne se dépensent pas : un accessoire débloqué le reste, l'élève choisit ce que Nala porte.
import { ITEMS, itemById, itemThumb, outfitLayers } from '../accessories.js';
import { masteredCount } from '../srs.js';

// ---------- Logique, sans écran (testée dans tests.html) ----------

// Icônes des badges : traits blancs sur une pastille de couleur (viewBox 0 0 24 24).
const ICONS = {
  paw: '<g fill="currentColor" stroke="none"><ellipse cx="12" cy="15.5" rx="4.6" ry="3.8"/><circle cx="6.2" cy="10.5" r="2"/><circle cx="9.6" cy="6.8" r="2"/><circle cx="14.4" cy="6.8" r="2"/><circle cx="17.8" cy="10.5" r="2"/></g>',
  flame: '<path d="M12 21c-4 0-6.5-2.6-6.5-6 0-3.6 3-5.5 3.6-9 2 1.4 3 3.1 3.1 4.8 1-.8 1.6-2 1.8-3.3 2.4 1.9 4.5 4.4 4.5 7.5 0 3.4-2.5 6-6.5 6z"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  speech: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z"/><path d="M8 9h8M8 12.5h5"/>',
  flag: '<path d="M6 21V4h11l-2 4 2 4H6"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M8.5 14l2.2 2.2 4.3-4.4"/>',
  book: '<path d="M4 5.5C6.5 4.5 9.5 4.6 12 6.5c2.5-1.9 5.5-2 8-1V19c-2.5-1-5.5-.9-8 1-2.5-1.9-5.5-2-8-1z"/><path d="M12 6.5V20"/>',
  letters: '<path d="M3.5 19 8 5.5 12.5 19M5.3 14h5.4M15.5 10v9M15.5 14.5c0-2.5 1.3-4.5 3-4.5s2.5 1.8 2.5 4.5-1 4.5-2.5 4.5-3-2-3-4.5z"/>',
  mountain: '<path d="M2.5 19.5 9.5 7l4 7 2-3.2 6 8.7z"/><path d="M8 9.7l1.5 1.3 1.6-1.4"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/>',
};

// test(state, event) : event porte ce qui ne se lit pas dans la sauvegarde (séance sans faute).
export const BADGES = [
  { id: 'first', name: 'Première séance', how: 'Termine ta première séance.', icon: 'paw', color: '#ff4fa3', test: (s) => !!s.lastDay },
  { id: 'streak3', name: '3 jours de suite', how: 'Fais une séance 3 jours de suite.', icon: 'flame', color: '#f08a24', test: (s) => (s.streak || 0) >= 3 },
  { id: 'streak7', name: '7 jours de suite', how: 'Fais une séance 7 jours de suite.', icon: 'flame', color: '#e8590c', test: (s) => (s.streak || 0) >= 7 },
  { id: 'streak30', name: '30 jours de suite', how: 'Fais une séance 30 jours de suite.', icon: 'flame', color: '#c92a2a', test: (s) => (s.streak || 0) >= 30 },
  { id: 'perfect', name: 'Sans faute', how: 'Termine une séance sans erreur.', icon: 'star', color: '#e0a31c', test: (s, e) => !!e.perfect },
  { id: 'speak20', name: 'À voix haute', how: 'Dis 20 phrases en anglais.', icon: 'speech', color: '#d81b72', test: (s) => (s.spoken || 0) >= 20 },
  { id: 'challenge', name: 'Défi relevé', how: 'Réussis un défi hors appli.', icon: 'flag', color: '#1fa463', test: (s) => (s.challenges?.done || 0) >= 1 },
  { id: 'week', name: 'Défi de la semaine', how: 'Réussis un défi de la semaine.', icon: 'calendar', color: '#137a46', test: (s) => !!s.challenges?.weeklyDone },
  { id: 'verbs25', name: '25 verbes', how: 'Maîtrise 25 verbes irréguliers.', icon: 'book', color: '#2f6fdc', test: (s) => masteredCount(s.verbs || {}) >= 25 },
  { id: 'words100', name: '100 mots', how: 'Maîtrise 100 mots.', icon: 'letters', color: '#1c7ed6', test: (s) => masteredCount(s.vocab || {}) >= 100 },
  { id: 'a2', name: 'Niveau A2', how: 'Arrive au niveau 4.', icon: 'mountain', color: '#5b3df5', test: (s) => (s.level || 1) >= 4 },
  { id: 'finished', name: 'Parcours terminé', how: 'Réussis le défi du niveau 10.', icon: 'trophy', color: '#3d25c4', test: (s) => !!s.finished },
];

export const unlockedItems = (points) => ITEMS.filter((x) => (points || 0) >= x.points);
export const nextItem = (points) => ITEMS.find((x) => (points || 0) < x.points) || null;
// Accessoires débloqués en passant de before à after points (fin de séance, défi réussi).
export const itemsBetween = (before, after) => ITEMS.filter((x) => before < x.points && x.points <= after);

// Donne les badges gagnés et pas encore reçus (avec la date du jour). Renvoie les nouveaux.
export function awardBadges(state, day, event = {}) {
  state.badges = state.badges || {};
  const fresh = BADGES.filter((b) => !state.badges[b.id] && b.test(state, event));
  for (const b of fresh) state.badges[b.id] = day;
  return fresh;
}

// Mettre ou enlever un accessoire : 'on', 'off', ou null s'il n'est pas encore débloqué.
// Un seul accessoire par emplacement : le nouveau remplace l'ancien.
export function toggleItem(state, id) {
  const item = itemById(id);
  if (!item || (state.points || 0) < item.points) return null;
  const outfit = { ...(state.outfit || {}) };
  if (outfit[item.slot] === id) { delete outfit[item.slot]; state.outfit = outfit; return 'off'; }
  outfit[item.slot] = id;
  state.outfit = outfit;
  return 'on';
}

// Ce que Nala porte vraiment : seulement des accessoires connus et débloqués (code de sauvegarde ancien ou modifié).
export function wornOutfit(state) {
  const out = {};
  for (const [slot, id] of Object.entries(state.outfit || {})) {
    const item = itemById(id);
    if (item && item.slot === slot && (state.points || 0) >= item.points) out[slot] = id;
  }
  return out;
}

// Nouveautés pas encore vues : les accessoires se débloquent dans l'ordre, on compte ceux déjà montrés.
export const newItems = (state) => unlockedItems(state.points).slice(state.seenItems || 0);
export const newBadges = (state) => BADGES.filter((b) => state.badges?.[b.id] && !(state.seenBadges || []).includes(b.id));

// ---------- Écrans ----------

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nb = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f'); // 10 000
const LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
export function medal(b, earned = true) {
  return `<span class="medal${earned ? '' : ' off'}" style="--c:${b.color}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[b.icon]}</svg></span>`;
}
const day = (d) => { const [, m, j] = String(d).split('-'); return m ? `le ${Number(j)}/${Number(m)}` : ''; };

// ctx : { state, save, nala, today(), show(name), onChange() }
export function createRewards(ctx) {
  const wardrobe = document.getElementById('wardrobe-body');
  const endBox = document.getElementById('end-rewards');

  // Nala porte sa tenue sur tous les écrans.
  function dress() { ctx.nala.wear(outfitLayers(wornOutfit(ctx.state))); }

  // Points roses : nouveaux accessoires (bouton de l'accueil), nouveaux badges (onglet Progrès).
  function dots() {
    const s = ctx.state;
    document.getElementById('nala-dot').hidden = !newItems(s).length;
    document.getElementById('progres-badge').hidden = !newBadges(s).length;
  }

  // Mettre un accessoire : Nala réagit tout de suite et dit ce qu'elle porte, en anglais.
  function wear(id, { quiet = false } = {}) {
    const item = itemById(id);
    const res = toggleItem(ctx.state, id);
    if (!res) {
      const left = item.points - (ctx.state.points || 0);
      ctx.nala.say(`Keep playing to unlock ${item.plural ? 'them' : 'it'}!`, `Encore ${nb(left)} points pour débloquer ${item.name}.`);
      return res;
    }
    ctx.save();
    dress();
    if (!quiet) {
      if (res === 'on') ctx.nala.happy(`Do you like my ${item.en}?`);
      else ctx.nala.say(`Okay, I'm taking ${item.plural ? 'them' : 'it'} off.`, `Nala enlève ${item.name}.`);
    }
    return res;
  }

  // Écran des accessoires : Nala en grand, sa tenue, les 12 accessoires dans l'ordre où ils se débloquent.
  function renderWardrobe() {
    const s = ctx.state;
    const worn = wornOutfit(s);
    const next = nextItem(s.points);
    const fresh = new Set(newItems(s).map((x) => x.id));
    const have = unlockedItems(s.points).length;
    wardrobe.innerHTML = `
      <p class="w-points"><b>${nb(s.points || 0)}</b> points · ${have} accessoire${have > 1 ? 's' : ''} sur ${ITEMS.length}</p>
      ${next ? `<p class="hint">Prochain : ${esc(next.name)} à ${nb(next.points)} points.</p>` : '<p class="hint">Tu as tout débloqué, bravo !</p>'}
      <ul class="items">${ITEMS.map((x) => {
        const open = (s.points || 0) >= x.points;
        const on = worn[x.slot] === x.id;
        return `<li><button class="item${on ? ' on' : ''}${open ? '' : ' locked'}" data-item="${x.id}" aria-pressed="${on}">
          ${itemThumb(x)}
          <span class="i-name">${esc(x.name)}</span>
          <span class="i-meta">${on ? 'Porté' : open ? (fresh.has(x.id) ? 'Nouveau !' : 'Mettre') : `${LOCK}${nb(x.points)} pts`}</span>
        </button></li>`;
      }).join('')}</ul>
      <p class="hint">Touche un accessoire pour le mettre à Nala, touche-le encore pour l'enlever. Les points ne se dépensent pas.</p>`;
    if (fresh.size) ctx.nala.celebrate();
    ctx.nala.say(have ? 'What should I wear today?' : 'Play a session to unlock my first accessory!',
      have ? 'Qu\'est-ce que je mets aujourd\'hui ?' : 'Fais une séance pour débloquer mon premier accessoire !');
    s.seenItems = have;
    ctx.save();
    dots();
  }
  wardrobe.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-item]');
    if (!btn) return;
    const res = wear(btn.dataset.item);
    if (!res) return;
    // Mise à jour des boutons sans tout redessiner (la bulle de Nala garde sa phrase).
    const worn = wornOutfit(ctx.state);
    wardrobe.querySelectorAll('[data-item]').forEach((b) => {
      const item = itemById(b.dataset.item);
      if ((ctx.state.points || 0) < item.points) return;
      const on = worn[item.slot] === item.id;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('.i-meta').textContent = on ? 'Porté' : 'Mettre';
    });
  });

  // Progrès : entrée vers les accessoires et les 12 badges (les nouveaux sont marqués une fois).
  function progressHTML() {
    const s = ctx.state;
    const have = unlockedItems(s.points).length;
    const earned = BADGES.filter((b) => s.badges?.[b.id]).length;
    const fresh = new Set(newBadges(s).map((b) => b.id));
    const worn = Object.values(wornOutfit(s)).map(itemById);
    const show = worn[0] || unlockedItems(s.points).slice(-1)[0] || ITEMS[0];
    return `
      <button class="wardrobe-entry" data-open-nala>
        <span class="we-thumb">${itemThumb(show)}</span>
        <span class="we-text"><b>Les accessoires de Nala</b><span>${have} sur ${ITEMS.length} débloqués${newItems(s).length ? ' · nouveau !' : ''}</span></span>
        <span class="we-go" aria-hidden="true">›</span>
      </button>
      <h3>Tes badges <span class="h-count">${earned} sur ${BADGES.length}</span></h3>
      <ul class="badges">${BADGES.map((b) => {
        const when = s.badges?.[b.id];
        return `<li class="${when ? 'earned' : 'locked'}${fresh.has(b.id) ? ' new' : ''}">
          ${medal(b, !!when)}
          <b>${esc(b.name)}</b>
          <small>${when ? (fresh.has(b.id) ? 'Nouveau !' : `Gagné ${day(when)}`) : esc(b.how)}</small>
        </li>`;
      }).join('')}</ul>`;
  }
  // Après l'affichage de Progrès : les nouveaux badges sont vus.
  function progressSeen() {
    const s = ctx.state;
    s.seenBadges = BADGES.filter((b) => s.badges?.[b.id]).map((b) => b.id);
    ctx.save();
    dots();
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-open-nala]')) ctx.show('nala'); });

  // Fin de séance : nouveaux badges et accessoires débloqués, avec « Lui mettre » pour l'essayer tout de suite.
  function renderEnd(badges, items) {
    const parts = [];
    if (badges.length) {
      parts.push(`<div class="reward">
        <span class="r-icons">${badges.map((b) => medal(b)).join('')}</span>
        <p><b>${badges.length > 1 ? 'Nouveaux badges' : 'Nouveau badge'} :</b> ${esc(badges.map((b) => b.name).join(', '))}</p>
      </div>`);
    }
    if (items.length) {
      const last = items[items.length - 1];
      parts.push(`<div class="reward">
        <span class="r-icons r-item">${itemThumb(last)}</span>
        <p><b>Nouveau pour Nala :</b> ${esc(items.map((x) => x.name).join(', '))}</p>
        ${items.length === 1 ? `<button class="small-button" data-wear="${last.id}">Lui mettre</button>` : '<button class="small-button" data-open-nala>Voir</button>'}
      </div>`);
    }
    endBox.innerHTML = parts.join('');
    endBox.hidden = !parts.length;
  }
  endBox.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-wear]');
    if (!btn) return;
    const item = itemById(btn.dataset.wear);
    if (wornOutfit(ctx.state)[item.slot] !== item.id) wear(item.id);
    else ctx.nala.happy(`Do you like my ${item.en}?`);
    btn.replaceWith(Object.assign(document.createElement('span'), { className: 'r-done', textContent: 'Porté !' }));
    // L'élève l'a vu et mis : ce n'est plus une nouveauté (pas de point rose pour lui).
    const fresh = newItems(ctx.state);
    if (fresh.length === 1 && fresh[0].id === item.id) { ctx.state.seenItems = unlockedItems(ctx.state.points).length; ctx.save(); dots(); }
  });

  return { dress, dots, renderWardrobe, progressHTML, progressSeen, renderEnd, wear };
}
