// Geo globe: editorial wireframe globe, a great-circle route and a live distance counter.
// The distance is computed from the coordinates (haversine), never typed by hand.
import { SANS, clamp, lerp, easeOut, smooth, title, list, rr, text, toVec, distanceKm, greatCircle } from '../core.js';

const CREAM = '#f3ead7', CORAL = '#ff6b57', INK = '#0d1b33';
const DEFAULT_FROM = { name: 'Lisbon', lat: 38.7223, lon: -9.1393 };
const DEFAULT_TO = { name: 'Singapore', lat: 1.3521, lon: 103.8198 };

export function draw(env) {
  const { ctx, W, H, u, t, dur, L, scene } = env;
  const from = scene.from || DEFAULT_FROM, to = scene.to || DEFAULT_TO;
  const A = toVec(from.lat, from.lon), B = toVec(to.lat, to.lon);
  const km = distanceKm(from, to);
  const omega = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1));
  const hasPoints = (scene.points || []).length > 0;

  ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);

  // layout
  const R = L.portrait ? (hasPoints ? W * 0.28 : W * 0.4) : H * 0.37;
  const gx = L.portrait ? W * 0.5 : W * 0.71, gy = L.portrait ? H * (hasPoints ? 0.57 : 0.5) : H * 0.5;

  // route progress and the point the camera looks at
  const k = smooth((t - 0.8) / Math.max(1.5, dur - 2.2));
  const mid = greatCircle(A, B, 0.5), head = greatCircle(A, B, Math.max(k, 0.001));
  const follow = clamp((omega - 1.6) / 1.2);
  let c = [lerp(mid[0], head[0], follow), lerp(mid[1], head[1], follow), lerp(mid[2], head[2], follow)];
  const cl = Math.hypot(...c) || 1; c = c.map((v) => v / cl);
  const lon0 = Math.atan2(c[0], c[2]) + (1 - easeOut(t / 1.6)) * -0.9 + Math.sin(t * 0.5) * 0.03;
  const lat0 = Math.asin(clamp(c[1], -1, 1)) * 0.85;
  const proj = (v, lift = 1) => {
    const x1 = v[0] * Math.cos(lon0) - v[2] * Math.sin(lon0), z1 = v[0] * Math.sin(lon0) + v[2] * Math.cos(lon0);
    const y2 = v[1] * Math.cos(lat0) - z1 * Math.sin(lat0), z2 = v[1] * Math.sin(lat0) + z1 * Math.cos(lat0);
    return { x: gx + x1 * lift * R, y: gy - y2 * lift * R, z: z2, r2: (x1 * x1 + y2 * y2) * lift * lift };
  };

  // globe
  const halo = ctx.createRadialGradient(gx, gy, R * 0.9, gx, gy, R * 1.35);
  halo.addColorStop(0, 'rgba(90,140,220,0.25)'); halo.addColorStop(1, 'rgba(90,140,220,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(gx, gy, R * 1.35, 0, 7); ctx.fill();
  const body = ctx.createRadialGradient(gx - R * 0.3, gy - R * 0.35, R * 0.1, gx, gy, R);
  body.addColorStop(0, '#1b3d70'); body.addColorStop(1, '#0a1a38');
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(gx, gy, R, 0, 7); ctx.fill();

  const front = new Path2D(), back = new Path2D();
  const trace = (pts) => {
    let prev = null;
    for (const p of pts) {
      if (prev) { const path = prev.z > 0 && p.z > 0 ? front : back; path.moveTo(prev.x, prev.y); path.lineTo(p.x, p.y); }
      prev = p;
    }
  };
  for (let lat = -80; lat <= 80; lat += 20) trace(Array.from({ length: 181 }, (_, i) => proj(toVec(lat, -180 + i * 2))));
  for (let lon = -180; lon < 180; lon += 20) trace(Array.from({ length: 91 }, (_, i) => proj(toVec(-90 + i * 2, lon))));
  ctx.lineWidth = 1.6 * u;
  ctx.strokeStyle = 'rgba(243,234,215,0.07)'; ctx.stroke(back);
  ctx.strokeStyle = 'rgba(243,234,215,0.4)'; ctx.stroke(front);
  ctx.strokeStyle = 'rgba(243,234,215,0.85)'; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.arc(gx, gy, R, 0, 7); ctx.stroke();

  // route, lifted above the surface so it reads as a flight arc
  const steps = 120, upto = Math.max(1, Math.round(steps * k));
  ctx.strokeStyle = CORAL; ctx.lineWidth = 5 * u; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  let pen = false, last = null;
  for (let i = 0; i <= upto; i++) {
    const f = (i / steps) * (k > 0 ? 1 : 0);
    const p = proj(greatCircle(A, B, Math.min(1, f)), 1 + 0.1 * Math.sin(Math.PI * f));
    last = p;
    if (p.z > 0 || p.r2 > 1) { if (pen) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); pen = true; } else pen = false;
  }
  ctx.stroke();

  // cities
  [[from, A, 0], [to, B, 1]].forEach(([city, v, i]) => {
    const p = proj(v);
    if (p.z <= 0.02) return;
    const arrived = i === 0 ? 1 : clamp((k - 0.96) / 0.04);
    const pulse = (t * 1.2) % 1;
    ctx.strokeStyle = `rgba(255,107,87,${(1 - pulse) * 0.7 * arrived})`; ctx.lineWidth = 3 * u;
    ctx.beginPath(); ctx.arc(p.x, p.y, (10 + pulse * 26) * u, 0, 7); ctx.stroke();
    ctx.fillStyle = CORAL; ctx.beginPath(); ctx.arc(p.x, p.y, 9 * u * (0.4 + 0.6 * arrived), 0, 7); ctx.fill();
    ctx.fillStyle = CREAM; ctx.beginPath(); ctx.arc(p.x, p.y, 4 * u, 0, 7); ctx.fill();
    const lw = 280 * u, lx = clamp(p.x + 16 * u, 10 * u, W - lw - 10 * u);
    ctx.save(); ctx.globalAlpha = clamp(t / 0.6) * (i === 0 ? 1 : clamp((k - 0.5) / 0.3));
    text(ctx, city.name, lx, p.y - 44 * u, { maxW: lw, maxH: 44 * u, size: 34 * u, weight: 700, color: CREAM });
    ctx.restore();
  });
  if (k > 0 && k < 1 && last && last.z > 0) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(last.x, last.y, 7 * u, 0, 7); ctx.fill(); }

  // counter
  const shown = Math.round(km * k);
  const size = (L.portrait ? 116 : 150) * u;
  const cxn = L.portrait ? W / 2 : W * 0.06, cyn = L.portrait ? H * 0.755 : H * (hasPoints ? 0.43 : 0.5);
  counter(ctx, shown.toLocaleString('en-US'), cxn, cyn, size, L.portrait ? 'center' : 'left');
  ctx.fillStyle = 'rgba(243,234,215,0.75)'; ctx.font = `600 ${Math.round(34 * u)}px ${SANS}`; ctx.textBaseline = 'middle';
  ctx.textAlign = L.portrait ? 'center' : 'left';
  ctx.fillText('km along the great circle', cxn, cyn + size * (L.portrait ? 0.62 : 0.72));

  title(env, { color: CREAM, size: 76, weight: 800 });
  if (hasPoints) {
    const box = L.portrait ? { x: W * 0.07, y: H * 0.215, w: W * 0.86, h: H * 0.185 } : { x: W * 0.06, y: H * 0.64, w: W * 0.4, h: H * 0.2 };
    list(env, {
      box, family: SANS, color: CREAM, size: L.portrait ? 32 : 34, weight: 600, rowH: 80, pad: 44 * u,
      row: (c, x, y, w, h) => { c.fillStyle = CORAL; c.beginPath(); c.arc(x + 14 * u, y + h / 2, 7 * u, 0, 7); c.fill(); },
    });
  }
}

// Digits are drawn in equal-width cells so the number does not wobble while it counts up.
function counter(ctx, str, x, y, size, align) {
  ctx.font = `800 ${Math.round(size)}px ${SANS}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillStyle = CREAM;
  const cell = ctx.measureText('0').width;
  const adv = [...str].map((ch) => (/\d/.test(ch) ? cell : ctx.measureText(ch).width));
  const total = adv.reduce((a, b) => a + b, 0);
  let cx = align === 'center' ? x - total / 2 : x;
  [...str].forEach((ch, i) => { ctx.fillText(ch, cx + adv[i] / 2, y); cx += adv[i]; });
}
