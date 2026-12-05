// Game-show logo for the start and join screens (inline SVG so it can use the page font).
export const LOGO_SVG = `<svg class="logo-svg" viewBox="0 -46 360 366" role="img" aria-label="Judgy BINGO for Shitty People">
  <defs>
    <radialGradient id="lg-burst" cx="50%" cy="45%" r="60%">
      <stop offset="0" stop-color="#ffe066"/><stop offset="1" stop-color="#ff8a3d"/>
    </radialGradient>
    <clipPath id="lg-face"><circle cx="180" cy="2" r="40"/></clipPath>
    <clipPath id="lg-clip"><circle cx="180" cy="150" r="160"/></clipPath>
  </defs>
  <g class="burst" clip-path="url(#lg-clip)">
    <circle cx="180" cy="150" r="160" fill="url(#lg-burst)"/>
    <path class="rays" d="M180,150 L410.0,150.0 L408.0,180.0Z M180,150 L402.2,209.5 L392.5,238.0Z M180,150 L379.2,265.0 L362.5,290.0Z M180,150 L342.6,312.6 L320.0,332.5Z M180,150 L295.0,349.2 L268.0,362.5Z M180,150 L239.5,372.2 L210.0,378.0Z M180,150 L180.0,380.0 L150.0,378.0Z M180,150 L120.5,372.2 L92.0,362.5Z M180,150 L65.0,349.2 L40.0,332.5Z M180,150 L17.4,312.6 L-2.5,290.0Z M180,150 L-19.2,265.0 L-32.5,238.0Z M180,150 L-42.2,209.5 L-48.0,180.0Z M180,150 L-50.0,150.0 L-48.0,120.0Z M180,150 L-42.2,90.5 L-32.5,62.0Z M180,150 L-19.2,35.0 L-2.5,10.0Z M180,150 L17.4,-12.6 L40.0,-32.5Z M180,150 L65.0,-49.2 L92.0,-62.5Z M180,150 L120.5,-72.2 L150.0,-78.0Z M180,150 L180.0,-80.0 L210.0,-78.0Z M180,150 L239.5,-72.2 L268.0,-62.5Z M180,150 L295.0,-49.2 L320.0,-32.5Z M180,150 L342.6,-12.6 L362.5,10.0Z M180,150 L379.2,35.0 L392.5,62.0Z M180,150 L402.2,90.5 L408.0,120.0Z" fill="#fff3b0" opacity=".55"/>
  </g>
  <rect x="22" y="46" width="316" height="170" rx="26" fill="#2a0f5c" stroke="#ffd166" stroke-width="7"/>
  <rect x="34" y="58" width="292" height="146" rx="18" fill="none" stroke="#7b5cff" stroke-width="2" stroke-dasharray="2 6"/>
  <circle class="bulb b0" cx="40" cy="46" r="4.6"/><circle class="bulb b1" cx="62" cy="46" r="4.6"/><circle class="bulb b0" cx="84" cy="46" r="4.6"/><circle class="bulb b1" cx="106" cy="46" r="4.6"/><circle class="bulb b0" cx="128" cy="46" r="4.6"/><circle class="bulb b1" cx="150" cy="46" r="4.6"/><circle class="bulb b0" cx="172" cy="46" r="4.6"/><circle class="bulb b1" cx="194" cy="46" r="4.6"/><circle class="bulb b0" cx="216" cy="46" r="4.6"/><circle class="bulb b1" cx="238" cy="46" r="4.6"/><circle class="bulb b0" cx="260" cy="46" r="4.6"/><circle class="bulb b1" cx="282" cy="46" r="4.6"/><circle class="bulb b0" cx="304" cy="46" r="4.6"/><circle class="bulb b1" cx="338" cy="68" r="4.6"/><circle class="bulb b0" cx="338" cy="90" r="4.6"/><circle class="bulb b1" cx="338" cy="112" r="4.6"/><circle class="bulb b0" cx="338" cy="134" r="4.6"/><circle class="bulb b1" cx="338" cy="156" r="4.6"/><circle class="bulb b0" cx="338" cy="178" r="4.6"/><circle class="bulb b1" cx="338" cy="200" r="4.6"/><circle class="bulb b0" cx="320" cy="216" r="4.6"/><circle class="bulb b1" cx="298" cy="216" r="4.6"/><circle class="bulb b0" cx="276" cy="216" r="4.6"/><circle class="bulb b1" cx="254" cy="216" r="4.6"/><circle class="bulb b0" cx="232" cy="216" r="4.6"/><circle class="bulb b1" cx="210" cy="216" r="4.6"/><circle class="bulb b0" cx="188" cy="216" r="4.6"/><circle class="bulb b1" cx="166" cy="216" r="4.6"/><circle class="bulb b0" cx="144" cy="216" r="4.6"/><circle class="bulb b1" cx="122" cy="216" r="4.6"/><circle class="bulb b0" cx="100" cy="216" r="4.6"/><circle class="bulb b1" cx="78" cy="216" r="4.6"/><circle class="bulb b0" cx="56" cy="216" r="4.6"/><circle class="bulb b1" cx="22" cy="194" r="4.6"/><circle class="bulb b0" cx="22" cy="172" r="4.6"/><circle class="bulb b1" cx="22" cy="150" r="4.6"/><circle class="bulb b0" cx="22" cy="128" r="4.6"/><circle class="bulb b1" cx="22" cy="106" r="4.6"/><circle class="bulb b0" cx="22" cy="84" r="4.6"/><circle class="bulb b1" cx="22" cy="62" r="4.6"/>
  <g class="face">
    <circle cx="182" cy="6" r="51" fill="#2a0f5c" opacity=".3"/>
    <circle cx="180" cy="2" r="50" fill="#9b5de5" stroke="#1d1155" stroke-width="4"/>
    <image href="img/face.jpg" x="140" y="-38" width="80" height="80" clip-path="url(#lg-face)" preserveAspectRatio="xMidYMid slice"/>
    <circle cx="180" cy="2" r="40" fill="none" stroke="#fff" stroke-width="4"/>
    <ellipse cx="152" cy="-32" rx="10" ry="5" fill="#fff" opacity=".5" transform="rotate(-40 152 -32)"/>
  </g>
  <g class="judgy" transform="rotate(-5 180 112)">
    <text x="180" y="134" class="judgy-shadow">JUDGY</text>
    <text x="180" y="128" class="judgy-text">JUDGY</text>
  </g>
  <g class="ball" style="animation-delay:0.00s" transform="translate(84 176)"><circle r="21" fill="#ff3b5c" stroke="#1d1155" stroke-width="3"/><circle r="13" fill="#fff"/><ellipse cx="-8" cy="-11" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-30 -8 -11)"/><text x="0" y="8" class="ball-letter">B</text></g><g class="ball" style="animation-delay:0.12s" transform="translate(132 176)"><circle r="21" fill="#ffb703" stroke="#1d1155" stroke-width="3"/><circle r="13" fill="#fff"/><ellipse cx="-8" cy="-11" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-30 -8 -11)"/><text x="0" y="8" class="ball-letter">I</text></g><g class="ball" style="animation-delay:0.24s" transform="translate(180 176)"><circle r="21" fill="#06d6a0" stroke="#1d1155" stroke-width="3"/><circle r="13" fill="#fff"/><ellipse cx="-8" cy="-11" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-30 -8 -11)"/><text x="0" y="8" class="ball-letter">N</text></g><g class="ball" style="animation-delay:0.36s" transform="translate(228 176)"><circle r="21" fill="#3a86ff" stroke="#1d1155" stroke-width="3"/><circle r="13" fill="#fff"/><ellipse cx="-8" cy="-11" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-30 -8 -11)"/><text x="0" y="8" class="ball-letter">G</text></g><g class="ball" style="animation-delay:0.48s" transform="translate(276 176)"><circle r="21" fill="#9b5de5" stroke="#1d1155" stroke-width="3"/><circle r="13" fill="#fff"/><ellipse cx="-8" cy="-11" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-30 -8 -11)"/><circle cx="-5" cy="-1" r="4.2" fill="#fff" stroke="#1d1155" stroke-width="1.4"/><circle cx="6" cy="-1" r="4.2" fill="#fff" stroke="#1d1155" stroke-width="1.4"/><circle cx="-2.6" cy="0" r="2" fill="#1d1155"/><circle cx="8.4" cy="0" r="2" fill="#1d1155"/><path d="M-10,-9 L-1,-7" stroke="#1d1155" stroke-width="2" stroke-linecap="round"/><path d="M2,-10 Q7,-14 11,-9" stroke="#1d1155" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M-4,8 L6,7" stroke="#1d1155" stroke-width="2" stroke-linecap="round"/></g>
  <g class="gavel" transform="translate(300 52) rotate(-35)">
    <rect x="-5" y="0" width="10" height="58" rx="4" fill="#a0522d" stroke="#1d1155" stroke-width="3"/>
    <rect x="-26" y="-22" width="52" height="24" rx="6" fill="#c46a2f" stroke="#1d1155" stroke-width="3"/>
    <rect x="-30" y="-24" width="8" height="28" rx="3" fill="#ffd166" stroke="#1d1155" stroke-width="2.5"/>
    <rect x="22" y="-24" width="8" height="28" rx="3" fill="#ffd166" stroke="#1d1155" stroke-width="2.5"/>
  </g>
  <g class="whack" stroke="#fff" stroke-width="3" stroke-linecap="round">
    <path d="M262 84 l-10 -6"/><path d="M266 74 l-12 -2"/><path d="M270 94 l-8 -9"/>
  </g>
  <g class="ribbon">
    <path d="M30 252 l30 -10 v40 l-30 10 l12 -20z" fill="#b5172f" stroke="#1d1155" stroke-width="3" stroke-linejoin="round"/>
    <path d="M330 252 l-30 -10 v40 l30 10 l-12 -20z" fill="#b5172f" stroke="#1d1155" stroke-width="3" stroke-linejoin="round"/>
    <path d="M52 236 Q180 216 308 236 v40 Q180 256 52 276z" fill="#ff3b5c" stroke="#1d1155" stroke-width="3.5" stroke-linejoin="round"/>
    <path id="lg-ribbon-curve" d="M58 256 Q180 236 302 256" fill="none"/><text class="ribbon-text"><textPath href="#lg-ribbon-curve" startOffset="50%">for Shitty People</textPath></text>
  </g>
</svg>`;
