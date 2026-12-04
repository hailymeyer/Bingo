// Ad #3: a made-up private garage sale group, styled like a social media group
// page with marketplace-style listings. The group, members and listings are all
// fake. No real names, no people, no links.

const LISTINGS = [
  { img: 'img/ad/group/drums.jpg', price: '$15', title: '55-gallon drums (3). Lids not included', where: 'Quincy · 3 mi' },
  { img: 'img/ad/group/coverall.jpg', price: '$8', title: 'Yellow coverall, one size. Never worn… much', where: 'Payson · 11 mi' },
  { img: 'img/ad/group/gloves.jpg', price: '$4', title: 'Elbow-length rubber gloves. Very washable', where: 'Mendon · 14 mi' },
  { img: 'img/ad/group/duct-tape.jpg', price: '$2', title: 'Duct tape, 2 rolls. Cash only, no small talk', where: 'Quincy · 1 mi' },
  { img: 'img/ad/group/shovels.jpg', price: '$10', title: 'Shovels (3) + sprayer. Lightly dirt-y', where: 'Camp Point · 18 mi' },
  { img: 'img/ad/group/saw.jpg', price: '$20', title: 'Reciprocating saw + 50 ft cord. Recently cleaned', where: 'Liberty · 16 mi' },
];

// Cover photo: a garage sale yard sign on the lawn, drawn here (no photos of anyone).
const COVER = `<svg class="fbg-cover-art" viewBox="0 0 400 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="400" height="190" fill="#5f9e4a"/>
  <rect width="400" height="70" fill="#9fc98a"/>
  <path d="M0,70 Q100,58 200,70 T400,66 V190 H0Z" fill="#6fae57"/>
  <g fill="#4f8a3d" opacity=".6">${Array.from({ length: 40 }, (_, i) => `<path d="M${i * 10 + 3},190 l3,-14 l3,14z"/>`).join('')}</g>
  <path d="M118,190 L124,120 M282,190 L276,120" stroke="#6b6f75" stroke-width="5"/>
  <g transform="rotate(-3 200 95)">
    <rect x="96" y="18" width="208" height="128" fill="#fff" stroke="#ddd" stroke-width="2"/>
    <rect x="106" y="28" width="188" height="108" fill="none" stroke="#111" stroke-width="4"/>
    <text x="200" y="76" text-anchor="middle" style="font-family:Impact,'Arial Narrow',system-ui;font-weight:900;font-size:46px;letter-spacing:1px" fill="#111">GARAGE</text>
    <text x="200" y="124" text-anchor="middle" style="font-family:Impact,'Arial Narrow',system-ui;font-weight:900;font-size:46px;letter-spacing:1px" fill="#111">SALE</text>
  </g>
  <g transform="translate(330 120) rotate(12)"><rect x="-38" y="-14" width="76" height="28" rx="3" fill="#ffe066" stroke="#111" stroke-width="2"/><text y="6" text-anchor="middle" style="font-family:'Marker Felt','Comic Sans MS',cursive;font-weight:700;font-size:15px" fill="#c8102e">CASH ONLY</text></g>
</svg>`;

export function groupBody() {
  return `
    <div class="fbg">
      <div class="fbg-cover">${COVER}</div>
      <div class="fbg-main">
        <h2 class="fbg-name">Western Illinois No Questions Asked Garage Sale <span class="fbg-chev">›</span></h2>
        <p class="fbg-meta">🔒 Private group · <b>4.7K</b> anonymous members</p>
        <span class="fbg-join">Join group</span>

        <h3 class="fbg-h">What members are talking about</h3>
        <div class="fbg-chips"><span>Cash only</span><span>Bulk tarps</span><span>Night pickup</span><span>Big projects</span><span>Alibis</span></div>

        <h3 class="fbg-h">About</h3>
        <p class="fbg-about">Garage sale finds for very private people. Cash only, no names, no cameras, no receipts. Porch pickup after dark preferred. Please don’t ask what it’s for. <b>See more</b></p>
        <div class="fbg-row"><span class="fbg-ico">🔒</span><div><b>Private</b><br><span>Only members can see who’s in the group. Nobody can see who’s in the group. Not even us.</span></div></div>
        <div class="fbg-row"><span class="fbg-ico">🕶️</span><div><b>Anonymous</b><br><span>Every member is “Anonymous member.” Hats and sunglasses at all pickups.</span></div></div>

        <div class="fbg-list-head"><h3 class="fbg-h">Suggested near you</h3><span class="fbg-loc">📍 Quincy, IL · 20 mi</span></div>
        <div class="fbg-grid">
          ${LISTINGS.map(
            (l) => `<div class="fbg-item"><div class="fbg-img"><img src="${l.img}" alt=""><span class="fbg-badge">CASH</span></div>
              <div class="fbg-price"><b>${l.price}</b> · ${l.title}</div><div class="fbg-where">${l.where}</div></div>`,
          ).join('')}
          <div class="fbg-item fbg-more"><div class="fbg-img fbg-blur">🤫</div><div class="fbg-price"><b>$??</b> · Members only</div><div class="fbg-where">Join to see more</div></div>
        </div>
        <p class="fbg-fine">This is a joke. The group, its members and its listings aren’t real. Please garden responsibly.</p>
      </div>
    </div>`;
}

export const GROUP_IMAGES = LISTINGS.map((l) => l.img);
