// Expanded Skribbl-style cartoon avatar renderer:
// 6 body shapes · 32 colors · 18 eyes · 18 mouths · 16 accessories/hats

export const AVATAR_COLORS = [
  '#ffffff', '#e2e8f0', '#94a3b8', '#475569', '#ef4444', '#f43f5e', '#f97316', '#fb923c',
  '#facc15', '#fde047', '#84cc16', '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9',
  '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#fda4af', '#fed7aa',
  '#bbf7d0', '#bae6fd', '#ddd6fe', '#b91c1c', '#c2410c', '#15803d', '#1d4ed8', '#92400e',
];

export const SHAPE_COUNT = 6;
export const SHAPE_NAMES = ['Round', 'Square', 'Blob', 'Cat', 'Robot', 'Hex'];
export const EYES_COUNT = 18;
export const MOUTH_COUNT = 18;
export const ACCESSORY_COUNT = 16;

export function randomAvatar() {
  return {
    shape: Math.floor(Math.random() * SHAPE_COUNT),
    color: Math.floor(Math.random() * AVATAR_COLORS.length),
    eyes: Math.floor(Math.random() * EYES_COUNT),
    mouth: Math.floor(Math.random() * MOUTH_COUNT),
    accessory: Math.random() < 0.5 ? Math.floor(1 + Math.random() * (ACCESSORY_COUNT - 1)) : 0,
  };
}

function renderBody(shapeIdx, color) {
  switch (shapeIdx % SHAPE_COUNT) {
    case 1: // Square cushion
      return `<rect x="13" y="18" width="74" height="72" rx="18" fill="${color}" stroke="#111827" stroke-width="5"/>
        <ellipse cx="36" cy="34" rx="14" ry="6" fill="#fff" opacity="0.22" transform="rotate(-12 36 34)"/>`;
    case 2: // Fluffy cloud blob
      return `<path d="M22 68 Q8 55 20 38 Q22 18 44 20 Q60 12 72 26 Q90 32 82 54 Q88 78 64 84 Q42 94 26 82 Q12 82 22 68Z" fill="${color}" stroke="#111827" stroke-width="5" stroke-linejoin="round"/>
        <ellipse cx="38" cy="33" rx="13" ry="6" fill="#fff" opacity="0.22" transform="rotate(-16 38 33)"/>`;
    case 3: // Cat head
      return `<polygon points="22,42 18,12 44,28" fill="${color}" stroke="#111827" stroke-width="4.5" stroke-linejoin="round"/>
        <polygon points="78,42 82,12 56,28" fill="${color}" stroke="#111827" stroke-width="4.5" stroke-linejoin="round"/>
        <circle cx="50" cy="56" r="37" fill="${color}" stroke="#111827" stroke-width="5"/>
        <ellipse cx="38" cy="38" rx="12" ry="6" fill="#fff" opacity="0.2" transform="rotate(-18 38 38)"/>`;
    case 4: // Robot head
      return `<rect x="8" y="42" width="10" height="22" rx="4" fill="#64748b" stroke="#111827" stroke-width="3.5"/>
        <rect x="82" y="42" width="10" height="22" rx="4" fill="#64748b" stroke="#111827" stroke-width="3.5"/>
        <rect x="15" y="20" width="70" height="68" rx="12" fill="${color}" stroke="#111827" stroke-width="5"/>
        <rect x="23" y="27" width="22" height="7" rx="3.5" fill="#fff" opacity="0.25"/>`;
    case 5: // Hexagon badge
      return `<polygon points="50,14 86,34 86,74 50,92 14,74 14,34" fill="${color}" stroke="#111827" stroke-width="5" stroke-linejoin="round"/>
        <ellipse cx="39" cy="36" rx="12" ry="6" fill="#fff" opacity="0.2" transform="rotate(-20 39 36)"/>`;
    default: // Classic round
      return `<circle cx="50" cy="54" r="39" fill="${color}" stroke="#111827" stroke-width="5"/>
        <ellipse cx="38" cy="34" rx="14" ry="8" fill="#ffffff" opacity="0.22" transform="rotate(-18 38 34)"/>`;
  }
}

function renderEyes(idx) {
  switch (idx % EYES_COUNT) {
    case 0: return `<circle cx="34" cy="48" r="5" fill="#111"/><circle cx="66" cy="48" r="5" fill="#111"/><circle cx="32.5" cy="46.2" r="1.6" fill="#fff"/><circle cx="64.5" cy="46.2" r="1.6" fill="#fff"/>`;
    case 1: return `<circle cx="34" cy="47" r="8.5" fill="#fff" stroke="#111" stroke-width="2.8"/><circle cx="66" cy="47" r="8.5" fill="#fff" stroke="#111" stroke-width="2.8"/><circle cx="35.5" cy="47" r="3.8" fill="#111"/><circle cx="67.5" cy="47" r="3.8" fill="#111"/>`;
    case 2: return `<path d="M26 50 Q34 40 42 50" fill="none" stroke="#111" stroke-width="4.2" stroke-linecap="round"/><path d="M58 50 Q66 40 74 50" fill="none" stroke="#111" stroke-width="4.2" stroke-linecap="round"/>`;
    case 3: return `<circle cx="34" cy="48" r="5" fill="#111"/><circle cx="32.5" cy="46.2" r="1.5" fill="#fff"/><path d="M58 49 Q66 41 74 49" fill="none" stroke="#111" stroke-width="4.2" stroke-linecap="round"/>`;
    case 4: return `<path d="M26 48 H42" stroke="#111" stroke-width="4" stroke-linecap="round"/><path d="M58 48 H74" stroke="#111" stroke-width="4" stroke-linecap="round"/><circle cx="34" cy="51" r="3" fill="#111"/><circle cx="66" cy="51" r="3" fill="#111"/>`;
    case 5: return `<path d="M26 39 L42 46" stroke="#111" stroke-width="4" stroke-linecap="round"/><path d="M74 39 L58 46" stroke="#111" stroke-width="4" stroke-linecap="round"/><circle cx="35" cy="51" r="4.5" fill="#111"/><circle cx="65" cy="51" r="4.5" fill="#111"/>`;
    case 6: return `<path d="M34 54 C22 46 26 36 34 42 C42 36 46 46 34 54Z" fill="#ef4444" stroke="#111" stroke-width="2"/><path d="M66 54 C54 46 58 36 66 42 C74 36 78 46 66 54Z" fill="#ef4444" stroke="#111" stroke-width="2"/>`;
    case 7: return `<polygon points="34,39 36.8,45.2 43.5,45.8 38.4,50 40,56.5 34,53 28,56.5 29.6,50 24.5,45.8 31.2,45.2" fill="#facc15" stroke="#111" stroke-width="2"/><polygon points="66,39 68.8,45.2 75.5,45.8 70.4,50 72,56.5 66,53 60,56.5 61.6,50 56.5,45.8 63.2,45.2" fill="#facc15" stroke="#111" stroke-width="2"/>`;
    case 8: return `<path d="M28 42 L40 54 M40 42 L28 54" stroke="#111" stroke-width="4" stroke-linecap="round"/><path d="M60 42 L72 54 M72 42 L60 54" stroke="#111" stroke-width="4" stroke-linecap="round"/>`;
    case 9: return `<rect x="20" y="40" width="26" height="16" rx="4" fill="#111"/><rect x="54" y="40" width="26" height="16" rx="4" fill="#111"/><path d="M46 46 H54" stroke="#111" stroke-width="4"/><path d="M25 44 L31 50" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.7"/><path d="M59 44 L65 50" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.7"/>`;
    case 10: return `<circle cx="34" cy="48" r="10" fill="#fff" fill-opacity="0.65" stroke="#111" stroke-width="3"/><circle cx="66" cy="48" r="10" fill="#fff" fill-opacity="0.65" stroke="#111" stroke-width="3"/><path d="M44 48 H56" stroke="#111" stroke-width="3"/><circle cx="34" cy="48" r="3.5" fill="#111"/><circle cx="66" cy="48" r="3.5" fill="#111"/>`;
    case 11: return `<circle cx="33" cy="47" r="9" fill="#fff" stroke="#111" stroke-width="2.6"/><circle cx="67" cy="48" r="6" fill="#fff" stroke="#111" stroke-width="2.6"/><circle cx="35" cy="46" r="3.8" fill="#111"/><circle cx="65.5" cy="49" r="2.8" fill="#111"/>`;
    case 12: return `<path d="M26 47 Q34 41 42 47" fill="none" stroke="#111" stroke-width="3.6" stroke-linecap="round"/><path d="M58 47 Q66 41 74 47" fill="none" stroke="#111" stroke-width="3.6" stroke-linecap="round"/><rect x="30" y="50" width="8" height="17" rx="4" fill="#38bdf8" opacity="0.9"/><rect x="62" y="50" width="8" height="17" rx="4" fill="#38bdf8" opacity="0.9"/>`;
    case 13: return `<path d="M26 38 Q34 33 42 38" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/><path d="M58 41 H74" stroke="#111" stroke-width="3" stroke-linecap="round"/><circle cx="34" cy="49" r="4.8" fill="#111"/><circle cx="66" cy="49" r="4.8" fill="#111"/>`;
    case 14: // Cyber visor
      return `<rect x="20" y="40" width="60" height="15" rx="7" fill="#0f172a" stroke="#111" stroke-width="2.5"/><rect x="26" y="45" width="48" height="5" rx="2.5" fill="#22d3ee"/><circle cx="36" cy="47.5" r="2.5" fill="#fff"/>`;
    case 15: // Monocle
      return `<circle cx="34" cy="48" r="5" fill="#111"/><circle cx="66" cy="48" r="10.5" fill="#bae6fd" fill-opacity="0.55" stroke="#eab308" stroke-width="3"/><circle cx="66" cy="48" r="4" fill="#111"/><path d="M76 52 Q80 65 74 74" fill="none" stroke="#eab308" stroke-width="2"/>`;
    case 16: // Pixel shades
      return `<rect x="21" y="41" width="24" height="12" fill="#111"/><rect x="55" y="41" width="24" height="12" fill="#111"/><rect x="45" y="41" width="10" height="5" fill="#111"/><rect x="25" y="44" width="5" height="4" fill="#fff"/><rect x="59" y="44" width="5" height="4" fill="#fff"/>`;
    default: // Laser eyes
      return `<circle cx="34" cy="48" r="6" fill="#ef4444" stroke="#111" stroke-width="2"/><circle cx="66" cy="48" r="6" fill="#ef4444" stroke="#111" stroke-width="2"/><circle cx="34" cy="48" r="2.5" fill="#fef08a"/><circle cx="66" cy="48" r="2.5" fill="#fef08a"/>`;
  }
}

function renderMouth(idx) {
  switch (idx % MOUTH_COUNT) {
    case 0: return `<path d="M35 66 Q50 80 65 66" fill="none" stroke="#111" stroke-width="4.2" stroke-linecap="round"/>`;
    case 1: return `<path d="M31 64 Q50 84 69 64 Z" fill="#fff" stroke="#111" stroke-width="3.2" stroke-linejoin="round"/>`;
    case 2: return `<path d="M32 64 Q50 88 68 64 Z" fill="#991b1b" stroke="#111" stroke-width="3"/><path d="M39 75 Q50 69 61 75 Q50 83 39 75Z" fill="#f87171"/>`;
    case 3: return `<ellipse cx="50" cy="71" rx="8" ry="9" fill="#991b1b" stroke="#111" stroke-width="3.2"/>`;
    case 4: return `<path d="M36 71 H64" stroke="#111" stroke-width="4.2" stroke-linecap="round"/>`;
    case 5: return `<path d="M37 72 Q52 74 65 65" fill="none" stroke="#111" stroke-width="4.2" stroke-linecap="round"/>`;
    case 6: return `<path d="M36 76 Q50 63 64 76" fill="none" stroke="#111" stroke-width="4.2" stroke-linecap="round"/>`;
    case 7: return `<path d="M32 70 Q38 64 44 70 T56 70 T68 70" fill="none" stroke="#111" stroke-width="3.8" stroke-linecap="round"/>`;
    case 8: return `<path d="M34 67 Q50 79 66 67" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round"/><path d="M44 73 Q50 87 57 73 Z" fill="#fb7185" stroke="#111" stroke-width="2.5"/>`;
    case 9: return `<path d="M36 68 Q43 76 50 68 Q57 76 64 68" fill="none" stroke="#111" stroke-width="3.8" stroke-linecap="round"/>`;
    case 10: return `<path d="M50 67 C43 60 32 62 28 71 C34 74 44 73 50 69 C56 73 66 74 72 71 C68 62 57 60 50 67Z" fill="#292524" stroke="#111" stroke-width="2"/>`;
    case 11: return `<rect x="33" y="65" width="34" height="12" rx="5" fill="#fff" stroke="#111" stroke-width="3"/><path d="M44 65 V77 M56 65 V77 M33 71 H67" stroke="#111" stroke-width="2.2"/>`;
    case 12: return `<circle cx="50" cy="70" r="4" fill="#111"/>`;
    case 13: return `<path d="M34 67 Q50 81 66 67" fill="none" stroke="#111" stroke-width="3.8" stroke-linecap="round"/><polygon points="39,70 43,77 47,71" fill="#fff" stroke="#111" stroke-width="1.6"/><polygon points="53,71 57,77 61,70" fill="#fff" stroke="#111" stroke-width="1.6"/>`;
    case 14: // Bubble gum
      return `<path d="M40 70 H54" stroke="#111" stroke-width="3.5" stroke-linecap="round"/><circle cx="62" cy="72" r="10.5" fill="#f472b6" stroke="#111" stroke-width="2.5"/><circle cx="59" cy="68" r="2.8" fill="#fbcfe8"/>`;
    case 15: // Goatee beard
      return `<path d="M36 68 Q50 78 64 68" fill="none" stroke="#111" stroke-width="3.8" stroke-linecap="round"/><path d="M40 77 L50 92 L60 77 Z" fill="#292524" stroke="#111" stroke-width="2"/>`;
    case 16: // Whistle / pout
      return `<path d="M44 69 Q50 64 56 69 Q50 74 44 69Z" fill="#ef4444" stroke="#111" stroke-width="2.4"/><path d="M62 66 L70 62 M65 73 L74 73" stroke="#111" stroke-width="2.2" stroke-linecap="round"/>`;
    default: // Pixel grin
      return `<rect x="34" y="66" width="32" height="10" rx="2" fill="#111"/><rect x="38" y="68" width="6" height="4" fill="#fff"/><rect x="47" y="68" width="6" height="4" fill="#fff"/><rect x="56" y="68" width="6" height="4" fill="#fff"/>`;
  }
}

function renderAccessory(idx) {
  switch (idx % ACCESSORY_COUNT) {
    case 1: // Crown
      return `<polygon points="24,26 30,9 42,19 50,5 58,19 70,9 76,26" fill="#facc15" stroke="#111" stroke-width="3" stroke-linejoin="round"/>`;
    case 2: // Halo
      return `<ellipse cx="50" cy="11" rx="22" ry="6" fill="none" stroke="#fde047" stroke-width="5"/><ellipse cx="50" cy="11" rx="22" ry="6" fill="none" stroke="#ca8a04" stroke-width="1.6"/>`;
    case 3: // Beanie
      return `<path d="M18 33 Q18 11 50 11 Q82 11 82 33 Z" fill="#ef4444" stroke="#111" stroke-width="3"/><rect x="16" y="28" width="68" height="9" rx="4.5" fill="#f87171" stroke="#111" stroke-width="2.8"/><circle cx="50" cy="9" r="6" fill="#fff" stroke="#111" stroke-width="2.5"/>`;
    case 4: // Devil horns
      return `<path d="M22 29 Q16 11 29 15 L34 25 Z" fill="#dc2626" stroke="#111" stroke-width="2.8"/><path d="M78 29 Q84 11 71 15 L66 25 Z" fill="#dc2626" stroke="#111" stroke-width="2.8"/>`;
    case 5: // Sprout
      return `<path d="M50 21 Q50 10 52 8" fill="none" stroke="#15803d" stroke-width="3.2" stroke-linecap="round"/><path d="M51 13 Q64 5 65 16 Q56 21 51 13Z" fill="#4ade80" stroke="#111" stroke-width="2.2"/><path d="M50 15 Q38 7 37 18 Q45 22 50 15Z" fill="#22c55e" stroke="#111" stroke-width="2.2"/>`;
    case 6: // Bow
      return `<path d="M50 20 L34 12 Q28 20 34 28 Z" fill="#ec4899" stroke="#111" stroke-width="2.5"/><path d="M50 20 L66 12 Q72 20 66 28 Z" fill="#ec4899" stroke="#111" stroke-width="2.5"/><circle cx="50" cy="20" r="5" fill="#fbcfe8" stroke="#111" stroke-width="2.2"/>`;
    case 7: // Party hat
      return `<polygon points="32,27 50,3 68,27" fill="#a855f7" stroke="#111" stroke-width="3" stroke-linejoin="round"/><line x1="38" y1="19" x2="62" y2="19" stroke="#fde047" stroke-width="3.5"/><circle cx="50" cy="4" r="5" fill="#facc15" stroke="#111" stroke-width="2"/>`;
    case 8: // Wizard hat
      return `<ellipse cx="50" cy="28" rx="36" ry="8" fill="#4f46e5" stroke="#111" stroke-width="3"/><polygon points="26,28 52,2 72,28" fill="#6366f1" stroke="#111" stroke-width="3" stroke-linejoin="round"/><polygon points="50,15 52,19 56,19 53,22 54,26 50,23 46,26 47,22 44,19 48,19" fill="#fde047"/>`;
    case 9: // Pirate hat
      return `<path d="M12 31 Q50 3 88 31 Q68 25 50 27 Q32 25 12 31Z" fill="#1e293b" stroke="#111" stroke-width="3"/><circle cx="50" cy="20" r="5.5" fill="#fff"/><circle cx="48" cy="19.5" r="1.2" fill="#111"/><circle cx="52" cy="19.5" r="1.2" fill="#111"/>`;
    case 10: // Headphones
      return `<path d="M15 50 Q15 10 50 10 Q85 10 85 50" fill="none" stroke="#1e293b" stroke-width="6"/><rect x="7" y="40" width="12" height="26" rx="6" fill="#3b82f6" stroke="#111" stroke-width="3"/><rect x="81" y="40" width="12" height="26" rx="6" fill="#3b82f6" stroke="#111" stroke-width="3"/>`;
    case 11: // Chef hat
      return `<circle cx="34" cy="18" r="12" fill="#fff" stroke="#111" stroke-width="2.8"/><circle cx="50" cy="14" r="13" fill="#fff" stroke="#111" stroke-width="2.8"/><circle cx="66" cy="18" r="12" fill="#fff" stroke="#111" stroke-width="2.8"/><rect x="25" y="18" width="50" height="14" rx="4" fill="#fff" stroke="#111" stroke-width="2.8"/>`;
    case 12: // Cowboy hat
      return `<ellipse cx="50" cy="28" rx="38" ry="8" fill="#b45309" stroke="#111" stroke-width="3"/><rect x="30" y="10" width="40" height="18" rx="7" fill="#d97706" stroke="#111" stroke-width="3"/><rect x="30" y="21" width="40" height="5" fill="#78350f"/>`;
    case 13: // Flower crown
      return `<circle cx="28" cy="24" r="7" fill="#fb7185" stroke="#111" stroke-width="2"/><circle cx="42" cy="19" r="7" fill="#fde047" stroke="#111" stroke-width="2"/><circle cx="58" cy="19" r="7" fill="#38bdf8" stroke="#111" stroke-width="2"/><circle cx="72" cy="24" r="7" fill="#c084fc" stroke="#111" stroke-width="2"/>`;
    case 14: // Top hat
      return `<ellipse cx="50" cy="28" rx="32" ry="6" fill="#1e293b" stroke="#111" stroke-width="2.8"/><rect x="30" y="5" width="40" height="24" rx="4" fill="#1e293b" stroke="#111" stroke-width="2.8"/><rect x="30" y="21" width="40" height="5" fill="#ef4444"/>`;
    case 15: // Propeller cap
      return `<path d="M22 30 Q22 12 50 12 Q78 12 78 30 Z" fill="#3b82f6" stroke="#111" stroke-width="2.8"/><line x1="50" y1="12" x2="50" y2="5" stroke="#111" stroke-width="3"/><ellipse cx="38" cy="5" rx="12" ry="3.5" fill="#ef4444" stroke="#111" stroke-width="2"/><ellipse cx="62" cy="5" rx="12" ry="3.5" fill="#facc15" stroke="#111" stroke-width="2"/>`;
    default:
      return '';
  }
}

export function renderAvatarSVG(avatar = {}, size = 48) {
  const color = AVATAR_COLORS[(avatar.color || 0) % AVATAR_COLORS.length];
  const body = renderBody(avatar.shape || 0, color);
  const eyes = renderEyes(avatar.eyes || 0);
  const mouth = renderMouth(avatar.mouth || 0);
  const acc = renderAccessory(avatar.accessory || 0);

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" class="avatar-svg">
      ${body}
      ${eyes}
      ${mouth}
      ${acc}
    </svg>
  `;
}
