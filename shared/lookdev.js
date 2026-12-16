import * as THREE from 'three';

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
