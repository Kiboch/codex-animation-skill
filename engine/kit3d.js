// Helpers shared by the 3D styles. They only use the part of the three.js API that three-lite.js also provides.
import { clamp } from './core.js';

export const mat = (THREE, color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
export const basic = (THREE, color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });

export function group(THREE, parent, pos = [0, 0, 0]) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  parent.add(g);
  return g;
}

export function add(THREE, parent, geometry, material, pos = [0, 0, 0], shadow = true) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(pos[0], pos[1], pos[2]);
  m.castShadow = shadow; m.receiveShadow = shadow;
  parent.add(m);
  return m;
}

// Box with rounded edges, built from a segmented BoxGeometry so it works with any three.js version.
export function roundedBox(THREE, w, h, d, r) {
  const N = 12, C = 3; // segments per axis; C of them are spent on each rounded corner
  const g = new THREE.BoxGeometry(w, h, d, N, N, N);
  const pos = g.attributes.position, nor = g.attributes.normal;
  const warp = (v, size) => { // moves grid lines so more of them fall inside the rounded corners
    const idx = ((v + size / 2) / size) * N;
    if (idx <= C) return -size / 2 + (idx / C) * r;
    if (idx >= N - C) return size / 2 - ((N - idx) / C) * r;
    return -size / 2 + r + ((idx - C) / (N - 2 * C)) * (size - 2 * r);
  };
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < pos.count; i++) {
    const x = warp(pos.getX(i), w), y = warp(pos.getY(i), h), z = warp(pos.getZ(i), d);
    const ix = clamp(x, -hx, hx), iy = clamp(y, -hy, hy), iz = clamp(z, -hz, hz);
    let nx = x - ix, ny = y - iy, nz = z - iz;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    pos.setXYZ(i, ix + nx * r, iy + ny * r, iz + nz * r);
    nor.setXYZ(i, nx, ny, nz);
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
  return g;
}

// Radians. 0 = arm hanging down, PI/2 = straight out, PI = straight up. f = swing forward, e = elbow bend forward.
export function pose3d(action, t, portrait = false) {
  const s = Math.sin;
  const p = { aL: 0.28 + 0.04 * s(t * 2), aR: 0.28 - 0.04 * s(t * 2), bL: 0.15, bR: 0.15, fL: 0, fR: 0, eL: 0.1, eR: 0.1, tilt: 0, turn: 0, hop: 0, squash: 1, swing: 0 };
  if (action === 'wave') Object.assign(p, { aR: 2.25, bR: 0.5 + 0.45 * s(t * 9), fR: 0.2, tilt: -0.08 });
  else if (action === 'point') Object.assign(p, { aR: portrait ? 2.55 : 1.62 + 0.05 * s(t * 3), bR: 0.05, fR: 0.15, turn: portrait ? 0 : 0.3 });
  else if (action === 'think') Object.assign(p, { aR: -0.3, bR: -0.25, fR: 0.75, eR: 2.1, tilt: 0.16, turn: -0.12 });
  else if (action === 'cheer') { const k = Math.abs(s(t * 5)); Object.assign(p, { aL: 2.6 + 0.15 * s(t * 10), aR: 2.6 - 0.15 * s(t * 10), bL: 0.2, bR: 0.2, hop: k * 0.28, squash: 1 - (1 - k) * 0.05 }); }
  else if (action === 'jump') {
    const k = (t % 1.2) / 1.2;
    const air = k > 0.25 && k < 0.8 ? s((Math.PI * (k - 0.25)) / 0.55) : 0;
    const crouch = k <= 0.25 ? s((Math.PI * k) / 0.25) : k >= 0.8 ? s((Math.PI * (k - 0.8)) / 0.2) : 0;
    Object.assign(p, { hop: air * 0.8, squash: 1 - crouch * 0.14 + air * 0.06, aL: 0.4 + air * 2, aR: 0.4 + air * 2 });
  } else if (action === 'walk') {
    const w = s(t * 8);
    Object.assign(p, { swing: w * 0.6, hop: Math.abs(Math.cos(t * 8)) * 0.07, aL: 0.12, aR: 0.12, fL: -w * 0.6, fR: w * 0.6 });
  }
  return p;
}

// Camera framed so a character about `height` units tall fills the layout's character slot.
export function stage(THREE, env, height = 3.3) {
  const { W, H, L } = env;
  const fov = 32, tan = Math.tan((fov * Math.PI) / 360);
  const visH = height / (L.portrait ? 0.32 : 0.52);
  const dist = visH / (2 * tan);
  const lookY = (L.char.floor / H - 0.5) * visH;
  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 100);
  camera.position.set(0, lookY + dist * 0.09, dist);
  camera.lookAt(0, lookY, 0);
  return { camera, x: (L.char.x / W - 0.5) * visH * (W / H), visH };
}

export function lights(THREE, scene, o) {
  scene.add(new THREE.HemisphereLight(o.sky, o.ground, o.hemi));
  const key = new THREE.DirectionalLight(o.key, o.keyI);
  key.position.set(o.x + 4, 8, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(o.rim, o.rimI);
  rim.position.set(o.x - 5, 3, -5);
  scene.add(rim);
}

export function present(env, scene, camera, exposure = 1) {
  const { gl, ctx, W, H } = env;
  gl.toneMappingExposure = exposure;
  gl.render(scene, camera);
  ctx.drawImage(gl.domElement, 0, 0, W, H);
}
