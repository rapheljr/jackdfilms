import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function clamp(v, lo = 0, hi = 1) {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

export function easeOutBack(t) {
  const x = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function invLerp(a, b, v) {
  return clamp((v - a) / (b - a), 0, 1);
}

// Deterministic seeded PRNG (Mulberry32)
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Stylized smooth-shaded material calibrated for sunlit NPR Blender/Pixar clay feel
export function createToonMat(color, opts = {}) {
  const { roughness = 0.78, metalness = 0.04, ...rest } = opts;
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...rest,
  });
}

// View-uniform vertex-normal extruded outline (never distorts non-uniform boxes/cylinders!)
const _outlineMatCache = new Map();
function getOutlineMat(width, color) {
  const key = `${width.toFixed(4)}_${color}`;
  if (_outlineMatCache.has(key)) return _outlineMatCache.get(key);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uWidth: { value: width },
      uColor: { value: new THREE.Color(color) },
    },
    vertexShader: `
      uniform float uWidth;
      void main() {
        vec3 pos = position + normalize(normal) * uWidth;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
  });
  _outlineMatCache.set(key, mat);
  return mat;
}

export function addInkOutline(mesh, width = 0.012, color = 0x1e222e) {
  const outline = new THREE.Mesh(mesh.geometry, getOutlineMat(width, color));
  outline.castShadow = false;
  outline.receiveShadow = false;
  outline.renderOrder = -1;
  mesh.add(outline);
  return outline;
}

export function addCartoonMesh(
  parent,
  geometry,
  color,
  { outline = 0.011, castShadow = true, receiveShadow = true, matOpts = {}, outlineColor = 0x1e222e } = {}
) {
  const mesh = new THREE.Mesh(geometry, createToonMat(color, matOpts));
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  if (outline > 0) addInkOutline(mesh, outline, outlineColor);
  if (parent) parent.add(mesh);
  return mesh;
}

export function roundedBox(w, h, d, r = 0.04, segs = 2) {
  const maxR = Math.min(w, h, d) * 0.45;
  return new RoundedBoxGeometry(w, h, d, segs, Math.min(r, maxR));
}

function makeCanvasTexture(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export function createWoodPlankTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#b57641";
    ctx.fillRect(0, 0, w, h);
    const planks = 8;
    const pw = w / planks;
    const tones = ["#bd7e48", "#ad6e39", "#c48650", "#b2743e"];
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = tones[i % tones.length];
      ctx.fillRect(i * pw + 2, 0, pw - 4, h);
      // Plank seam + subtle highlight lip
      ctx.strokeStyle = "#6c3f1c";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(i * pw, 0);
      ctx.lineTo(i * pw, h);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,220,175,0.22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(i * pw + 4, 0);
      ctx.lineTo(i * pw + 4, h);
      ctx.stroke();
      // Subtle wood grain waves
      ctx.strokeStyle = "rgba(92,50,20,0.18)";
      ctx.lineWidth = 2;
      for (let g = 0; g < 7; g++) {
        const y = (g * 74 + i * 29) % h;
        ctx.beginPath();
        ctx.moveTo(i * pw + 8, y);
        ctx.bezierCurveTo(i * pw + pw * 0.35, y + 14, i * pw + pw * 0.65, y + 26, (i + 1) * pw - 8, y + 42);
        ctx.stroke();
      }
      // Cross plank joints staggered
      const jy = ((i * 173 + 90) % (h - 60)) + 30;
      ctx.strokeStyle = "#6c3f1c";
      ctx.beginPath();
      ctx.moveTo(i * pw, jy);
      ctx.lineTo((i + 1) * pw, jy);
      ctx.stroke();
    }
  }, 2, 2);
}

export function createGrassGroundTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#76bf43";
    ctx.fillRect(0, 0, w, h);
    const rng = makeRng(4411);
    const patches = ["#84cc4e", "#65af38", "#91d458", "#5ca132"];
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = patches[i % patches.length];
      ctx.globalAlpha = 0.28 + rng() * 0.25;
      ctx.beginPath();
      ctx.ellipse(rng() * w, rng() * h, 18 + rng() * 48, 12 + rng() * 34, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 240; i++) {
      const gx = rng() * w;
      const gy = rng() * h;
      ctx.strokeStyle = rng() > 0.5 ? "#a2de68" : "#4b8c2a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 3, gy - 8);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 3, gy - 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, 10, 12);
}

export function createConcreteDamTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#dbd5c3";
    ctx.fillRect(0, 0, w, h);
    const rng = makeRng(808);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,245,0.16)" : "rgba(120,115,100,0.12)";
      ctx.fillRect(rng() * w, rng() * h, 24 + rng() * 55, 16 + rng() * 40);
    }
    // Clean cast concrete form grid joints
    ctx.strokeStyle = "rgba(110,104,90,0.42)";
    ctx.lineWidth = 3;
    for (let y = 0; y <= h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let x = 0; x <= w; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    // Subtle weathering moss gradient at base
    const grad = ctx.createLinearGradient(0, h * 0.72, 0, h);
    grad.addColorStop(0, "rgba(70,92,62,0)");
    grad.addColorStop(1, "rgba(62,84,54,0.34)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
  }, 1, 2);
}

export function createWaterfallTexture() {
  return makeCanvasTexture(256, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, "#6ad2f4");
    grad.addColorStop(0.5, "#9ee8ff");
    grad.addColorStop(1, "#5ec9ee");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const rng = makeRng(771);
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = rng() > 0.35 ? "rgba(255,255,255,0.58)" : "rgba(60,165,215,0.35)";
      const x = rng() * w;
      const y = rng() * h;
      const bw = 6 + rng() * 14;
      const bh = 38 + rng() * 110;
      ctx.fillRect(x, y, bw, bh);
      ctx.fillRect(x, y - h, bw, bh);
    }
  }, 1, 2);
}

export function createWallPlasterTexture(baseHex = "#4f8aa8") {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    const rng = makeRng(311);
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(20,40,60,0.045)";
      ctx.beginPath();
      ctx.arc(rng() * w, rng() * h, 14 + rng() * 35, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 2);
}

export function createKitchenCheckTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    const s = w / 2;
    ctx.fillStyle = "#f4ede0";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#cf5c39";
    ctx.fillRect(0, 0, s, s);
    ctx.fillRect(s, s, s, s);
    ctx.strokeStyle = "rgba(65,40,25,0.2)";
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, s, s);
    ctx.strokeRect(s, 0, s, s);
    ctx.strokeRect(0, s, s, s);
    ctx.strokeRect(s, s, s, s);
  }, 4, 4);
}

export function createMangaloreTileTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#c44929";
    ctx.fillRect(0, 0, w, h);
    const cols = 4;
    const rows = 4;
    const cw = w / cols;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? "#d25432" : "#b54022";
        ctx.fillRect(c * cw + 3, r * rh + 3, cw - 6, rh - 6);
        ctx.fillStyle = "rgba(255,222,175,0.22)";
        ctx.fillRect(c * cw + 10, r * rh + 6, cw * 0.3, rh - 14);
      }
    }
  }, 3, 2);
}

export function createKathakaliArtTexture() {
  return makeCanvasTexture(256, 320, (ctx, w, h) => {
    ctx.fillStyle = "#fbf0d9";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#e6a42e";
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.38, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1b2030";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = "#cc2d36";
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.38, 56, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2ea853";
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.56, 44, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.57, 44, 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.fillStyle = "#161a24";
    ctx.beginPath();
    ctx.ellipse(w * 0.42, h * 0.52, 8, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(w * 0.58, h * 0.52, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d92f32";
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.67, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function createMountainArtTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#d8eefb";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.28, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#317f60";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(w * 0.34, h * 0.36);
    ctx.lineTo(w * 0.72, h * 0.72);
    ctx.lineTo(w, h * 0.45);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#48ab7c";
    ctx.beginPath();
    ctx.moveTo(w * 0.25, h);
    ctx.lineTo(w * 0.62, h * 0.48);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  });
}

export function createClockTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = "#fcf8ee";
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1e2436";
    ctx.lineWidth = 14;
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      ctx.strokeStyle = "#1e2436";
      ctx.lineWidth = i % 3 === 0 ? 7 : 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 86, cy + Math.sin(ang) * 86);
      ctx.lineTo(cx + Math.cos(ang) * 102, cy + Math.sin(ang) * 102);
      ctx.stroke();
    }
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - 44, cy - 32);
    ctx.stroke();
    ctx.strokeStyle = "#d23f2e";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 12, cy - 72);
    ctx.stroke();
  });
}

export function createHazardPlateTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#f4c430";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#1a1f2d";
    ctx.lineWidth = 14;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = "#1a1f2d";
    ctx.beginPath();
    ctx.moveTo(w * 0.56, h * 0.16);
    ctx.lineTo(w * 0.3, h * 0.54);
    ctx.lineTo(w * 0.5, h * 0.54);
    ctx.lineTo(w * 0.42, h * 0.86);
    ctx.lineTo(w * 0.72, h * 0.46);
    ctx.lineTo(w * 0.52, h * 0.46);
    ctx.closePath();
    ctx.fill();
  });
}

export function createRugTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#31589e";
    ctx.fillRect(0, 0, w, h);
    const rings = [
      [112, "#294c88"],
      [94, "#5482cb"],
      [74, "#27477d"],
      [52, "#ecaa3c"],
      [34, "#355fa4"],
    ];
    for (const [r, c] of rings) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

// Smooth sagging catenary overhead cable with glowing traveling energy pulses!
export function createCatenaryCable(p0, p1, { sag = 0.65, radius = 0.036, color = 0x2a3140, pulseColor = 0xffbd4a, pulseCount = 4 } = {}) {
  const group = new THREE.Group();
  const mid = new THREE.Vector3().lerpVectors(p0, p1, 0.5);
  mid.y -= sag;
  const curve = new THREE.CatmullRomCurve3([p0.clone(), mid, p1.clone()]);
  const tubeGeo = new THREE.TubeGeometry(curve, 24, radius, 8, false);
  const tubeMat = createToonMat(color, { roughness: 0.6, metalness: 0.25 });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);
  tube.castShadow = true;
  group.add(tube);

  const pulseMat = new THREE.MeshBasicMaterial({ color: pulseColor });
  const pulses = [];
  for (let i = 0; i < pulseCount; i++) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(radius * 2.1, 8, 8), pulseMat);
    group.add(orb);
    pulses.push(orb);
  }

  group.userData.updatePulse = (t, speed = 0.55, heat = 0) => {
    if (heat > 0) {
      tubeMat.color.lerpColors(new THREE.Color(color), new THREE.Color(0xff5224), heat);
      tubeMat.emissive.setHex(0xff3812);
      tubeMat.emissiveIntensity = heat * 1.4;
    } else {
      tubeMat.color.setHex(color);
      tubeMat.emissive.setHex(0x000000);
      tubeMat.emissiveIntensity = 0;
    }
    for (let i = 0; i < pulses.length; i++) {
      const u = ((t * speed + i / pulses.length) % 1 + 1) % 1;
      curve.getPointAt(u, pulses[i].position);
    }
  };
  return group;
}

// Reusable 3D Jagged Electric Lightning Ribbon (for sparks, zaps, and arcs!)
export function createLightningBolt(color = 0xffe45e, radius = 0.04) {
  const group = new THREE.Group();
  const segments = 7;
  const mat = new THREE.MeshBasicMaterial({ color });
  const cylGeo = new THREE.CylinderGeometry(radius, radius, 1, 8);
  const segs = [];
  for (let i = 0; i < segments; i++) {
    const m = new THREE.Mesh(cylGeo, mat);
    group.add(m);
    segs.push(m);
  }

  group.userData.updateBolt = (p0, p1, phase, amp = 0.18, seedOffset = 0) => {
    const pts = [];
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const len = Math.max(0.01, dir.length());
    const up = Math.abs(dir.y / len) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const perpA = new THREE.Vector3().crossVectors(dir, up).normalize();
    const perpB = new THREE.Vector3().crossVectors(dir, perpA).normalize();

    for (let i = 0; i <= segments; i++) {
      const f = i / segments;
      const p = new THREE.Vector3().lerpVectors(p0, p1, f);
      if (i > 0 && i < segments) {
        const jA = Math.sin(phase * 18 + i * 3.7 + seedOffset) * amp;
        const jB = Math.cos(phase * 23 + i * 5.1 + seedOffset) * amp * 0.7;
        p.addScaledVector(perpA, jA).addScaledVector(perpB, jB);
      }
      pts.push(p);
    }

    for (let i = 0; i < segments; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const d = new THREE.Vector3().subVectors(b, a);
      const l = d.length();
      const seg = segs[i];
      seg.position.copy(a).addScaledVector(d, 0.5);
      seg.scale.set(1, Math.max(0.001, l), 1);
      seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    }
  };
  return group;
}
