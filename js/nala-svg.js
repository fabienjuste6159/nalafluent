// Dessin de Nala en SVG (style A, cartoon à contour).
// Chaque partie animable a un id : tête, oreilles, yeux, paupières, sourcils, bouche (3 formes).
// Groupes acc-* vides : les accessoires (js/accessories.js) s'y placent, ceux de la tête bougent avec elle.
// p = préfixe des id (utile quand plusieurs Nala sont sur la même page).

const C = {
  fur: '#b98a5e', furDark: '#8f6847', stripe: '#6f6058', white: '#fbf6ef',
  earIn: '#f1a2b4', muzzle: '#9b8170', nose: '#5b6576', eye: '#9a5a22',
  ink: '#2b1d14', pink: '#ff4fa3', pink2: '#d81b72', pink3: '#ffb3d6', silver: '#c9ced6',
};

// Style retenu : A, cartoon à contour épais (les styles B et C ont été écartés).
const STYLES = {
  contour: { stroke: C.ink, sw: 4, eyeR: 10, stripes: false, grad: false },
};

export function nalaSVG(style = 'contour', p = 'nala') {
  const s = STYLES[style];
  const st = `stroke="${s.stroke}" stroke-width="${s.sw}" stroke-linejoin="round" stroke-linecap="round"`;
  const fur = s.grad ? `url(#${p}-gfur)` : C.fur;
  const R = s.eyeR;

  const stripes = s.stripes ? `
    <g opacity="0.45" stroke="${C.stripe}" stroke-width="3" stroke-linecap="round" fill="none">
      <path d="M42 100 q6 8 2 18"/><path d="M158 100 q-6 8 -2 18"/>
      <path d="M40 124 q7 6 4 16"/><path d="M160 124 q-7 6 -4 16"/><path d="M52 76 q4 6 2 12"/><path d="M148 76 q-4 6 -2 12"/>
    </g>` : '';
  const bodyStripes = s.stripes ? `
    <g opacity="0.4" stroke="${C.stripe}" stroke-width="3" stroke-linecap="round" fill="none">
      <path d="M58 180 q6 10 2 22"/><path d="M142 180 q-6 10 -2 22"/><path d="M66 205 q5 8 1 16"/><path d="M134 205 q-5 8 -1 16"/>
    </g>` : '';

  return `
<svg class="nala nala-${style}" viewBox="0 0 200 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Nala">
  <defs>
    <radialGradient id="${p}-gfur" cx="50%" cy="35%" r="70%">
      <stop offset="0" stop-color="#cfa173"/><stop offset="1" stop-color="${C.furDark}"/>
    </radialGradient>
    <clipPath id="${p}-collarclip"><path d="M58 160 Q100 180 142 160 L144 175 Q100 195 56 175 Z"/></clipPath>
  </defs>

  <!-- Corps -->
  <g id="${p}-body">
    <path d="M62 166 Q52 205 58 236 L142 236 Q148 205 138 166 Z" fill="${fur}" ${st}/>
    ${bodyStripes}
    <path d="M82 184 Q100 180 118 184 Q122 210 110 230 Q100 236 90 230 Q78 210 82 184 Z" fill="${C.white}"/>
    <path d="M70 236 L70 218 Q70 210 79 210 Q88 210 88 218 L88 236" fill="${fur}" ${st}/>
    <path d="M112 236 L112 218 Q112 210 121 210 Q130 210 130 218 L130 236" fill="${fur}" ${st}/>
    <path d="M70 236 L70 228 Q79 222 88 228 L88 236 Z" fill="${C.white}" ${st}/>
    <path d="M112 236 L112 228 Q121 222 130 228 L130 236 Z" fill="${C.white}" ${st}/>
  </g>

  <g id="${p}-acc-under"></g>

  <!-- Collier camouflage rose -->
  <g id="${p}-collar">
    <path d="M58 160 Q100 180 142 160 L144 175 Q100 195 56 175 Z" fill="${C.pink}" ${st}/>
    <g clip-path="url(#${p}-collarclip)">
      <rect x="62" y="164" width="12" height="7" fill="${C.pink2}"/><rect x="84" y="173" width="10" height="8" fill="${C.pink3}"/>
      <rect x="104" y="172" width="12" height="7" fill="${C.pink2}"/><rect x="126" y="164" width="9" height="8" fill="${C.pink3}"/>
      <rect x="72" y="172" width="7" height="6" fill="${C.pink3}"/><rect x="117" y="174" width="7" height="6" fill="${C.pink3}"/>
    </g>
    <circle cx="100" cy="192" r="7" fill="none" stroke="${C.silver}" stroke-width="3.5"/>
    <rect x="128" y="164" width="9" height="10" rx="2" fill="${C.silver}" stroke="${s.sw ? C.ink : 'none'}" stroke-width="${s.sw ? 1.5 : 0}"/>
  </g>
  <g id="${p}-acc-neck"></g>

  <!-- Tête -->
  <g id="${p}-head">
    <g id="${p}-ear-left" class="ear ear-left">
      <path d="M40 98 Q32 50 30 6 Q58 24 86 62 Z" fill="${fur}" ${st}/>
      <path d="M46 88 Q40 54 38 22 Q58 38 76 64 Z" fill="${C.earIn}"/>
      <path d="M30 6 L16 14 L36 26 Z" fill="${C.furDark}" ${st}/>
    </g>
    <g id="${p}-ear-right" class="ear ear-right">
      <path d="M160 98 Q168 50 170 6 Q142 24 114 62 Z" fill="${fur}" ${st}/>
      <path d="M154 88 Q160 54 162 22 Q142 38 124 64 Z" fill="${C.earIn}"/>
      <path d="M170 6 L184 14 L164 26 Z" fill="${C.furDark}" ${st}/>
    </g>

    <path id="${p}-skull" d="M100 52 C146 52 172 74 172 108 C172 132 164 150 146 160 Q100 174 54 160 C36 150 28 132 28 108 C28 74 54 52 100 52 Z" fill="${fur}" ${st}/>
    ${stripes}

    <!-- Rides du front -->
    <g stroke="${C.furDark}" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.8">
      <path d="M82 68 Q90 64 96 68"/><path d="M104 68 Q110 64 118 68"/><path d="M88 76 Q100 72 112 76"/>
    </g>

    <!-- Liseré blanc entre les yeux -->
    <path d="M97 74 Q100 70 103 74 L106 116 Q100 120 94 116 Z" fill="${C.white}"/>

    <!-- Sourcils -->
    <path id="${p}-brow-left" class="brow" d="M${70 - R} ${94 - R} Q70 ${86 - R} ${70 + R} ${94 - R}" fill="none" stroke="${C.furDark}" stroke-width="3.2" stroke-linecap="round"/>
    <path id="${p}-brow-right" class="brow" d="M${130 - R} ${94 - R} Q130 ${86 - R} ${130 + R} ${94 - R}" fill="none" stroke="${C.furDark}" stroke-width="3.2" stroke-linecap="round"/>

    <!-- Yeux -->
    <g id="${p}-eyes">
      <g id="${p}-eye-left"><circle cx="70" cy="102" r="${R}" fill="${C.eye}" ${st}/><circle cx="71" cy="103" r="${R * 0.55}" fill="#1a0f08"/><circle cx="${73 + R * 0.2}" cy="${98 - R * 0.1}" r="${R * 0.28}" fill="#fff"/></g>
      <g id="${p}-eye-right"><circle cx="130" cy="102" r="${R}" fill="${C.eye}" ${st}/><circle cx="129" cy="103" r="${R * 0.55}" fill="#1a0f08"/><circle cx="${132 + R * 0.2}" cy="${98 - R * 0.1}" r="${R * 0.28}" fill="#fff"/></g>
    </g>
    <g id="${p}-eyelids" class="eyelids">
      <ellipse cx="70" cy="102" rx="${R + 2}" ry="${R + 2}" fill="${fur}"/>
      <ellipse cx="130" cy="102" rx="${R + 2}" ry="${R + 2}" fill="${fur}"/>
    </g>

    <!-- Museau et bajoues -->
    <path d="M66 140 Q64 120 84 116 L116 116 Q136 120 134 140 Q132 162 100 164 Q68 162 66 140 Z" fill="${C.muzzle}" ${st}/>
    <path d="M94 116 Q100 112 106 116 L104 122 L96 122 Z" fill="${C.white}"/>

    <!-- Bouche : 3 formes, une seule visible à la fois -->
    <g id="${p}-mouth">
      <path id="${p}-mouth-closed" class="mouth mouth-closed" d="M86 146 Q93 153 100 146 Q107 153 114 146" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
      <g id="${p}-mouth-half" class="mouth mouth-half">
        <path d="M87 145 Q100 146 113 145 Q109 157 100 158 Q91 157 87 145 Z" fill="#4a1d24" stroke="${C.ink}" stroke-width="2.5"/>
        <path d="M92 153 Q100 149 108 153 Q104 158 100 158 Q96 158 92 153 Z" fill="#ff7f9e"/>
      </g>
      <g id="${p}-mouth-open" class="mouth mouth-open">
        <path d="M84 144 Q100 146 116 144 Q112 165 100 166 Q88 165 84 144 Z" fill="#4a1d24" stroke="${C.ink}" stroke-width="2.5"/>
        <path d="M90 158 Q100 151 110 158 Q106 166 100 166 Q94 166 90 158 Z" fill="#ff7f9e"/>
      </g>
    </g>

    <!-- Truffe gris bleuté -->
    <path id="${p}-nose" d="M84 126 Q84 117 100 117 Q116 117 116 126 Q116 136 100 139 Q84 136 84 126 Z" fill="${C.nose}" ${st}/>
    <ellipse cx="94" cy="122" rx="4.5" ry="2" fill="#fff" opacity="0.35"/>

    <g id="${p}-acc-eyes"></g>
    <g id="${p}-acc-head"></g>
  </g>
</svg>`;
}

// Styles CSS communs : états et animations (coupés si « réduire les animations »).
export const NALA_CSS = `
.nala { width: 100%; height: auto; overflow: visible; }
.nala .mouth-half, .nala .mouth-open { display: none; }
.nala[data-mouth="half"] .mouth-closed, .nala[data-mouth="open"] .mouth-closed { display: none; }
.nala[data-mouth="half"] .mouth-half, .nala[data-mouth="open"] .mouth-open { display: inline; }
.nala .eyelids { transform-box: fill-box; transform-origin: 50% 0; transform: scaleY(0); }
.nala.blink .eyelids { animation: nala-blink 0.18s ease-in-out; }
@keyframes nala-blink { 50% { transform: scaleY(1); } }
.nala [id$="-head"] { transform-box: view-box; transform-origin: 100px 165px; }
.nala [id$="-body"] { transform-box: view-box; transform-origin: 100px 236px; animation: nala-breathe 3.2s ease-in-out infinite; }
@keyframes nala-breathe { 50% { transform: scale(1.02, 1.03); } }
.nala .ear { transform-box: fill-box; transform-origin: 50% 100%; }
.nala.happy .ear-left { animation: nala-ear-l 0.3s ease-in-out 3 alternate; }
.nala.happy .ear-right { animation: nala-ear-r 0.3s ease-in-out 3 alternate; }
@keyframes nala-ear-l { to { transform: rotate(-12deg); } }
@keyframes nala-ear-r { to { transform: rotate(12deg); } }
.nala.happy { animation: nala-hop 0.5s ease-out; }
@keyframes nala-hop { 40% { transform: translateY(-14px); } }
.nala.listen [id$="-head"] { transform: rotate(-9deg); transition: transform 0.3s; }
.nala.encourage .brow { transform-box: fill-box; transform-origin: 50% 50%; }
.nala.encourage [id$="-brow-left"] { transform: rotate(-14deg) translateY(2px); }
.nala.encourage [id$="-brow-right"] { transform: rotate(14deg) translateY(2px); }
.nala.encourage [id$="-head"] { animation: nala-nod 0.45s ease-in-out 2; }
@keyframes nala-nod { 50% { transform: translateY(5px) rotate(2deg); } }
/* Caresse : oreilles qui frétillent, tête qui se dandine, yeux plissés de plaisir. */
.nala.pet .ear-left { animation: nala-ear-l 0.2s ease-in-out 4 alternate; }
.nala.pet .ear-right { animation: nala-ear-r 0.2s ease-in-out 4 alternate; }
.nala.pet [id$="-head"] { animation: nala-wiggle 0.8s ease-in-out; }
@keyframes nala-wiggle { 25% { transform: rotate(-6deg); } 75% { transform: rotate(5deg); } }
.nala.pet .eyelids { transform: scaleY(0.5); }
@media (prefers-reduced-motion: reduce) {
  .nala *, .nala { animation: none !important; transition: none !important; }
}
`;
