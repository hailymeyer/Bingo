// Ad #3: "The Cash-Only Yard Sale Society", a made-up secret online group for
// very private shoppers. Pictures are drawn here as SVG (no photos, no people).

const HAND = "font-family:'Marker Felt','Comic Sans MS','Chalkboard SE',cursive";

// Driveway, open garage, lawn and a folding table. `items` is drawn on top.
const scene = (items, sign = '') => `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect width="400" height="300" fill="#bfe3ff"/>
  <circle cx="352" cy="40" r="22" fill="#ffe27a"/>
  <rect x="0" y="40" width="300" height="170" fill="#e9dcc3"/>
  <path d="M-10,48 L150,4 L310,48Z" fill="#8a5a44"/>
  <rect x="40" y="80" width="200" height="130" fill="#3b3a36"/>
  <rect x="40" y="80" width="200" height="34" fill="#d8ccb3"/><path d="M40,92 H240 M40,104 H240" stroke="#c4b79c" stroke-width="2"/>
  <rect x="0" y="210" width="400" height="90" fill="#7cc36a"/>
  <path d="M30,210 L250,210 L300,300 L-20,300Z" fill="#b9b6ae"/>
  ${sign}
  <!-- folding table -->
  <path d="M70,250 L110,212 M330,250 L290,212 M110,250 L70,212 M290,250 L330,212" stroke="#555" stroke-width="5"/>
  <rect x="50" y="200" width="300" height="14" rx="3" fill="#d9c08f" stroke="#8a6d3b" stroke-width="2"/>
  ${items}
</svg>`;
const tag = (x, y, text, color = '#ff5fa2', r = -8) =>
  `<g transform="translate(${x} ${y}) rotate(${r})"><circle r="15" fill="${color}" stroke="#222" stroke-width="1.5"/><text y="5" text-anchor="middle" style="${HAND};font-size:13px;font-weight:700" fill="#111">${text}</text></g>`;
const cardboard = (x, y, w, h, lines, r = -3) =>
  `<g transform="translate(${x} ${y}) rotate(${r})"><rect width="${w}" height="${h}" fill="#c89b62" stroke="#7a5a2e" stroke-width="2"/>${lines
    .map((l, i) => `<text x="${w / 2}" y="${24 + i * 22}" text-anchor="middle" style="${HAND};font-size:${l.size || 18}px;font-weight:700" fill="${l.color || '#111'}">${l.text}</text>`)
    .join('')}</g>`;

const tapeRoll = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="22" ry="22" fill="#b8bcc2" stroke="#6b6f75" stroke-width="2"/><ellipse cx="0" cy="0" rx="10" ry="10" fill="#e8e2d3" stroke="#6b6f75" stroke-width="2"/><path d="M-18,-12 A22,22 0 0 1 10,-20" stroke="#e6e9ee" stroke-width="3" fill="none"/></g>`;
const rope = (x, y) =>
  `<g transform="translate(${x} ${y})" fill="none" stroke="#c9a25a" stroke-width="5" stroke-linecap="round"><ellipse rx="34" ry="12"/><ellipse rx="28" ry="9" cy="-6"/><ellipse rx="22" ry="7" cy="-12"/><ellipse rx="16" ry="5" cy="-17"/><path d="M30,4 Q48,14 40,30" stroke="#b08a45"/></g>`;
const glove = (x, y, r = 0, c = '#f2c94c') =>
  `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-12,10 L-14,-10 Q-14,-16 -9,-16 L-9,-4 L-7,-22 Q-3,-26 0,-22 L0,-6 L2,-24 Q6,-28 9,-24 L8,-4 L11,-18 Q15,-21 17,-16 L14,6 Q12,14 2,16 L-10,16Z" fill="${c}" stroke="#8a6d1f" stroke-width="1.5"/><rect x="-12" y="12" width="24" height="7" fill="#3a7bd5"/></g>`;
const shovel = (x, r) =>
  `<g transform="translate(${x} 250) rotate(${r})"><rect x="-3" y="-150" width="6" height="110" fill="#a8763e" stroke="#5c3d1a" stroke-width="1.5"/><path d="M-10,-160 L10,-160 L8,-150 L-8,-150Z" fill="#222"/><path d="M-16,-42 Q0,-48 16,-42 L14,-6 Q0,10 -14,-6Z" fill="#9aa0a6" stroke="#4d5257" stroke-width="2"/></g>`;
const drum = (x, y, c = '#2f6fd6') =>
  `<g transform="translate(${x} ${y})"><rect x="-32" y="-90" width="64" height="90" rx="6" fill="${c}" stroke="#163a75" stroke-width="2.5"/><ellipse cx="0" cy="-90" rx="32" ry="8" fill="#4f8ae8" stroke="#163a75" stroke-width="2.5"/><path d="M-32,-60 H32 M-32,-30 H32" stroke="#163a75" stroke-width="3"/><circle cx="14" cy="-91" r="4" fill="#163a75"/></g>`;
const tarp = (x, y, c, w = 90) =>
  `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="-14" width="${w}" height="14" rx="3" fill="${c}" stroke="#1d3d6b" stroke-width="1.5"/><circle cx="${-w / 2 + 8}" cy="-7" r="2.5" fill="#d0d4da"/><circle cx="${w / 2 - 8}" cy="-7" r="2.5" fill="#d0d4da"/></g>`;

export const GROUP_SLIDES = [
  {
    caption: 'Duct tape · 3 for $1',
    svg: scene(
      `${tapeRoll(110, 178)}${tapeRoll(156, 178)}${tapeRoll(133, 140)}${tapeRoll(230, 180, 0.9)}${tapeRoll(272, 180, 0.9)}${tapeRoll(251, 146, 0.9)}${tag(312, 170, '3/$1')}`,
      cardboard(262, 70, 124, 56, [{ text: 'YARD SALE' }, { text: 'CASH ONLY', color: '#c8102e', size: 16 }], 4),
    ),
  },
  {
    caption: 'Rope & work gloves · priced to move',
    svg: scene(`${rope(120, 190)}${rope(205, 192)}${glove(275, 186, -15)}${glove(305, 188, 12, '#f2994a')}${tag(160, 150, '$2', '#7ee081')}${tag(320, 150, '50¢', '#ffe066', 6)}`),
  },
  {
    caption: 'Shovels · gently used',
    svg: scene(
      `${shovel(90, -12)}${shovel(118, -4)}${shovel(146, 6)}${tag(150, 120, '$3', '#7ee081', 10)}${glove(250, 188, -10, '#8bc34a')}${glove(282, 190, 14, '#8bc34a')}`,
      cardboard(222, 84, 150, 56, [{ text: 'NO RECEIPTS', size: 16 }, { text: 'NO REFUNDS', color: '#c8102e', size: 16 }], -4),
    ),
  },
  {
    caption: '55-gallon drums · no questions asked',
    svg: scene(`${drum(118, 200)}${drum(190, 202, '#2a63c4')}${drum(300, 262, '#3a7bd5')}${tag(250, 140, '$5', '#ff5fa2', 8)}`, cardboard(232, 100, 140, 40, [{ text: 'OBO • CASH', size: 17 }], 3)),
  },
  {
    caption: 'Tarps · all sizes, all colors',
    svg: scene(`${tarp(150, 200, '#2f6fd6', 110)}${tarp(150, 186, '#3f8f3a', 104)}${tarp(150, 172, '#2f6fd6', 98)}${tarp(150, 158, '#d64545', 92)}${tarp(270, 200, '#9aa0a6', 100)}${tarp(270, 186, '#2f6fd6', 94)}${tag(330, 150, '$1', '#ffe066')}`),
  },
];

// The group's "logo": a garage-sale price tag in sunglasses.
export const GROUP_LOGO = `<svg class="group-logo" viewBox="0 0 360 178" role="img" aria-label="The Cash-Only Yard Sale Society">
  <g transform="rotate(-4 180 85)">
    <path d="M60,20 L330,20 Q342,20 342,32 L342,138 Q342,150 330,150 L60,150 L14,85Z" fill="#c89b62" stroke="#3b2a14" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="46" cy="85" r="9" fill="#1c140b" stroke="#3b2a14" stroke-width="3"/>
    <path d="M38,85 Q10,60 4,20" stroke="#e8e2d3" stroke-width="3" fill="none"/>
    <text x="196" y="58" text-anchor="middle" style="${HAND};font-size:17px;font-weight:700;letter-spacing:1px" fill="#3b2a14">THE</text>
    <text x="196" y="96" text-anchor="middle" style="font-family:'Luckiest Guy',system-ui;font-size:36px" fill="#111">CASH-ONLY</text>
    <text x="196" y="132" text-anchor="middle" style="${HAND};font-size:22px;font-weight:700" fill="#111">Yard Sale Society</text>
  </g>
  <!-- sunglasses on the tag -->
  <g transform="translate(300 30) rotate(14)">
    <path d="M-34,0 H34" stroke="#111" stroke-width="4"/>
    <path d="M-34,-2 Q-36,16 -18,18 Q-4,18 -4,0Z" fill="#111"/><path d="M34,-2 Q36,16 18,18 Q4,18 4,0Z" fill="#111"/>
    <path d="M-26,3 L-18,3" stroke="#fff" stroke-width="2" opacity=".7"/><path d="M14,3 L22,3" stroke="#fff" stroke-width="2" opacity=".7"/>
  </g>
  <!-- CASH ONLY stamp -->
  <g transform="translate(84 150) rotate(-14) scale(.85)">
    <rect x="-46" y="-17" width="92" height="34" rx="5" fill="none" stroke="#c8102e" stroke-width="4"/>
    <text y="7" text-anchor="middle" style="font-family:system-ui;font-weight:900;font-size:16px;letter-spacing:2px" fill="#c8102e">NO CARDS</text>
  </g>
</svg>`;

export function groupBody(slideMarkup) {
  return `
    <div class="ad-body">
      ${GROUP_LOGO}
      <p class="grp-kicker">🤫 A very <strong>private</strong> group for very private shoppers</p>
      <div class="ad-stage grp-stage">${slideMarkup(GROUP_SLIDES)}</div>
      <h2 class="grp-head">Big project coming up?<br><span>Shop like nobody’s watching.</span></h2>
      <p class="grp-sub">Why get caught on camera at the big box store with a cart full of tarps? Our members trade the best Saturday-morning yard sale finds: duct tape, rope, gloves, shovels, 55-gallon drums and more.</p>
      <ol class="grp-rules">
        <li><b>Cash only.</b> Cards leave a trail.</li>
        <li><b>No real names.</b> Ever. You are “Shopper #47.”</li>
        <li><b>Never ask what it’s for.</b> It’s for a garden.</li>
        <li><b>Hats and sunglasses</b> encouraged at all sales.</li>
      </ol>
      <span class="grp-cta">🤫 Membership by whisper only</span>
      <p class="grp-fine">This is a joke. There is no group, no members and no project. Results may vary. Please garden responsibly.</p>
    </div>`;
}
