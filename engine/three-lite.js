// A small stand-in for the parts of three.js that the 3D styles use.
// It exists so the robot and toon styles still render when the "three" npm package is not installed,
// and so the skill can be tested offline. Names, units and the lighting model follow three.js
// (physically based light intensity, ACES tone mapping, sRGB output), so the same scene code runs on both.
// When the real three.js is installed, it is used instead.

export const REVISION = 'lite';
export const FrontSide = 0, DoubleSide = 2, NoToneMapping = 0, ACESFilmicToneMapping = 4, PCFSoftShadowMap = 2;

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

export class Color {
  constructor(v = 0xffffff) { this.set(v); }
  set(v) {
    if (v instanceof Color) { this.r = v.r; this.g = v.g; this.b = v.b; return this; }
    const n = typeof v === 'string' ? parseInt(v.replace('#', ''), 16) : v;
    this.r = toLinear(((n >> 16) & 255) / 255); this.g = toLinear(((n >> 8) & 255) / 255); this.b = toLinear((n & 255) / 255);
    return this;
  }
}

export class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z === undefined ? this.z : z; return this; }
  setScalar(s) { this.x = this.y = this.z = s; return this; }
}

export class Object3D {
  constructor() {
    this.position = new Vector3(); this.rotation = new Vector3(); this.scale = new Vector3(1, 1, 1);
    this.children = []; this.visible = true; this.castShadow = false; this.receiveShadow = false;
  }
  add(...objs) { for (const o of objs) this.children.push(o); return this; }
}
export class Group extends Object3D {}
export class Scene extends Object3D { constructor() { super(); this.background = null; } }
export class Mesh extends Object3D { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
export class PerspectiveCamera extends Object3D {
  constructor(fov = 50, aspect = 1, near = 0.1, far = 100) { super(); this.fov = fov; this.aspect = aspect; this.near = near; this.far = far; this.target = new Vector3(); }
  lookAt(x, y, z) { this.target.set(x, y, z); }
  updateProjectionMatrix() {}
}
export class HemisphereLight extends Object3D { constructor(sky = 0xffffff, ground = 0x444444, intensity = 1) { super(); this.color = new Color(sky); this.groundColor = new Color(ground); this.intensity = intensity; } }
export class AmbientLight extends Object3D { constructor(color = 0xffffff, intensity = 1) { super(); this.color = new Color(color); this.intensity = intensity; } }
export class DirectionalLight extends Object3D {
  constructor(color = 0xffffff, intensity = 1) {
    super(); this.color = new Color(color); this.intensity = intensity; this.position.set(0, 1, 0);
    this.shadow = { mapSize: new Vector3(1024, 1024), bias: 0, normalBias: 0, camera: { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 500 } };
  }
}

class Material {
  constructor(o = {}) { this.color = new Color(o.color ?? 0xffffff); this.transparent = !!o.transparent; this.opacity = o.opacity ?? 1; this.side = o.side ?? FrontSide; }
}
export class MeshBasicMaterial extends Material { constructor(o) { super(o); this.isBasic = true; } }
export class MeshStandardMaterial extends Material {
  constructor(o = {}) { super(o); this.roughness = o.roughness ?? 1; this.metalness = o.metalness ?? 0; this.emissive = new Color(o.emissive ?? 0); this.emissiveIntensity = o.emissiveIntensity ?? 1; }
}

// ---------- geometry ----------

class Attribute {
  constructor(array, itemSize) { this.array = array; this.itemSize = itemSize; this.needsUpdate = false; }
  get count() { return this.array.length / this.itemSize; }
  getX(i) { return this.array[i * 3]; } getY(i) { return this.array[i * 3 + 1]; } getZ(i) { return this.array[i * 3 + 2]; }
  setXYZ(i, x, y, z) { this.array[i * 3] = x; this.array[i * 3 + 1] = y; this.array[i * 3 + 2] = z; return this; }
}

export class BufferGeometry {
  constructor() { this.attributes = {}; this.index = null; this._p = []; this._n = []; this._i = []; }
  surface(nu, nv, fn) { // grid of (nu+1) x (nv+1) vertices; fn(u, v) returns [x, y, z, nx, ny, nz]
    const base = this._p.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const r = fn(i / nu, j / nv); this._p.push(r[0], r[1], r[2]); this._n.push(r[3], r[4], r[5]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = base + j * (nu + 1) + i; this._i.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); }
  }
  finish() {
    this.attributes.position = new Attribute(new Float32Array(this._p), 3);
    this.attributes.normal = new Attribute(new Float32Array(this._n), 3);
    this.index = { array: new Uint32Array(this._i) };
    this._p = this._n = this._i = null;
    return this;
  }
}

const TAU = Math.PI * 2;
export class SphereGeometry extends BufferGeometry {
  constructor(r = 1, ws = 32, hs = 16, phiStart = 0, phiLen = TAU, thetaStart = 0, thetaLen = Math.PI) {
    super();
    this.surface(Math.max(3, ws), Math.max(2, hs), (u, v) => {
      const p = phiStart + u * phiLen, q = thetaStart + v * thetaLen;
      const nx = -Math.cos(p) * Math.sin(q), ny = Math.cos(q), nz = Math.sin(p) * Math.sin(q);
      return [nx * r, ny * r, nz * r, nx, ny, nz];
    });
    this.finish();
  }
}
export class CylinderGeometry extends BufferGeometry {
  constructor(rt = 1, rb = 1, h = 1, seg = 32) {
    super();
    const slope = (rb - rt) / h, len = Math.hypot(1, slope);
    this.surface(seg, 1, (u, v) => { const a = u * TAU, s = Math.sin(a), c = Math.cos(a), r = rt + (rb - rt) * v; return [r * s, h / 2 - v * h, r * c, s / len, slope / len, c / len]; });
    [[rt, h / 2, 1], [rb, -h / 2, -1]].forEach(([r, y, ny]) => { if (r > 0) this.surface(seg, 1, (u, v) => { const a = u * TAU; return [r * v * Math.sin(a), y, r * v * Math.cos(a), 0, ny, 0]; }); });
    this.finish();
  }
}
export class ConeGeometry extends CylinderGeometry { constructor(r = 1, h = 1, seg = 32) { super(0, r, h, seg); } }
export class CapsuleGeometry extends BufferGeometry {
  constructor(r = 1, length = 1, capSeg = 8, radSeg = 16) {
    super();
    const rows = [];
    for (let i = 0; i <= capSeg; i++) { const a = (Math.PI / 2) * (1 - i / capSeg); rows.push([r * Math.cos(a), length / 2 + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
    for (let i = 0; i <= capSeg; i++) { const a = (-Math.PI / 2) * (i / capSeg); rows.push([r * Math.cos(a), -length / 2 + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
    this.surface(Math.max(4, radSeg), rows.length - 1, (u, v) => {
      const row = rows[Math.round(v * (rows.length - 1))], a = u * TAU;
      return [row[0] * Math.sin(a), row[1], row[0] * Math.cos(a), row[2] * Math.sin(a), row[3], row[2] * Math.cos(a)];
    });
    this.finish();
  }
}
export class TorusGeometry extends BufferGeometry {
  constructor(r = 1, tube = 0.4, radialSeg = 12, tubularSeg = 48, arc = TAU) {
    super();
    this.surface(tubularSeg, radialSeg, (u, v) => {
      const U = u * arc, V = v * TAU, cu = Math.cos(U), su = Math.sin(U), cv = Math.cos(V), sv = Math.sin(V);
      return [(r + tube * cv) * cu, (r + tube * cv) * su, tube * sv, cv * cu, cv * su, sv];
    });
    this.finish();
  }
}
export class CircleGeometry extends BufferGeometry {
  constructor(r = 1, seg = 32) { super(); this.surface(seg, 1, (u, v) => [r * v * Math.cos(u * TAU), r * v * Math.sin(u * TAU), 0, 0, 0, 1]); this.finish(); }
}
export class PlaneGeometry extends BufferGeometry {
  constructor(w = 1, h = 1, ws = 1, hs = 1) { super(); this.surface(ws, hs, (u, v) => [(u - 0.5) * w, (0.5 - v) * h, 0, 0, 0, 1]); this.finish(); }
}
export class BoxGeometry extends BufferGeometry {
  constructor(w = 1, h = 1, d = 1, ws = 1, hs = 1, ds = 1) {
    super();
    this.surface(ds, hs, (u, v) => [w / 2, (0.5 - v) * h, (0.5 - u) * d, 1, 0, 0]);
    this.surface(ds, hs, (u, v) => [-w / 2, (0.5 - v) * h, (u - 0.5) * d, -1, 0, 0]);
    this.surface(ws, ds, (u, v) => [(u - 0.5) * w, h / 2, (v - 0.5) * d, 0, 1, 0]);
    this.surface(ws, ds, (u, v) => [(u - 0.5) * w, -h / 2, (0.5 - v) * d, 0, -1, 0]);
    this.surface(ws, hs, (u, v) => [(u - 0.5) * w, (0.5 - v) * h, d / 2, 0, 0, 1]);
    this.surface(ws, hs, (u, v) => [(0.5 - u) * w, (0.5 - v) * h, -d / 2, 0, 0, -1]);
    this.finish();
  }
}

// ---------- matrices (column-major, like WebGL) ----------

const IDENTITY = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function compose(p, e, s) { // translation * rotation (three.js "XYZ" Euler order) * scale
  const a = Math.cos(e.x), b = Math.sin(e.x), c = Math.cos(e.y), d = Math.sin(e.y), f = Math.cos(e.z), g = Math.sin(e.z);
  return new Float32Array([
    c * f * s.x, (b * d * f + a * g) * s.x, (b * g - a * d * f) * s.x, 0,
    -c * g * s.y, (a * f - b * d * g) * s.y, (b * f + a * d * g) * s.y, 0,
    d * s.z, -b * c * s.z, a * c * s.z, 0,
    p.x, p.y, p.z, 1,
  ]);
}
function perspective(fov, aspect, n, f) {
  const t = 1 / Math.tan((fov * Math.PI) / 360);
  return new Float32Array([t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);
}
function ortho(l, r, b, t, n, f) {
  return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]);
}
function view(eye, target) {
  let zx = eye.x - target.x, zy = eye.y - target.y, zz = eye.z - target.z;
  const zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
  let xx = zz, xz = -zx; const xl = Math.hypot(xx, xz);
  if (xl < 1e-6) { xx = 1; xz = 0; } else { xx /= xl; xz /= xl; }
  const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
  return new Float32Array([xx, yx, zx, 0, 0, yy, zy, 0, xz, yz, zz, 0, -(xx * eye.x + xz * eye.z), -(yx * eye.x + yy * eye.y + yz * eye.z), -(zx * eye.x + zy * eye.y + zz * eye.z), 1]);
}
function normalMatrix(m) { // inverse transpose of the upper 3x3 (columns = cross products of the other two)
  const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
  return new Float32Array([e * i - f * h, f * g - d * i, d * h - e * g, h * c - i * b, i * a - g * c, g * b - h * a, b * f - c * e, c * d - a * f, a * e - b * d]);
}

// ---------- shaders ----------

const VERT = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
uniform mat4 model, viewProj, lightVP;
uniform mat3 normalMat;
out vec3 vN, vW;
out vec4 vL;
void main() {
  vec4 w = model * vec4(position, 1.0);
  vW = w.xyz; vN = normalMat * normal; vL = lightVP * w;
  gl_Position = viewProj * w;
}`;

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vN, vW;
in vec4 vL;
uniform vec3 color, emissive, eye, sky, ground;
uniform vec3 lightDir[3], lightColor[3];
uniform float roughness, metalness, opacity, exposure, bias, texel;
uniform bool basic, doubleSided, receive;
uniform int tone;
uniform sampler2DShadow shadowMap;
out vec4 outColor;

vec3 aces(vec3 c) {
  const mat3 inM = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 outM = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  c = inM * (c * exposure / 0.6);
  vec3 a = c * (c + 0.0245786) - 0.000090537;
  vec3 b = c * (0.983729 * c + 0.4329510) + 0.238081;
  return clamp(outM * (a / b), 0.0, 1.0);
}
float shadowAmount() {
  vec3 p = vL.xyz / vL.w * 0.5 + 0.5;
  if (!receive || p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  float s = 0.0;
  for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) s += texture(shadowMap, vec3(p.xy + vec2(float(x), float(y)) * texel, p.z - bias));
  return s / 25.0;
}
void main() {
  vec3 c = color;
  if (!basic) {
    vec3 N = normalize(vN);
    if (doubleSided && !gl_FrontFacing) N = -N;
    vec3 V = normalize(eye - vW);
    vec3 irr = mix(ground, sky, N.y * 0.5 + 0.5);
    vec3 spec = vec3(0.0);
    float power = exp2(9.0 * (1.0 - roughness) + 1.0);
    float sh = shadowAmount();
    for (int i = 0; i < 3; i++) {
      float nl = max(dot(N, lightDir[i]), 0.0) * (i == 0 ? sh : 1.0);
      irr += lightColor[i] * nl;
      vec3 H = normalize(lightDir[i] + V);
      spec += lightColor[i] * nl * pow(max(dot(N, H), 0.0), power) * (power + 8.0) / 25.13;
    }
    vec3 f0 = mix(vec3(0.04), color, metalness);
    c = color * (1.0 - 0.6 * metalness) * irr / 3.14159 + spec * f0 + emissive;
  }
  if (tone == 4) c = aces(c);
  c = clamp(c, 0.0, 1.0);
  vec3 s = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  outColor = vec4(s * opacity, opacity);
}`;

const DEPTH_VERT = `#version 300 es
layout(location=0) in vec3 position;
uniform mat4 mvp;
void main() { gl_Position = mvp * vec4(position, 1.0); }`;
const DEPTH_FRAG = `#version 300 es
precision highp float;
void main() {}`;

function program(gl, vs, fs) {
  const compile = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('program: ' + gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const raw = gl.getActiveUniform(p, i).name; u[raw.replace('[0]', '')] = gl.getUniformLocation(p, raw); }
  return { p, u };
}

// ---------- renderer ----------

export class WebGLRenderer {
  constructor(o = {}) {
    this.domElement = o.canvas || document.createElement('canvas');
    const gl = this.domElement.getContext('webgl2', { antialias: o.antialias !== false, alpha: !!o.alpha, premultipliedAlpha: true, preserveDrawingBuffer: !!o.preserveDrawingBuffer });
    if (!gl) throw new Error('WebGL2 is not available in this browser');
    this.gl = gl;
    this.shadowMap = { enabled: false, type: 0 };
    this.toneMapping = 0; this.toneMappingExposure = 1;
    this.main = program(gl, VERT, FRAG); this.depth = program(gl, DEPTH_VERT, DEPTH_FRAG);
    this.buffers = new WeakMap();
    this.shadowSize = 0; this.shadowTex = null; this.shadowFbo = null;
  }
  setPixelRatio() {}
  setSize(w, h) { this.domElement.width = w; this.domElement.height = h; }
  dispose() {}

  geometry(geo) {
    let b = this.buffers.get(geo);
    if (b) return b;
    const gl = this.gl;
    b = { vao: gl.createVertexArray(), count: geo.index.array.length };
    gl.bindVertexArray(b.vao);
    [[geo.attributes.position.array, 0], [geo.attributes.normal.array, 1]].forEach(([arr, loc]) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.index.array, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.buffers.set(geo, b);
    return b;
  }

  ensureShadow(size) {
    const gl = this.gl;
    if (this.shadowSize === size) return;
    this.shadowSize = size;
    this.shadowTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, size, size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.shadowFbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowTex, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  render(scene, camera) {
    const gl = this.gl, W = this.domElement.width, H = this.domElement.height;
    const items = [], lights = { hemi: null, ambient: [], dir: [] };
    const walk = (o, parent) => {
      if (!o.visible) return;
      const world = parent ? mul(parent, compose(o.position, o.rotation, o.scale)) : compose(o.position, o.rotation, o.scale);
      if (o instanceof Mesh) items.push({ o, world });
      else if (o instanceof HemisphereLight) lights.hemi = o;
      else if (o instanceof AmbientLight) lights.ambient.push(o);
      else if (o instanceof DirectionalLight) lights.dir.push(o);
      for (const c of o.children) walk(c, world);
    };
    for (const c of scene.children) walk(c, null);
    lights.dir.sort((a, b) => Number(b.castShadow) - Number(a.castShadow));
    const key = lights.dir[0];
    const useShadow = this.shadowMap.enabled && key && key.castShadow;
    const size = key ? key.shadow.mapSize.x : 1024;
    this.ensureShadow(useShadow ? size : 4);

    let lightVP = IDENTITY();
    if (useShadow) { // depth pass from the key light
      const lc = key.shadow.camera;
      lightVP = mul(ortho(lc.left, lc.right, lc.bottom, lc.top, lc.near, lc.far), view(key.position, new Vector3(0, 0, 0)));
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo);
      gl.viewport(0, 0, size, size); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.colorMask(false, false, false, false);
      gl.useProgram(this.depth.p);
      for (const { o, world } of items) {
        if (!o.castShadow || (o.material.transparent && o.material.opacity < 0.5)) continue;
        gl.uniformMatrix4fv(this.depth.u.mvp, false, mul(lightVP, world));
        const b = this.geometry(o.geometry); gl.bindVertexArray(b.vao); gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_INT, 0);
      }
      gl.colorMask(true, true, true, true);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    const bg = scene.background;
    if (bg) { const lin = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055); gl.clearColor(lin(bg.r), lin(bg.g), lin(bg.b), 1); } else gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);

    const vp = mul(perspective(camera.fov, camera.aspect, camera.near, camera.far), view(camera.position, camera.target));
    const u = this.main.u;
    gl.useProgram(this.main.p);
    gl.uniformMatrix4fv(u.viewProj, false, vp); gl.uniformMatrix4fv(u.lightVP, false, lightVP);
    gl.uniform3f(u.eye, camera.position.x, camera.position.y, camera.position.z);
    const sky = [0, 0, 0], ground = [0, 0, 0];
    if (lights.hemi) { const h = lights.hemi; ['r', 'g', 'b'].forEach((k, i) => { sky[i] = h.color[k] * h.intensity; ground[i] = h.groundColor[k] * h.intensity; }); }
    lights.ambient.forEach((a) => ['r', 'g', 'b'].forEach((k, i) => { sky[i] += a.color[k] * a.intensity; ground[i] += a.color[k] * a.intensity; }));
    gl.uniform3fv(u.sky, sky); gl.uniform3fv(u.ground, ground);
    const dirs = new Float32Array(9), cols = new Float32Array(9);
    for (let i = 0; i < 3; i++) {
      const L = lights.dir[i];
      if (!L) { dirs.set([0, 1, 0], i * 3); continue; }
      const l = Math.hypot(L.position.x, L.position.y, L.position.z) || 1;
      dirs.set([L.position.x / l, L.position.y / l, L.position.z / l], i * 3);
      cols.set([L.color.r * L.intensity, L.color.g * L.intensity, L.color.b * L.intensity], i * 3);
    }
    gl.uniform3fv(u.lightDir, dirs); gl.uniform3fv(u.lightColor, cols);
    gl.uniform1f(u.exposure, this.toneMappingExposure); gl.uniform1i(u.tone, this.toneMapping);
    gl.uniform1f(u.bias, 0.0022); gl.uniform1f(u.texel, 1 / Math.max(this.shadowSize, 1));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shadowTex); gl.uniform1i(u.shadowMap, 0);

    const draw = ({ o, world }) => {
      const m = o.material;
      gl.uniformMatrix4fv(u.model, false, world); gl.uniformMatrix3fv(u.normalMat, false, normalMatrix(world));
      gl.uniform3f(u.color, m.color.r, m.color.g, m.color.b);
      const em = m.emissive ? m.emissiveIntensity : 0;
      gl.uniform3f(u.emissive, m.emissive ? m.emissive.r * em : 0, m.emissive ? m.emissive.g * em : 0, m.emissive ? m.emissive.b * em : 0);
      gl.uniform1f(u.roughness, m.roughness ?? 1); gl.uniform1f(u.metalness, m.metalness ?? 0); gl.uniform1f(u.opacity, m.opacity);
      gl.uniform1i(u.basic, m.isBasic ? 1 : 0); gl.uniform1i(u.doubleSided, m.side === DoubleSide ? 1 : 0);
      gl.uniform1i(u.receive, useShadow && o.receiveShadow ? 1 : 0);
      const b = this.geometry(o.geometry); gl.bindVertexArray(b.vao); gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_INT, 0);
    };
    gl.disable(gl.BLEND);
    items.filter((i) => !i.o.material.transparent).forEach(draw);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const dist = (i) => (i.world[12] - camera.position.x) ** 2 + (i.world[13] - camera.position.y) ** 2 + (i.world[14] - camera.position.z) ** 2;
    items.filter((i) => i.o.material.transparent).sort((a, b) => dist(b) - dist(a)).forEach(draw);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
}
