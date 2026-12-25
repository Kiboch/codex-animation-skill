// Crime dossier: dark evidence board. Each point becomes a pinned photo card; a red thread links them.
import { TYPE, hash, clamp, easeOut, backOut, title, text, rr } from '../core.js';

const CARD = '#efe6d2', INK = '#1b1713', RED = '#d6322e';

export function draw(env) {
  const { ctx, W, H, u, t, L, scene, seed } = env;
  const bg = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.1, W / 2, H / 2, H * 0.95);
  bg.addColorStop(0, '#3a2f27'); bg.addColorStop(1, '#14100d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { // cork grain
    ctx.fillStyle = `rgba(${hash(seed, i, 3) > 0.5 ? '255,220,170' : '0,0,0'},0.05)`;
    ctx.fillRect(hash(seed, i, 1) * W, hash(seed, i, 2) * H, (2 + hash(seed, i, 4) * 4) * u, (2 + hash(seed, i, 5) * 4) * u);
  }

  title(env, { color: '#f4ecdc', family: TYPE, size: 74, weight: 700 });

  const pts = (scene.points && scene.points.length ? scene.points : ['?']).slice(0, 6);
  const n = pts.length;
  const area = L.portrait ? { x: W * 0.07, y: H * 0.225, w: W * 0.86, h: H * 0.55 } : { x: W * 0.07, y: H * 0.29, w: W * 0.86, h: H * 0.54 };
  const cols = L.portrait ? (n <= 1 ? 1 : 2) : n === 4 ? 2 : Math.min(3, n);
  const rows = Math.ceil(n / cols);
  const cw = area.w / cols, ch = area.h / rows;
  const w = Math.min(cw * 0.8, ch * 0.88 * 0.82), h = Math.min(ch * 0.9, w * 1.18);

  const pins = pts.map((p, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const rowN = Math.min(cols, n - row * cols), off = ((cols - rowN) * cw) / 2; // centre a short last row
    return { x: area.x + off + col * cw + cw / 2 + (hash(seed, i, 31) - 0.5) * cw * 0.08, y: area.y + row * ch + ch / 2, rot: (hash(seed, i, 32) - 0.5) * 0.13 };
  });

  // thread first, so the cards sit on top of it
  ctx.strokeStyle = RED; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
  for (let i = 1; i < n; i++) {
    const k = clamp((env.reveal(i, n) - 0.3) / 0.7);
    if (k <= 0) continue;
    const a = { x: pins[i - 1].x, y: pins[i - 1].y - h * 0.46 }, b = { x: pins[i].x, y: pins[i].y - h * 0.46 };
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + 40 * u; // slight sag
    ctx.beginPath(); ctx.moveTo(a.x, a.y);
    for (let s = 1; s <= 24; s++) {
      const f = (s / 24) * k, g = 1 - f;
      ctx.lineTo(g * g * a.x + 2 * g * f * mx + f * f * b.x, g * g * a.y + 2 * g * f * my + f * f * b.y);
    }
    ctx.stroke();
  }

  pts.forEach((p, i) => {
    const k = env.reveal(i, n);
    if (k <= 0) return;
    const { x, y, rot } = pins[i], s = 0.75 + 0.25 * backOut(k);
    ctx.save();
    ctx.globalAlpha = clamp(k * 2);
    ctx.translate(x, y + (1 - easeOut(k)) * -50 * u); ctx.rotate(rot); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, -w / 2 + 8 * u, -h / 2 + 12 * u, w, h, 6 * u); ctx.fill();
    ctx.fillStyle = CARD; rr(ctx, -w / 2, -h / 2, w, h, 6 * u); ctx.fill();
    const pw = w * 0.84, ph = h * 0.55, px = -pw / 2, py = -h / 2 + w * 0.08;
    ctx.fillStyle = '#2b2a2a'; ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = '#4a4848'; // anonymous silhouette
    ctx.beginPath(); ctx.arc(0, py + ph * 0.38, ph * 0.17, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, py + ph * 0.98, ph * 0.34, ph * 0.38, 0, Math.PI, 0); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    ctx.fillStyle = 'rgba(214,50,46,0.9)'; ctx.font = `700 ${Math.round(ph * 0.16)}px ${TYPE}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(`EXHIBIT ${String.fromCharCode(65 + i)}`, px + pw * 0.05, py + ph * 0.05);
    ctx.restore();
    text(ctx, p, 0, py + ph + (h / 2 - (py + ph)) / 2, { maxW: w * 0.86, maxH: h / 2 - (py + ph) - 6 * u, size: 30 * u, weight: 700, family: TYPE, color: INK, align: 'center', valign: 'middle' });
    ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0, -h / 2 + 4 * u, 11 * u, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(-3 * u, -h / 2 + 1 * u, 3.5 * u, 0, 7); ctx.fill();
    ctx.restore();
  });

  // scan line sweeping down every 3 seconds, plus a faint vignette flicker
  const sy = ((t % 3) / 3) * H;
  const scan = ctx.createLinearGradient(0, sy - 90 * u, 0, sy + 12 * u);
  scan.addColorStop(0, 'rgba(120,255,170,0)'); scan.addColorStop(1, 'rgba(120,255,170,0.12)');
  ctx.fillStyle = scan; ctx.fillRect(0, sy - 90 * u, W, 102 * u);
  ctx.fillStyle = 'rgba(120,255,170,0.35)'; ctx.fillRect(0, sy + 10 * u, W, 2 * u);
  ctx.fillStyle = `rgba(0,0,0,${0.03 + 0.03 * hash(seed, Math.floor(t * 12))})`; ctx.fillRect(0, 0, W, H);
}
