// Toon 3D: the soft, warm "family animation film" look (what people often call Pixar-style):
// rounded shapes, big eyes, warm key light, soft shadows, squash and stretch.
// The character is original. Do not copy characters from any studio.
import { SANS, hash, clamp, rr, actionAt, walkIn, title, list } from '../core.js';
import { mat, basic, group, add, roundedBox, pose3d, stage, lights, present } from '../kit3d.js';

export const is3d = true;

function build(env) {
  const { THREE, seed } = env;
  const scene = new THREE.Scene();
  const { camera, x } = stage(THREE, env, 3.5);
  lights(THREE, scene, { sky: 0xfff0d8, ground: 0x7fae68, hemi: 1.5, key: 0xffe0b0, keyI: 2.4, rim: 0xa9ccff, rimI: 1.3, x });
  const M = {
    skin: mat(THREE, 0xf5b68f, { roughness: 0.65 }), nose: mat(THREE, 0xe99a76, { roughness: 0.6 }), pink: mat(THREE, 0xf58d86),
    hair: mat(THREE, 0x7a3b1e, { roughness: 0.55, side: THREE.DoubleSide }), sweater: mat(THREE, 0x2fa39a, { roughness: 0.85 }),
    cream: mat(THREE, 0xfff1d6), pants: mat(THREE, 0x3f5bbd, { roughness: 0.8 }), shoe: mat(THREE, 0xe4572e, { roughness: 0.45 }),
    white: mat(THREE, 0xffffff, { roughness: 0.2 }), iris: mat(THREE, 0x6b3f22, { roughness: 0.15 }), pupil: mat(THREE, 0x140b08, { roughness: 0.1 }),
    mouth: mat(THREE, 0x6e1f25), shine: basic(THREE, 0xffffff),
  };
  const sphere = (r, w = 28, h = 20) => new THREE.SphereGeometry(r, w, h);

  // ---- world ----
  add(THREE, scene, new THREE.CylinderGeometry(14, 14, 0.1, 72), mat(THREE, 0x93cf62, { roughness: 0.95 }), [0, -0.05, -2], false).receiveShadow = true;
  [[-7.5, -9, 0x77bb55, 3.2], [7, -9.5, 0x6aae50, 3.6], [0.5, -11, 0x86c766, 3]].forEach(([hx, hz, c, r]) => {
    const hill = add(THREE, scene, sphere(r, 36, 20), mat(THREE, c, { roughness: 1 }), [hx, -0.5, hz], false);
    hill.scale.set(1.35, 0.6, 0.7);
  });
  [[x - 2.3, -2.6, 1], [x + 6.6, -4, 1.15], [x + 9.2, -1.6, 0.85]].forEach(([tx, tz, s], i) => {
    add(THREE, scene, new THREE.CylinderGeometry(0.12 * s, 0.17 * s, 1.1 * s, 14), mat(THREE, 0x8a5a36), [tx, 0.55 * s, tz]);
    add(THREE, scene, sphere(0.66 * s), mat(THREE, [0x3f9d58, 0x59b25a, 0x358f62][i], { roughness: 0.9 }), [tx, 1.5 * s, tz]);
    add(THREE, scene, sphere(0.42 * s), mat(THREE, 0x66bd60, { roughness: 0.9 }), [tx + 0.36 * s, 1.95 * s, tz + 0.1]);
  });
  for (let i = 0; i < 22; i++) {
    add(THREE, scene, sphere(0.055, 10, 8), mat(THREE, [0xff8fb1, 0xffd84d, 0xffffff][i % 3]), [x + (hash(seed, i, 1) - 0.35) * 11, 0.05, (hash(seed, i, 2) - 0.6) * 5], false);
  }
  const cloudMat = mat(THREE, 0xffffff, { emissive: 0x9fb4c8, emissiveIntensity: 0.35, roughness: 1 });
  const clouds = [[-5, 5.6, -7], [1.5, 6.3, -8], [7, 5.3, -7.5]].map(([cx, cy, cz]) => {
    const g = group(THREE, scene, [cx, cy, cz]);
    [[0, 0, 0.55], [0.6, -0.08, 0.42], [-0.6, -0.1, 0.38]].forEach(([dx, dy, r]) => add(THREE, g, sphere(r, 20, 14), cloudMat, [dx, dy, 0], false));
    return { g, x: cx };
  });

  // ---- character ----
  const root = group(THREE, scene, [x, 0, 0]);
  const body = group(THREE, root);
  const legs = [-1, 1].map((s) => {
    const hip = group(THREE, body, [s * 0.22, 0.86, 0]);
    add(THREE, hip, new THREE.CapsuleGeometry(0.14, 0.38, 6, 16), M.pants, [0, -0.33, 0]);
    add(THREE, hip, sphere(0.19), M.shoe, [0, -0.73, 0.08]).scale.set(1, 0.68, 1.35);
    return hip;
  });
  add(THREE, body, new THREE.CapsuleGeometry(0.4, 0.36, 10, 28), M.sweater, [0, 1.26, 0]).scale.set(1, 1, 0.85);
  const collar = add(THREE, body, new THREE.TorusGeometry(0.2, 0.065, 12, 32), M.cream, [0, 1.79, 0]);
  collar.rotation.x = Math.PI / 2;
  add(THREE, body, new THREE.CylinderGeometry(0.15, 0.16, 0.2, 18), M.skin, [0, 1.86, 0]);
  const arms = [-1, 1].map((s) => {
    const shoulder = group(THREE, body, [s * 0.43, 1.55, 0]);
    add(THREE, shoulder, new THREE.CapsuleGeometry(0.115, 0.26, 6, 14), M.sweater, [0, -0.2, 0]);
    const elbow = group(THREE, shoulder, [0, -0.42, 0]);
    add(THREE, elbow, new THREE.CapsuleGeometry(0.1, 0.24, 6, 14), M.sweater, [0, -0.17, 0]);
    add(THREE, elbow, sphere(0.14), M.skin, [0, -0.42, 0]);
    return { s, shoulder, elbow };
  });

  const head = group(THREE, body, [0, 2.45, 0]);
  add(THREE, head, sphere(0.66, 48, 32), M.skin).scale.set(1.05, 1, 0.98);
  [-1, 1].forEach((s) => add(THREE, head, sphere(0.13), M.skin, [s * 0.69, -0.02, 0]));
  const eyes = [-1, 1].map((s) => {
    const eye = group(THREE, head, [s * 0.23, 0.04, 0.54]);
    add(THREE, eye, sphere(0.18), M.white, [0, 0, 0], false).scale.set(1, 1.15, 0.6);
    add(THREE, eye, sphere(0.11), M.iris, [-s * 0.012, 0, 0.085], false).scale.set(1, 1.1, 0.5);
    add(THREE, eye, sphere(0.062), M.pupil, [-s * 0.012, 0, 0.122], false).scale.set(1, 1.1, 0.5);
    add(THREE, eye, sphere(0.028, 12, 8), M.shine, [0.03, 0.05, 0.158], false);
    return eye;
  });
  const brows = [-1, 1].map((s) => {
    const b = add(THREE, head, new THREE.CapsuleGeometry(0.028, 0.14, 4, 8), M.hair, [s * 0.24, 0.32, 0.58], false);
    b.rotation.z = Math.PI / 2;
    return b;
  });
  add(THREE, head, sphere(0.08), M.nose, [0, -0.11, 0.66], false);
  const mouthOpen = add(THREE, head, sphere(0.11), M.mouth, [0, -0.31, 0.585], false);
  const smile = add(THREE, head, new THREE.TorusGeometry(0.14, 0.022, 10, 28, Math.PI), M.mouth, [0, -0.24, 0.625], false);
  smile.rotation.z = Math.PI; smile.rotation.x = 0.45;
  [-1, 1].forEach((s) => add(THREE, head, sphere(0.1, 16, 12), M.pink, [s * 0.38, -0.16, 0.515], false).scale.set(1, 0.65, 0.3));
  const cap = add(THREE, head, new THREE.SphereGeometry(0.71, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), M.hair, [0, 0.02, -0.01]);
  cap.rotation.x = -0.6;
  [[-0.14, 0.6, 0.3, 0.2], [0.1, 0.66, 0.26, 0.18], [0.3, 0.57, 0.24, 0.13]].forEach(([hx, hy, hz, r]) => add(THREE, head, sphere(r), M.hair, [hx, hy, hz]));

  return { scene, camera, x, root, body, legs, arms, head, eyes, brows, mouthOpen, smile, clouds };
}

export function draw(env) {
  const { ctx, W, H, u, t, L, scene } = env;
  const r = (env.cache.rig ||= build(env));

  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.65);
  sky.addColorStop(0, '#62b4ee'); sky.addColorStop(1, '#ffe2c2');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  const action = actionAt(scene, t), P = pose3d(action, t, L.portrait), walk = walkIn(scene, t);
  const happy = action === 'cheer' || action === 'jump';
  r.root.position.x = r.x - walk * 5.8;
  r.root.rotation.y = (Math.PI / 2) * clamp(walk * 2.5);
  r.body.position.y = P.hop + 0.012 * (1 + Math.sin(t * 2.4));
  r.body.scale.set(1 + (1 - P.squash) * 0.7, P.squash, 1 + (1 - P.squash) * 0.7);
  r.legs[0].rotation.x = P.swing; r.legs[1].rotation.x = -P.swing;
  r.arms.forEach(({ s, shoulder, elbow }) => {
    const left = s < 0;
    shoulder.rotation.z = s * (left ? P.aL : P.aR); shoulder.rotation.x = -(left ? P.fL : P.fR);
    elbow.rotation.z = s * (left ? P.bL : P.bR); elbow.rotation.x = -(left ? P.eL : P.eR);
  });
  r.head.rotation.z = P.tilt + 0.02 * Math.sin(t * 1.7);
  r.head.rotation.y = P.turn + 0.08 * Math.sin(t * 1.1);
  r.head.rotation.x = -0.06 * env.mouth;
  r.eyes.forEach((e) => e.scale.set(1, Math.max(0.08, env.blink), 1));
  r.brows.forEach((b, i) => { b.position.y = 0.32 + (happy ? 0.03 : 0) + (action === 'think' && i === 1 ? 0.07 : 0) + 0.015 * env.mouth; });
  const talking = env.mouth > 0.05;
  r.mouthOpen.visible = talking;
  r.smile.visible = !talking;
  r.mouthOpen.scale.set(1, 0.25 + 0.85 * env.mouth, 0.45);
  r.smile.scale.setScalar(happy ? 1.25 : 1);
  r.clouds.forEach((c, i) => { c.g.position.x = c.x + Math.sin(t * 0.12 + i) * 0.9; });
  present(env, r.scene, r.camera, 1.0);

  title(env, { color: '#fff', size: 82, weight: 900, stroke: { width: 10 * u, color: '#3a2a4f' }, shadow: { color: 'rgba(58,42,79,0.35)', x: 0, y: 8 * u } });
  list(env, {
    family: SANS, color: '#3a2a4f', size: 40, weight: 700,
    row: (c, x, y, w, h, i) => {
      c.fillStyle = 'rgba(58,42,79,0.22)'; rr(c, x, y + 8 * u, w, h, h / 2); c.fill();
      c.fillStyle = 'rgba(255,248,236,0.97)'; rr(c, x, y, w, h, h / 2); c.fill();
      c.fillStyle = ['#ff7a59', '#2fa39a', '#ffb703', '#7b6fe0', '#e4572e', '#3f5bbd'][i % 6];
      c.beginPath(); c.arc(x + h * 0.52, y + h / 2, h * 0.24, 0, 7); c.fill();
    },
  });
}
