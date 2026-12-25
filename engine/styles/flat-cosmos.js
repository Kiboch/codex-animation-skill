// Flat cosmos: flat-vector space. visual "orbit" (default) draws a sun with orbiting planets,
// visual "prism" splits a white beam into a spectrum. Points appear in the list beside the diagram.
import { SANS, hash, clamp, easeOut, backOut, title, list, rr, rgba } from '../core.js';

const PLANETS = ['#ff7a59', '#ffd166', '#4cc9f0', '#b794f6', '#7ae582', '#f78fb3'];
const SPECTRUM = ['#ff4d4d', '#ff9f43', '#ffe14d', '#4ddf7b', '#4dc3ff', '#8a6bff'];

export function draw(env) {
  const { ctx, W, H, u, t, L, scene, seed } = env;
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0b1033'); bg.addColorStop(1, '#2a1b5e');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 170; i++) { // three star layers drifting at different speeds
    const layer = i % 3, speed = (4 + layer * 6) * u;
    const x = ((hash(seed, i, 1) * W - t * speed) % W + W) % W, y = hash(seed, i, 2) * H;
    const twinkle = 0.55 + 0.45 * Math.sin(t * (1.5 + layer) + hash(seed, i, 3) * 6.28);
    ctx.fillStyle = `rgba(255,255,255,${(0.35 + 0.15 * layer) * twinkle})`;
    ctx.beginPath(); ctx.arc(x, y, (0.7 + layer * 0.55 + hash(seed, i, 4)) * u, 0, 7); ctx.fill();
  }

  title(env, { color: '#fff', size: 80, weight: 800 });
  const n = Math.max(3, (scene.points || []).length);
  const cx = L.portrait ? W * 0.5 : W * 0.25, cy = L.portrait ? H * 0.6 : H * 0.57;

  if (scene.visual === 'prism') prism(env, cx, cy);
  else orbit(env, cx, cy, n);

  list(env, {
    family: SANS, color: '#fff', size: 40, weight: 600,
    row: (c, x, y, w, h, i, k) => {
      c.fillStyle = 'rgba(255,255,255,0.09)'; rr(c, x, y, w, h, 22 * u); c.fill();
      c.strokeStyle = rgba(PLANETS[i % 6], 0.9); c.lineWidth = 3 * u; rr(c, x, y, w, h, 22 * u); c.stroke();
      c.fillStyle = PLANETS[i % 6]; c.beginPath(); c.arc(x + h * 0.5, y + h / 2, h * 0.2, 0, 7); c.fill();
    },
  });
}

function orbit(env, cx, cy, n) {
  const { ctx, W, H, u, t, L, scene, seed } = env;
  const maxRx = L.portrait ? W * 0.44 : W * 0.215;
  const ry = (rx) => rx * (L.portrait ? 0.42 : 0.46);
  const k = easeOut((t + 0.1) / 0.8);
  const bodies = [];
  for (let i = 0; i < n; i++) {
    const rx = (maxRx * (0.34 + (0.66 * (i + 1)) / n)) * k;
    const a = hash(seed, i, 7) * 6.28 + t * (0.9 - i * 0.11) * (i % 2 ? -1 : 1);
    bodies.push({ i, rx, a, x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry(rx), size: (24 + hash(seed, i, 8) * 16) * u });
  }
  ctx.lineWidth = 2 * u;
  bodies.forEach((b) => { ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.beginPath(); ctx.ellipse(cx, cy, b.rx, ry(b.rx), 0, 0, 7); ctx.stroke(); });
  const dot = (b) => {
    const pk = backOut((t - 0.3 - b.i * 0.15) / 0.5);
    if (pk <= 0) return;
    ctx.fillStyle = PLANETS[b.i % 6]; ctx.beginPath(); ctx.arc(b.x, b.y, b.size * pk, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.arc(b.x + b.size * 0.25 * pk, b.y + b.size * 0.25 * pk, b.size * 0.8 * pk, -0.9, 2.2); ctx.fill();
  };
  bodies.filter((b) => Math.sin(b.a) < 0).forEach(dot);
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 130 * u * k);
  glow.addColorStop(0, 'rgba(255,214,102,0.55)'); glow.addColorStop(1, 'rgba(255,214,102,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, 130 * u * k, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(cx, cy, 70 * u * k, 0, 7); ctx.fill();
  bodies.filter((b) => Math.sin(b.a) >= 0).forEach(dot);
}

function prism(env, cx, cy) {
  const { ctx, W, u, t, L } = env;
  const size = (L.portrait ? W * 0.2 : W * 0.085);
  const px = cx - (L.portrait ? W * 0.12 : W * 0.01), left = L.portrait ? W * 0.04 : W * 0.03, right = L.portrait ? W * 0.96 : W * 0.45;
  const grow = clamp((t - 0.2) / 0.9);
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; // incoming beam
  ctx.beginPath(); ctx.moveTo(left, cy + 8 * u); ctx.lineTo(lerpX(left, px - size * 0.4, grow), cy + 4 * u); ctx.lineTo(lerpX(left, px - size * 0.4, grow), cy - 4 * u); ctx.lineTo(left, cy - 8 * u); ctx.closePath(); ctx.fill();
  SPECTRUM.forEach((col, i) => { // fanned rays
    const spread = (i - 2.5) * 0.085, len = (right - px) * easeOut((t - 0.9 - i * 0.07) / 0.7);
    if (len <= 0) return;
    ctx.strokeStyle = col; ctx.lineWidth = 11 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px + size * 0.35, cy + size * 0.1); ctx.lineTo(px + size * 0.35 + Math.cos(spread) * len, cy + size * 0.1 + Math.sin(spread) * len); ctx.stroke();
  });
  ctx.fillStyle = 'rgba(160,210,255,0.35)'; ctx.strokeStyle = 'rgba(220,240,255,0.95)'; ctx.lineWidth = 5 * u; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(px, cy - size * 0.75); ctx.lineTo(px + size * 0.8, cy + size * 0.6); ctx.lineTo(px - size * 0.8, cy + size * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke();
}

const lerpX = (a, b, k) => a + (b - a) * k;
