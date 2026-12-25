// Robot 3D: an original friendly hovering robot built from three.js primitives, on a glowing stage.
// Rendered with three.js when installed, otherwise with the built-in renderer (same scene code).
import { SANS, clamp, easeOut, rr, actionAt, walkIn, title, list } from '../core.js';
import { mat, group, add, roundedBox, pose3d, stage, lights, present } from '../kit3d.js';

export const is3d = true;
const CYAN = 0x4eeaff;

function arm(THREE, parent, s, m) {
  const shoulder = group(THREE, parent, [s * 0.78, 1.32, 0]);
  add(THREE, shoulder, new THREE.SphereGeometry(0.17, 20, 14), m.joint);
  add(THREE, shoulder, new THREE.CapsuleGeometry(0.12, 0.36, 6, 14), m.white, [0, -0.3, 0]);
  const elbow = group(THREE, shoulder, [0, -0.6, 0]);
  add(THREE, elbow, new THREE.SphereGeometry(0.12, 18, 12), m.joint);
  add(THREE, elbow, new THREE.CapsuleGeometry(0.105, 0.3, 6, 14), m.white, [0, -0.27, 0]);
  add(THREE, elbow, new THREE.SphereGeometry(0.16, 18, 14), m.accent, [0, -0.6, 0]);
  return { shoulder, elbow };
}

function build(env) {
  const { THREE } = env;
  const scene = new THREE.Scene();
  const { camera, x } = stage(THREE, env, 3.7);
  lights(THREE, scene, { sky: 0xbcd0ff, ground: 0x1a2040, hemi: 1.5, key: 0xffffff, keyI: 2.5, rim: CYAN, rimI: 1.9, x });
  const m = {
    white: mat(THREE, 0xe9eef8, { roughness: 0.32, metalness: 0.25 }),
    dark: mat(THREE, 0x0f1630, { roughness: 0.2, metalness: 0.5 }),
    accent: mat(THREE, 0xff8a3d, { roughness: 0.4, metalness: 0.2 }),
    joint: mat(THREE, 0x8a95b4, { roughness: 0.35, metalness: 0.7 }),
    eye: mat(THREE, 0x06303a, { emissive: CYAN, emissiveIntensity: 1.8 }),
    glow: mat(THREE, 0x06303a, { emissive: CYAN, emissiveIntensity: 1.2 }),
  };

  add(THREE, scene, new THREE.CylinderGeometry(2.1, 2.1, 0.12, 72), mat(THREE, 0x18214a, { roughness: 0.55, metalness: 0.2 }), [x, -0.06, 0]);
  const rim = add(THREE, scene, new THREE.TorusGeometry(2.1, 0.03, 8, 96), m.glow, [x, 0.01, 0], false);
  rim.rotation.x = Math.PI / 2;

  const root = group(THREE, scene, [x, 0, 0]);
  const body = group(THREE, root, [0, 0.35, 0]);
  add(THREE, body, roundedBox(THREE, 1.25, 1.1, 0.85, 0.36), m.white, [0, 0.95, 0]);
  add(THREE, body, roundedBox(THREE, 0.66, 0.42, 0.06, 0.12), m.dark, [0, 1.0, 0.43], false);
  const chest = add(THREE, body, new THREE.SphereGeometry(0.08, 16, 12), m.eye, [0, 1.0, 0.47], false);
  add(THREE, body, new THREE.CylinderGeometry(0.42, 0.52, 0.2, 28), m.joint, [0, 0.4, 0]);
  add(THREE, body, new THREE.CylinderGeometry(0.17, 0.17, 0.22, 20), m.joint, [0, 1.58, 0]);
  const ring = add(THREE, body, new THREE.TorusGeometry(0.5, 0.045, 10, 48), m.glow, [0, 0.12, 0], false);
  ring.rotation.x = Math.PI / 2;

  const head = group(THREE, body, [0, 2.15, 0]);
  add(THREE, head, roundedBox(THREE, 1.5, 1.05, 1.0, 0.42), m.white);
  add(THREE, head, roundedBox(THREE, 1.2, 0.74, 0.1, 0.32), m.dark, [0, 0, 0.47], false);
  const eyes = [-1, 1].map((s) => add(THREE, head, new THREE.CapsuleGeometry(0.085, 0.1, 6, 12), m.eye, [s * 0.27, 0.06, 0.55], false));
  const mouth = add(THREE, head, roundedBox(THREE, 0.34, 0.06, 0.04, 0.02), m.eye, [0, -0.2, 0.54], false);
  [-1, 1].forEach((s) => { const ear = add(THREE, head, new THREE.CylinderGeometry(0.2, 0.2, 0.14, 24), m.accent, [s * 0.8, 0, 0]); ear.rotation.z = Math.PI / 2; });
  const antenna = group(THREE, head, [0, 0.52, 0]);
  add(THREE, antenna, new THREE.CylinderGeometry(0.03, 0.03, 0.36, 10), m.joint, [0, 0.18, 0]);
  const bulb = add(THREE, antenna, new THREE.SphereGeometry(0.09, 16, 12), m.eye, [0, 0.4, 0], false);

  const arms = { '-1': arm(THREE, body, -1, m), '1': arm(THREE, body, 1, m) };
  const cubes = Array.from({ length: 7 }, (_, i) => ({
    mesh: add(THREE, scene, roundedBox(THREE, 0.26, 0.26, 0.26, 0.07), mat(THREE, 0x10224a, { emissive: [CYAN, 0xff6fae, 0xffd166][i % 3], emissiveIntensity: 0.9 }), [0, 0, 0], false),
    base: [x + Math.cos(i * 2.4) * (2.4 + (i % 3) * 0.5), 1.1 + (i % 4) * 0.75, -1.8 - (i % 3) * 0.9],
  }));
  const pool = add(THREE, scene, new THREE.CircleGeometry(0.9, 40), new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.16 }), [x, 0.015, 0], false);
  pool.rotation.x = -Math.PI / 2;
  return { scene, camera, x, root, body, head, eyes, mouth, antenna, bulb, chest, ring, arms, cubes, pool, m };
}

export function draw(env) {
  const { ctx, W, H, u, t, L, scene } = env;
  const r = (env.cache.rig ||= build(env));

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0a1030'); bg.addColorStop(1, '#1d2d6e');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(L.char.x, H * 0.5, 0, L.char.x, H * 0.5, H * 0.7);
  glow.addColorStop(0, 'rgba(78,234,255,0.22)'); glow.addColorStop(1, 'rgba(78,234,255,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(160,200,255,0.12)';
  for (let gx = 0; gx < W; gx += 70 * u) for (let gy = 0; gy < H; gy += 70 * u) { ctx.beginPath(); ctx.arc(gx, gy, 1.6 * u, 0, 7); ctx.fill(); }

  const action = actionAt(scene, t), P = pose3d(action, t, L.portrait), walk = walkIn(scene, t);
  r.root.position.x = r.x - walk * 5.8;
  r.root.rotation.y = (Math.PI / 2) * clamp(walk * 2.5);
  r.body.position.y = 0.35 + 0.06 * Math.sin(t * 2.2) + P.hop;
  r.body.scale.set(1 + (1 - P.squash) * 0.6, P.squash, 1 + (1 - P.squash) * 0.6);
  r.head.rotation.z = P.tilt; r.head.rotation.y = P.turn + 0.07 * Math.sin(t * 1.3); r.head.rotation.x = -0.05 * env.mouth;
  r.eyes.forEach((e) => e.scale.set(1, Math.max(0.08, env.blink), 1));
  r.mouth.scale.set(1 + 0.4 * env.mouth, 0.6 + 5 * env.mouth, 1);
  [-1, 1].forEach((s) => {
    const a = r.arms[String(s)], side = s < 0;
    a.shoulder.rotation.z = s * (side ? P.aL : P.aR); a.shoulder.rotation.x = -(side ? P.fL : P.fR);
    a.elbow.rotation.z = s * (side ? P.bL : P.bR); a.elbow.rotation.x = -(side ? P.eL : P.eR);
  });
  r.antenna.rotation.z = 0.14 * Math.sin(t * 2.6);
  r.bulb.material.emissiveIntensity = 1.4 + 0.8 * Math.sin(t * 5);
  r.chest.material.emissiveIntensity = 1.4 + 0.8 * Math.sin(t * 3);
  r.ring.scale.set(1 + 0.08 * Math.sin(t * 4), 1 + 0.08 * Math.sin(t * 4), 1);
  r.pool.scale.set(1 + 0.12 * Math.sin(t * 3), 1 + 0.12 * Math.sin(t * 3), 1);
  r.cubes.forEach(({ mesh, base }, i) => {
    mesh.position.set(base[0], base[1] + 0.12 * Math.sin(t * 1.4 + i), base[2]);
    mesh.rotation.x = t * (0.5 + i * 0.1); mesh.rotation.y = t * (0.7 - i * 0.05);
  });
  present(env, r.scene, r.camera, 1.0);

  title(env, { color: '#eaf6ff', size: 80, weight: 800, shadow: { color: 'rgba(78,234,255,0.35)', x: 0, y: 5 * u } });
  list(env, {
    family: SANS, color: '#eaf6ff', size: 40, weight: 600,
    row: (c, x, y, w, h) => {
      c.fillStyle = 'rgba(78,234,255,0.1)'; rr(c, x, y, w, h, 14 * u); c.fill();
      c.strokeStyle = 'rgba(78,234,255,0.7)'; c.lineWidth = 2.5 * u; rr(c, x, y, w, h, 14 * u); c.stroke();
      c.fillStyle = '#4eeaff'; c.beginPath(); c.arc(x + h * 0.5, y + h / 2, h * 0.11, 0, 7); c.fill();
      c.fillStyle = 'rgba(78,234,255,0.25)'; c.beginPath(); c.arc(x + h * 0.5, y + h / 2, h * 0.2, 0, 7); c.fill();
    },
  });
}
