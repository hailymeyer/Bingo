// Game-show logo for the start and join screens (inline SVG so it can use the page font).
export const LOGO_SVG = `<svg class="logo-svg" viewBox="0 0 360 392" role="img" aria-label="Judgy BINGO for Shitty People">
  <defs>
    <radialGradient id="lg-burst" cx="50%" cy="45%" r="60%">
      <stop offset="0" stop-color="#ffe066"/><stop offset="1" stop-color="#ff8a3d"/>
    </radialGradient>
    <clipPath id="lg-photo"><rect x="36" y="108" width="288" height="172" rx="12"/></clipPath>
    <clipPath id="lg-clip"><circle cx="180" cy="150" r="160"/></clipPath>
  </defs>
  <g class="burst" clip-path="url(#lg-clip)">
    <circle cx="180" cy="150" r="160" fill="url(#lg-burst)"/>
    <path class="rays" d="M180,150 L410.0,150.0 L408.0,180.0Z M180,150 L402.2,209.5 L392.5,238.0Z M180,150 L379.2,265.0 L362.5,290.0Z M180,150 L342.6,312.6 L320.0,332.5Z M180,150 L295.0,349.2 L268.0,362.5Z M180,150 L239.5,372.2 L210.0,378.0Z M180,150 L180.0,380.0 L150.0,378.0Z M180,150 L120.5,372.2 L92.0,362.5Z M180,150 L65.0,349.2 L40.0,332.5Z M180,150 L17.4,312.6 L-2.5,290.0Z M180,150 L-19.2,265.0 L-32.5,238.0Z M180,150 L-42.2,209.5 L-48.0,180.0Z M180,150 L-50.0,150.0 L-48.0,120.0Z M180,150 L-42.2,90.5 L-32.5,62.0Z M180,150 L-19.2,35.0 L-2.5,10.0Z M180,150 L17.4,-12.6 L40.0,-32.5Z M180,150 L65.0,-49.2 L92.0,-62.5Z M180,150 L120.5,-72.2 L150.0,-78.0Z M180,150 L180.0,-80.0 L210.0,-78.0Z M180,150 L239.5,-72.2 L268.0,-62.5Z M180,150 L295.0,-49.2 L320.0,-32.5Z M180,150 L342.6,-12.6 L362.5,10.0Z M180,150 L379.2,35.0 L392.5,62.0Z M180,150 L402.2,90.5 L408.0,120.0Z" fill="#fff3b0" opacity=".55"/>
  </g>
  <rect x="24" y="96" width="312" height="196" rx="22" fill="#2a0f5c" stroke="#ffd166" stroke-width="7"/>
  <image href="img/judges.jpg" x="36" y="108" width="288" height="172" clip-path="url(#lg-photo)" preserveAspectRatio="xMidYMid slice"/>
  <rect x="36" y="108" width="288" height="172" rx="12" fill="none" stroke="#7b5cff" stroke-width="3"/>
  <circle class="bulb b0" cx="46" cy="96" r="4.6"/><circle class="bulb b1" cx="68" cy="96" r="4.6"/><circle class="bulb b0" cx="90" cy="96" r="4.6"/><circle class="bulb b1" cx="112" cy="96" r="4.6"/><circle class="bulb b0" cx="134" cy="96" r="4.6"/><circle class="bulb b1" cx="156" cy="96" r="4.6"/><circle class="bulb b0" cx="178" cy="96" r="4.6"/><circle class="bulb b1" cx="200" cy="96" r="4.6"/><circle class="bulb b0" cx="222" cy="96" r="4.6"/><circle class="bulb b1" cx="244" cy="96" r="4.6"/><circle class="bulb b0" cx="266" cy="96" r="4.6"/><circle class="bulb b1" cx="288" cy="96" r="4.6"/><circle class="bulb b0" cx="310" cy="96" r="4.6"/><circle class="bulb b1" cx="336" cy="118" r="4.6"/><circle class="bulb b0" cx="336" cy="140" r="4.6"/><circle class="bulb b1" cx="336" cy="162" r="4.6"/><circle class="bulb b0" cx="336" cy="184" r="4.6"/><circle class="bulb b1" cx="336" cy="206" r="4.6"/><circle class="bulb b0" cx="336" cy="228" r="4.6"/><circle class="bulb b1" cx="336" cy="250" r="4.6"/><circle class="bulb b0" cx="336" cy="272" r="4.6"/><circle class="bulb b1" cx="314" cy="292" r="4.6"/><circle class="bulb b0" cx="292" cy="292" r="4.6"/><circle class="bulb b1" cx="270" cy="292" r="4.6"/><circle class="bulb b0" cx="248" cy="292" r="4.6"/><circle class="bulb b1" cx="226" cy="292" r="4.6"/><circle class="bulb b0" cx="204" cy="292" r="4.6"/><circle class="bulb b1" cx="182" cy="292" r="4.6"/><circle class="bulb b0" cx="160" cy="292" r="4.6"/><circle class="bulb b1" cx="138" cy="292" r="4.6"/><circle class="bulb b0" cx="116" cy="292" r="4.6"/><circle class="bulb b1" cx="94" cy="292" r="4.6"/><circle class="bulb b0" cx="72" cy="292" r="4.6"/><circle class="bulb b1" cx="50" cy="292" r="4.6"/><circle class="bulb b0" cx="24" cy="270" r="4.6"/><circle class="bulb b1" cx="24" cy="248" r="4.6"/><circle class="bulb b0" cx="24" cy="226" r="4.6"/><circle class="bulb b1" cx="24" cy="204" r="4.6"/><circle class="bulb b0" cx="24" cy="182" r="4.6"/><circle class="bulb b1" cx="24" cy="160" r="4.6"/><circle class="bulb b0" cx="24" cy="138" r="4.6"/><circle class="bulb b1" cx="24" cy="116" r="4.6"/>
  <g class="judgy" transform="rotate(-5 180 60)">
    <text x="168" y="92" class="judgy-shadow">JUDGY</text>
    <text x="168" y="86" class="judgy-text">JUDGY</text>
  </g>
  <g class="ball" style="animation-delay:0.00s" transform="translate(84 292)"><circle r="21" fill="#ff3b5c" stroke="#1d1155" stroke-width="3"/><circle r="13" fill="#fff"/><ellipse cx="-8" cy="-11" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-30 -8 -11)"/><text x="0" y="8" class="ball-letter">B</text></g><g class="ball" style="animation-delay:0.12s" transform="translate(132 292)"><circle r="21" fill="#ffb703" stroke="#1d1155" stroke-width="3"/><circle r="13" fill="#fff"/><ellipse cx="-8" cy="-11" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-30 -8 -11)"/><text x="0" y="8" class="ball-letter">I</text></g><g class="ball" style="animation-delay:0.24s" transform="translate(180 292)"><circle r="21" fill="#06d6a0" stroke="#1d1155" stroke-width="3"/><circle r="13" fill="#fff"/><ellipse cx="-8" cy="-11" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-30 -8 -11)"/><text x="0" y="8" class="ball-letter">N</text></g><g class="ball" style="animation-delay:0.36s" transform="translate(228 292)"><circle r="21" fill="#3a86ff" stroke="#1d1155" stroke-width="3"/><circle r="13" fill="#fff"/><ellipse cx="-8" cy="-11" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-30 -8 -11)"/><text x="0" y="8" class="ball-letter">G</text></g><g class="ball" style="animation-delay:0.48s" transform="translate(276 292)"><circle r="21" fill="#9b5de5" stroke="#1d1155" stroke-width="3"/><circle r="13" fill="#fff"/><ellipse cx="-8" cy="-11" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-30 -8 -11)"/><circle cx="-5" cy="-1" r="4.2" fill="#fff" stroke="#1d1155" stroke-width="1.4"/><circle cx="6" cy="-1" r="4.2" fill="#fff" stroke="#1d1155" stroke-width="1.4"/><circle cx="-2.6" cy="0" r="2" fill="#1d1155"/><circle cx="8.4" cy="0" r="2" fill="#1d1155"/><path d="M-10,-9 L-1,-7" stroke="#1d1155" stroke-width="2" stroke-linecap="round"/><path d="M2,-10 Q7,-14 11,-9" stroke="#1d1155" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M-4,8 L6,7" stroke="#1d1155" stroke-width="2" stroke-linecap="round"/></g>
  <g class="gavel" transform="translate(334 84) rotate(-35)">
    <rect x="-5" y="0" width="10" height="58" rx="4" fill="#a0522d" stroke="#1d1155" stroke-width="3"/>
    <rect x="-26" y="-22" width="52" height="24" rx="6" fill="#c46a2f" stroke="#1d1155" stroke-width="3"/>
    <rect x="-30" y="-24" width="8" height="28" rx="3" fill="#ffd166" stroke="#1d1155" stroke-width="2.5"/>
    <rect x="22" y="-24" width="8" height="28" rx="3" fill="#ffd166" stroke="#1d1155" stroke-width="2.5"/>
  </g>
  <g class="whack" stroke="#fff" stroke-width="3" stroke-linecap="round">
    <path d="M300 112 l-10 -6"/><path d="M304 102 l-12 -2"/><path d="M308 122 l-8 -9"/>
  </g>
  <g class="ribbon" transform="translate(0 92)">
    <path d="M30 252 l30 -10 v40 l-30 10 l12 -20z" fill="#b5172f" stroke="#1d1155" stroke-width="3" stroke-linejoin="round"/>
    <path d="M330 252 l-30 -10 v40 l30 10 l-12 -20z" fill="#b5172f" stroke="#1d1155" stroke-width="3" stroke-linejoin="round"/>
    <path d="M52 236 Q180 216 308 236 v40 Q180 256 52 276z" fill="#ff3b5c" stroke="#1d1155" stroke-width="3.5" stroke-linejoin="round"/>
    <path id="lg-ribbon-curve" d="M58 256 Q180 236 302 256" fill="none"/><text class="ribbon-text"><textPath href="#lg-ribbon-curve" startOffset="50%">for Shitty People</textPath></text>
  </g>
</svg>`;
