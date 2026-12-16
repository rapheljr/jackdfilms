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

export function createToonMat(color, opts = {}) {
  const { roughness = 0.78, metalness = 0.04, ...rest } = opts;
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...rest,
  });
}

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

export function addInkOutline(mesh, width = 0.010, color = 0x1b1e28) {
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
  { outline = 0.008, castShadow = true, receiveShadow = true, matOpts = {}, outlineColor = 0x1b1e28 } = {}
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

export function makeCanvasTexture(w, h, drawFn, repeatX = 1, repeatY = 1) {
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

export function createTeakPicnicTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#c1844b";
    ctx.fillRect(0, 0, w, h);
    const planks = 7;
    const ph = h / planks;
    const tones = ["#c88c53", "#ba7c44", "#cf945c", "#b67841", "#c5884f"];
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = tones[i % tones.length];
      ctx.fillRect(0, i * ph + 2, w, ph - 4);
      // Warm plank gap + bevel
      ctx.strokeStyle = "#6c3f1d";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, i * ph);
      ctx.lineTo(w, i * ph);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255,224,180,0.22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, i * ph + 4);
      ctx.lineTo(w, i * ph + 4);
      ctx.stroke();

      // Longitudinal wood grain
      ctx.strokeStyle = "rgba(86,44,18,0.18)";
      ctx.lineWidth = 2;
      for (let g = 0; g < 6; g++) {
        const y = i * ph + 10 + ((g * 13 + i * 7) % Math.max(12, ph - 18));
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.3, y + 4, w * 0.65, y - 5, w, y + 2);
        ctx.stroke();
      }
      // Screw/nail dots on table battens
      for (const sx of [64, 448]) {
        ctx.fillStyle = "#5c4d43";
        ctx.beginPath();
        ctx.arc(sx, i * ph + ph * 0.5, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, 1, 1);
}

export function createPlywoodTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#dfb578";
    ctx.fillRect(0, 0, w, h);
    const rng = makeRng(219);
    for (let i = 0; i < 42; i++) {
      ctx.strokeStyle = i % 2 === 0 ? "rgba(165,112,56,0.16)" : "rgba(255,240,210,0.16)";
      ctx.lineWidth = 3 + rng() * 4;
      const y = (i / 42) * h;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.35, y + (rng() - 0.5) * 14, w * 0.7, y + (rng() - 0.5) * 14, w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(110,70,32,0.45)";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
  });
}

export function createPaverPatioTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#8f6f58";
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const cols = 4;
    const rw = w / cols;
    const rh = h / rows;
    const bricks = ["#ad7a5d", "#a16e53", "#b88466", "#9a684d"];
    const rng = makeRng(912);
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (rw * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = bricks[Math.floor(rng() * bricks.length)];
        ctx.fillRect(c * rw + off + 3, r * rh + 3, rw - 6, rh - 6);
        ctx.fillStyle = "rgba(255,220,195,0.16)";
        ctx.fillRect(c * rw + off + 5, r * rh + 5, rw - 10, 6);
      }
    }
  }, 5, 5);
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
  }, 10, 10);
}

export function createWallPlasterTexture(baseHex = "#f1e4ca") {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    const rng = makeRng(311);
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(60,45,30,0.045)";
      ctx.beginPath();
      ctx.arc(rng() * w, rng() * h, 14 + rng() * 35, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2, 2);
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

// Warm Kerala terracotta laterite-stone / plastered compound wall (മതിൽ)
export function createLateriteWallTexture() {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = "#dfd2bc";
    ctx.fillRect(0, 0, w, h);
    // Lower weathered stone/laterite dado band
    ctx.fillStyle = "#b86446";
    ctx.fillRect(0, h * 0.42, w, h * 0.58);
    const cols = 6;
    const rows = 3;
    const bw = w / cols;
    const bh = (h * 0.58) / rows;
    const rng = makeRng(707);
    const tones = ["#b35b3d", "#c16b4c", "#a85236", "#bf6748"];
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = tones[Math.floor(rng() * tones.length)];
        ctx.fillRect(c * bw + off + 3, h * 0.42 + r * bh + 3, bw - 6, bh - 6);
      }
    }
    // Subtle tropical moss patina along base & plaster drip
    const grad = ctx.createLinearGradient(0, h * 0.78, 0, h);
    grad.addColorStop(0, "rgba(52,82,42,0)");
    grad.addColorStop(1, "rgba(48,78,38,0.38)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
    // Horizontal divider band
    ctx.fillStyle = "#c9baa0";
    ctx.fillRect(0, h * 0.39, w, 10);
  }, 5, 1);
}

// Woven cane rattan pattern for classic Kerala veranda armchairs (ചാരുക്കസേര / rattan)
export function createCaneWeaveTexture() {
  return makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#d9b377";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#8c612c";
    ctx.lineWidth = 4;
    for (let i = -h; i < w + h; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.moveTo(i, h);
      ctx.lineTo(i + h, 0);
      ctx.stroke();
    }
  }, 2, 2);
}

// Traditional Kerala / South-Indian Athangudi patterned mandala floor tile / dhurrie carpet (for Optical-Flow!)
export function createAthangudiMosaicTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#f2e5cf";
    ctx.fillRect(0, 0, w, h);
    const cells = 2;
    const cs = w / cells;
    for (let gx = 0; gx < cells; gx++) {
      for (let gy = 0; gy < cells; gy++) {
        const cx = gx * cs + cs * 0.5;
        const cy = gy * cs + cs * 0.5;
        // Terracotta corner quadrants
        ctx.fillStyle = "#bf4d32";
        ctx.fillRect(gx * cs + 6, gy * cs + 6, cs - 12, cs - 12);
        // Cream inner diamond
        ctx.fillStyle = "#f6ebd6";
        ctx.beginPath();
        ctx.moveTo(cx, gy * cs + 14);
        ctx.lineTo((gx + 1) * cs - 14, cy);
        ctx.lineTo(cx, (gy + 1) * cs - 14);
        ctx.lineTo(gx * cs + 14, cy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#1d2638";
        ctx.lineWidth = 4;
        ctx.stroke();
        // 8-petal indigo & mustard floral mandala in center (crisp features for optical-flow tracking!)
        for (let p = 0; p < 8; p++) {
          const a = (p / 8) * Math.PI * 2;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(a);
          ctx.fillStyle = p % 2 === 0 ? "#255d87" : "#2f7a68";
          ctx.beginPath();
          ctx.ellipse(38, 0, 28, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#192030";
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.restore();
        }
        // Bright mustard core medallion
        ctx.fillStyle = "#edb13a";
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#bf4d32";
        ctx.beginPath();
        ctx.arc(cx, cy, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, 2.5, 2.5);
}

export function createKathakaliWallArt() {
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

// Vivid multicolor hexagonal geometric woven rug for optical-flow indoor demo! (kept for v1/v2 compatibility)
export function createHexRugTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#2b3248";
    ctx.fillRect(0, 0, w, h);
    const palettes = [
      ["#d94e34", "#f3b340", "#3a8f9b", "#f4ecd8"],
      ["#2a628f", "#f3b340", "#e66b4c", "#fbf3e4"],
      ["#4f8e5b", "#e8a838", "#c84632", "#263650"],
    ];
    const r = 46;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    let idx = 0;
    for (let col = -1; col < w / dx + 2; col++) {
      for (let row = -1; row < h / dy + 2; row++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
        const pal = palettes[(col + row * 2 + 100) % palettes.length];
        for (let ring = 0; ring < 4; ring++) {
          const rad = r * (1 - ring * 0.24);
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const px = cx + Math.cos(a) * rad;
            const py = cy + Math.sin(a) * rad;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = pal[ring];
          ctx.fill();
          ctx.strokeStyle = "#181d2c";
          ctx.lineWidth = ring === 0 ? 5 : 2.5;
          ctx.stroke();
        }
        idx++;
      }
    }
  }, 1.5, 1.5);
}

export function createTileFloorTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#e8dcc6";
    ctx.fillRect(0, 0, w, h);
    const s = w / 2;
    ctx.strokeStyle = "#bfae93";
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, s, s);
    ctx.strokeRect(s, 0, s, s);
    ctx.strokeRect(0, s, s, s);
    ctx.strokeRect(s, s, s, s);
  }, 6, 6);
}

export function createPcbTexture(isBrain = true) {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = isBrain ? "#268247" : "#242a38";
    ctx.fillRect(0, 0, w, h);

    // Subtle PCB fiberglass weave & copper trace network
    ctx.strokeStyle = isBrain ? "#3bb668" : "#3a4358";
    ctx.lineWidth = 6;
    for (let i = 36; i < 476; i += 34) {
      ctx.beginPath();
      ctx.moveTo(28, i);
      ctx.lineTo(148, i);
      ctx.lineTo(186, i + 20);
      ctx.lineTo(484, i + 20);
      ctx.stroke();
    }
    ctx.strokeStyle = isBrain ? "#54d382" : "#55617c";
    ctx.lineWidth = 3;
    for (let i = 54; i < 460; i += 68) {
      ctx.beginPath();
      ctx.moveTo(i, 28);
      ctx.lineTo(i, 160);
      ctx.lineTo(i + 24, 210);
      ctx.lineTo(i + 24, 484);
      ctx.stroke();
    }

    // Gold plated thru-hole solder pads & corner mounting rings
    ctx.fillStyle = "#f4c44e";
    for (let i = 58; i <= 454; i += 44) {
      for (const px of [28, w - 28]) {
        ctx.beginPath();
        ctx.arc(px, i, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#192028";
        ctx.beginPath();
        ctx.arc(px, i, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f4c44e";
      }
    }
    for (const cx of [44, w - 44]) {
      for (const cy of [44, h - 44]) {
        ctx.strokeStyle = "#f4c44e";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Crisp silkscreen borders & markings
    ctx.strokeStyle = "#eafaf0";
    ctx.lineWidth = 5;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = "#f6fff9";
    ctx.font = "bold 24px monospace";
    if (isBrain) {
      ctx.fillText("SDA   SCL   5V   GND", 112, 54);
      ctx.fillText("TX1  RX1  BOOT", 148, 474);
    } else {
      ctx.fillText("4-IN-1  ESC  45A", 142, 52);
      ctx.fillText("M1  M2  M3  M4", 154, 474);
    }
  });
}

export function createLipoLabelTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#f5f8ff";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2668c9";
    ctx.fillRect(0, 0, w, 58);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("4S LiPo", 22, 38);
    ctx.fillStyle = "#1a2030";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("1500mAh", 22, 110);
    ctx.fillStyle = "#d94e34";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("14.8V  100C", 22, 152);
  });
}

export function createTxScreenTexture() {
  return makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = "#2b4257";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#8ce4ff";
    ctx.fillRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = "#182838";
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = "#132232";
    ctx.font = "bold 20px monospace";
    ctx.fillText("LINK: OK  14.8V", 24, 46);
    ctx.fillRect(24, 64, 92, 16);
    ctx.fillRect(138, 64, 92, 16);
    ctx.fillStyle = "#32b86d";
    ctx.fillRect(28, 68, 66, 8);
  });
}

// Create a curved 3D arrow arc mesh around Y axis (for rotation/torque indicators!)
export function createCurvedArrowMesh(radius, arcAngle, color, { tubeR = 0.022, yOffset = 0 } = {}) {
  const group = new THREE.Group();
  const pts = [];
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * arcAngle;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, yOffset, Math.sin(a) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 20, tubeR, 8, false);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 });
  const tube = new THREE.Mesh(tubeGeo, mat);
  group.add(tube);

  const endPt = pts[pts.length - 1];
  const prevPt = pts[pts.length - 2];
  const dir = new THREE.Vector3().subVectors(endPt, prevPt).normalize();
  const coneGeo = new THREE.ConeGeometry(tubeR * 2.5, tubeR * 5.2, 10);
  const cone = new THREE.Mesh(coneGeo, mat);
  cone.position.copy(endPt);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  group.add(cone);

  group.userData.mat = mat;
  return group;
}

// Straight bold thrust/force arrow mesh (+Y direction by default)
export function createStraightArrowMesh(length = 0.45, color = 0xff9224, radius = 0.026) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
  const shaftLen = length * 0.68;
  const headLen = length * 0.32;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, shaftLen, 10), mat);
  shaft.position.y = shaftLen * 0.5;
  group.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.35, headLen, 10), mat);
  head.position.y = shaftLen + headLen * 0.5;
  group.add(head);
  group.userData.mat = mat;
  return group;
}
