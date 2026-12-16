// Flocked instanced Pip rig (ported from Lemo-Opuscar pip-simulation/demo/blob.js)
import * as THREE from 'three';
import { PALETTE } from './palette.js';

export const EXPR = { neutral: 0, happy: 1, surprised: 2, sad: 3, determined: 4 };

const BODY = (() => {
  const g = new THREE.SphereGeometry(0.36, 26, 20), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > 0) { const u = y / 0.36; x *= 1 - 0.1 * u * u; z *= 1 - 0.1 * u * u; }
    else { const u = -y / 0.36; x *= 1 + 0.08 * (1 - u * u); z *= 1 + 0.08 * (1 - u * u); y *= 0.82; }
    y += 0.36 * 0.82;
    const h = Math.max(0, y) / 0.655;
    x *= 1 + 0.015 * Math.sin(h * Math.PI);
    z *= 1 + 0.015 * Math.sin(h * Math.PI);
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
})();

const TUFT = (() => {
  const g = new THREE.ConeGeometry(0.06, 0.14, 12);
  g.translate(0, 0.06, 0);
  return g;
})();

const SPH = new THREE.SphereGeometry(1, 14, 10);
const ARC = new THREE.TorusGeometry(0.055, 0.015, 8, 16, Math.PI * 0.82);

const FUZZ = mat => {
  mat.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <dithering_fragment>',
      'float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0), 2.4);'
      + 'gl_FragColor.rgb += gl_FragColor.rgb * 0.32 * rim + 0.04 * rim;\n'
      + '#include <dithering_fragment>'
    );
  };
};

export function makeMats(tag = 'G') {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, sheen: 1.0, sheenRoughness: 0.65, sheenColor: new THREE.Color(0xffffff) });
  FUZZ(m);
  m.customProgramCacheKey = () => 'mochi_' + tag;
  const dark = new THREE.MeshBasicMaterial({ color: PALETTE.ink });
  const white = new THREE.MeshBasicMaterial({ color: PALETTE.glint });
  const cheek = new THREE.MeshBasicMaterial({ color: PALETTE.cheek, transparent: true, opacity: 0.55 });
  return { body: m, dark, white, cheek };
}

function shadowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), rd = g.createRadialGradient(64, 64, 6, 64, 64, 60);
  rd.addColorStop(0, 'rgba(38,42,59,.42)');
  rd.addColorStop(0.55, 'rgba(38,42,59,.14)');
  rd.addColorStop(1, 'rgba(38,42,59,0)');
  g.fillStyle = rd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();

export class Crowd {
  constructor(scene, max, mats) {
    this.max = max;
    const im = (g, m, n = max, sh = true) => {
      const k = new THREE.InstancedMesh(g, m, n);
      k.castShadow = sh; k.receiveShadow = sh; k.frustumCulled = false;
      k.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(k);
      return k;
    };
    const shM = new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, opacity: 0.9 });
    this.sh = im(new THREE.PlaneGeometry(1, 1), shM, max, false);
    this.body = im(BODY, mats.body);
    this.tuft = im(TUFT, mats.body);
    const nf = (g, m, n) => im(g, m, n, false);
    this.eye = nf(SPH, mats.dark, max * 2);
    this.glint = nf(SPH, mats.white, max * 2);
    this.brow = nf(SPH, mats.dark, max * 2);
    this.cheek = nf(SPH, mats.cheek, max * 2);
    this.mouth = nf(SPH, mats.dark, max);
    this.arc = nf(ARC, mats.dark, max * 2);
    this.n = 0;
  }

  reset() {
    this.n = 0; this.ne = 0; this.ng = 0; this.nb = 0; this.nc = 0; this.nm = 0; this.na = 0;
  }

  done() {
    for (const k of ['sh', 'body', 'tuft']) {
      this[k].count = this.n;
      this[k].instanceMatrix.needsUpdate = true;
      if (this[k].instanceColor) this[k].instanceColor.needsUpdate = true;
    }
    this.eye.count = this.ne; this.eye.instanceMatrix.needsUpdate = true;
    this.glint.count = this.ng; this.glint.instanceMatrix.needsUpdate = true;
    this.brow.count = this.nb; this.brow.instanceMatrix.needsUpdate = true;
    this.cheek.count = this.nc; this.cheek.instanceMatrix.needsUpdate = true;
    this.mouth.count = this.nm; this.mouth.instanceMatrix.needsUpdate = true;
    this.arc.count = this.na; this.arc.instanceMatrix.needsUpdate = true;
  }

  add(p) {
    const i = this.n++;
    if (i >= this.max) return;
    const sc = p.scale || 1, sxz = p.scaleXZ ?? 1, sy = p.scaleY ?? 1, k = sc * sxz;
    const yaw = p.yaw || 0, cy = Math.cos(yaw), s = Math.sin(yaw);
    const pitch = p.pitch || 0, roll = p.roll || 0, y = p.y || 0;
    const x = p.x || 0, z = p.z || 0;
    const fk = p.faceK ?? 1;

    _q.setFromEuler(_e.set(-Math.PI / 2, 0, 0));
    const sw = (1.15 - Math.min(0.45, y * 0.45)) * sc * sxz;
    _m.compose(_p.set(x, 0.004, z), _q, _s.set(sw, sw, 1));
    this.sh.setMatrixAt(i, _m);

    _q.setFromEuler(_e.set(pitch, yaw, roll, 'YXZ'));
    _m.compose(_p.set(x, y, z), _q, _s.set(k, sc * sy, k));
    this.body.setMatrixAt(i, _m);

    if (p.col) _c.copy(p.col); else _c.set(p.color || PALETTE.team.cobalt);
    if (p.fade !== undefined && p.fade < 1) _c.lerp(new THREE.Color(PALETTE.board), 1 - p.fade);
    this.body.setColorAt(i, _c);
    this.tuft.setColorAt(i, _c);

    const wp = (lx, ly, lz) => {
      const a = lx * k, b = ly * sc * sy, c = lz * k;
      return _p.set(x + a * cy + c * s, y + b, z - a * s + c * cy);
    };
    const qy = (rx = 0, ry = 0, rz = 0) => _q.setFromEuler(_e.set(rx, yaw + ry, rz, 'YXZ'));
    const put = (mesh, idx, px, py, pz, sx, sy2, sz, rx = 0, ry = 0, rz = 0) => {
      wp(px, py, pz); qy(rx, ry, rz); _m.compose(_p, _q, _s.set(sx * fk, sy2 * fk, sz * fk));
      mesh.setMatrixAt(idx, _m);
    };

    put(this.tuft, i, 0, 0.65, -0.02, sc * sxz, sc * sy, sc * sxz, -0.25, 0, 0);

    if (fk < 0.02) return;
    const ex = p.expr ?? 0, bl = p.blink ?? 0, sq = ex === 1 && p.happySquint;
    for (const sd of [-1, 1]) {
      const X = sd * 0.115;
      if (sq || bl > 0.6) {
        put(this.arc, this.na++, X, 0.34, 0.33, sc, sc, sc, 0, 0, sq ? 0.15 : Math.PI + 0.15);
      } else {
        const es = (ex === 2 ? 1.24 : ex === 4 ? 0.9 : 1) * (1 - bl * 0.8);
        put(this.eye, this.ne++, X, 0.36, 0.325, 0.046 * sc, 0.056 * sc * es, 0.03 * sc);
        put(this.glint, this.ng++, X + 0.015, 0.376, 0.348, 0.018 * sc, 0.02 * sc * es, 0.015 * sc);
      }
      if (ex === 3 || ex === 4) {
        put(this.brow, this.nb++, X, 0.43, 0.335, 0.05 * sc, 0.014 * sc, 0.018 * sc, 0, 0, sd * (ex === 4 ? -0.35 : 0.3));
      }
      if (ex === 1) {
        put(this.cheek, this.nc++, sd * 0.18, 0.285, 0.305, 0.048 * sc, 0.026 * sc, 0.02 * sc);
      }
    }
    if (ex === 1) put(this.mouth, this.nm++, 0, 0.27, 0.345, 0.036 * sc, 0.026 * sc, 0.022 * sc);
    else if (ex === 2) put(this.mouth, this.nm++, 0, 0.27, 0.348, 0.03 * sc, 0.038 * sc, 0.025 * sc);
    else if (ex === 3) put(this.arc, this.na++, 0, 0.24, 0.34, 0.85 * sc, 0.85 * sc, 0.85 * sc, 0, 0, 0.14);
  }
}
