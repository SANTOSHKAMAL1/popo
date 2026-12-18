// Every drawing in the Popo story books: Popo, Bunny, the birds, the props and the pages. Written for these films.
import { mulberry, TAU, clamp } from './engine/lib.js';
import { cv, finishCut, sh, crescent, paperFill, INK, GRAIN, rr, blob } from './engine/paper.js';
import { BW, BD } from './engine/book.js';

export const CREAM = '#fff8e6', GOLD = '#f5b62c', RED = '#e4573d', LEAF = '#5aa860';
const PPM = 5200;
const txt = (x, s, px, py, size, col, o = {}) => { x.fillStyle = col; x.font = `${o.w || ''} ${size}px "${o.f || 'Lilita One'}"`; x.textAlign = o.al || 'center'; x.textBaseline = 'middle'; x.fillText(s, px, py, o.max); };
const ell = (a, cx, cy, rx, ry, rot = 0) => { a.beginPath(); a.ellipse(cx, cy, rx, ry, rot, 0, TAU); };

// ---------- faces ----------
function eyes(a, cx, cy, gap, r, p, iris = INK) {
  const { eyes: e = 'open', blink = 0, look = 0 } = p;
  for (const s of [-1, 1]) {
    const x = cx + s * gap;
    if (blink || e === 'happy') { a.beginPath(); a.arc(x, cy + r * .25, r * .62, Math.PI * 1.1, Math.PI * 1.9); a.lineWidth = r * .32; a.strokeStyle = INK; a.lineCap = 'round'; a.stroke(); continue; }
    ell(a, x, cy, r, r * 1.08); sh(a, '#fff', 7);
    const py = e === 'down' ? r * .35 : e === 'up' ? -r * .35 : 0, rr2 = e === 'wide' ? r * .42 : r * .55;
    ell(a, x + look * r * .3, cy + py, rr2, rr2 * 1.1); a.fillStyle = iris; a.fill();
    ell(a, x + look * r * .3 - rr2 * .35, cy + py - rr2 * .4, rr2 * .32, rr2 * .32); a.fillStyle = '#fff'; a.fill();
    if (e === 'worry') { a.beginPath(); a.moveTo(x - r * .9, cy - r * 1.35 - s * r * .25); a.lineTo(x + r * .9, cy - r * 1.35 + s * r * .25); a.lineWidth = r * .22; a.strokeStyle = INK; a.stroke(); }
  }
}
function mouth(a, cx, cy, w, m) {
  a.lineWidth = w * .2; a.strokeStyle = INK; a.lineCap = 'round';
  if (m === 'open') { a.beginPath(); a.moveTo(cx - w, cy); a.quadraticCurveTo(cx, cy + w * 1.6, cx + w, cy); a.closePath(); sh(a, '#c0485a', w * .18); }
  else if (m === 'o') { ell(a, cx, cy + w * .3, w * .38, w * .48); sh(a, '#c0485a', w * .18); }
  else if (m === 'sad') { a.beginPath(); a.moveTo(cx - w * .8, cy + w * .5); a.quadraticCurveTo(cx, cy - w * .2, cx + w * .8, cy + w * .5); a.stroke(); }
  else { a.beginPath(); a.moveTo(cx - w * .8, cy); a.quadraticCurveTo(cx, cy + w * .8, cx + w * .8, cy); a.stroke(); }
}

// ---------- Popo, the sky-blue owlet ----------
export const POPO = { W: 820, H: 900, FEET: 860 };
// pose: wL / wR wing raise (0 down .. 2.6 up), flap, eyes, blink, look, beak ('shut' | 'open'), hold ('' | 'apple')
export function popo(x, p = {}) {
  const { wL = .2, wR = .2, beak = 'shut', hold = '' } = p;
  x.clearRect(0, 0, POPO.W, POPO.H);
  const B = '#5bb8f0', BS = '#3f98d4', BELLY = '#fff1d6', OR = '#f5a03a';
  // feet
  for (const s of [-1, 1]) { ell(x, 410 + s * 78, 840, 62, 26); sh(x, OR, 9); }
  // wings behind the body
  const wing = (s, r) => { x.save(); x.translate(410 + s * 200, 470); x.rotate(s * (r - .15)); ell(x, s * 40, 120, 70, 150, s * .25); sh(x, BS, 10); x.restore(); };
  wing(-1, wL); wing(1, wR);
  // tufts
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(410 + s * 120, 230); x.quadraticCurveTo(410 + s * 230, 90, 410 + s * 250, 120); x.quadraticCurveTo(410 + s * 230, 230, 410 + s * 190, 300); x.closePath(); sh(x, B, 10); }
  // body
  const body = () => { ell(x, 410, 520, 250, 320); };
  crescent(x, body, BS, -30, 0, B); body(); sh(x, null, 11);
  ell(x, 410, 640, 150, 170); sh(x, BELLY, 8);
  for (const [px, py] of [[360, 600], [460, 600], [410, 660], [350, 700], [470, 700]]) { x.beginPath(); x.arc(px, py, 22, .2, Math.PI - .2); x.lineWidth = 6; x.strokeStyle = '#e5c9a0'; x.stroke(); }
  // eye rims, eyes, cheeks, beak
  for (const s of [-1, 1]) { ell(x, 410 + s * 92, 400, 98, 100); sh(x, '#d8efff', 8); }
  eyes(x, 410, 400, 92, 68, p);
  for (const s of [-1, 1]) { ell(x, 410 + s * 175, 500, 34, 22); x.fillStyle = 'rgba(255,120,140,.55)'; x.fill(); }
  if (beak === 'open') { x.beginPath(); x.moveTo(370, 470); x.lineTo(450, 470); x.lineTo(410, 505); x.closePath(); sh(x, OR, 8); x.beginPath(); x.moveTo(380, 512); x.lineTo(440, 512); x.lineTo(410, 545); x.closePath(); sh(x, '#d9822a', 8); }
  else { x.beginPath(); x.moveTo(365, 472); x.lineTo(455, 472); x.lineTo(410, 535); x.closePath(); sh(x, OR, 8); }
  if (hold === 'apple') appleAt(x, 560, 650, 70);
}

// ---------- Bunny, the lavender bunny ----------
export const BUN = { W: 760, H: 1180, FEET: 1140 };
// pose: aL / aR arm raise, droop (ears 0 up .. 1 down), eyes, blink, look, mouth, hold ('' | 'apple' | 'cake')
export function bunny(x, p = {}) {
  const { aL = .2, aR = .2, droop = 0, mouth: m = 'smile', hold = '' } = p;
  x.clearRect(0, 0, BUN.W, BUN.H);
  const L = '#b9a3e8', LS = '#9c84d4', PINK = '#f5a9c0', SC = '#f08a3a';
  for (const s of [-1, 1]) { ell(x, 380 + s * 95, 1110, 85, 34); sh(x, L, 9); }
  // arms
  const arm = (s, r) => { x.save(); x.translate(380 + s * 130, 760); x.rotate(s * r); ell(x, s * 22, 95, 42, 100, s * .15); sh(x, L, 9); x.restore(); };
  arm(-1, aL);
  // body
  const body = () => { x.beginPath(); x.moveTo(380, 690); x.bezierCurveTo(560, 690, 580, 1120, 380, 1120); x.bezierCurveTo(180, 1120, 200, 690, 380, 690); x.closePath(); };
  crescent(x, body, LS, -24, 0, L); body(); sh(x, null, 10);
  ell(x, 380, 950, 110, 140); sh(x, '#fff8f2', 8);
  arm(1, aR);
  // ears
  for (const s of [-1, 1]) {
    x.save(); x.translate(380 + s * 85, 330); x.rotate(s * (.12 + droop * 1.25));
    const ear = () => { ell(x, 0, -170, 70, 190); };
    crescent(x, ear, LS, -14, 0, L); ear(); sh(x, null, 10); ell(x, 0, -160, 34, 140); x.fillStyle = PINK; x.fill(); x.restore();
  }
  // head
  const head = () => { ell(x, 380, 470, 230, 200); };
  crescent(x, head, LS, -26, -10, L); head(); sh(x, null, 11);
  eyes(x, 380, 450, 92, 46, p);
  for (const s of [-1, 1]) { ell(x, 380 + s * 160, 520, 34, 22); x.fillStyle = 'rgba(255,120,150,.55)'; x.fill(); }
  ell(x, 380, 515, 26, 18); sh(x, '#e8708e', 6);
  mouth(x, 380, 548, 40, m);
  // scarf
  x.beginPath(); x.moveTo(190, 650); x.quadraticCurveTo(380, 735, 570, 650); x.lineTo(575, 705); x.quadraticCurveTo(380, 790, 185, 705); x.closePath(); sh(x, SC, 9);
  x.beginPath(); x.moveTo(470, 720); x.lineTo(540, 860); x.lineTo(470, 870); x.lineTo(430, 735); x.closePath(); sh(x, SC, 9);
  if (hold === 'apple') appleAt(x, 560, 900, 66);
  if (hold === 'cake') cakeAt(x, 230, 930, 90);
}

// ---------- birds ----------
export const BIRD = { W: 420, H: 400, FEET: 370 };
export function bird(x, col, p = {}) {
  const { beak = 'shut', flap = 0, hold = '' } = p;
  x.clearRect(0, 0, BIRD.W, BIRD.H);
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(210 + s * 34, 320); x.lineTo(210 + s * 40, 362); x.lineWidth = 12; x.strokeStyle = '#e08a2a'; x.stroke(); }
  x.beginPath(); x.moveTo(330, 240); x.lineTo(400, 200); x.lineTo(392, 272); x.closePath(); sh(x, col, 8);
  const body = () => { ell(x, 210, 220, 150, 125); };
  crescent(x, body, 'rgba(0,0,0,.18)', -18, 0, col); body(); sh(x, null, 9);
  ell(x, 190, 255, 80, 60); sh(x, '#fff4dc', 6);
  x.save(); x.translate(270, 220); x.rotate(-flap * .9); ell(x, 20, 10, 70, 44, .4); sh(x, col, 8); x.restore();
  eyes(x, 165, 180, 0, 26, { ...p, look: -.4 });
  if (beak === 'open') { x.beginPath(); x.moveTo(110, 200); x.lineTo(40, 188); x.lineTo(108, 222); x.closePath(); sh(x, GOLD, 6); x.beginPath(); x.moveTo(110, 226); x.lineTo(50, 238); x.lineTo(112, 244); x.closePath(); sh(x, GOLD, 6); }
  else { x.beginPath(); x.moveTo(110, 200); x.lineTo(40, 220); x.lineTo(110, 240); x.closePath(); sh(x, GOLD, 6); }
  if (hold === 'apple') appleAt(x, 90, 300, 48);
}

// ---------- small things drawn into poses ----------
export function appleAt(a, cx, cy, r) {
  a.beginPath(); a.moveTo(cx, cy - r * .7); a.bezierCurveTo(cx + r * 1.3, cy - r * 1.4, cx + r * 1.2, cy + r, cx, cy + r * .95); a.bezierCurveTo(cx - r * 1.2, cy + r, cx - r * 1.3, cy - r * 1.4, cx, cy - r * .7); a.closePath(); sh(a, RED, r * .12);
  ell(a, cx - r * .45, cy - r * .2, r * .16, r * .26, .3); a.fillStyle = 'rgba(255,255,255,.55)'; a.fill();
  a.beginPath(); a.moveTo(cx, cy - r * .7); a.lineTo(cx + r * .1, cy - r * 1.15); a.lineWidth = r * .14; a.strokeStyle = INK; a.stroke();
  ell(a, cx + r * .38, cy - r * 1.05, r * .34, r * .16, -.4); sh(a, LEAF, r * .08);
}
function cakeAt(a, cx, cy, r) {
  a.beginPath(); a.moveTo(cx - r, cy + r * .5); a.lineTo(cx + r, cy + r * .5); a.lineTo(cx + r * .8, cy - r * .3); a.lineTo(cx - r * .8, cy - r * .3); a.closePath(); sh(a, '#f6d9a8', r * .1);
  a.beginPath(); a.moveTo(cx - r * .85, cy - r * .3); a.quadraticCurveTo(cx, cy - r * .7, cx + r * .85, cy - r * .3); a.closePath(); sh(a, '#f5a9c0', r * .1);
  ell(a, cx, cy - r * .65, r * .18, r * .18); sh(a, RED, r * .08);
}

// ---------- cards ----------
export function cut(wm, hm, draw, o = {}) {
  const pad = 30, w = Math.ceil(wm * PPM) + pad * 2, h = Math.ceil(hm * PPM) + pad * 2, c = cv(w, h), x = c.getContext('2d'); x.translate(pad, pad);
  draw(x, w - pad * 2, h - pad * 2);
  return { c: finishCut(c, o.border ?? 13, o), w: w / PPM, h: h / PPM, ax: .5, ay: o.ay ?? 1 - pad / h };
}
export const center = item => ({ ...item, ay: .5 });
export const tree = (apples = true) => cut(.17, .2, (x, W, H) => {
  x.beginPath(); x.moveTo(W * .44, H); x.quadraticCurveTo(W * .47, H * .7, W * .42, H * .5); x.lineTo(W * .58, H * .5); x.quadraticCurveTo(W * .53, H * .7, W * .56, H); x.closePath(); sh(x, '#a8743f', 9);
  for (const [px, py, r, s] of [[.5, .3, .3, 1], [.28, .38, .2, 2], [.72, .38, .2, 3], [.36, .18, .19, 4], [.64, .18, .19, 5]]) { blob(x, W * px, H * py, W * r, W * r * .9, .05, s); sh(x, '#5fb563', 9); }
  blob(x, W * .45, H * .26, W * .12, W * .1, .05, 9); x.fillStyle = 'rgba(255,255,255,.18)'; x.fill();
  if (apples) for (const [px, py] of APPLE_SPOTS) appleAt(x, W * px, H * py, W * .045);
});
export const APPLE_SPOTS = [[.3, .36], [.48, .2], [.66, .34], [.42, .44], [.58, .5]];
export const appleCard = () => cut(.016, .016, (x, W, H) => appleAt(x, W / 2, H * .55, W * .4), { border: 9, ay: .5 });
export const basketBack = () => cut(.07, .04, (x, W, H) => { x.beginPath(); x.ellipse(W / 2, H * .3, W * .48, H * .25, 0, Math.PI, 0); x.lineTo(W * .98, H * .35); x.lineTo(W * .02, H * .35); x.closePath(); sh(x, '#8a5a2c', 8); x.beginPath(); x.arc(W / 2, H * .3, W * .36, Math.PI * 1.05, -.05 * Math.PI); x.lineWidth = 22; x.strokeStyle = INK; x.stroke(); x.lineWidth = 12; x.strokeStyle = '#c98f4a'; x.stroke(); });
export const basketFront = () => cut(.07, .03, (x, W, H) => {
  x.beginPath(); x.moveTo(0, H * .1); x.lineTo(W, H * .1); x.lineTo(W * .88, H); x.lineTo(W * .12, H); x.closePath(); sh(x, '#d49a52', 9);
  x.strokeStyle = 'rgba(120,70,30,.6)'; x.lineWidth = 7; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(W * .03 + i * 4, H * (.1 + i * .22)); x.lineTo(W * .97 - i * 4, H * (.1 + i * .22)); x.stroke(); }
  rr(x, -6, 0, W + 12, H * .18, 10); sh(x, '#b97f35', 8);
});
export const num = (n, col) => cut(.036, .036, (x, W, H) => { x.beginPath(); x.arc(W / 2, H / 2, W * .48, 0, TAU); sh(x, col, 9); txt(x, String(n), W / 2, H * .55, 150, '#fff'); x.lineWidth = 6; x.strokeStyle = INK; x.strokeText(String(n), W / 2, H * .55); }, { ay: .5 });
export const flower = (col, seed) => cut(.022, .035, (x, W, H) => {
  x.beginPath(); x.moveTo(W / 2, H); x.lineTo(W / 2, H * .35); x.lineWidth = 9; x.strokeStyle = INK; x.stroke(); x.lineWidth = 5; x.strokeStyle = LEAF; x.stroke();
  ell(x, W * .66, H * .7, W * .16, W * .07, -.5); sh(x, LEAF, 5);
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + seed; ell(x, W / 2 + Math.cos(a) * W * .2, H * .3 + Math.sin(a) * W * .2, W * .15, W * .15); sh(x, col, 5); }
  ell(x, W / 2, H * .3, W * .12, W * .12); sh(x, GOLD, 5);
});
export const bush = seed => cut(.07, .04, (x, W, H) => { for (const [px, py, r] of [[.25, .65, .26], [.5, .5, .32], [.75, .65, .26]]) { blob(x, W * px, H * py, W * r, W * r * .8, .05, seed + px * 10); sh(x, '#6cc070', 8); } x.fillStyle = '#7fd081'; x.fillRect(W * .1, H * .82, W * .8, H * .18); });
export const blanket = () => cut(.13, .03, (x, W, H) => {
  x.beginPath(); x.moveTo(W * .1, 0); x.lineTo(W * .9, 0); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); sh(x, '#fff', 8);
  x.save(); x.clip(); x.fillStyle = '#e8574a'; for (let i = 0; i < 14; i += 2) x.fillRect(i * W / 14, 0, W / 14, H); x.globalAlpha = .5; for (let j = 0; j < 4; j += 2) x.fillRect(0, j * H / 4, W, H / 4); x.restore();
  x.beginPath(); x.moveTo(W * .1, 0); x.lineTo(W * .9, 0); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); sh(x, null, 8);
});
export const hamper = () => cut(.05, .045, (x, W, H) => {
  x.beginPath(); x.arc(W / 2, H * .45, W * .3, Math.PI, 0); x.lineWidth = 22; x.strokeStyle = INK; x.stroke(); x.lineWidth = 12; x.strokeStyle = '#c98f4a'; x.stroke();
  rr(x, 0, H * .42, W, H * .58, 14); sh(x, '#d49a52', 9);
  for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(W * (.18 + i * .07), H * .42); x.lineTo(W * (.12 + i * .09), H * .1); x.lineWidth = 18; x.strokeStyle = INK; x.stroke(); x.lineWidth = 10; x.strokeStyle = '#f08a3a'; x.stroke(); ell(x, W * (.12 + i * .09), H * .07, 14, 22, .3); sh(x, LEAF, 5); }
});
export const cake = () => cut(.035, .025, (x, W, H) => cakeAt(x, W / 2, H * .58, W * .44));
export const cloud = grey => cut(.11, .06, (x, W, H) => {
  for (const [px, py, r] of [[.25, .62, .22], [.48, .42, .3], [.72, .58, .24], [.5, .7, .25]]) { blob(x, W * px, H * py, W * r, W * r * .85, .04, px * 20); sh(x, grey ? '#9aa6b8' : '#fff', 8); }
  if (grey) { for (const s of [-1, 1]) { x.beginPath(); x.arc(W * .48 + s * 40, H * .55, 14, Math.PI * 1.1, Math.PI * 1.9); x.lineWidth = 9; x.strokeStyle = INK; x.stroke(); } x.beginPath(); x.moveTo(W * .44, H * .7); x.quadraticCurveTo(W * .48, H * .64, W * .52, H * .7); x.stroke(); }
}, { ay: .5 });
export const sun = () => cut(.07, .07, (x, W, H) => {
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; x.beginPath(); x.moveTo(W / 2 + Math.cos(a) * W * .3, H / 2 + Math.sin(a) * W * .3); x.lineTo(W / 2 + Math.cos(a + .13) * W * .48, H / 2 + Math.sin(a + .13) * W * .48); x.lineTo(W / 2 + Math.cos(a - .13) * W * .48, H / 2 + Math.sin(a - .13) * W * .48); x.closePath(); sh(x, '#f8a72c', 7); }
  x.beginPath(); x.arc(W / 2, H / 2, W * .3, 0, TAU); sh(x, '#ffd447', 9);
  eyes(x, W / 2, H * .47, 34, 14, { eyes: 'happy' }); mouth(x, W / 2, H * .58, 30, 'smile');
}, { ay: .5 });
export const rainbow = () => cut(.32, .17, (x, W, H) => {
  const cols = ['#e8574a', '#f8a72c', '#ffd447', '#5fb563', '#43a8f2', '#9c84d4'], R0 = W * .48, band = W * .045;
  cols.forEach((c, i) => { x.beginPath(); x.arc(W / 2, H, R0 - i * band, Math.PI, 0); x.arc(W / 2, H, R0 - (i + 1) * band, 0, Math.PI, true); x.closePath(); sh(x, c, 7); });
  for (const s of [-1, 1]) for (const [dx, r] of [[0, .07], [.06, .055], [-.06, .055]]) { blob(x, W / 2 + s * (R0 - 3 * band) + W * dx, H - W * .03, W * r, W * r * .8, .05, s * 3 + dx); sh(x, '#fff', 7); }
});
export const bigLeaf = () => cut(.15, .07, (x, W, H) => {
  x.beginPath(); x.moveTo(W * .02, H * .62); x.bezierCurveTo(W * .2, -H * .1, W * .8, -H * .1, W * .98, H * .62); x.bezierCurveTo(W * .7, H * .5, W * .3, H * .5, W * .02, H * .62); x.closePath(); sh(x, '#56b05c', 9);
  x.beginPath(); x.moveTo(W * .05, H * .6); x.quadraticCurveTo(W * .5, H * .1, W * .95, H * .6); x.lineWidth = 7; x.strokeStyle = '#2f7a3a'; x.stroke();
  for (let i = 1; i < 6; i++) { const px = W * (.12 + i * .13); x.beginPath(); x.moveTo(px, H * .25 + Math.abs(px - W / 2) / W * H * .5); x.lineTo(px + (px < W / 2 ? -30 : 30), H * .5); x.lineWidth = 5; x.stroke(); }
  x.beginPath(); x.moveTo(W * .5, H * .3); x.lineTo(W * .5, H); x.lineWidth = 16; x.strokeStyle = INK; x.stroke(); x.lineWidth = 9; x.strokeStyle = '#3f8f45'; x.stroke();
}, { ay: .02 });
export const fence = () => cut(.2, .05, (x, W, H) => {
  rr(x, 0, H * .3, W, H * .16, 8); sh(x, '#e8c27a', 7); rr(x, 0, H * .62, W, H * .16, 8); sh(x, '#e8c27a', 7);
  for (let i = 0; i < 6; i++) { const px = W * (.04 + i * .184); x.beginPath(); x.moveTo(px, H); x.lineTo(px, H * .12); x.lineTo(px + 26, 0); x.lineTo(px + 52, H * .12); x.lineTo(px + 52, H); x.closePath(); sh(x, '#f3d595', 7); }
});
export const sign = (a, b) => cut(.2, .075, (x, W, H) => {
  rr(x, 0, 0, W, H, 26); sh(x, CREAM, 10); rr(x, 18, 18, W - 36, H - 36, 16); x.lineWidth = 5; x.strokeStyle = GOLD; x.stroke();
  txt(x, a, W / 2, H * .42, 150, '#3f78b8'); txt(x, b, W / 2, H * .78, 64, '#c95a3c', { f: 'Fredoka', w: 600 });
});

// ---------- the pages ----------
const PX = 2048, PY = Math.round(2048 * BD / BW);
function page(fn) { const c = cv(PX, PY), x = c.getContext('2d'); fn(x); x.save(); x.globalAlpha = .7; x.fillStyle = x.createPattern(GRAIN, 'repeat'); x.fillRect(0, 0, PX, PY); x.restore(); return c; }
const hills = (x, cols, seed) => { const R = mulberry(seed); cols.forEach((c, i) => { x.beginPath(); x.moveTo(0, PY); for (let k = 0; k <= 8; k++) x.lineTo(k / 8 * PX, PY * (.56 + i * .12) - Math.sin(k * 1.3 + R() * 2 + i) * 60); x.lineTo(PX, PY); x.closePath(); x.fillStyle = c; x.fill(); x.lineWidth = 6; x.strokeStyle = 'rgba(58,42,36,.35)'; x.stroke(); }); };
const skyPage = (top, bot, hc, seed, extra) => page(x => { paperFill(x, PX, PY, top, seed); const g = x.createLinearGradient(0, 0, 0, PY); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, PX, PY); if (extra) extra(x); hills(x, hc, seed); });
const grass = (col, dots, seed, path) => page(x => { paperFill(x, PX, PY, col, seed); const R = mulberry(seed); for (let i = 0; i < 160; i++) { x.save(); x.translate(R() * PX, R() * PY); x.rotate(R() * 6); x.fillStyle = dots[(R() * dots.length) | 0]; x.globalAlpha = .55; x.beginPath(); x.ellipse(0, 0, 14, 8, 0, 0, TAU); x.fill(); x.restore(); }
  if (path) { x.globalAlpha = 1; x.strokeStyle = 'rgba(255,240,205,.85)'; x.lineWidth = 120; x.lineCap = 'round'; x.beginPath(); x.moveTo(-50, PY * .8); x.bezierCurveTo(PX * .3, PY * .5, PX * .7, PY * .95, PX + 50, PY * .62); x.stroke(); } });
const rainLines = x => { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 6; const R = mulberry(4); for (let i = 0; i < 120; i++) { const px = R() * PX, py = R() * PY * .6; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 14, py + 46); x.stroke(); } };
export const PAGES = {
  meadow: { sky: skyPage('#9fd6f5', 'rgba(255,248,220,.7)', ['#9bd47e', '#7cc46a'], 3), ground: grass('#86c76f', ['#fff', GOLD, '#f5a9c0'], 4, true) },
  grey: { sky: skyPage('#8fa3bd', 'rgba(200,210,225,.6)', ['#7fae74', '#6a9c62'], 5, rainLines), ground: grass('#6fae66', ['#d8e6f0', '#9fc4e0'], 6, true) },
  leaf: { sky: skyPage('#a99bd0', 'rgba(220,210,240,.6)', ['#86b88a', '#73a878'], 7, rainLines), ground: grass('#79b56f', ['#d8e6f0', '#c4b6ea'], 8) },
  sunny: { sky: skyPage('#ffe2a8', 'rgba(255,255,255,.6)', ['#a8dc84', '#8ccf72'], 9), ground: grass('#93d073', ['#fff', GOLD, RED, '#43a8f2'], 10, true) },
  orchard: { sky: skyPage('#bfe6c4', 'rgba(255,250,225,.7)', ['#9cd68a', '#84c878'], 11), ground: grass('#8fcb73', ['#fff', RED, GOLD], 12, true) },
  basket: { sky: page(x => { paperFill(x, PX, PY, '#fff1c9', 13); x.fillStyle = 'rgba(245,182,44,.18)'; for (let j = 0; j < 7; j++) for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(i * 135 + (j % 2) * 67 + 30, j * 160 + 60, 20, 0, TAU); x.fill(); } hills(x, ['#b5df92'], 13); }), ground: grass('#a3d47e', ['#fff', RED], 14) },
  birds: { sky: skyPage('#ffd2dc', 'rgba(255,250,240,.7)', ['#a9dc8f', '#92cf7a'], 15), ground: grass('#94cf74', ['#fff', '#f5a9c0', GOLD], 16, true) },
  party: { sky: page(x => { paperFill(x, PX, PY, '#c8ecff', 17); x.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 24; i += 2) { x.beginPath(); x.moveTo(PX / 2, PY); x.arc(PX / 2, PY, 2200, Math.PI + i / 24 * Math.PI, Math.PI + (i + 1) / 24 * Math.PI); x.fill(); } hills(x, ['#a6dc88', '#8bcf70'], 17); }), ground: grass('#8fcf70', ['#fff', RED, GOLD, '#43a8f2'], 18) },
};

// ---------- the cover ----------
export function cover(title, sub, cloth, foil = '#f0bd4c') {
  const w = 2048, h = Math.round(2048 * BD / BW), c = cv(w, h), x = c.getContext('2d'), m = cv(w, h), y = m.getContext('2d'), R = mulberry(3);
  x.fillStyle = cloth; x.fillRect(0, 0, w, h);
  for (let i = 0; i < h; i += 3) { x.fillStyle = `rgba(0,0,0,${.05 + R() * .08})`; x.fillRect(0, i, w, 1.2); } for (let i = 0; i < w; i += 3) { x.fillStyle = `rgba(255,255,255,${.02 + R() * .05})`; x.fillRect(i, 0, 1.2, h); }
  y.fillStyle = 'rgb(0,235,0)'; y.fillRect(0, 0, w, h);
  const both = f => { f(x, foil); f(y, 'rgb(0,110,200)'); };
  const words = title.split(' '), half = Math.ceil(words.length / 2), l1 = words.slice(0, half).join(' '), l2 = words.slice(half).join(' ');
  both((k, col) => { k.strokeStyle = k.fillStyle = col; k.lineWidth = 12; rr(k, 84, 84, w - 168, h - 168, 40); k.stroke(); k.lineWidth = 4; rr(k, 114, 114, w - 228, h - 228, 26); k.stroke();
    k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '230px "Lilita One"'; k.fillText(l1, w * .66, h * .36, 1120); k.fillText(l2, w * .66, h * .58, 1120); k.font = '74px "Fredoka"'; k.fillText(sub, w * .66, h * .78, 1080); });
  const cx = w * .25, cy = h * .5, r = 360;
  both((k, col) => { k.beginPath(); k.arc(cx, cy, r + 24, 0, TAU); k.lineWidth = 14; k.strokeStyle = col; k.stroke(); });
  x.save(); x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.clip(); x.fillStyle = '#9fd6f5'; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); x.fillStyle = '#86c76f'; x.fillRect(cx - r, cy + r * .45, 2 * r, r);
  const b = cv(BUN.W, BUN.H); bunny(b.getContext('2d'), { eyes: 'happy', mouth: 'open', aR: 2.2 }); x.drawImage(b, cx - 330, cy - 300, 330, 330 * BUN.H / BUN.W);
  const p = cv(POPO.W, POPO.H); popo(p.getContext('2d'), { eyes: 'happy', wL: 2.2, beak: 'open' }); x.drawImage(p, cx - 40, cy - 60, 360, 360 * POPO.H / POPO.W); x.restore();
  y.beginPath(); y.arc(cx, cy, r, 0, TAU); y.fillStyle = 'rgb(0,200,0)'; y.fill();
  return { c, m };
}
