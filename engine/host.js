// Runs inside headless Chromium. Node calls __init once, then __grab(frame) for every frame.
// A frame is a pure function of (job, frame number): no clock, no unseeded randomness.
import * as core from './core.js';

let job, canvas, ctx, THREE = null, gl = null;
const styles = {};
const caches = {};

window.__init = async (j) => {
  job = j;
  canvas = document.getElementById('c');
  canvas.width = j.width;
  canvas.height = j.height;
  ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.textRendering = 'geometricPrecision';

  for (const name of new Set(j.scenes.map((s) => s.style))) styles[name] = await import(`./styles/${name}.js`);

  let renderer3d = null;
  if (Object.values(styles).some((s) => s.is3d)) {
    const make = (lib) => {
      const r = new lib.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setPixelRatio(1);
      r.setSize(j.width, j.height, false);
      r.shadowMap.enabled = true;
      r.shadowMap.type = lib.PCFSoftShadowMap;
      r.toneMapping = lib.ACESFilmicToneMapping;
      return r;
    };
    if (j.renderer === 'three' && !j.hasThree) throw new Error('--renderer three needs the "three" package. Run: npm install');
    if (j.renderer !== 'lite' && j.hasThree) {
      try {
        THREE = await import('three');
        gl = make(THREE);
        renderer3d = `three.js r${THREE.REVISION}`;
      } catch (e) {
        if (j.renderer === 'three') throw e;
        console.warn(`[studio] three.js could not start (${e.message}); using the built-in 3D renderer`);
        THREE = null; gl = null;
      }
    }
    if (!THREE) {
      THREE = await import('./three-lite.js');
      gl = make(THREE);
      renderer3d = 'built-in renderer';
    }
  }
  await document.fonts.ready;
  // Warm up: the very first 3D frame in a new browser differs very slightly from later ones,
  // so draw one throw-away frame per scene before any frame is exported.
  if (gl) for (const s of j.scenes) { draw(s.startFrame + Math.floor(s.frames / 2)); canvas.toDataURL('image/png'); }
  return { renderer3d };
};

function sceneAt(frame) {
  for (const s of job.scenes) if (frame < s.startFrame + s.frames) return s;
  return job.scenes[job.scenes.length - 1];
}

function draw(frame) {
  frame = Math.max(0, Math.min(job.totalFrames - 1, frame | 0));
  const scene = sceneAt(frame);
  const t = (frame - scene.startFrame) / job.fps;
  const dur = scene.frames / job.fps;
  const W = job.width, H = job.height;
  const env = {
    ctx, W, H, t, dur, frame, scene,
    u: Math.min(W, H) / 1080,
    fps: job.fps,
    seed: job.seed + scene.index * 101,
    L: core.layout(W, H),
    mouth: core.mouth(scene.words, t),
    blink: core.blink(t, job.seed + scene.index),
    reveal: (i, n) => (t - 0.4 - i * Math.min(0.8, (dur * 0.6) / n)) / 0.5,
    THREE, gl,
    cache: (caches[scene.index] ||= {}),
  };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.textRendering = 'geometricPrecision';
  ctx.save();
  styles[scene.style].draw(env);
  ctx.restore();
  if (job.captions) core.captions(env);
  if (scene.index > 0 && t < 0.25) { // quick fade in from black between scenes
    ctx.fillStyle = `rgba(0,0,0,${1 - t / 0.25})`;
    ctx.fillRect(0, 0, W, H);
  }
}

window.__grab = (frame) => { draw(frame); return canvas.toDataURL('image/png'); };

// Thumbnails of several frames in one picture. Used to check a storyboard before the full render.
window.__sheet = (frames, cols, thumbW) => {
  const thumbH = Math.round((thumbW * job.height) / job.width);
  const rows = Math.ceil(frames.length / cols), pad = 8;
  const sheet = document.createElement('canvas');
  sheet.width = cols * thumbW + (cols + 1) * pad;
  sheet.height = rows * thumbH + (rows + 1) * pad;
  const c = sheet.getContext('2d');
  c.fillStyle = '#20232b';
  c.fillRect(0, 0, sheet.width, sheet.height);
  c.imageSmoothingQuality = 'high';
  frames.forEach((f, i) => {
    draw(f);
    c.drawImage(canvas, pad + (i % cols) * (thumbW + pad), pad + Math.floor(i / cols) * (thumbH + pad), thumbW, thumbH);
  });
  return sheet.toDataURL('image/png');
};

// Rough check that a frame is not blank: number of distinct colours in a sample of pixels.
window.__stats = (frame) => {
  draw(frame);
  const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const seen = new Set();
  for (let i = 0; i < d.length; i += 4 * 29) seen.add(((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4));
  return { colours: seen.size };
};
