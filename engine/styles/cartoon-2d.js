// Cartoon 2D: flat vector shapes, bouncy cards, a flat presenter character.
import { SANS, hash, lerp, pose2d, limb, actionAt, walkIn, title, list, rr } from '../core.js';

const BG = '#2a9d8f', FLOOR = '#1f7a70', INK = '#1d3540', SKIN = '#f2c29b', HAIR = '#3b2a4a';
const SHIRT = '#f4a261', SLEEVE = '#e08a45', PANTS = '#264653', SHOE = '#e76f51';
const MARK = ['#e76f51', '#e9c46a', '#f4a261', '#8ecae6'];

export function draw(env) {
  const { ctx, W, H, u, t, L, scene, seed } = env;
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 6; i++) { // slow drifting circles
    const r = (0.07 + hash(seed, i, 1) * 0.12) * Math.min(W, H) * 1.4;
    const x = ((hash(seed, i, 2) * W + t * (10 + i * 4) * u) % (W + 2 * r)) - r;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.arc(x, hash(seed, i, 3) * H * 0.8, r, 0, 7); ctx.fill();
  }
  ctx.fillStyle = FLOOR; ctx.fillRect(0, L.char.floor + 8 * u, W, H);

  title(env, { color: '#fff', size: 80, weight: 800, shadow: { color: 'rgba(0,0,0,0.22)', x: 4 * u, y: 6 * u } });

  list(env, {
    family: SANS, color: INK, size: 40, weight: 700,
    row: (c, x, y, w, h, i) => {
      c.fillStyle = 'rgba(0,0,0,0.2)'; rr(c, x + 6 * u, y + 8 * u, w, h, 26 * u); c.fill();
      c.fillStyle = '#fff'; rr(c, x, y, w, h, 26 * u); c.fill();
      const m = h * 0.26, mx = x + h * 0.5, my = y + h / 2;
      c.fillStyle = MARK[i % 4]; c.beginPath();
      if (i % 3 === 0) c.arc(mx, my, m, 0, 7);
      else if (i % 3 === 1) c.rect(mx - m, my - m, m * 2, m * 2);
      else { c.moveTo(mx, my - m * 1.1); c.lineTo(mx + m * 1.1, my + m * 0.9); c.lineTo(mx - m * 1.1, my + m * 0.9); c.closePath(); }
      c.fill();
    },
  });
  // presenter
  const hgt = L.char.height, action = actionAt(scene, t), P = pose2d(action, t, L.portrait);
  const cx = lerp(L.char.x, -W * 0.12, walkIn(scene, t));
  const leg = 0.19 * hgt, arm = 0.15 * hgt, headR = 0.125 * hgt, bodyW = 0.27 * hgt, torsoH = 0.3 * hgt;
  const legs = [-1, 1].map((s) => limb(0, 0, s, s < 0 ? P.hipL : P.hipR, s < 0 ? P.kneeL : P.kneeR, leg, leg));
  const hipY = L.char.floor - P.lift * 0.15 * hgt - Math.max(legs[0][2][1], legs[1][2][1]) - P.bob * 0.4;
  const neckY = hipY - torsoH;

  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(cx, L.char.floor + 10 * u, hgt * 0.22 * (1 - P.lift * 0.35), hgt * 0.035, 0, 0, 7); ctx.fill();

  ctx.save();
  ctx.translate(cx, L.char.floor); ctx.scale(1 + (1 - P.squash) * 0.9, P.squash); ctx.translate(-cx, -L.char.floor);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  ctx.strokeStyle = PANTS; ctx.lineWidth = 0.075 * hgt;
  legs.forEach((l) => {
    ctx.beginPath(); l.forEach(([x, y], i) => (i ? ctx.lineTo(cx + x, hipY + y) : ctx.moveTo(cx + x, hipY + y))); ctx.stroke();
    const [fx, fy] = l[2];
    ctx.fillStyle = SHOE; ctx.beginPath(); ctx.ellipse(cx + fx, hipY + fy + 0.012 * hgt, 0.065 * hgt, 0.036 * hgt, 0, 0, 7); ctx.fill();
  });

  ctx.fillStyle = SHIRT; rr(ctx, cx - bodyW / 2, neckY, bodyW, torsoH + 0.03 * hgt, 0.1 * hgt); ctx.fill();
  ctx.fillStyle = PANTS; ctx.fillRect(cx - bodyW / 2 + 0.01 * hgt, hipY - 0.01 * hgt, bodyW - 0.02 * hgt, 0.04 * hgt);

  [-1, 1].forEach((s) => {
    const a = limb(cx + s * (bodyW / 2 - 0.02 * hgt), neckY + 0.06 * hgt, s, s < 0 ? P.aL : P.aR, s < 0 ? P.bL : P.bR, arm, arm);
    ctx.strokeStyle = SLEEVE; ctx.lineWidth = 0.065 * hgt;
    ctx.beginPath(); a.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(a[2][0], a[2][1], 0.05 * hgt, 0, 7); ctx.fill();
  });

  const hy = neckY - headR * 0.85;
  ctx.fillStyle = SKIN; ctx.fillRect(cx - 0.035 * hgt, neckY - 0.04 * hgt, 0.07 * hgt, 0.06 * hgt);
  ctx.beginPath(); ctx.arc(cx, hy, headR, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(cx - headR, hy + 0.01 * hgt, headR * 0.17, 0, 7); ctx.arc(cx + headR, hy + 0.01 * hgt, headR * 0.17, 0, 7); ctx.fill();
  ctx.fillStyle = HAIR; // hair cap
  ctx.beginPath(); ctx.arc(cx, hy, headR * 1.05, Math.PI * 1.04, Math.PI * 1.96); ctx.quadraticCurveTo(cx + headR * 0.3, hy - headR * 0.55, cx - headR * 0.9, hy - headR * 0.3); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + headR * 0.25, hy - headR * 1.0, headR * 0.28, 0, 7); ctx.fill();
  for (const s of [-1, 1]) {
    const ex = cx + s * headR * 0.4, ey = hy + headR * 0.08;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, ey, headR * 0.2, headR * 0.25 * env.blink, 0, 0, 7); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(ex + s * headR * 0.03, ey, headR * 0.1, headR * 0.14 * env.blink, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(231,111,81,0.45)'; ctx.beginPath(); ctx.arc(cx + s * headR * 0.62, hy + headR * 0.42, headR * 0.15, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 0.014 * hgt;
  const brow = action === 'think' ? -0.06 : 0;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * headR * 0.22, hy - headR * (0.28 + (s > 0 ? -brow : 0))); ctx.lineTo(cx + s * headR * 0.58, hy - headR * (0.3 + (s > 0 ? -brow : 0))); ctx.stroke(); }
  const my = hy + headR * 0.52;
  if (env.mouth > 0.05) {
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(cx, my, headR * 0.22, headR * (0.05 + 0.22 * env.mouth), 0, 0, 7); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(cx, my - headR * 0.1, headR * 0.25, 0.25, Math.PI - 0.25); ctx.stroke();
  }
  ctx.restore();

  if (action === 'cheer') {
    for (let i = 0; i < 30; i++) {
      const x = hash(seed, i, 1) * W, y = (hash(seed, i, 2) * H + t * (230 + hash(seed, i, 3) * 240) * u) % H;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * (2 + hash(seed, i, 4) * 3)); ctx.fillStyle = MARK[i % 4];
      if (i % 2) ctx.fillRect(-8 * u, -4 * u, 16 * u, 8 * u); else { ctx.beginPath(); ctx.arc(0, 0, 6 * u, 0, 7); ctx.fill(); }
      ctx.restore();
    }
  }
}
