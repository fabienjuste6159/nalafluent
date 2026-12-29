// Défis hors appli : défi du jour, défi de la semaine, écran Idées.
// Sur l'honneur : l'élève coche lui-même, aucune pénalité si le défi n'est pas fait.
import { todayStr } from '../srs.js';

// ---------- Logique, sans écran (testée dans tests.html) ----------

// Lundi de la semaine du jour donné (AAAA-MM-JJ).
export function weekStart(day) {
  const [y, m, d] = day.split('-').map(Number);
  const wd = (new Date(y, m - 1, d).getDay() + 6) % 7;
  return todayStr(new Date(y, m - 1, d - wd));
}

const KEYS = { day: ['dailyId', 'dailyDone'], week: ['weeklyId', 'weeklyDone'] };

function pickOther(list, type, exclude, rand) {
  const pool = list.filter((c) => c.type === type && c.id !== exclude);
  return pool.length ? pool[Math.floor(rand() * pool.length)].id : exclude;
}

// Nouveau défi du jour chaque jour, nouveau défi de la semaine chaque lundi.
export function refresh(cs, list, today, rand = Math.random) {
  if (!list.length) return cs; // contenu pas encore chargé : on ne tire rien
  const valid = (id, type) => list.some((c) => c.id === id && c.type === type);
  if (cs.day !== today || !valid(cs.dailyId, 'day')) { cs.dailyId = pickOther(list, 'day', cs.dailyId, rand); cs.day = today; cs.dailyDone = false; }
  const week = weekStart(today);
  if (cs.week !== week || !valid(cs.weeklyId, 'week')) { cs.weeklyId = pickOther(list, 'week', cs.weeklyId, rand); cs.week = week; cs.weeklyDone = false; }
  cs.done = cs.done || 0;
  return cs;
}

export function currentChallenge(cs, list, type) {
  return list.find((c) => c.id === cs[KEYS[type][0]]) || null;
}

// « Autre défi » : un défi différent du même type (tant qu'il n'est pas fait).
export function swap(cs, list, type, rand = Math.random) {
  const [idKey, doneKey] = KEYS[type];
  if (!cs[doneKey]) cs[idKey] = pickOther(list, type, cs[idKey], rand);
  return cs[idKey];
}

// « Fait ! » : donne les points une seule fois. Renvoie les points gagnés.
export function complete(state, list, type) {
  const cs = state.challenges;
  const [, doneKey] = KEYS[type];
  const c = currentChallenge(cs, list, type);
  if (!c || cs[doneKey]) return 0;
  cs[doneKey] = true;
  cs.done = (cs.done || 0) + 1;
  state.points += c.points;
  return c.points;
}

// ---------- Écrans ----------

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CHEERS = ['Awesome! Well done!', 'Great job! Keep it up!', 'Fantastic! Your English is getting better!'];

// ctx : { state, save, nala, today(), list(), onChange(), onPoints(before) }
// onPoints : après un défi réussi, renvoie { en, fr } si un accessoire ou un badge est gagné (v5).
export function createChallenges(ctx) {
  const cs = () => refresh(ctx.state.challenges, ctx.list(), ctx.today());

  function cardHTML(type) {
    const c = currentChallenge(cs(), ctx.list(), type);
    if (!c) return '';
    const done = cs()[KEYS[type][1]];
    return `
      <article class="challenge ${type === 'week' ? 'week' : ''} ${done ? 'done' : ''}" data-type="${type}">
        <p class="c-kind">${type === 'day' ? 'Défi du jour' : 'Défi de la semaine'}</p>
        <p class="c-text">${esc(c.text)}</p>
        <p class="c-meta">${esc(c.duration)} · ${c.points} points</p>
        ${done
          ? `<p class="c-done">Défi réussi ! ${type === 'day' ? 'Un nouveau défi t\'attend demain.' : 'Un nouveau défi arrive lundi.'}</p>`
          : `<div class="c-actions">
               <button class="big-button" data-act="done">Fait !</button>
               <button class="link-button" data-act="swap">Autre défi</button>
             </div>`}
      </article>`;
  }

  function mount(container, types) {
    container.innerHTML = types.map(cardHTML).join('');
  }

  // Un seul gestionnaire par conteneur de cartes.
  function bind(container, types) {
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      const type = btn.closest('.challenge').dataset.type;
      if (btn.dataset.act === 'done') {
        const before = ctx.state.points;
        const pts = complete(ctx.state, ctx.list(), type);
        const reward = pts ? ctx.onPoints?.(before) : null;
        ctx.save();
        ctx.nala.celebrate();
        const cheer = CHEERS[Math.floor(Math.random() * CHEERS.length)];
        ctx.nala.say(reward ? `${cheer} ${reward.en}` : cheer, `Bravo ! +${pts} points${reward ? `. ${reward.fr}` : ''}`);
        try { navigator.vibrate?.(30); } catch { /* pas de vibration */ }
      } else {
        swap(cs(), ctx.list(), type);
        ctx.save();
        ctx.nala.say('How about this one?', 'Et celui-là ?');
      }
      mount(container, types);
      ctx.onChange?.();
    });
  }

  const defisCards = document.getElementById('defis-cards');
  const endCard = document.getElementById('end-challenge');
  bind(defisCards, ['day', 'week']);
  bind(endCard, ['day']);

  return {
    renderDefis() {
      mount(defisCards, ['day', 'week']);
      ctx.nala.say("Here are your challenges. You can do them outside the app!", 'Tes défis à faire en dehors de l\'appli. Coche « Fait ! » quand c\'est fait.');
    },
    // Après la séance de verbes : la carte du défi du jour, s'il n'est pas encore fait.
    renderEnd() {
      if (cs().dailyDone) { endCard.innerHTML = ''; return false; }
      mount(endCard, ['day']);
      return true;
    },
    dailyPending: () => !cs().dailyDone,
  };
}
