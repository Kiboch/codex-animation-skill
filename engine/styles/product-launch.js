// Product launch: gradient stage, orbiting dust, glass hero card, staggered feature chips and a call to action.
import { SANS, hash, clamp, easeOut, backOut, title, list, rr, text, rgba } from '../core.js';

export function draw(env) {
  const { ctx, W, H, u, t, L, scene, seed } = env;
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#160f30'); bg.addColorStop(0.55, '#4b1d6b'); bg.addColorStop(1, '#c2566b');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  const hasCta = !!scene.cta;
  const card = L.portrait
    ? { x: W * 0.2, y: H * 0.455, w: W * 0.6, h: H * 0.23 }
    : { x: W * 0.07, y: H * 0.29, w: W * 0.34, h: H * 0.54 };
  const ox = card.x + card.w / 2, oy = card.y + card.h / 2;

  for (let i = 0; i < 90; i++) { // dust orbiting the hero card
    const ring = 0.6 + hash(seed, i, 1) * 1.1, a = hash(seed, i, 2) * 6.28 + t * (0.12 + hash(seed, i, 3) * 0.2) * (i % 2 ? 1 : -1);
    const rx = Math.min(W, H) * (L.portrait ? 0.55 : 0.5) * ring, ry = rx * 0.45;
    ctx.fillStyle = `rgba(255,255,255,${0.12 + 0.35 * hash(seed, i, 4)})`;
    ctx.beginPath(); ctx.arc(ox + Math.cos(a) * rx, oy + Math.sin(a) * ry, (1 + hash(seed, i, 5) * 2.4) * u, 0, 7); ctx.fill();
  }

  title(env, { color: '#fff', size: 82, weight: 800 });

  // glass hero card with an abstract product orb
  const ck = backOut((t - 0.1) / 0.7);
  ctx.save();
  ctx.translate(ox, oy); ctx.scale(clamp(ck, 0, 1.06), clamp(ck, 0, 1.06)); ctx.translate(-ox, -oy);
  ctx.globalAlpha = clamp(ck * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.1)'; rr(ctx, card.x, card.y, card.w, card.h, 36 * u); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2.5 * u; rr(ctx, card.x, card.y, card.w, card.h, 36 * u); ctx.stroke();
  const orbR = Math.min(card.w, card.h) * 0.3, bob = Math.sin(t * 1.8) * 8 * u;
  const orb = ctx.createRadialGradient(ox - orbR * 0.35, oy - orbR * 0.4 + bob, orbR * 0.1, ox, oy + bob, orbR);
  orb.addColorStop(0, '#ffe6f0'); orb.addColorStop(0.45, '#ff7aa8'); orb.addColorStop(1, '#7a2cbf');
  ctx.fillStyle = orb; ctx.beginPath(); ctx.arc(ox, oy + bob, orbR, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3 * u;
  ctx.beginPath(); ctx.ellipse(ox, oy + bob, orbR * 1.5, orbR * 0.42, -0.35 + Math.sin(t * 0.8) * 0.05, 0, 7); ctx.stroke();
  ctx.restore();

  const box = hasCta
    ? (L.portrait ? { ...L.list, h: L.list.h } : { ...L.list, y: H * 0.29, h: H * 0.43 })
    : L.list;
  list(env, {
    box, family: SANS, color: '#fff', size: 38, weight: 600, rowH: 100,
    row: (c, x, y, w, h, i) => {
      c.fillStyle = 'rgba(255,255,255,0.14)'; rr(c, x, y, w, h, h / 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2 * u; rr(c, x, y, w, h, h / 2); c.stroke();
      c.fillStyle = ['#ffd166', '#7ae582', '#4cc9f0', '#f78fb3', '#b794f6', '#ff9f43'][i % 6];
      c.beginPath(); c.arc(x + h / 2, y + h / 2, h * 0.17, 0, 7); c.fill();
    },
  });

  if (hasCta) {
    const k = backOut((t - Math.max(1.2, env.dur * 0.55)) / 0.5);
    if (k > 0) {
      const bw = (L.portrait ? W * 0.62 : W * 0.3), bh = (L.portrait ? H * 0.058 : H * 0.095);
      const bx = L.portrait ? (W - bw) / 2 : L.list.x, by = L.portrait ? H * 0.715 : H * 0.745;
      const pulse = 1 + Math.sin(t * 4) * 0.015;
      ctx.save();
      ctx.translate(bx + bw / 2, by + bh / 2); ctx.scale(k * pulse, k * pulse);
      const g = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0); g.addColorStop(0, '#ffb347'); g.addColorStop(1, '#ff5e7e');
      ctx.fillStyle = g; rr(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2); ctx.fill();
      text(ctx, scene.cta, 0, 0, { maxW: bw * 0.86, maxH: bh * 0.8, size: 40 * u, weight: 800, color: '#2a0d3a', align: 'center', valign: 'middle' });
      ctx.restore();
    }
  }
}
