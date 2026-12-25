// Anime: cel-shaded original host character, sunset skyline, speed lines, sparkles, slanted tags.
// The character is original. Do not ask for existing anime characters.
import { SANS, hash, clamp, lerp, easeOut, pose2d, limb, actionAt, walkIn, title, list } from '../core.js';

const LINE = '#1a1233', SKIN = '#ffe3cf', SKIN_S = '#f4b9a0', HAIR = '#34308a', HAIR_D = '#211d5c', HAIR_H = '#7a72e8';
const JACKET = '#ff5d6c', JACKET_D = '#d63c53', IRIS_T = '#7fe3ff', IRIS_B = '#2a6fe0';

function star(c, x, y, r) { // four-point sparkle
  c.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, rad = i % 2 ? r * 0.28 : r; c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
  c.closePath(); c.fill();
}

export function draw(env) {
  const { ctx, W, H, u, t, dur, L, scene, seed } = env;
  const action = actionAt(scene, t), P = pose2d(action, t, L.portrait);
  const happy = action === 'cheer' || action === 'jump';

  // camera: slow push-in and a short shake at the start of every scene
  const zoom = 1 + 0.045 * clamp(t / Math.max(dur, 0.1));
  const shake = Math.max(0, 1 - t / 0.3) * 7 * u;
  ctx.translate(W / 2 + (hash(seed, Math.floor(t * 30)) - 0.5) * shake, H / 2 + (hash(seed, 9, Math.floor(t * 30)) - 0.5) * shake);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2, -H / 2);

  // sunset sky
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#2b1b5a'); sky.addColorStop(0.5, '#a244a4'); sky.addColorStop(0.85, '#ff8f6b'); sky.addColorStop(1, '#ffc27a');
  ctx.fillStyle = sky; ctx.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);
  const sunX = W * (L.portrait ? 0.72 : 0.7), sunY = H * 0.64, sunR = Math.min(W, H) * 0.17;
  const sun = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
  sun.addColorStop(0, '#fff0b8'); sun.addColorStop(1, '#ff9e7a');
  ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, 7); ctx.fill();

  for (let i = 0; i < 5; i++) { // cel-shaded clouds
    const cw = (0.16 + hash(seed, i, 1) * 0.12) * W, x = ((hash(seed, i, 2) * 1.3 * W + t * (8 + i * 3) * u) % (W * 1.4)) - cw, y = H * (0.2 + hash(seed, i, 3) * 0.38);
    ctx.fillStyle = '#ffd9ea';
    for (const [dx, dy, r] of [[0, 0, 0.18], [0.22, -0.05, 0.22], [0.45, 0.02, 0.17], [0.65, 0.04, 0.12]]) { ctx.beginPath(); ctx.ellipse(x + dx * cw, y + dy * cw * 0.5, r * cw * 0.7, r * cw * 0.5, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(214,120,180,0.5)'; ctx.fillRect(x - cw * 0.1, y + cw * 0.06, cw * 0.95, cw * 0.06);
  }
  const horizon = H * 0.78; // skyline
  ctx.fillStyle = '#241a52';
  for (let x = -20 * u, i = 0; x < W + 40 * u; i++) {
    const bw = (50 + hash(seed, i, 5) * 90) * u, bh = (60 + hash(seed, i, 6) * 190) * u;
    ctx.fillRect(x, horizon - bh, bw, bh + H);
    ctx.fillStyle = 'rgba(255,217,138,0.75)';
    for (let wy = horizon - bh + 14 * u; wy < horizon - 10 * u; wy += 26 * u) for (let wx = x + 10 * u; wx < x + bw - 12 * u; wx += 22 * u) if (hash(seed, i, wx | 0, wy | 0) > 0.72) ctx.fillRect(wx, wy, 8 * u, 11 * u);
    ctx.fillStyle = '#241a52';
    x += bw;
  }

  const cxBase = L.char.x;
  const cx = lerp(cxBase, -W * 0.3, walkIn(scene, t)) + Math.sin(t * 1.6) * 3 * u;
  const R = L.portrait ? W * 0.165 : H * 0.115;
  const cy = (L.portrait ? H * 0.6 : H * 0.47) - Math.max(0, P.lift) * R * 0.5 + P.bob * 0.4 * u;
  const sway = Math.sin(t * 2.2) * 0.05 * R;

  // speed lines on impact (scene start, cheer, jump)
  const burst = clamp(1 - t / 0.7) + (happy ? 0.35 : 0);
  if (burst > 0) {
    ctx.fillStyle = `rgba(255,255,255,${0.32 * clamp(burst)})`;
    for (let i = 0; i < 64; i++) {
      const a = hash(seed, i, 11) * Math.PI * 2 + Math.floor(t * 12) * 0.01, w = 0.012 + hash(seed, i, 12) * 0.02;
      const r0 = Math.min(W, H) * (0.42 + hash(seed, i, 13) * 0.18), r1 = Math.hypot(W, H);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1);
      ctx.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1);
      ctx.lineTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.closePath(); ctx.fill();
    }
  }

  // ---- character: back hair, neck, jacket, arms, face, front hair ----
  const faceShape = () => {
    ctx.beginPath();
    ctx.moveTo(cx - R, cy - 0.15 * R);
    ctx.bezierCurveTo(cx - R, cy + 0.55 * R, cx - 0.45 * R, cy + 0.95 * R, cx, cy + 1.12 * R);
    ctx.bezierCurveTo(cx + 0.45 * R, cy + 0.95 * R, cx + R, cy + 0.55 * R, cx + R, cy - 0.15 * R);
    ctx.bezierCurveTo(cx + R, cy - 1.2 * R, cx - R, cy - 1.2 * R, cx - R, cy - 0.15 * R);
    ctx.closePath();
  };
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  ctx.fillStyle = HAIR_D; ctx.strokeStyle = LINE; ctx.lineWidth = 0.035 * R;
  ctx.beginPath();
  ctx.moveTo(cx - 1.2 * R, cy - 0.1 * R);
  ctx.bezierCurveTo(cx - 1.5 * R, cy - 1.7 * R, cx + 1.5 * R, cy - 1.7 * R, cx + 1.2 * R, cy - 0.1 * R);
  ctx.bezierCurveTo(cx + 1.35 * R, cy + 0.9 * R, cx + 1.2 * R + sway, cy + 1.6 * R, cx + 0.9 * R + sway, cy + 1.95 * R);
  ctx.lineTo(cx - 0.9 * R - sway, cy + 1.95 * R);
  ctx.bezierCurveTo(cx - 1.2 * R - sway, cy + 1.6 * R, cx - 1.35 * R, cy + 0.9 * R, cx - 1.2 * R, cy - 0.1 * R);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  ctx.fillStyle = SKIN_S; ctx.fillRect(cx - 0.23 * R, cy + 0.8 * R, 0.46 * R, 1.0 * R);

  ctx.fillStyle = JACKET; ctx.strokeStyle = LINE;
  ctx.beginPath();
  ctx.moveTo(cx - 0.5 * R, cy + 1.35 * R);
  ctx.bezierCurveTo(cx - 0.9 * R, cy + 1.45 * R, cx - 1.7 * R, cy + 1.55 * R, cx - 1.95 * R, cy + 2.4 * R);
  ctx.lineTo(cx - 2.1 * R, H + 60 * u); ctx.lineTo(cx + 2.1 * R, H + 60 * u); ctx.lineTo(cx + 1.95 * R, cy + 2.4 * R);
  ctx.bezierCurveTo(cx + 1.7 * R, cy + 1.55 * R, cx + 0.9 * R, cy + 1.45 * R, cx + 0.5 * R, cy + 1.35 * R);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = JACKET_D; // cel shade on the right side
  ctx.beginPath(); ctx.moveTo(cx + 1.0 * R, cy + 1.5 * R); ctx.bezierCurveTo(cx + 1.6 * R, cy + 1.6 * R, cx + 1.85 * R, cy + 2.1 * R, cx + 1.95 * R, cy + 2.4 * R);
  ctx.lineTo(cx + 2.1 * R, H + 60 * u); ctx.lineTo(cx + 1.2 * R, H + 60 * u); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(cx - 0.5 * R, cy + 1.35 * R); ctx.lineTo(cx, cy + 2.4 * R); ctx.lineTo(cx + 0.5 * R, cy + 1.35 * R); ctx.closePath(); ctx.fill(); ctx.stroke();

  ctx.fillStyle = JACKET_D; // lapels
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * 0.5 * R, cy + 1.35 * R); ctx.lineTo(cx + s * 0.85 * R, cy + 1.9 * R); ctx.lineTo(cx, cy + 2.4 * R); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  [-1, 1].forEach((s) => { // arms in front of the jacket; a resting arm stays part of the jacket shape
    const angle = s < 0 ? P.aL : P.aR, thinking = action === 'think' && s > 0;
    if (angle < 60 && !thinking) return;
    const a = thinking
      ? [[cx + 1.45 * R, cy + 1.95 * R], [cx + 1.6 * R, cy + 2.85 * R], [cx + 0.55 * R, cy + 1.5 * R]]
      : limb(cx + s * 1.45 * R, cy + 1.95 * R, s, angle, s < 0 ? P.bL : P.bR, 1.05 * R, 1.0 * R);
    ctx.strokeStyle = LINE; ctx.lineWidth = 0.62 * R;
    ctx.beginPath(); a.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.strokeStyle = s > 0 ? JACKET_D : JACKET; ctx.lineWidth = 0.54 * R;
    ctx.beginPath(); a.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.fillStyle = SKIN; ctx.strokeStyle = LINE; ctx.lineWidth = 0.035 * R;
    ctx.beginPath(); ctx.arc(a[2][0], a[2][1], 0.27 * R, 0, 7); ctx.fill(); ctx.stroke();
  });

  ctx.fillStyle = SKIN; faceShape(); ctx.fill();
  ctx.save(); faceShape(); ctx.clip();
  ctx.fillStyle = SKIN_S; ctx.beginPath(); ctx.ellipse(cx + 1.12 * R, cy + 0.25 * R, 0.4 * R, 1.35 * R, 0, 0, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = LINE; ctx.lineWidth = 0.035 * R; faceShape(); ctx.stroke();

  for (const s of [-1, 1]) { // eyes: flat heavy upper lid, soft lower edge, large iris
    const ex = cx + s * 0.44 * R, ey = cy + 0.24 * R, ew = 0.3 * R, eh = 0.39 * R * env.blink;
    if (happy || env.blink < 0.5) {
      ctx.strokeStyle = LINE; ctx.lineWidth = 0.085 * R;
      ctx.beginPath(); ctx.arc(ex, ey + 0.1 * R, ew * 0.9, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      continue;
    }
    const lid = () => { ctx.moveTo(ex - ew, ey - eh * 0.5); ctx.quadraticCurveTo(ex, ey - eh * 1.3, ex + ew, ey - eh * 0.55); };
    ctx.save();
    ctx.beginPath(); lid();
    ctx.bezierCurveTo(ex + ew, ey + eh * 0.6, ex + ew * 0.55, ey + eh, ex, ey + eh);
    ctx.bezierCurveTo(ex - ew * 0.55, ey + eh, ex - ew, ey + eh * 0.6, ex - ew, ey - eh * 0.5);
    ctx.clip();
    ctx.fillStyle = '#fff'; ctx.fillRect(ex - ew, ey - eh * 1.3, ew * 2, eh * 2.4);
    const iris = ctx.createLinearGradient(0, ey - eh, 0, ey + eh);
    iris.addColorStop(0, '#1c2f7a'); iris.addColorStop(0.5, IRIS_B); iris.addColorStop(1, IRIS_T);
    ctx.fillStyle = iris; ctx.beginPath(); ctx.ellipse(ex, ey + 0.03 * R, 0.24 * R, 0.4 * R, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#14102b'; ctx.beginPath(); ctx.ellipse(ex, ey, 0.1 * R, 0.18 * R, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ex - 0.09 * R, ey - 0.13 * R, 0.085 * R, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(ex + 0.09 * R, ey + 0.18 * R, 0.042 * R, 0, 7); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = LINE; ctx.lineWidth = 0.1 * R; ctx.beginPath(); lid(); ctx.stroke();
    ctx.lineWidth = 0.055 * R; ctx.beginPath(); ctx.moveTo(ex + s * ew, ey - eh * 0.52); ctx.lineTo(ex + s * (ew + 0.11 * R), ey - eh * 0.78); ctx.stroke();
    ctx.lineWidth = 0.022 * R; ctx.beginPath(); ctx.moveTo(ex - ew * 0.35, ey + eh * 1.03); ctx.lineTo(ex + ew * 0.35, ey + eh * 1.03); ctx.stroke();
  }
  ctx.strokeStyle = '#ff8fa3'; ctx.lineWidth = 0.03 * R; // blush
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const bx = cx + s * (0.6 + i * 0.1) * R - 0.03 * R, by = cy + 0.8 * R; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 0.06 * R, by - 0.1 * R); ctx.stroke(); }
  ctx.strokeStyle = '#d9907a'; ctx.lineWidth = 0.03 * R; ctx.beginPath(); ctx.moveTo(cx + 0.03 * R, cy + 0.52 * R); ctx.lineTo(cx - 0.01 * R, cy + 0.6 * R); ctx.stroke();
  const my = cy + 0.8 * R;
  if (env.mouth > 0.05 || (happy && env.mouth > 0)) {
    const ry = (0.03 + 0.17 * env.mouth) * R;
    ctx.fillStyle = '#7a1f3d'; ctx.beginPath(); ctx.ellipse(cx, my, 0.17 * R, ry, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff8fa3'; ctx.beginPath(); ctx.ellipse(cx, my + ry * 0.45, 0.1 * R, ry * 0.45, 0, 0, 7); ctx.fill();
  } else {
    ctx.strokeStyle = LINE; ctx.lineWidth = 0.035 * R; ctx.beginPath();
    if (happy) { ctx.arc(cx, my - 0.1 * R, 0.2 * R, 0.15, Math.PI - 0.15); } else { ctx.arc(cx, my - 0.06 * R, 0.14 * R, 0.3, Math.PI - 0.3); }
    ctx.stroke();
  }
  ctx.strokeStyle = HAIR_D; ctx.lineWidth = 0.05 * R; // eyebrows sit between the fringe tips and the eyes
  for (const s of [-1, 1]) {
    const bx = cx + s * 0.43 * R, by = cy - 0.34 * R - (action === 'think' && s > 0 ? 0.07 * R : 0);
    ctx.beginPath(); ctx.moveTo(bx - 0.27 * R, by + 0.03 * R); ctx.quadraticCurveTo(bx, by - 0.07 * R, bx + 0.27 * R, by + 0.02 * R); ctx.stroke();
  }

  // front hair (fringe and side locks) with a highlight band
  const bangs = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 1.14 * R, cy + 0.6 * R);
    ctx.bezierCurveTo(cx - 1.5 * R, cy - 1.9 * R, cx + 1.5 * R, cy - 1.9 * R, cx + 1.14 * R, cy + 0.6 * R);
    [[0.85, 0.2], [0.66, -0.78], [0.46, -0.45], [0.22, -0.8], [0, -0.4], [-0.22, -0.8], [-0.46, -0.45], [-0.66, -0.78], [-0.85, 0.2]]
      .forEach(([x, y]) => ctx.lineTo(cx + x * R + (y > 0 ? sway : 0), cy + y * R));
    ctx.closePath();
  };
  ctx.fillStyle = HAIR; bangs(); ctx.fill();
  ctx.save(); bangs(); ctx.clip();
  ctx.strokeStyle = HAIR_H; ctx.lineWidth = 0.13 * R; ctx.globalAlpha = 0.85;
  ctx.beginPath(); ctx.ellipse(cx - 0.1 * R, cy - 0.7 * R, 0.95 * R, 0.5 * R, -0.12, Math.PI * 1.08, Math.PI * 1.75); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = LINE; ctx.lineWidth = 0.035 * R; bangs(); ctx.stroke();
  ctx.fillStyle = HAIR; // ahoge
  ctx.beginPath();
  ctx.moveTo(cx - 0.05 * R, cy - 1.22 * R);
  ctx.quadraticCurveTo(cx + 0.1 * R, cy - 1.85 * R, cx + 0.6 * R + sway * 4, cy - 2.05 * R);
  ctx.quadraticCurveTo(cx + 0.3 * R + sway * 2, cy - 1.6 * R, cx + 0.2 * R, cy - 1.2 * R);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  // sparkles
  ctx.fillStyle = '#fff6c9';
  for (let i = 0; i < (happy ? 16 : 8); i++) {
    const k = (Math.sin(t * 3 + hash(seed, i, 21) * 6.28) + 1) / 2;
    const sx = cx + (hash(seed, i, 22) - 0.5) * R * 6.5, sy = cy + (hash(seed, i, 23) - 0.55) * R * 4.4;
    if (k > 0.15) star(ctx, sx, sy, (8 + hash(seed, i, 24) * 14) * u * k);
  }

  // heading and points
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H / 2);
  title(env, { color: '#fff', size: 84, weight: 900, style: 'italic', family: SANS, stroke: { width: 11 * u, color: LINE }, shadow: { color: '#ff5d6c', x: 7 * u, y: 7 * u } });
  list(env, {
    family: SANS, color: LINE, size: 40, weight: 800, style: 'italic',
    row: (c, x, y, w, h, i, k) => {
      const sk = 0.22 * h;
      const tag = (x0, w0, fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(x0 + sk, y); c.lineTo(x0 + w0, y); c.lineTo(x0 + w0 - sk, y + h); c.lineTo(x0, y + h); c.closePath(); c.fill(); c.stroke(); };
      c.strokeStyle = LINE; c.lineWidth = 5 * u;
      tag(x, w, '#fff');
      tag(x, h * 0.9, i % 2 ? '#ffd54a' : '#ff5d6c');
      c.fillStyle = '#fff'; star(c, x + h * 0.48, y + h / 2, h * 0.26);
    },
  });
}
