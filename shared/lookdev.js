import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export function addInkOutline(mesh, scale = 1.032) {
  if (!mesh.geometry) return null;
  const outline = new THREE.Mesh(
    mesh.geometry,
    new THREE.MeshBasicMaterial({ color: 0x181c22, side: THREE.BackSide }),
  );
  outline.scale.setScalar(scale);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return outline;
}

export function addEdgeInk(mesh, thresholdDeg = 28) {
  if (!mesh.geometry) return null;
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdDeg);
  const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x181c22 }));
  mesh.add(line);
  return line;
}

export function makeRoundedShapeRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/**
 * Extrudes a 2D polygon with a twin expanded-bevel BackSide ink silhouette
 * so outer contours and internal cutouts get uniform bold ~3-4px comic borders.
 */
export function makeBoldExtrude(shape, mat, depth = 0.44, bevel = 0.02, outlineExpand = 0.044, centered = true) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  const strokeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, depth * 0.96),
    bevelEnabled: true,
    bevelThickness: bevel + outlineExpand * 0.85,
    bevelSize: bevel + outlineExpand,
    bevelSegments: 2,
  });
  if (centered) {
    geo.center();
    strokeGeo.center();
  } else {
    geo.translate(0, 0, -depth / 2);
    strokeGeo.translate(0, 0, -(depth * 0.96) / 2);
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.add(new THREE.Mesh(strokeGeo, new THREE.MeshBasicMaterial({ color: 0x181c22, side: THREE.BackSide })));
  addEdgeInk(mesh, 32);
  return mesh;
}

export function make3DArrow(colorHex, length = 1.8, headW = 0.68, shaftW = 0.24) {
  const s = new THREE.Shape();
  const hl = length * 0.44;
  const sl = length - hl;
  s.moveTo(0, shaftW / 2);
  s.lineTo(sl, shaftW / 2);
  s.lineTo(sl, headW / 2);
  s.lineTo(length, 0);
  s.lineTo(sl, -headW / 2);
  s.lineTo(sl, -shaftW / 2);
  s.lineTo(0, -shaftW / 2);
  s.closePath();
  return makeBoldExtrude(
    s,
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.36, metalness: 0.08 }),
    0.14, 0.02, 0.04, true,
  );
}

/**
 * Dual-layer cel-outlined InstancedMesh VFX spheres for combustion, gas bubbles, steam, foam, or fizz.
 */
export function makeDualBubbleInstanced(count = 48, radius = 0.11, paletteHexes = [0xffd740, 0xff9224, 0xe64526]) {
  const core = new THREE.InstancedMesh(
    new THREE.SphereGeometry(radius, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    count,
  );
  const hull = new THREE.InstancedMesh(
    new THREE.SphereGeometry(radius * 1.15, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0x181c22, side: THREE.BackSide }),
    count,
  );
  core.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  hull.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const colors = paletteHexes.map((h) => new THREE.Color(h));
  for (let i = 0; i < count; i++) {
    core.setColorAt(i, colors[i % colors.length]);
  }
  core.instanceColor.needsUpdate = true;
  return { core, hull };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function makeCutawayHatchTexture(baseHex, stripeHex, lineStep = 22, lineWidth = 4) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = stripeHex;
  ctx.lineWidth = lineWidth;
  for (let d = -256; d < 512; d += lineStep) {
    ctx.beginPath();
    ctx.moveTo(d, 0);
    ctx.lineTo(d + 256, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeWallTexture(bg = '#ddd0b3') {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 32; y < 512; y += 64) {
    for (let x = 32; x < 512; x += 64) {
      ctx.beginPath();
      ctx.arc(x, y, 6.0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(134, 120, 96, 0.40)';
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 11);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeFloorTexture(c1 = '#dfd1b4', c2 = '#dad0b6') {
  const [c, ctx] = makeCanvas(512, 512);
  const step = 128;
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      ctx.fillStyle = ((gx + gy) % 2 === 0) ? c1 : c2;
      ctx.fillRect(gx * step, gy * step, step, step);
    }
  }
  ctx.strokeStyle = 'rgba(148, 134, 108, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _glbCache = new Map();
const _gltfLoader = new GLTFLoader();

/**
 * Loads and caches a Kenney CC0 / custom .glb prop, normalizes scale & floor grounding,
 * overrides material styling to match studio NPR lookdev, and applies uniform normal-extruded ink outlines.
 */
export async function loadStyledGLB(
  url,
  {
    targetHeight = null,
    groundY = 0,
    centerXZ = true,
    outlineWidth = 0.014,
    edgeInk = true,
    tintHex = null,
    colorMap = null,
    roughness = 0.72,
    metalness = 0.06,
    castShadow = true,
    receiveShadow = true,
  } = {},
) {
  if (!_glbCache.has(url)) {
    _glbCache.set(url, _gltfLoader.loadAsync(url));
  }
  const gltf = await _glbCache.get(url);
  const root = gltf.scene.clone(true);

  const outlineMat = outlineWidth > 0
    ? new THREE.ShaderMaterial({
        side: THREE.BackSide,
        polygonOffset: true,
        polygonOffsetFactor: 2,
        polygonOffsetUnits: 2,
        uniforms: { uWidth: { value: outlineWidth }, uColor: { value: new THREE.Color(0x181c22) } },
        vertexShader: `
          uniform float uWidth;
          void main() {
            vec3 pos = position + normalize(normal) * uWidth;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          void main() { gl_FragColor = vec4(uColor, 1.0); }
        `,
      })
    : null;

  const toOutline = [];
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = castShadow;
    obj.receiveShadow = receiveShadow;

    if (obj.material) {
      const mat = obj.material.clone();
      if (colorMap && mat.name && colorMap[mat.name] !== undefined) {
        mat.color.set(colorMap[mat.name]);
      } else if (tintHex !== null && 'color' in mat) {
        mat.color.multiply(new THREE.Color(tintHex));
      }
      if ('roughness' in mat) mat.roughness = roughness;
      if ('metalness' in mat) mat.metalness = metalness;
      obj.material = mat;
    }
    if ((outlineMat || edgeInk) && obj.geometry) {
      toOutline.push(obj);
    }
  });

  for (const mesh of toOutline) {
    if (outlineMat) {
      const hull = new THREE.Mesh(mesh.geometry, outlineMat);
      hull.castShadow = false;
      hull.receiveShadow = false;
      mesh.add(hull);
    }
    if (edgeInk) {
      addEdgeInk(mesh, 28);
    }
  }

  // Normalize scale and ground neatly, compensating outline uWidth for model scale
  if (targetHeight !== null) {
    const box0 = new THREE.Box3().setFromObject(root);
    const size0 = new THREE.Vector3();
    box0.getSize(size0);
    if (size0.y > 1e-4) {
      const scaleFactor = targetHeight / size0.y;
      root.scale.multiplyScalar(scaleFactor);
      if (outlineMat) outlineMat.uniforms.uWidth.value = outlineWidth / scaleFactor;
    }
  }
  const box = new THREE.Box3().setFromObject(root);
  const center = new THREE.Vector3();
  box.getCenter(center);
  if (centerXZ) {
    root.position.x -= center.x;
    root.position.z -= center.z;
  }
  root.position.y += groundY - box.min.y;
  return root;
}

/**
 * Stylized 2D-in-3D thick-inked character card (cast/figure style) lit by the scene
 * with live face expression updates (`neutral`, `shocked`, `happy`, `angry`, `blink`).
 */
export function makeCharacterCard({
  shirtHex = '#2c6fb8',
  munduHex = '#f5f1e6',
  skinHex = '#c9885b',
  hairHex = '#1d1f26',
  height = 1.65,
  expression = 'neutral',
} = {}) {
  const [c, ctx] = makeCanvas(256, 420);

  const draw = (expr, mouthOpen = 0) => {
    ctx.clearRect(0, 0, 256, 420);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const strokeW = 11;

    // Legs & Mundu / Trousers bottom (feet pinned at y=408)
    ctx.fillStyle = munduHex;
    ctx.strokeStyle = '#181c22';
    ctx.lineWidth = strokeW;
    ctx.beginPath();
    ctx.roundRect(84, 245, 88, 132, 16);
    ctx.fill();
    ctx.stroke();

    // Sandals / feet
    ctx.fillStyle = '#3a2c24';
    ctx.beginPath();
    ctx.roundRect(78, 378, 44, 26, 10);
    ctx.roundRect(134, 378, 44, 26, 10);
    ctx.fill();
    ctx.stroke();

    // Shirt torso
    ctx.fillStyle = shirtHex;
    ctx.beginPath();
    ctx.roundRect(74, 138, 108, 118, 26);
    ctx.fill();
    ctx.stroke();

    // Arms
    ctx.fillStyle = skinHex;
    ctx.beginPath();
    ctx.roundRect(50, 148, 26, 92, 12);
    ctx.roundRect(180, 148, 26, 92, 12);
    ctx.fill();
    ctx.stroke();

    // Rounded Bean Head with thick ink silhouette
    ctx.fillStyle = skinHex;
    ctx.beginPath();
    ctx.ellipse(128, 86, 54, 58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair cap
    ctx.fillStyle = hairHex;
    ctx.beginPath();
    ctx.arc(128, 70, 56, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(128, 44, 72, 72);
    ctx.fill();
    ctx.stroke();

    // Eyes & Mouth per expression
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 6;
    if (expr === 'blink') {
      ctx.beginPath();
      ctx.moveTo(96, 86);
      ctx.lineTo(116, 86);
      ctx.moveTo(140, 86);
      ctx.lineTo(160, 86);
      ctx.stroke();
    } else {
      const er = expr === 'shocked' ? 14 : 11;
      for (const ex of [106, 150]) {
        ctx.beginPath();
        ctx.arc(ex, 84, er, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#181c22';
        ctx.beginPath();
        ctx.arc(ex + 2, 84, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
      }
    }

    ctx.strokeStyle = '#181c22';
    ctx.lineWidth = 7;
    ctx.beginPath();
    const mo = Math.max(0, Math.min(1, mouthOpen));
    if (mo > 0.14 && expr !== 'blink') {
      // Lip-sync talking mouth oval scaled by live speech energy
      ctx.ellipse(128, 114, 13, 5 + mo * 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#781f1a';
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'shocked') {
      ctx.arc(128, 114, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#781f1a';
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'happy') {
      ctx.arc(128, 108, 14, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else if (expr === 'angry') {
      ctx.moveTo(92, 68);
      ctx.lineTo(118, 74);
      ctx.moveTo(164, 68);
      ctx.lineTo(138, 74);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(128, 120, 12, Math.PI + 0.3, -0.3);
      ctx.stroke();
    } else {
      ctx.moveTo(114, 114);
      ctx.lineTo(142, 114);
      ctx.stroke();
    }
  };

  let lastKey = `${expression}:0`;
  draw(expression, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const w = height * (256 / 420);
  const geo = new THREE.PlaneGeometry(w, height);
  geo.translate(0, height / 2, 0); // Pinned at feet y = 0!
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.85,
    metalness: 0.0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.userData.setExpression = (expr, mouthOpen = 0) => {
    const q = Math.round(Math.max(0, Math.min(1, mouthOpen)) * 4) / 4;
    const key = `${expr}:${q}`;
    if (key === lastKey) return;
    lastKey = key;
    draw(expr, q);
    tex.needsUpdate = true;
  };
  return mesh;
}

/**
 * Sample 24 Hz normalized VO amplitude envelope from cueMap.vo_amp (0..1) for character lip-sync.
 */
export function sampleVOAmp(t, cueMap) {
  const arr = cueMap?.vo_amp;
  if (!Array.isArray(arr) || !arr.length) return 0;
  const fps = cueMap.fps || 24;
  const idx = Math.max(0, Math.min(arr.length - 1, Math.floor(t * fps)));
  return arr[idx] || 0;
}

/**
 * Dense InstancedMesh ground grass blades / stones scatter keeping clear of a central road/track corridor.
 */
export function makeGroundScatter({
  count = 800,
  spreadX = 18,
  spreadZ = 18,
  clearCorridorX = 1.6,
  seed = 17,
  palette = [0x689f38, 0x7cb342, 0x558b2f, 0x8bc34a],
} = {}) {
  const bladeGeo = new THREE.ConeGeometry(0.022, 0.19, 3);
  bladeGeo.translate(0, 0.095, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const inst = new THREE.InstancedMesh(bladeGeo, mat, count);
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cols = palette.map((h) => new THREE.Color(h));
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    let x = (rand() - 0.5) * spreadX * 2;
    if (Math.abs(x) < clearCorridorX) {
      x += x >= 0 ? clearCorridorX : -clearCorridorX;
    }
    const z = (rand() - 0.5) * spreadZ * 2;
    dummy.position.set(x, 0, z);
    dummy.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI * 2, (rand() - 0.5) * 0.25);
    dummy.scale.setScalar(0.65 + rand() * 0.9);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    inst.setColorAt(i, cols[i % cols.length]);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.instanceColor.needsUpdate = true;
  return inst;
}
