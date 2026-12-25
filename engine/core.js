// Shared helpers for every style.
// Rule: nothing in here reads the clock or Math.random(), so a frame depends only on its inputs.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const easeOut = (k) => 1 - (1 - clamp(k)) ** 3;
export const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const backOut = (k) => { k = clamp(k) - 1; return 1 + 2.70158 * k ** 3 + 1.70158 * k ** 2; };

// Stable pseudo-random number in [0, 1) from integers. Same inputs, same output, on every machine.
export function hash(...values) {
  let h = 0x811c9dc5;
  for (const v of values) { h = Math.imul(h ^ (v | 0), 0x01000193); h ^= h >>> 15; }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const SANS = '"Inter", "Segoe UI", "Helvetica Neue", Arial, "Noto Sans", sans-serif';
export const HAND = '"Comic Neue", "Comic Relief", "Comic Sans MS", "Chalkboard SE", "Segoe Print", cursive';
export const TYPE = '"Courier Prime", "Courier New", Courier, monospace';
export const font = (size, weight = 700, family = SANS, style = '') =>
  `${style} ${weight} ${Math.max(1, Math.round(size))}px ${family}`.trim();

export function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

// ---------- text that always fits ----------

export function wrap(ctx, str, maxW) {
  const lines = [];
  let cur = '';
  for (let word of String(str).split(/\s+/).filter(Boolean)) {
    const test = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(test).width <= maxW) { cur = test; continue; }
    if (cur) lines.push(cur);
    cur = '';
    while (ctx.measureText(word).width > maxW && word.length > 1) { // very long word, or text with no spaces
      let cut = word.length - 1;
      while (cut > 1 && ctx.measureText(word.slice(0, cut)).width > maxW) cut--;
      lines.push(word.slice(0, cut));
      word = word.slice(cut);
    }
    cur = word;
  }
  if (cur) lines.push(cur);
  return lines;
}

// Shrinks the font until the text fits the box. Long headings can never overflow the frame.
export function fitText(ctx, str, { maxW, maxH, size, weight = 700, family = SANS, style = '', lh = 1.18, min = 12 }) {
  let s = Math.round(size);
  const words = String(str).split(/\s+/).filter(Boolean);
  for (;;) {
    ctx.font = font(s, weight, family, style);
    const widest = words.reduce((m, w) => Math.max(m, ctx.measureText(w).width), 0);
    const lines = wrap(ctx, str, maxW);
    const height = lines.length * s * lh;
    if ((widest <= maxW && height <= maxH) || s <= min) return { lines, size: s, lineH: s * lh, height };
    s = Math.max(min, Math.floor(s * 0.93));
  }
}

// Draws fitted text. y is the top of the block, or its centre when valign is "middle".
export function text(ctx, str, x, y, o = {}) {
  const fit = fitText(ctx, str, { maxW: o.maxW ?? 1e9, maxH: o.maxH ?? 1e9, size: o.size ?? 40, weight: o.weight ?? 700, family: o.family ?? SANS, style: o.style ?? '', lh: o.lh });
  ctx.font = font(fit.size, o.weight ?? 700, o.family ?? SANS, o.style ?? '');
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = 'middle';
  const top = o.valign === 'middle' ? y - fit.height / 2 : y;
  fit.lines.forEach((ln, i) => {
    const ly = top + i * fit.lineH + fit.lineH / 2;
    if (o.shadow) { ctx.fillStyle = o.shadow.color; ctx.fillText(ln, x + o.shadow.x, ly + o.shadow.y); }
    if (o.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = o.stroke.width; ctx.strokeStyle = o.stroke.color; ctx.strokeText(ln, x, ly); }
    ctx.fillStyle = o.color ?? '#fff';
    ctx.fillText(ln, x, ly);
  });
  return fit;
}

// ---------- layout ----------
// Content stays above L.safe; the bottom of the frame is reserved for captions (and Shorts UI).

export function layout(W, H) {
  const portrait = H > W * 1.05;
  if (portrait) {
    return {
      portrait, safe: H * 0.79,
      title: { x: W * 0.5, y: H * 0.065, w: W * 0.86, h: H * 0.135, align: 'center' },
      list: { x: W * 0.07, y: H * 0.215, w: W * 0.86, h: H * 0.235 },
      char: { x: W * 0.5, floor: H * 0.775, height: H * 0.34 },
    };
  }
  return {
    portrait, safe: H * 0.855,
    title: { x: W * 0.06, y: H * 0.07, w: W * 0.88, h: H * 0.17, align: 'left' },
    list: { x: W * 0.47, y: H * 0.29, w: W * 0.47, h: H * 0.54 },
    char: { x: W * 0.235, floor: H * 0.835, height: H * 0.55 },
  };
}

export function title(env, o = {}) {
  const { ctx, scene, L, u, t } = env;
  if (!scene.heading) return L.title.y;
  const b = L.title;
  const k = easeOut((t + 0.15) / 0.5);
  ctx.save();
  ctx.globalAlpha = k;
  const y = b.y - (1 - k) * 30 * u;
  const head = text(ctx, scene.heading, b.x, y, { maxW: b.w, maxH: scene.subheading ? b.h * 0.66 : b.h, size: (o.size ?? 80) * u, weight: o.weight ?? 800, family: o.family, style: o.style, color: o.color ?? '#fff', align: b.align, shadow: o.shadow, stroke: o.stroke });
  let bottom = y + head.height;
  if (scene.subheading) {
    bottom += text(ctx, scene.subheading, b.x, bottom + 8 * u, { maxW: b.w, maxH: b.h * 0.3, size: 38 * u, weight: 500, family: o.family, style: o.style, color: o.subColor ?? o.color ?? '#fff', align: b.align }).height + 8 * u;
  }
  ctx.restore();
  return bottom;
}

// Draws the scene's points one by one. o.row paints the background and marker of each row.
export function list(env, o) {
  const { ctx, scene, L, u } = env;
  const pts = scene.points || [];
  const n = pts.length;
  if (!n) return;
  const b = o.box || L.list;
  const gap = 18 * u;
  const rowH = Math.min((b.h - gap * (n - 1)) / n, (o.rowH ?? 112) * u);
  const top = L.portrait ? b.y : b.y + (b.h - (rowH * n + gap * (n - 1))) / 2;
  pts.forEach((p, i) => {
    const k = env.reveal(i, n);
    if (k <= 0) return;
    const y = top + i * (rowH + gap);
    const x = b.x + (1 - backOut(k)) * 90 * u;
    ctx.save();
    ctx.globalAlpha = clamp(k * 2);
    if (o.row) o.row(ctx, x, y, b.w, rowH, i, clamp(k));
    const pad = o.pad ?? rowH;
    text(ctx, p, x + pad, y + rowH / 2, { maxW: b.w - pad - 24 * u, maxH: rowH * 0.88, size: (o.size ?? 40) * u, weight: o.weight ?? 600, family: o.family, style: o.style, color: o.color ?? '#fff', valign: 'middle' });
    ctx.restore();
  });
}

// ---------- captions ----------

export function groupWords(words, fits) {
  const groups = [];
  let cur = [];
  for (const w of words) {
    if (cur.length && (cur.length >= 7 || !fits([...cur, w]))) { groups.push(cur); cur = []; }
    cur.push(w);
    if (/[.!?。！？]["')\]]?$/.test(w.text)) { groups.push(cur); cur = []; }
  }
  if (cur.length) groups.push(cur);
  return groups;
}

export function captions(env) {
  const { ctx, W, H, t, L, u, scene } = env;
  const words = scene.words;
  if (!words || !words.length) return;
  let size = (L.portrait ? 54 : 44) * u;
  const maxW = W * 0.86;
  ctx.font = font(size, 800);
  const groups = groupWords(words, (g) => ctx.measureText(g.map((w) => w.text).join(' ')).width <= maxW);
  let group = null;
  for (let i = 0; i < groups.length; i++) {
    const last = groups[i][groups[i].length - 1];
    const start = groups[i][0].start - 0.05;
    const end = Math.min(groups[i + 1] ? groups[i + 1][0].start - 0.05 : Infinity, last.end + 1.2);
    if (t >= start && t < end) { group = groups[i]; break; }
  }
  if (!group) return;
  const measure = () => {
    ctx.font = font(size, 800);
    const widths = group.map((w) => ctx.measureText(w.text).width);
    const space = ctx.measureText(' ').width;
    return { widths, space, total: widths.reduce((a, b) => a + b, 0) + space * (group.length - 1) };
  };
  let m = measure();
  if (m.total > maxW) { size *= maxW / m.total; m = measure(); }
  const cy = H * (L.portrait ? 0.835 : 0.918);
  const pad = size * 0.6, h = size * 1.75;
  ctx.save();
  ctx.fillStyle = 'rgba(12,14,24,0.76)';
  rr(ctx, W / 2 - m.total / 2 - pad, cy - h / 2, m.total + pad * 2, h, h / 2);
  ctx.fill();
  let current = 0;
  group.forEach((w, i) => { if (t >= w.start) current = i; });
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = font(size, 800);
  let x = W / 2 - m.total / 2;
  group.forEach((w, i) => {
    ctx.fillStyle = i === current ? '#ffd54a' : '#ffffff';
    ctx.fillText(w.text, x, cy + size * 0.04);
    x += m.widths[i] + m.space;
  });
  ctx.restore();
}

// ---------- faces ----------

// 0 = mouth closed, up to 1 = wide open. Opens and closes while a word is being spoken.
export function mouth(words, t) {
  const w = (words || []).find((x) => t >= x.start && t < x.end);
  return w ? 0.2 + 0.8 * Math.abs(Math.sin((t - w.start) * 17 + 0.6)) : 0;
}

// 1 = eyes open, dips to 0.1 for a blink about every 2.8 seconds.
export function blink(t, seed) {
  const n = Math.floor(t / 2.8);
  const at = n * 2.8 + 0.4 + hash(seed, n) * 2.0;
  const d = Math.abs(t - at);
  return d < 0.09 ? clamp(d / 0.09, 0.1, 1) : 1;
}

// ---------- actions ----------

export const ACTIONS = ['idle', 'wave', 'point', 'walk', 'think', 'jump', 'cheer'];
export const WALK_SECONDS = 1.8;

export function actionAt(scene, t) {
  const a = scene.action || (scene.points && scene.points.length ? 'point' : 'wave');
  if (a === 'walk' && t >= WALK_SECONDS) return scene.points && scene.points.length ? 'point' : 'idle';
  return a;
}

// 1 at the start of a walk-in, 0 once the character has arrived.
export function walkIn(scene, t) {
  return scene.action === 'walk' ? 1 - easeOut(t / WALK_SECONDS) : 0;
}

// Angles are in degrees. 0 = arm hanging down, 90 = straight out, 180 = straight up.
// "a" is the shoulder (or hip) angle, "b" is the extra bend at the elbow (or knee).
export function pose2d(action, t, portrait = false) {
  const s = Math.sin;
  const p = { aL: 20 + 3 * s(t * 2), bL: 10, aR: 20 - 3 * s(t * 2), bR: 10, hipL: 9, hipR: 9, kneeL: 0, kneeR: 0, bob: 2 * s(t * 2.4), lift: 0, squash: 1, tilt: 0, swing: false };
  if (action === 'wave') Object.assign(p, { aR: 128, bR: 38 + 28 * s(t * 9), tilt: 3 });
  else if (action === 'point') Object.assign(p, { aR: portrait ? 150 + 3 * s(t * 3) : 98 + 3 * s(t * 3), bR: 4, aL: 14, tilt: -2 });
  else if (action === 'think') Object.assign(p, { aR: 36, bR: 172, aL: 28, bL: 20, tilt: 6 });
  else if (action === 'cheer') {
    const k = Math.abs(s(t * 5));
    Object.assign(p, { aL: 150 + 10 * s(t * 10), bL: 14, aR: 150 - 10 * s(t * 10), bR: 14, lift: k, hipL: 14, hipR: 14, bob: 0 });
  } else if (action === 'jump') {
    const k = (t % 1.2) / 1.2;
    const air = k > 0.25 && k < 0.8 ? s((Math.PI * (k - 0.25)) / 0.55) : 0;
    const crouch = k <= 0.25 ? s((Math.PI * k) / 0.25) : k >= 0.8 ? s((Math.PI * (k - 0.8)) / 0.2) : 0;
    Object.assign(p, { lift: air, squash: 1 - crouch * 0.1, aL: 30 + air * 110, aR: 30 + air * 110, kneeL: crouch * 40, kneeR: crouch * 40, bob: 0 });
  } else if (action === 'walk') {
    const w = s(t * 8);
    Object.assign(p, { hipL: -26 * w, hipR: -26 * w, kneeL: 14 * Math.max(0, w), kneeR: 14 * Math.max(0, -w), aL: 26 * w, aR: 26 * w, bL: 8, bR: 8, bob: Math.abs(Math.cos(t * 8)) * 3 });
  }
  return p;
}

// Two-bone limb. side = -1 for the left of the screen, +1 for the right. Returns [start, middle, end].
export function limb(x, y, side, a, b, l1, l2) {
  const A = (a * Math.PI) / 180, B = ((a + b) * Math.PI) / 180;
  const mx = x + side * Math.sin(A) * l1, my = y + Math.cos(A) * l1;
  return [[x, y], [mx, my], [mx + side * Math.sin(B) * l2, my + Math.cos(B) * l2]];
}

// ---------- geography (geo-globe) ----------

export const EARTH_KM = 6371.0088;
export const toVec = (lat, lon) => {
  const la = (lat * Math.PI) / 180, lo = (lon * Math.PI) / 180;
  return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
};

export function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Point at fraction k along the great circle between unit vectors a and b.
export function greatCircle(a, b, k) {
  const dot = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1);
  const om = Math.acos(dot), s = Math.sin(om);
  if (s < 1e-6) return k < 0.5 ? a.slice() : b.slice();
  const w1 = Math.sin((1 - k) * om) / s, w2 = Math.sin(k * om) / s;
  return [w1 * a[0] + w2 * b[0], w1 * a[1] + w2 * b[1], w1 * a[2] + w2 * b[2]];
}
