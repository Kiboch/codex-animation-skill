// Stickman: notebook paper, marker lines that "boil" like hand-drawn frames, a rigged stick figure.
import { HAND, hash, clamp, easeOut, pose2d, limb, actionAt, walkIn, lerp, title, list, line } from '../core.js';

const INK = '#232838', RED = '#e5533d', BLUE = '#2f6bff', PAPER = '#fbfaf3';
const CONFETTI = [RED, BLUE, '#f5b700', '#2bb673'];

function partial(c, pts, g) { // draws the first fraction g of a polyline
  const total = pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  let left = total * clamp(g);
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length && left > 0; i++) {
    const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const f = Math.min(1, left / len);
    c.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f));
    left -= len;
  }
  c.stroke();
}

export function draw(env) {
  const { ctx, W, H, u, t, L, scene, seed } = env;
  const boil = Math.floor(t * 8); // the wobble is redrawn 8 times a second
  const wob = (i, amp = 3) => (hash(seed, boil, i) - 0.5) * amp * u;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  // ruled lines are whole-pixel rectangles: thin anti-aliased strokes did not render identically every time
  const rule = Math.max(1, Math.round(2 * u));
  ctx.fillStyle = 'rgba(60,110,210,0.11)';
  for (let y = 90 * u; y < H; y += 90 * u) ctx.fillRect(0, Math.round(y), W, rule);
  ctx.fillStyle = 'rgba(229,83,61,0.17)';
  ctx.fillRect(Math.round(W * 0.035), 0, rule, H);

  // heading with a marker underline that draws itself
  const bottom = title(env, { color: INK, family: HAND, weight: 700, size: 78 });
  const uk = easeOut((t - 0.25) / 0.6);
  if (scene.heading && uk > 0) {
    const x0 = L.title.align === 'center' ? W / 2 - 260 * u : L.title.x;
    const pts = [];
    for (let i = 0; i <= 30; i++) { const f = i / 30; pts.push([x0 + f * 520 * u, bottom + 8 * u + Math.sin(f * 11) * 4 * u]); }
    ctx.strokeStyle = RED; ctx.lineWidth = 8 * u; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    partial(ctx, pts, uk);
  }

  // points as a hand-ticked checklist
  list(env, {
    family: HAND, color: INK, size: 44, weight: 700, pad: 92 * u,
    row: (c, x, y, w, h, i, k) => {
      const s = 50 * u, bx = x + 12 * u, by = y + h / 2 - s / 2, n = i * 9;
      c.strokeStyle = INK; c.lineWidth = 5 * u; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(bx + wob(n + 1), by + wob(n + 2));
      c.lineTo(bx + s + wob(n + 3), by + wob(n + 4));
      c.lineTo(bx + s + wob(n + 5), by + s + wob(n + 6));
      c.lineTo(bx + wob(n + 7), by + s + wob(n + 8));
      c.closePath(); c.stroke();
      c.strokeStyle = RED; c.lineWidth = 8 * u;
      partial(c, [[bx + 7 * u, by + s * 0.55], [bx + s * 0.4, by + s * 0.86], [bx + s * 1.12, by - s * 0.22]], (k - 0.4) / 0.6);
    },
  });

  // ground
  const gx0 = L.portrait ? W * 0.1 : W * 0.06, gx1 = L.portrait ? W * 0.9 : W * 0.43;
  ctx.strokeStyle = INK; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) { const x = lerp(gx0, gx1, i / 24), y = L.char.floor + 6 * u + wob(200 + i, 2.4); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();

  // the figure
  const hgt = L.char.height, action = actionAt(scene, t), P = pose2d(action, t, L.portrait);
  const cx = lerp(L.char.x, -W * 0.12, walkIn(scene, t));
  const legLen = 0.19 * hgt, armLen = 0.16 * hgt, torso = 0.3 * hgt, headR = 0.115 * hgt;
  const legs = [-1, 1].map((side) => limb(0, 0, side, side < 0 ? P.hipL : P.hipR, side < 0 ? P.kneeL : P.kneeR, legLen, legLen));
  const hipY = L.char.floor - P.lift * 0.15 * hgt - Math.max(legs[0][2][1], legs[1][2][1]) - P.bob * 0.4;
  const neckX = cx + P.tilt * 0.01 * hgt, neckY = hipY - torso;
  const shY = neckY + 0.03 * hgt;

  const J = (x, y, i) => [x + wob(i), y + wob(i + 60)];
  const stroke = (pts, base) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => { const [jx, jy] = J(x, y, base + i); if (i) ctx.lineTo(jx, jy); else ctx.moveTo(jx, jy); });
    ctx.stroke();
  };
  ctx.strokeStyle = INK; ctx.lineWidth = 11 * u; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  legs.forEach((l, i) => stroke(l.map(([x, y]) => [cx + x, hipY + y]), 10 + i * 4));
  stroke([[cx, hipY], [neckX, neckY]], 20);
  [-1, 1].forEach((side, i) => {
    const a = limb(neckX, shY, side, side < 0 ? P.aL : P.aR, side < 0 ? P.bL : P.bR, armLen, armLen);
    stroke(a, 30 + i * 4);
  });

  // head and face
  const hx = neckX + P.tilt * 0.015 * hgt, hy = neckY - headR - 0.02 * hgt;
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI * 2, r = headR + wob(70 + i, 2.2);
    const x = hx + Math.cos(a) * r, y = hy + Math.sin(a) * r;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.lineWidth = 6 * u;
  for (const s of [-1, 1]) {
    const ex = hx + s * headR * 0.38, ey = hy - headR * 0.1;
    if (env.blink < 0.5) line(ctx, ex - headR * 0.14, ey, ex + headR * 0.14, ey);
    else { ctx.beginPath(); ctx.arc(ex, ey, headR * 0.1, 0, 7); ctx.fill(); }
  }
  if (action === 'think') line(ctx, hx + headR * 0.15, hy - headR * 0.42, hx + headR * 0.6, hy - headR * 0.52);
  const my = hy + headR * 0.42;
  if (env.mouth > 0.05) {
    ctx.beginPath(); ctx.ellipse(hx, my, headR * 0.2, headR * (0.05 + 0.2 * env.mouth), 0, 0, 7); ctx.fill();
  } else if (action === 'think') {
    line(ctx, hx - headR * 0.2, my, hx + headR * 0.2, my);
  } else {
    ctx.beginPath(); ctx.arc(hx, my - headR * 0.12, headR * 0.28, 0.2, Math.PI - 0.2); ctx.stroke();
  }

  if (action === 'think') { // thought bubble with a question mark
    ctx.lineWidth = 5 * u; ctx.strokeStyle = INK;
    const bx = hx + headR * 1.9, by = hy - headR * 1.7;
    for (const [dx, dy, r] of [[-1.15, 0.95, 0.12], [-0.8, 0.55, 0.19]]) { ctx.beginPath(); ctx.arc(bx + dx * headR, by + dy * headR, r * headR, 0, 7); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(bx, by, headR * 0.85, headR * 0.65, 0, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke();
    ctx.fillStyle = RED; ctx.font = `700 ${Math.round(headR * 1.0)}px ${HAND}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', bx, by + headR * 0.04);
  }
  if (action === 'cheer') { // confetti
    for (let i = 0; i < 34; i++) {
      const x = hash(seed, i, 1) * W, speed = (240 + hash(seed, i, 3) * 260) * u;
      const y = (hash(seed, i, 2) * H + t * speed) % H;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * (2 + hash(seed, i, 4) * 4));
      ctx.fillStyle = CONFETTI[i % 4]; ctx.fillRect(-7 * u, -3 * u, 14 * u, 6 * u); ctx.restore();
    }
  }
}
