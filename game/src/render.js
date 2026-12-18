// Bonsai Barons renderer: everything is drawn in canvas - washi paper,
// ink mountains, a vermilion sun, procedural bonsai that grow with each
// grove's canopy, and big readable cards. Logical field 1280x720, scaled
// to the window. regions() exposes the same geometry for mouse hits.
import { SUITS, GROVES, RIVALS, SEASONS } from './cards.js';
import { canopy } from './world.js';

export const W = 1280, H = 720;
const INK = '#2b2118', PAPER = '#f7ecd7', PAPER2 = '#efe0c3', RED = '#c8432b';
const GOLD = '#c99700', MATCHA = '#5c7a3a', INDIGO = '#2456a6';
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const GROVE_X = [240, 512, 784], GROVE_W = 256, GROVE_Y = 76, GROVE_H = 436;
export function handRects(n) {
  const w = 124, h = 166, gap = n > 5 ? Math.min(128, (780 - w) / (n - 1)) : 132;
  const total = w + gap * (n - 1), x0 = 640 - total / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + i * gap, y: 530, w, h }));
}
export const BUTTONS = {
  end: { x: 1056, y: 528, w: 208, h: 62, label: 'END TURN  (Space)' },
  prune: { x: 1056, y: 600, w: 100, h: 44, label: 'Prune (D)' },
  mulligan: { x: 1164, y: 600, w: 100, h: 44, label: 'Redraw (R)' },
  help: { x: 1056, y: 652, w: 100, h: 40, label: 'Help (H)' },
  mute: { x: 1164, y: 652, w: 100, h: 40, label: 'Sound (M)' },
};
export const START_BTN = { x: 440, y: 614, w: 400, h: 58 };
export const RETRY_BTN = { x: 490, y: 560, w: 300, h: 62 };
export function draftRects() {
  return [0, 1, 2].map(i => ({ x: 300 + i * 240, y: 300, w: 200, h: 282 }));
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, s, x, y, size, color = INK, align = 'left', font = SANS, weight = 400) {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, lh, size, color) {
  ctx.font = `400 ${size}px ${SANS}`; ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const words = s.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh; line = ''; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line.trim(), x, yy);
  return yy;
}

// Deterministic pseudo-random for paper grain and petals.
function prand(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

function backdrop(ctx, t, mood = 'day') {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (mood === 'dusk') { g.addColorStop(0, '#3a2b4a'); g.addColorStop(0.55, '#8a4a52'); g.addColorStop(1, '#e8b07d'); }
  else if (mood === 'rain') { g.addColorStop(0, '#5a6a7d'); g.addColorStop(0.6, '#93a3ae'); g.addColorStop(1, '#c8cfc9'); }
  else { g.addColorStop(0, '#f9efdb'); g.addColorStop(0.6, '#f3e2c4'); g.addColorStop(1, '#e9d3ac'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // vermilion sun
  ctx.fillStyle = mood === 'rain' ? 'rgba(200,205,210,0.5)' : RED;
  ctx.beginPath(); ctx.arc(1085, 118, 64, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.arc(1085, 118, 76, 0, 7); ctx.fill();
  // ink mountain ridges
  const ridge = (base, amp, color, seed) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 32) {
      const y = base - Math.abs(Math.sin(x * 0.004 + seed)) * amp - prand(seed * 100 + x) * 22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  };
  ridge(560, 190, mood === 'day' ? 'rgba(92,122,58,0.20)' : 'rgba(30,30,50,0.35)', 3);
  ridge(640, 150, mood === 'day' ? 'rgba(58,84,44,0.28)' : 'rgba(20,22,40,0.5)', 7);
  // paper grain
  ctx.fillStyle = 'rgba(120,90,40,0.06)';
  for (let i = 0; i < 260; i++) ctx.fillRect(prand(i) * W, prand(i + 500) * H, 2, 2);
  // drifting petals
  for (let i = 0; i < 26; i++) {
    const speed = 14 + prand(i + 9) * 22;
    const x = (prand(i + 20) * W + t * speed) % (W + 40) - 20;
    const y = (prand(i + 40) * H + t * (8 + prand(i) * 14) + Math.sin(t * 1.4 + i) * 12) % (H + 30) - 15;
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.8 + i);
    ctx.fillStyle = mood === 'rain' ? 'rgba(220,228,235,0.75)' : 'rgba(244,164,177,0.8)';
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.4, 0, 0, 7); ctx.fill(); ctx.restore();
  }
  // deckle frame
  ctx.strokeStyle = 'rgba(43,33,24,0.55)'; ctx.lineWidth = 3; ctx.strokeRect(7, 7, W - 14, H - 14);
  ctx.strokeStyle = 'rgba(200,67,43,0.65)'; ctx.lineWidth = 1.5; ctx.strokeRect(13, 13, W - 26, H - 26);
}

export function suitIcon(ctx, suit, x, y, r) {
  const c = SUITS[suit].color;
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = Math.max(2, r * 0.16); ctx.lineCap = 'round';
  if (suit === 'sun') {
    ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, 7); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke();
    }
  } else if (suit === 'rain') {
    for (const dx of [-0.55, 0, 0.55]) {
      ctx.beginPath();
      ctx.moveTo(dx * r, -r * 0.8);
      ctx.quadraticCurveTo(dx * r + r * 0.42, r * 0.15, dx * r, r * 0.55);
      ctx.quadraticCurveTo(dx * r - r * 0.42, r * 0.15, dx * r, -r * 0.8);
      ctx.fill();
    }
  } else if (suit === 'wind') {
    for (const [dy, len] of [[-0.5, 1], [0, 0.75], [0.5, 0.9]]) {
      ctx.beginPath();
      ctx.moveTo(-r, dy * r);
      ctx.quadraticCurveTo(r * len * 0.4, dy * r - r * 0.35, r * len, dy * r);
      ctx.quadraticCurveTo(r * len * 0.55, dy * r + r * 0.3, r * len * 0.45, dy * r + r * 0.05);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(r * 0.8, -r * 0.15); ctx.lineTo(r * 0.45, r * 0.85);
    ctx.lineTo(-r * 0.45, r * 0.85); ctx.lineTo(-r * 0.8, -r * 0.15); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = Math.max(1.4, r * 0.1);
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, r * 0.85); ctx.moveTo(-r * 0.8, -r * 0.15); ctx.lineTo(r * 0.8, -r * 0.15); ctx.stroke();
  }
  ctx.restore();
}

// A bonsai whose canopy grows with power; blossom colour follows the leader.
function bonsai(ctx, cx, baseY, scale, power, leader, t, seed = 0) {
  const s = scale * (0.72 + Math.min(14, power) * 0.035);
  ctx.save(); ctx.translate(cx, baseY);
  // pot
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath(); ctx.moveTo(-52 * s, 0); ctx.lineTo(52 * s, 0); ctx.lineTo(40 * s, 26 * s); ctx.lineTo(-40 * s, 26 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#96603a'; ctx.fillRect(-56 * s, -8 * s, 112 * s, 10 * s);
  ctx.fillStyle = '#4a3626'; ctx.fillRect(-48 * s, -12 * s, 96 * s, 5 * s);
  // gnarled trunk
  ctx.strokeStyle = '#5a4030'; ctx.lineCap = 'round';
  ctx.lineWidth = 13 * s;
  ctx.beginPath(); ctx.moveTo(0, -8 * s);
  ctx.quadraticCurveTo(-16 * s, -44 * s, 6 * s, -74 * s); ctx.stroke();
  ctx.lineWidth = 7 * s;
  ctx.beginPath(); ctx.moveTo(-4 * s, -46 * s); ctx.quadraticCurveTo(-38 * s, -62 * s, -52 * s, -84 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2 * s, -60 * s); ctx.quadraticCurveTo(34 * s, -72 * s, 50 * s, -92 * s); ctx.stroke();
  // canopy pads
  const pads = [[-54, -92, 34], [52, -100, 36], [4, -122, 44], [-16, -104, 30], [26, -84, 26]];
  const leaf = leader === 'you' ? '#4e7d35' : leader === 'foe' ? '#7d4a35' : '#5c7a3a';
  const leaf2 = leader === 'you' ? '#6fa34c' : leader === 'foe' ? '#a3653f' : '#7d9c54';
  pads.forEach(([px, py, pr], i) => {
    const sway = Math.sin(t * 1.1 + seed + i * 1.7) * 2.2;
    for (let k = 0; k < 11; k++) {
      const a = prand(seed * 31 + i * 7 + k) * 6.28, d = prand(seed * 17 + i + k * 3) * pr * 0.72;
      ctx.fillStyle = k % 2 ? leaf : leaf2;
      ctx.beginPath();
      ctx.ellipse((px + Math.cos(a) * d + sway) * s, (py + Math.sin(a) * d * 0.55) * s, pr * 0.52 * s, pr * 0.37 * s, 0, 0, 7);
      ctx.fill();
    }
    // blossoms
    ctx.fillStyle = 'rgba(246,183,199,0.95)';
    for (let k = 0; k < 5; k++) {
      const a = prand(seed * 13 + i * 11 + k) * 6.28, d = prand(seed * 7 + k + i) * pr * 0.8;
      ctx.beginPath(); ctx.arc((px + Math.cos(a) * d + sway) * s, (py + Math.sin(a) * d * 0.5) * s, 3.2 * s, 0, 7); ctx.fill();
    }
  });
  ctx.restore();
}

function portrait(ctx, face, hue, cx, cy, r) {
  ctx.save();
  ctx.fillStyle = hue; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#f3ddba'; ctx.beginPath(); ctx.arc(cx, cy + r * 0.08, r * 0.58, 0, 7); ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(cx - r * 0.22, cy, r * 0.07, 0, 7); ctx.arc(cx + r * 0.22, cy, r * 0.07, 0, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, r * 0.06); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.22, r * 0.24, 0.25, Math.PI - 0.25); ctx.stroke();
  ctx.fillStyle = 'rgba(244,140,140,0.75)';
  ctx.beginPath(); ctx.arc(cx - r * 0.4, cy + r * 0.2, r * 0.12, 0, 7); ctx.arc(cx + r * 0.4, cy + r * 0.2, r * 0.12, 0, 7); ctx.fill();
  if (face === 'sprout') {
    ctx.strokeStyle = MATCHA; ctx.lineWidth = r * 0.09;
    ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.45); ctx.quadraticCurveTo(cx, cy - r * 0.8, cx + r * 0.12, cy - r * 0.92); ctx.stroke();
    ctx.fillStyle = '#6fa34c';
    ctx.beginPath(); ctx.ellipse(cx - r * 0.18, cy - r * 0.82, r * 0.24, r * 0.13, -0.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + r * 0.3, cy - r * 0.9, r * 0.24, r * 0.13, 0.6, 0, 7); ctx.fill();
  } else if (face === 'bramble') {
    ctx.strokeStyle = '#3d5a26'; ctx.lineWidth = r * 0.1;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + i * Math.PI / 6;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 0.5, cy - r * 0.32 + Math.sin(a) * r * 0.3);
      ctx.lineTo(cx + Math.cos(a) * r * 0.86, cy - r * 0.32 + Math.sin(a) * r * 0.62); ctx.stroke();
    }
    ctx.fillStyle = '#8a5aa0';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(cx - r * 0.5 + i * r * 0.2, cy - r * 0.62 - Math.sin(i) * r * 0.12, r * 0.09, 0, 7); ctx.fill(); }
  } else if (face === 'monsoon') {
    ctx.fillStyle = INDIGO;
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.52, r * 0.78, r * 0.3, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#7fb2e8'; ctx.lineWidth = r * 0.07;
    for (const dx of [-0.7, -0.45, 0.45, 0.7]) {
      ctx.beginPath(); ctx.moveTo(cx + dx * r, cy - r * 0.5); ctx.lineTo(cx + dx * r - r * 0.06, cy - r * 0.12); ctx.stroke();
    }
  } else if (face === 'gust') {
    ctx.strokeStyle = '#e8f4ee'; ctx.lineWidth = r * 0.11;
    for (const dy of [-0.72, -0.52]) {
      ctx.beginPath(); ctx.moveTo(cx - r * 0.75, cy + dy * r);
      ctx.quadraticCurveTo(cx, cy + (dy - 0.28) * r, cx + r * 0.75, cy + dy * r); ctx.stroke();
    }
    ctx.fillStyle = '#e8f4ee';
    ctx.beginPath(); ctx.moveTo(cx + r * 0.1, cy - r * 0.98); ctx.lineTo(cx + r * 0.42, cy - r * 0.6); ctx.lineTo(cx - r * 0.2, cy - r * 0.62); ctx.closePath(); ctx.fill();
  } else { // shogun
    ctx.fillStyle = '#8c2f1d';
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.5, r * 0.72, r * 0.34, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.82, r * 0.17, 0, 7); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = r * 0.09;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.55, cy - r * 0.78); ctx.quadraticCurveTo(cx, cy - r * 1.12, cx + r * 0.55, cy - r * 0.78); ctx.stroke();
    ctx.fillStyle = '#5a4030'; ctx.fillRect(cx - r * 0.3, cy + r * 0.42, r * 0.6, r * 0.2);
  }
  ctx.restore();
}

function cardArt(ctx, card, x, y, w, h, t) {
  const s = SUITS[card.suit];
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, s.soft); g.addColorStop(1, '#fff6e3');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.save(); rr(ctx, x, y, w, h, 8); ctx.clip();
  ctx.fillStyle = s.color; ctx.globalAlpha = 0.85;
  ctx.beginPath(); ctx.arc(x + w * 0.78, y + h * 0.26, w * 0.17, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(92,122,58,0.35)';
  ctx.beginPath(); ctx.moveTo(x, y + h);
  ctx.quadraticCurveTo(x + w * 0.4, y + h * 0.55, x + w, y + h * 0.82);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  bonsai(ctx, x + w / 2, y + h - 8, w / 150, 6 + card.power, 'you', t, card.id.length * 3 + card.cost);
  suitIcon(ctx, card.suit, x + w * 0.2, y + h * 0.24, w * 0.11);
  ctx.restore();
  ctx.strokeStyle = 'rgba(43,33,24,0.35)'; ctx.lineWidth = 1.5; rr(ctx, x, y, w, h, 8); ctx.stroke();
}

export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const s = SUITS[card.suit];
  ctx.save();
  if (opts.lift) y -= opts.lift;
  ctx.shadowColor = 'rgba(43,33,24,0.4)'; ctx.shadowBlur = opts.glow ? 22 : 9; ctx.shadowOffsetY = 5;
  ctx.fillStyle = opts.dim ? '#e6dcc4' : '#fffaf0';
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.glow ? GOLD : s.color; ctx.lineWidth = opts.glow ? 4 : 2.6;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  if (card.rare === 2) { // foil sheen for the rare shelf
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, 'rgba(255,215,120,0)'); g.addColorStop(0.5, 'rgba(255,215,120,0.35)'); g.addColorStop(1, 'rgba(255,215,120,0)');
    ctx.fillStyle = g; rr(ctx, x, y, w, h, 12); ctx.fill();
  }
  // cost gem
  ctx.fillStyle = '#2e7d5b'; ctx.beginPath(); ctx.arc(x + 17, y + 18, 13.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(card.cost), x + 17, y + 19, 17, '#ffffff', 'center', SANS, 800);
  suitIcon(ctx, card.suit, x + w - 17, y + 18, 10.5);
  // name
  let nameSize = w > 150 ? 19 : 15;
  ctx.font = `700 ${nameSize}px ${SERIF}`;
  while (ctx.measureText(card.name).width > w - 60 && nameSize > 8) {
    nameSize -= 1; ctx.font = `700 ${nameSize}px ${SERIF}`;
  }
  text(ctx, card.name, x + w / 2, y + 20, nameSize, INK, 'center', SERIF, 700);
  cardArt(ctx, card, x + 9, y + 36, w - 18, h * 0.32, opts.t || 0);
  text(ctx, `${card.kind} of ${s.label}${card.rooted ? ' · ROOTED' : ''}`, x + w / 2, y + 44 + h * 0.32, 12, s.color, 'center', SANS, 700);
  wrap(ctx, card.text, x + 11, y + 61 + h * 0.32, w - 22, 14, 11.5, '#4a3b2a');
  // power badge
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(x + w - 24, y + h - 24, 19, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, String(card.power), x + w - 24, y + h - 23, 21, '#ffffff', 'center', SANS, 800);
  if (opts.key) {
    ctx.fillStyle = 'rgba(43,33,24,0.88)'; rr(ctx, x + 9, y + h - 35, 26, 22, 6); ctx.fill();
    text(ctx, opts.key, x + 22, y + h - 23, 13, '#ffe9b8', 'center', SANS, 800);
  }
  ctx.restore();
}

function drawMini(ctx, card, x, y, t) {
  const w = 60, h = 92, s = SUITS[card.suit];
  ctx.save();
  ctx.shadowColor = 'rgba(43,33,24,0.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#fffaf0'; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = s.color; ctx.lineWidth = 2.2; rr(ctx, x, y, w, h, 8); ctx.stroke();
  ctx.fillStyle = s.soft; rr(ctx, x + 4, y + 22, w - 8, 34, 6); ctx.fill();
  suitIcon(ctx, card.suit, x + w / 2, y + 39, 13);
  ctx.fillStyle = '#2e7d5b'; ctx.beginPath(); ctx.arc(x + 12, y + 12, 10, 0, 7); ctx.fill();
  text(ctx, String(card.cost), x + 12, y + 13, 13, '#ffffff', 'center', SANS, 800);
  const words = card.name.split(' ');
  const fit = (str, maxW, size) => {
    ctx.font = `700 ${size}px ${SERIF}`;
    while (ctx.measureText(str).width > maxW && size > 7) { size -= 0.5; ctx.font = `700 ${size}px ${SERIF}`; }
    return size;
  };
  text(ctx, words[0], x + 38, y + 12, fit(words[0], 38, 10.5), INK, 'center', SERIF, 700);
  if (words[1]) text(ctx, words.slice(1).join(' '), x + w / 2 - 4, y + 63, fit(words.slice(1).join(' '), w - 8, 10), '#4a3b2a', 'center', SERIF, 700);
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(x + w - 15, y + h - 15, 13, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(card.power), x + w - 15, y + h - 14, 15, '#ffffff', 'center', SANS, 800);
  if (card.rooted) text(ctx, 'ROOT', x + 5, y + h - 14, 9, '#6b4f9e', 'left', SANS, 800);
  ctx.restore();
}

function cardBack(ctx, x, y, w, h, angle = 0) {
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(angle);
  ctx.shadowColor = 'rgba(43,33,24,0.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#274b63'; rr(ctx, -w / 2, -h / 2, w, h, 8); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; rr(ctx, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,244,238,0.5)'; ctx.lineWidth = 1.4;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath(); ctx.arc(0, i * h * 0.16, w * 0.34, 0.15, Math.PI - 0.15); ctx.stroke();
  }
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0, -h * 0.18, w * 0.17, 0, 7); ctx.fill();
  bonsai(ctx, 0, h * 0.34, w / 190, 7, 'you', 0, 5);
  ctx.restore();
}

function panel(ctx, x, y, w, h, fill = 'rgba(255,250,240,0.92)') {
  ctx.save();
  ctx.shadowColor = 'rgba(43,33,24,0.3)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(43,33,24,0.5)'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.restore();
}

function lifeBar(ctx, x, y, w, life, maxLife, shield) {
  ctx.fillStyle = 'rgba(43,33,24,0.18)'; rr(ctx, x, y, w, 17, 8); ctx.fill();
  const frac = Math.max(0, Math.min(1, life / maxLife));
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, '#a33327'); g.addColorStop(1, '#e0664f');
  ctx.fillStyle = g; if (frac > 0) { rr(ctx, x, y, Math.max(17, w * frac), 17, 8); ctx.fill(); }
  if (shield > 0) {
    ctx.fillStyle = 'rgba(127,178,232,0.9)';
    rr(ctx, x + w * frac, y, Math.min(w * (1 - frac), shield * 7), 17, 8); ctx.fill();
  }
  text(ctx, `♥ ${Math.max(0, life)} / ${maxLife}`, x + w / 2 - (shield ? 26 : 0), y + 9, 13.5, '#ffffff', 'center', SANS, 800);
  if (shield) {
    ctx.fillStyle = '#2456a6'; rr(ctx, x + w - 62, y + 1, 60, 15, 7); ctx.fill();
    text(ctx, `+${shield} shield`, x + w - 32, y + 9, 11, '#ffffff', 'center', SANS, 800);
  }
}

function sapGems(ctx, x, y, sap, maxSap) {
  for (let i = 0; i < Math.max(maxSap, sap); i++) {
    ctx.save(); ctx.translate(x + i * 24, y); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i < sap ? '#2e9d6b' : 'rgba(43,33,24,0.18)';
    ctx.strokeStyle = i < sap ? '#17603e' : 'rgba(43,33,24,0.35)'; ctx.lineWidth = 1.6;
    rr(ctx, -8, -8, 16, 16, 3); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

// --- screens ---------------------------------------------------------------

function button(ctx, b, opts = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(43,33,24,0.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
  ctx.fillStyle = opts.primary ? RED : opts.active ? GOLD : 'rgba(255,250,240,0.95)';
  rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.primary ? '#7d2817' : 'rgba(43,33,24,0.55)'; ctx.lineWidth = 2.2;
  rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, opts.primary ? 21 : 15,
    opts.primary ? '#ffffff' : INK, 'center', SANS, 800);
  ctx.restore();
}

function drawTable(ctx, st) {
  const m = st.match, t = st.time;
  backdrop(ctx, t, 'day');
  // header
  text(ctx, 'BONSAI BARONS', 28, 40, 26, INK, 'left', SERIF, 800);
  text(ctx, 'the pruning league', 30, 60, 13, '#7a5c38', 'left', SERIF, 400);
  const season = SEASONS[Math.min(SEASONS.length - 1, m.round - 1)];
  panel(ctx, 470, 20, 340, 44);
  text(ctx, `Round ${m.round} · ${season}`, 640, 43, 20, INK, 'center', SERIF, 700);
  panel(ctx, 838, 20, 190, 44);
  text(ctx, `★ Glory ${m.glory}`, 933, 43, 19, '#8a6400', 'center', SANS, 800);
  text(ctx, `Match ${st.campaign.rivalIndex + 1} of 5`, 1158, 43, 16, '#5a4632', 'center', SANS, 700);

  // left rail: rival, then you
  const r = m.rival;
  panel(ctx, 16, GROVE_Y, 208, 252);
  portrait(ctx, r.face, r.hue, 120, 138, 46);
  text(ctx, r.name, 120, 202, 19, INK, 'center', SERIF, 800);
  text(ctx, r.title, 120, 222, 11.5, '#7a5c38', 'center', SANS, 600);
  lifeBar(ctx, 30, 236, 180, m.foe.life, m.foe.maxLife, m.foe.shield);
  text(ctx, 'Sap', 32, 272, 13, '#17603e', 'left', SANS, 800);
  sapGems(ctx, 76, 272, m.foe.sap, m.foe.maxSap);
  for (let i = 0; i < m.foe.hand.length; i++) cardBack(ctx, 30 + i * 23, 286, 30, 40, (i - 2) * 0.05);
  text(ctx, `hand ${m.foe.hand.length}`, 196, 298, 12, '#7a5c38', 'right', SANS, 700);
  text(ctx, `deck ${m.foe.deck.length}`, 196, 316, 12, '#7a5c38', 'right', SANS, 600);
  panel(ctx, 16, 336, 208, 62, SUITS[r.favor].soft);
  suitIcon(ctx, r.favor, 44, 367, 15);
  text(ctx, 'FORECAST', 68, 356, 11, '#7a5c38', 'left', SANS, 800);
  text(ctx, `${r.name.split(' ').pop()} favours ${SUITS[r.favor].label}`, 68, 378, 13.5, INK, 'left', SANS, 700);

  panel(ctx, 16, 406, 208, 106);
  text(ctx, 'YOU · Master Gardener', 120, 428, 15, INK, 'center', SERIF, 800);
  lifeBar(ctx, 30, 442, 180, m.you.life, m.you.maxLife, m.you.shield);
  text(ctx, 'Sap', 32, 478, 13, '#17603e', 'left', SANS, 800);
  sapGems(ctx, 76, 478, m.you.sap, m.you.maxSap);
  text(ctx, `deck ${m.you.deck.length} · compost ${m.you.discard.length}`, 120, 500, 12, '#7a5c38', 'center', SANS, 600);

  // groves
  for (let i = 0; i < 3; i++) {
    const x = GROVE_X[i];
    const mine = canopy(m.groves[i]), theirs = canopy(m.foeGroves[i]);
    const leader = mine.total > theirs.total ? 'you' : theirs.total > mine.total ? 'foe' : 'tie';
    panel(ctx, x, GROVE_Y, GROVE_W, GROVE_H, i % 2 ? 'rgba(255,250,240,0.88)' : 'rgba(250,243,226,0.92)');
    if (st.selected >= 0 && st.screen === 'play') {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 4; rr(ctx, x + 3, GROVE_Y + 3, GROVE_W - 6, GROVE_H - 6, 12); ctx.stroke();
      text(ctx, `plant here - key ${['Q', 'W', 'E'][i]}`, x + GROVE_W / 2, GROVE_Y + GROVE_H - 9, 11.5, '#8a6400', 'center', SANS, 800);
    }
    text(ctx, GROVES[i].name, x + GROVE_W / 2, GROVE_Y + 22, 19, INK, 'center', SERIF, 800);
    text(ctx, GROVES[i].sub, x + GROVE_W / 2, GROVE_Y + 42, 11.5, '#7a5c38', 'center', SANS, 600);
    // rival cards (face up once planted)
    const foe = m.foeGroves[i];
    foe.forEach((c, k) => {
      const spread = Math.min(64, (GROVE_W - 76) / Math.max(1, foe.length - 1 || 1));
      const cx = x + GROVE_W / 2 - (foe.length - 1) * spread / 2 - 30 + k * spread;
      drawMini(ctx, c, cx, GROVE_Y + 54, t);
    });
    if (!foe.length) text(ctx, '— empty —', x + GROVE_W / 2, GROVE_Y + 96, 13, 'rgba(122,92,56,0.7)', 'center', SERIF, 400);
    // canopy duel badges + bonsai
    const cy = GROVE_Y + 252;
    bonsai(ctx, x + GROVE_W / 2, cy + 62, 0.92, Math.max(mine.total, theirs.total), leader, t, i * 7 + 2);
    const badge = (bx, by, val, label, hot) => {
      ctx.fillStyle = hot ? RED : 'rgba(43,33,24,0.78)';
      ctx.beginPath(); ctx.arc(bx, by, 25, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 2.6; ctx.stroke();
      text(ctx, String(val), bx, by - 3, 22, '#ffffff', 'center', SANS, 800);
      text(ctx, label, bx, by + 13, 8.5, '#ffe9b8', 'center', SANS, 800);
    };
    badge(x + 40, cy - 58, theirs.total, 'THEIRS', leader === 'foe');
    badge(x + GROVE_W - 40, cy + 44, mine.total, 'YOURS', leader === 'you');
    const comboText = [...mine.combos.map(c => `You: ${c.name} +${c.bonus}`), ...theirs.combos.map(c => `Them: ${c.name} +${c.bonus}`)];
    comboText.slice(0, 2).forEach((s, k) =>
      text(ctx, s, x + GROVE_W / 2, cy + 86 + k * 17, 12.5, '#8a6400', 'center', SANS, 800));
    if (leader !== 'tie' && (mine.total || theirs.total)) {
      const dmg = Math.min(6, Math.abs(mine.total - theirs.total));
      text(ctx, leader === 'you' ? `clash: they take ${dmg}` : `clash: you take ${dmg}`,
        x + GROVE_W / 2, cy - 96, 12.5, leader === 'you' ? MATCHA : RED, 'center', SANS, 800);
    }
    // your cards
    const mineCards = m.groves[i];
    mineCards.forEach((c, k) => {
      const spread = Math.min(64, (GROVE_W - 76) / Math.max(1, mineCards.length - 1 || 1));
      const cx = x + GROVE_W / 2 - (mineCards.length - 1) * spread / 2 - 30 + k * spread;
      drawMini(ctx, c, cx, GROVE_Y + GROVE_H - 108, t);
    });
    if (!mineCards.length && st.selected < 0) text(ctx, '— plant something —', x + GROVE_W / 2, GROVE_Y + GROVE_H - 62, 13, 'rgba(122,92,56,0.7)', 'center', SERIF, 400);
  }

  // right rail: log + combo legend
  panel(ctx, 1056, GROVE_Y, 208, 300);
  text(ctx, 'GARDEN LOG', 1160, GROVE_Y + 20, 13, '#7a5c38', 'center', SANS, 800);
  const lines = m.log.slice(-7);
  let logY = GROVE_Y + 44;
  lines.forEach((s, i) => {
    logY = wrap(ctx, s, 1068, logY, 186, 14, 11.5, i === lines.length - 1 ? INK : '#6b563e') + 20;
  });
  panel(ctx, 1056, 386, 208, 126, 'rgba(250,243,226,0.95)');
  text(ctx, 'COMBOS', 1160, 404, 13, '#7a5c38', 'center', SANS, 800);
  text(ctx, 'Suit Chain  3+ of a suit  +4', 1160, 428, 12.5, INK, 'center', SANS, 700);
  text(ctx, 'Ladder  3 costs in a row  +4', 1160, 450, 12.5, INK, 'center', SANS, 700);
  text(ctx, 'Harmony  all 4 suits  +3', 1160, 472, 12.5, INK, 'center', SANS, 700);
  text(ctx, 'Clash damage caps at 6', 1160, 494, 12, '#7a5c38', 'center', SANS, 600);

  // buttons
  button(ctx, BUTTONS.end, { primary: true });
  button(ctx, BUTTONS.prune, { active: st.pruneMode });
  button(ctx, { ...BUTTONS.mulligan, label: m.mulliganed || m.round > 1 ? 'Redraw used' : BUTTONS.mulligan.label });
  button(ctx, BUTTONS.help);
  button(ctx, { ...BUTTONS.mute, label: st.muted ? 'Muted (M)' : 'Sound (M)' });

  // hint line + hand
  const hint = st.pruneMode ? 'Prune mode: click a card to compost it for +1 Sap (D to cancel)'
    : st.selected >= 0 ? 'Now click a grove (or press Q / W / E) to plant it. Esc cancels.'
    : 'Click a card (or keys 1-7), then a grove. Space ends the turn.';
  wrap(ctx, hint, 24, 540, 192, 19, 13.5, '#5a4632');
  const rects = handRects(m.you.hand.length);
  m.you.hand.forEach((c, i) => {
    const affordable = c.cost <= m.you.sap;
    drawCard(ctx, c, rects[i].x, rects[i].y, rects[i].w, rects[i].h, {
      t, lift: st.selected === i ? 18 : st.hover === i ? 10 : 0,
      glow: st.selected === i || (affordable && st.screen === 'play'),
      dim: !affordable, key: String(i + 1),
    });
  });
  if (!m.you.hand.length) text(ctx, 'Your hand is empty. End the turn and draw.', 640, 610, 17, '#5a4632', 'center', SERIF, 700);

  if (st.banner) {
    ctx.fillStyle = 'rgba(43,33,24,0.72)'; ctx.fillRect(0, 300, W, 92);
    text(ctx, st.banner, 640, 346, 40, '#ffe9b8', 'center', SERIF, 800);
  }
  for (const f of st.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.6);
    text(ctx, f.text, f.x, f.y - f.age * 46, 30, f.color, 'center', SANS, 800);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, st) {
  backdrop(ctx, st.time, 'day');
  bonsai(ctx, 238, 596, 2.15, 12, 'you', st.time, 4);
  cardBack(ctx, 66, 500, 84, 118, -0.16);
  text(ctx, 'BONSAI', 640, 128, 92, INK, 'center', SERIF, 800);
  text(ctx, 'B A R O N S', 640, 206, 76, RED, 'center', SERIF, 800);
  text(ctx, 'a pruning-league card duel of sap, suits and spite', 640, 256, 22, '#5a4632', 'center', SERIF, 400);
  // how to play strip
  panel(ctx, 316, 292, 628, 128);
  const rows = [
    'Plant cards in 3 groves with Sap. Beat their canopy, deal the difference.',
    'Sun = power + Glory · Rain = heal + draw · Wind = tricks · Stone = shield + roots.',
    'Combos: Suit Chain +4 · Ladder +4 · Harmony +3. Prune once a round for +1 Sap.',
    'Fell five rivals, draft a graft after every win, take the Vermilion crown.',
  ];
  rows.forEach((s, i) => text(ctx, s, 640, 320 + i * 27, 15.5, INK, 'center', SANS, 600));
  // league ladder
  panel(ctx, 972, 292, 272, 282);
  text(ctx, 'THE PRUNING LEAGUE', 1108, 318, 15, '#7a5c38', 'center', SANS, 800);
  RIVALS.forEach((r, i) => {
    const y = 356 + i * 44;
    portrait(ctx, r.face, r.hue, 1012, y, 17);
    text(ctx, r.name, 1040, y - 8, 15.5, INK, 'left', SERIF, 700);
    text(ctx, `♥ ${r.life} · favours ${SUITS[r.favor].label}`, 1040, y + 11, 12, '#7a5c38', 'left', SANS, 600);
  });
  // sample fan
  st.sample.forEach((c, i) => {
    ctx.save();
    ctx.translate(478 + i * 162, 518); ctx.rotate((i - 1) * 0.06); ctx.translate(-56, -80);
    drawCard(ctx, c, 0, 0, 112, 160, { t: st.time });
    ctx.restore();
  });
  button(ctx, { ...START_BTN, label: 'ENTER THE LEAGUE  (Enter)' }, { primary: true });
  text(ctx, 'Mouse + keyboard · sound on M · help on H · no network, just gardening violence', 640, 696, 13, '#5a4632', 'center', SANS, 600);
}

function drawEnd(ctx, st, won) {
  const m = st.match;
  backdrop(ctx, st.time, won ? 'dusk' : 'rain');
  if (won) {
    bonsai(ctx, 152, 580, 1.55, 13, 'you', st.time, 9);
    bonsai(ctx, 1128, 580, 1.55, 13, 'you', st.time, 14);
  } else {
    ctx.save(); ctx.translate(360, 540); ctx.rotate(1.35); ctx.translate(-360, -540);
    bonsai(ctx, 360, 540, 1.5, 3, 'foe', st.time, 9);
    ctx.restore();
    panel(ctx, 760, 300, 380, 190);
    portrait(ctx, m.rival.face, m.rival.hue, 830, 368, 42);
    text(ctx, m.rival.name, 892, 344, 21, INK, 'left', SERIF, 800);
    text(ctx, m.rival.title, 892, 368, 13, '#7a5c38', 'left', SANS, 600);
    wrap(ctx, `"${m.rival.taunt}"`, 892, 396, 228, 19, 15, '#4a3b2a');
    text(ctx, `Their Heartwood: ${Math.max(0, m.foe.life)} / ${m.foe.maxLife}`, 950, 452, 15, INK, 'center', SANS, 700);
    text(ctx, 'Retry keeps your deck and grafts.', 950, 474, 13, '#7a5c38', 'center', SANS, 600);
  }
  text(ctx, won ? (st.campaign.champion ? 'VERMILION CHAMPION!' : 'MATCH WON!') : 'YOUR TREE HAS FALLEN',
    640, 92, 58, won ? '#fff3d6' : '#2e3a44', 'center', SERIF, 800);
  text(ctx, won
    ? (st.campaign.champion ? 'The Pruning League bows to the new Bonsai Baron.' : `${m.rival.name} bows and hands over the good shears. Draft a graft for your deck:`)
    : `${m.rival.name} keeps the grove. Compost happens. Plant again.`,
    640, 140, 20, won ? '#ffe9b8' : '#3d4a54', 'center', SERIF, 400);
  panel(ctx, 440, 168, 400, 52);
  text(ctx, `★ Glory ${m.glory}   ·   Rounds ${m.round}   ·   Heartwood ${Math.max(0, m.you.life)} vs ${Math.max(0, m.foe.life)}`,
    640, 194, 17, INK, 'center', SANS, 800);
  if (won && st.draft) {
    const rects = draftRects();
    st.draft.forEach((c, i) => drawCard(ctx, c, rects[i].x, rects[i].y, rects[i].w, rects[i].h, { t: st.time, glow: st.hover === i, key: String(i + 1) }));
    text(ctx, 'Click a graft (or press 1-3). You also heal 6 Heartwood.', 640, 616, 16, '#fff3d6', 'center', SANS, 700);
  } else {
    button(ctx, { ...RETRY_BTN, label: won ? 'PLANT A NEW LEAGUE (Enter)' : 'RETRY THE MATCH (Enter)' }, { primary: true });
  }
}

function drawHelp(ctx, st) {
  ctx.fillStyle = 'rgba(43,33,24,0.66)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 90, 700, 540);
  text(ctx, 'HOW TO GARDEN, VIOLENTLY', 640, 138, 32, INK, 'center', SERIF, 800);
  const lines = [
    'Each round: spend Sap to plant cards into the three groves, then END TURN.',
    'Your rival answers, then the Season Clash compares every grove.',
    'Higher canopy deals the difference (max 6) to the other gardener.',
    'Shield absorbs damage first. Rooted cards survive at half power.',
    '',
    'SUN  raw power and Glory        RAIN  heal and draw cards',
    'WIND  cheap tempo and tricks    STONE  shield and deep roots',
    '',
    'COMBOS in one grove: Suit Chain (3+ of a suit) +4,',
    'Ladder (3 costs in a row) +4, Harmony (all four suits) +3.',
    '',
    'Prune (D): compost a hand card for +1 Sap, once per round.',
    'Redraw (R): mulligan your opening hand. Keys 1-7 pick a card,',
    'Q / W / E plant it in grove 1 / 2 / 3, Space ends the turn.',
    'Win a match to draft a graft card and heal. Beat all five rivals.',
  ];
  lines.forEach((s, i) => text(ctx, s, 640, 186 + i * 30, 17.5, INK, 'center', SANS, 600));
  text(ctx, 'Press H or Esc to close', 640, 596, 15, '#7a5c38', 'center', SANS, 700);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }
  window.addEventListener('resize', resize);
  resize();
  return {
    draw(st) {
      const scale = Math.min(canvas.width / W, canvas.height / H);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#241a12'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
      if (st.screen === 'title') drawTitle(ctx, st);
      else if (st.screen === 'won') drawEnd(ctx, st, true);
      else if (st.screen === 'lost') drawEnd(ctx, st, false);
      else drawTable(ctx, st);
      if (st.help) drawHelp(ctx, st);
    },
    toLogical(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const scale = Math.min(rect.width / W, rect.height / H);
      return {
        x: (clientX - rect.left - (rect.width - W * scale) / 2) / scale,
        y: (clientY - rect.top - (rect.height - H * scale) / 2) / scale,
      };
    },
  };
}
