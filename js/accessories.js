// Accessoires de Nala (v5) : débloqués avec les points, l'élève choisit ce qu'elle porte.
// Un accessoire par emplacement : tête, yeux, cou. Les points ne se dépensent pas : un accessoire débloqué le reste.
// Dessins dans le repère de js/nala-svg.js (viewBox 0 0 200 240), même trait que Nala.

const INK = '#2b1d14';
const st = (w = 3.5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const heart = (cx, cy) => `M${cx} ${cy + 14} C${cx - 22} ${cy + 1} ${cx - 19} ${cy - 17} ${cx - 8} ${cy - 15} C${cx - 3} ${cy - 14} ${cx} ${cy - 9} ${cx} ${cy - 6} C${cx} ${cy - 9} ${cx + 3} ${cy - 14} ${cx + 8} ${cy - 15} C${cx + 19} ${cy - 17} ${cx + 22} ${cy + 1} ${cx} ${cy + 14} Z`;

// slot : head (sur la tête, entre les oreilles), eyes, neck. under : dessiné sous le collier (il reste visible).
// box : cadrage de la vignette. scale : agrandi sur Nala (autour du haut de la tête ou du collier).
// name : en français, avec l'article, pour les messages. en : ce que dit Nala (« Do you like my … ? »).
// Rangés par points : l'ordre de déblocage.
export const ITEMS = [
  { id: 'bow', slot: 'head', points: 50, box: '62 28 76 44', scale: 1.2, name: 'le nœud rose', en: 'bow', svg: `
    <g ${st(3)}>
      <path d="M100 50 Q86 32 73 37 Q66 50 73 63 Q86 68 100 50 Z" fill="#ff4fa3"/>
      <path d="M100 50 Q114 32 127 37 Q134 50 127 63 Q114 68 100 50 Z" fill="#ff4fa3"/>
      <circle cx="100" cy="50" r="6.5" fill="#d81b72"/>
    </g>
    <g fill="#ffd1e6"><circle cx="81" cy="45" r="2.6"/><circle cx="79" cy="56" r="2"/><circle cx="119" cy="45" r="2.6"/><circle cx="121" cy="56" r="2"/></g>` },
  { id: 'round-glasses', slot: 'eyes', points: 300, box: '30 80 140 44', name: 'les lunettes rondes', en: 'glasses', plural: true, svg: `
    <g fill="none" stroke="#5b3df5" stroke-width="4" stroke-linecap="round">
      <circle cx="70" cy="102" r="16" fill="#cfe6ff" fill-opacity="0.3"/>
      <circle cx="130" cy="102" r="16" fill="#cfe6ff" fill-opacity="0.3"/>
      <path d="M86 100 Q100 92 114 100"/><path d="M54 98 L33 92"/><path d="M146 98 L167 92"/>
    </g>` },
  { id: 'bandana', slot: 'neck', under: true, points: 600, box: '56 164 88 68', name: 'le bandana', en: 'bandana', svg: `
    <path d="M60 168 Q100 190 140 168 L104 222 Q100 228 96 222 Z" fill="#2f6fdc" ${st(3)}/>
    <g fill="#fff"><circle cx="100" cy="206" r="3"/><circle cx="88" cy="194" r="2.5"/><circle cx="112" cy="194" r="2.5"/><circle cx="76" cy="184" r="2"/><circle cx="124" cy="184" r="2"/></g>` },
  { id: 'cap', slot: 'head', points: 1000, box: '66 22 100 50', scale: 1.25, name: 'la casquette', en: 'cap', svg: `
    <path d="M118 57 Q147 48 163 58 Q152 68 120 65 Z" fill="#3d25c4" ${st()}/>
    <path d="M71 61 C70 28 130 28 129 61 Q100 54 71 61 Z" fill="#5b3df5" ${st()}/>
    <path d="M100 33 V57 M86 36 Q82 46 83 58 M114 36 Q118 46 117 58" fill="none" stroke="#3d25c4" stroke-width="2"/>
    <circle cx="100" cy="31" r="4" fill="#ff4fa3" ${st(2)}/>` },
  { id: 'sunglasses', slot: 'eyes', points: 1500, box: '30 80 140 44', name: 'les lunettes de soleil', en: 'sunglasses', plural: true, svg: `
    <g ${st(3)}>
      <path d="M49 90 H91 V97 Q91 114 70 114 Q49 114 49 97 Z" fill="#1f2230"/>
      <path d="M109 90 H151 V97 Q151 114 130 114 Q109 114 109 97 Z" fill="#1f2230"/>
      <path d="M91 95 Q100 89 109 95 M49 93 L32 88 M151 93 L168 88" fill="none"/>
    </g>
    <path d="M56 96 L68 96 M116 96 L128 96" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.55"/>` },
  { id: 'bow-tie', slot: 'neck', points: 2000, box: '68 166 64 40', scale: 1.1, name: 'le nœud papillon', en: 'bow tie', svg: `
    <g ${st(3)}>
      <path d="M100 186 L78 174 Q73 186 78 198 Z" fill="#5b3df5"/>
      <path d="M100 186 L122 174 Q127 186 122 198 Z" fill="#5b3df5"/>
      <rect x="93.5" y="179.5" width="13" height="13" rx="3.5" fill="#3d25c4"/>
    </g>
    <g fill="#b3a4ff"><circle cx="85" cy="183" r="2"/><circle cx="85" cy="191" r="2"/><circle cx="115" cy="183" r="2"/><circle cx="115" cy="191" r="2"/></g>` },
  { id: 'beanie', slot: 'head', points: 3000, box: '62 10 76 64', scale: 1.2, name: 'le bonnet', en: 'woolly hat', svg: `
    <path d="M71 60 C68 22 132 22 129 60 Z" fill="#20b39b" ${st()}/>
    <path d="M86 30 Q84 44 85 56 M100 27 V56 M114 30 Q116 44 115 56" fill="none" stroke="#17907d" stroke-width="2.2"/>
    <path d="M67 53 Q100 59 133 53 L133 65 Q100 71 67 65 Z" fill="#17907d" ${st()}/>
    <circle cx="100" cy="23" r="9" fill="#fbf6ef" ${st(3)}/>` },
  { id: 'heart-glasses', slot: 'eyes', points: 4000, box: '30 80 140 44', name: 'les lunettes cœur', en: 'heart glasses', plural: true, svg: `
    <g fill="#ff4fa3" fill-opacity="0.35" stroke="#d81b72" stroke-width="4" stroke-linejoin="round">
      <path d="${heart(70, 103)}"/><path d="${heart(130, 103)}"/>
    </g>
    <path d="M86 97 Q100 90 114 97 M52 97 L33 91 M148 97 L167 91" fill="none" stroke="#d81b72" stroke-width="4" stroke-linecap="round"/>` },
  { id: 'party-hat', slot: 'head', points: 5000, box: '66 2 68 68', scale: 1.1, name: 'le chapeau de fête', en: 'party hat', svg: `
    <path d="M80 60 L100 10 L120 60 Q100 67 80 60 Z" fill="#ffcf33" ${st()}/>
    <g fill="#ff4fa3"><circle cx="93" cy="50" r="3.4"/><circle cx="106" cy="40" r="3"/><circle cx="97" cy="30" r="2.6"/><circle cx="110" cy="55" r="2.8"/></g>
    <g fill="#5b3df5"><circle cx="103" cy="24" r="2.2"/><circle cx="90" cy="41" r="2.2"/><circle cx="101" cy="54" r="2.4"/></g>
    <circle cx="100" cy="10" r="6" fill="#ff4fa3" ${st(3)}/>` },
  { id: 'top-hat', slot: 'head', points: 6500, box: '60 6 80 64', scale: 1.15, name: 'le chapeau haut-de-forme', en: 'top hat', svg: `
    <path d="M78 58 L80 14 Q100 10 120 14 L122 58 Z" fill="#2b2b38" ${st()}/>
    <path d="M79 45 L121 45 L121.6 55 L78.4 55 Z" fill="#ff4fa3"/>
    <path d="M64 58 Q100 50 136 58 Q136 66 100 67 Q64 66 64 58 Z" fill="#2b2b38" ${st()}/>
    <path d="M86 18 Q84 32 85 40" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity="0.35"/>` },
  { id: 'medal', slot: 'neck', points: 8000, box: '78 188 44 44', scale: 1.35, name: "la médaille d'or", en: 'gold medal', svg: `
    <path d="M92 193 L100 210 L108 193" fill="none" stroke="#5b3df5" stroke-width="6" stroke-linejoin="round"/>
    <circle cx="100" cy="217" r="12" fill="#f5c242" ${st(3)}/>
    <circle cx="100" cy="217" r="7" fill="#ffd966"/>
    <path d="M100 212 L101.8 215.6 L105.7 216.1 L102.9 218.8 L103.6 222.7 L100 220.8 L96.4 222.7 L97.1 218.8 L94.3 216.1 L98.2 215.6 Z" fill="#e0a31c"/>` },
  { id: 'crown', slot: 'head', points: 10000, box: '62 9 76 56', scale: 1.2, name: 'la couronne', en: 'crown', svg: `
    <path d="M71 61 L69 27 L86 42 L100 18 L114 42 L131 27 L129 61 Q100 55 71 61 Z" fill="#f5c242" ${st()}/>
    <circle cx="69" cy="26" r="4" fill="#f5c242" ${st(2.5)}/><circle cx="100" cy="17" r="4" fill="#f5c242" ${st(2.5)}/><circle cx="131" cy="26" r="4" fill="#f5c242" ${st(2.5)}/>
    <circle cx="100" cy="47" r="5" fill="#ff4fa3" ${st(2.5)}/>
    <circle cx="83" cy="51" r="3.5" fill="#2f6fdc" ${st(2)}/><circle cx="117" cy="51" r="3.5" fill="#2f6fdc" ${st(2)}/>` },
];

export const SLOTS = ['head', 'eyes', 'neck'];
export const SLOT_NAMES = { head: 'Sur la tête', eyes: 'Sur les yeux', neck: 'Au cou' };
const ORIGIN = { head: [100, 60], eyes: [100, 102], neck: [100, 190] };

// Nala annonce un accessoire débloqué : « a new cap », mais « new glasses » (pluriel en anglais).
export const unlockLine = (item) => `You unlocked ${item.plural ? 'new' : 'a new'} ${item.en} for me!`;
export const itemById = (id) => ITEMS.find((x) => x.id === id) || null;

// Vignette d'un accessoire, pour la grille des accessoires.
export function itemThumb(item) {
  return `<svg viewBox="${item.box}" aria-hidden="true" focusable="false">${item.svg}</svg>`;
}

// Ce que porte Nala, par calque de son dessin (voir les groupes acc-* de js/nala-svg.js).
export function outfitLayers(outfit = {}) {
  const layers = { under: '', neck: '', eyes: '', head: '' };
  for (const slot of SLOTS) {
    const item = itemById(outfit[slot]);
    if (!item || item.slot !== slot) continue;
    const [x, y] = ORIGIN[slot];
    const svg = item.scale ? `<g transform="translate(${x} ${y}) scale(${item.scale}) translate(${-x} ${-y})">${item.svg}</g>` : item.svg;
    layers[item.under ? 'under' : slot] += svg;
  }
  return layers;
}
