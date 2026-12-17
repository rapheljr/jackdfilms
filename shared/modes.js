import * as THREE from 'three';
import { addInkOutline, makeBoldExtrude, makeFloorTexture, makeRoundedShapeRect } from '@shared/lookdev.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

// ==================== 1. DOCUMENTARY EVIDENCE WALL KIT ====================

export function makeCorkTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#9c734b';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = (i * 173) % 512;
    const y = (i * 293) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(65,42,20,0.22)' : 'rgba(216,178,132,0.18)';
    ctx.fillRect(x, y, 3, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeEvidenceCardTexture({
  kicker = 'CONFIDENTIAL • 1962',
  headline = 'KOCHI HARBOR ARCHIVE',
  body = '34,000 PSI anomaly recorded\nacross Sector-B pipeline.',
  accentHex = '#b82a20',
  photoBg = '#2c3d4f',
} = {}) {
  const [c, ctx] = makeCanvas(512, 640);
  // Aged ivory card stock
  ctx.fillStyle = '#f5eedc';
  ctx.fillRect(0, 0, 512, 640);
  ctx.strokeStyle = '#332920';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 616);

  // Header strip
  ctx.fillStyle = accentHex;
  ctx.fillRect(28, 30, 456, 48);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px FredokaLocal, AnekMalayalamLocal, sans-serif';
  ctx.fillText(kicker, 44, 63);

  // Archival photo frame
  ctx.fillStyle = photoBg;
  ctx.fillRect(28, 96, 456, 260);
  ctx.strokeStyle = '#181c22';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 96, 456, 260);
  // Stylized archival grid/silhouette watermark inside photo frame
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let gx = 68; gx < 480; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 96);
    ctx.lineTo(gx, 356);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 224, 150, 0.85)';
  ctx.beginPath();
  ctx.arc(256, 226, 62, 0, Math.PI * 2);
  ctx.fill();

  // Headline + lines
  ctx.fillStyle = '#1a1d22';
  ctx.font = 'bold 34px AnekMalayalamLocal, FredokaLocal, sans-serif';
  ctx.fillText(headline, 32, 415);

  ctx.fillStyle = '#3a352f';
  ctx.font = '600 24px AnekMalayalamLocal, FredokaLocal, sans-serif';
  body.split('\n').forEach((line, idx) => {
    ctx.fillText(line, 32, 466 + idx * 36);
  });

  // Red oval verification stamp bottom right
  ctx.save();
  ctx.translate(370, 555);
  ctx.rotate(-0.18);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.strokeRect(-92, -28, 184, 56);
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 26px FredokaLocal, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VERIFIED', 0, 9);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildEvidenceWallSet(scene, { cards = [] } = {}) {
  const group = new THREE.Group();

  // Teak-framed corkboard backing
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(16, 12, 0.3),
    new THREE.MeshStandardMaterial({ map: makeCorkTexture(), roughness: 0.92 }),
  );
  board.position.set(0, 3.0, -0.4);
  board.receiveShadow = true;
  group.add(board);

  // Dark teak wooden frame rails
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4c311e, roughness: 0.78 });
  for (const [w, h, x, y] of [
    [16.8, 0.45, 0, 9.15],
    [16.8, 0.45, 0, -3.15],
    [0.45, 12.8, -8.2, 3.0],
    [0.45, 12.8, 8.2, 3.0],
  ]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.55), woodMat);
    rail.position.set(x, y, -0.32);
    rail.castShadow = true;
    group.add(rail);
  }

  // Dramatic archival spotlight cone
  const spot = new THREE.SpotLight(0xffe1ae, 24.0, 26, Math.PI / 4, 0.45, 1.4);
  spot.position.set(0, 7.5, 6.2);
  spot.target.position.set(0, 3.0, 0);
  group.add(spot, spot.target);

  const cardAnchors = [];
  const cardList = cards.length ? cards : [
    { x: -1.18, y: 4.1, rz: 0.06, kicker: 'FILE 01 • ARCHIVE', headline: 'KERALA GRID 1974', body: 'Step-up lines mapped\nacross Idukki basin.' },
    { x: 1.22, y: 3.9, rz: -0.05, kicker: 'FILE 02 • TELEMETRY', headline: 'PEAK SURGE LOG', body: '34,000 PSI shock event\nverified in lab test.' },
    { x: 0.02, y: 1.25, rz: 0.02, kicker: 'EXHIBIT C • PROOF', headline: 'തെളിവുകളുടെ പട്ടിക', body: 'സത്യം ഒളിഞ്ഞിരിക്കുന്നത്\nഈ രേഖകളിലാണ്.' },
  ];

  const pinMat = new THREE.MeshStandardMaterial({ color: 0xd93025, roughness: 0.35, metalness: 0.15 });
  for (const spec of cardList) {
    const cg = new THREE.Group();
    const cardMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 3.15, 0.04),
      new THREE.MeshStandardMaterial({ map: makeEvidenceCardTexture(spec), roughness: 0.8 }),
    );
    cardMesh.castShadow = true;
    cardMesh.receiveShadow = true;
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), pinMat);
    pin.position.set(0, 1.38, 0.09);
    pin.castShadow = true;
    cg.add(cardMesh, pin);
    cg.position.set(spec.x, spec.y, -0.18);
    cg.rotation.z = spec.rz || 0;
    group.add(cg);
    cardAnchors.push(new THREE.Vector3(spec.x, spec.y + 1.38, -0.06));
  }

  // Red investigation yarn linking pinned cards cleanly
  if (cardAnchors.length >= 2) {
    const yarnMat = new THREE.MeshStandardMaterial({ color: 0xcc241d, roughness: 0.7 });
    for (let i = 0; i < cardAnchors.length - 1; i++) {
      const a = cardAnchors[i];
      const b = cardAnchors[i + 1];
      const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -0.32, 0.06));
      const curve = new THREE.CatmullRomCurve3([a, mid, b]);
      const yarn = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.025, 6, false), yarnMat);
      yarn.castShadow = true;
      group.add(yarn);
    }
  }

  scene.add(group);
  return { group, spot };
}

// ==================== 2. ONE-TAKE KERALA ROOM SET ====================

export function buildOneTakeRoomSet(scene) {
  const group = new THREE.Group();

  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xefe3c8, roughness: 0.90 });
  const floorMat = new THREE.MeshStandardMaterial({ map: makeFloorTexture('#d7cab0', '#cbbca0'), roughness: 0.85 });
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x6f4324, roughness: 0.68, metalness: 0.05 });

  // Floor + enclosed back/left walls + explicit ceiling with teak beams
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), plasterMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 6.2;
  group.add(ceiling);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 6.4), plasterMat);
  backWall.position.set(0, 3.1, -3.8);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Teak roof rafters
  for (let x = -6; x <= 6; x += 2.4) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 12), teakMat);
    beam.position.set(x, 6.06, -0.5);
    group.add(beam);
  }

  // Mullioned Kerala window with open border rails revealing tropical sky panel
  const winGroup = new THREE.Group();
  const skyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.0),
    new THREE.MeshBasicMaterial({ color: 0x8fd0f8 }),
  );
  skyPanel.position.z = 0.02;
  const barV = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.15, 0.14), teakMat);
  barV.position.z = 0.06;
  const barH = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.10, 0.14), teakMat);
  barH.position.z = 0.06;
  winGroup.add(skyPanel, barV, barH);
  for (const [rw, rh, rx, ry] of [
    [2.65, 0.14, 0, 1.08],
    [2.65, 0.14, 0, -1.08],
    [0.14, 2.3, -1.26, 0],
    [0.14, 2.3, 1.26, 0],
  ]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, 0.16), teakMat);
    rail.position.set(rx, ry, 0.06);
    winGroup.add(rail);
  }
  winGroup.position.set(-1.35, 3.05, -3.72);
  group.add(winGroup);

  // Framed Kathakali / Studio Wall Art
  const [ac, actx] = makeCanvas(256, 320);
  actx.fillStyle = '#faf3e1';
  actx.fillRect(0, 0, 256, 320);
  actx.fillStyle = '#2d8c52';
  actx.beginPath();
  actx.arc(128, 148, 66, 0, Math.PI * 2);
  actx.fill();
  actx.fillStyle = '#d9452e';
  actx.beginPath();
  actx.arc(128, 92, 42, Math.PI, 0);
  actx.fill();
  actx.strokeStyle = '#d49a2a';
  actx.lineWidth = 14;
  actx.strokeRect(8, 8, 240, 304);
  const artTex = new THREE.CanvasTexture(ac);
  artTex.colorSpace = THREE.SRGBColorSpace;
  const artFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.8, 0.08),
    new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.7 }),
  );
  artFrame.position.set(1.45, 3.1, -3.72);
  artFrame.castShadow = true;
  group.add(artFrame);

  // Foreground Nilambur Teak Work Desk + Brass Desk Lamp + Chai Cup
  const deskGroup = new THREE.Group();
  const deskTop = makeBoldExtrude(makeRoundedShapeRect(4.8, 0.22, 0.05), teakMat, 2.2, 0.02, 0.022, true);
  deskTop.position.set(0, 1.32, 0);
  for (const lx of [-2.1, 2.1]) {
    for (const lz of [-0.88, 0.88]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.32, 0.16), teakMat);
      leg.position.set(lx, 0.66, lz);
      leg.castShadow = true;
      deskGroup.add(leg);
    }
  }
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.10, 0.22, 18),
    new THREE.MeshStandardMaterial({ color: 0xfbf7ee, roughness: 0.25 }),
  );
  addInkOutline(cup, 1.07);
  cup.position.set(1.65, 1.54, 0.45);
  cup.castShadow = true;
  deskGroup.add(deskTop, cup);
  deskGroup.position.set(0, 0, -0.4);
  group.add(deskGroup);

  scene.add(group);
  return { group, deskGroup, winGroup, artFrame };
}

// ==================== 3. REALISTIC PBR INSIDE-OUT CUTAWAY KIT ====================

export function makeBrushedMetalMaps({ size = 512, contrast = 32 } = {}) {
  const [rc, rctx] = makeCanvas(size, size);
  const [bc, bctx] = makeCanvas(size, size);
  rctx.fillStyle = '#555555';
  rctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const v = ((y * 73) % 100) / 100;
    const rShade = Math.round(62 + v * contrast);
    const bShade = Math.round(114 + v * 28);
    rctx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
    rctx.fillRect(0, y, size, 1);
    bctx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    bctx.fillRect(0, y, size, 1);
  }
  for (let i = 0; i < 650; i++) {
    const y = (i * 197) % size;
    const x = (i * 89) % size;
    const len = 60 + (i % 140);
    rctx.fillStyle = i % 2 === 0 ? 'rgba(195,195,195,0.22)' : 'rgba(25,25,25,0.25)';
    rctx.fillRect(x, y, len, 1);
    bctx.fillStyle = i % 2 === 0 ? 'rgba(220,220,220,0.25)' : 'rgba(40,40,40,0.25)';
    bctx.fillRect(x, y, len, 1);
  }

  const roughnessMap = new THREE.CanvasTexture(rc);
  const bumpMap = new THREE.CanvasTexture(bc);
  for (const t of [roughnessMap, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
  }
  return { roughnessMap, bumpMap };
}

export function makeKnurledMaps({ size = 256, cell = 16 } = {}) {
  const [rc, rctx] = makeCanvas(size, size);
  const [bc, bctx] = makeCanvas(size, size);
  rctx.fillStyle = '#4a4a4a';
  rctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#505050';
  bctx.fillRect(0, 0, size, size);

  bctx.strokeStyle = '#efefef';
  bctx.lineWidth = 4;
  rctx.strokeStyle = '#a8a8a8';
  rctx.lineWidth = 3;
  for (let d = -size; d < size * 2; d += cell) {
    for (const ctx of [bctx, rctx]) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + size, size);
      ctx.moveTo(d + size, 0);
      ctx.lineTo(d, size);
      ctx.stroke();
    }
  }
  const roughnessMap = new THREE.CanvasTexture(rc);
  const bumpMap = new THREE.CanvasTexture(bc);
  for (const t of [roughnessMap, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 2);
  }
  return { roughnessMap, bumpMap };
}

export function makePolymerGrainMaps({ size = 256 } = {}) {
  const [rc, rctx] = makeCanvas(size, size);
  const [bc, bctx] = makeCanvas(size, size);
  rctx.fillStyle = '#929292';
  rctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3200; i++) {
    const x = (i * 149) % size;
    const y = (i * 223) % size;
    const light = i % 2 === 0;
    rctx.fillStyle = light ? 'rgba(215,215,215,0.28)' : 'rgba(60,60,60,0.28)';
    rctx.fillRect(x, y, 2, 2);
    bctx.fillStyle = light ? 'rgba(220,220,220,0.34)' : 'rgba(55,55,55,0.34)';
    bctx.fillRect(x, y, 2, 2);
  }
  const roughnessMap = new THREE.CanvasTexture(rc);
  const bumpMap = new THREE.CanvasTexture(bc);
  for (const t of [roughnessMap, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
  }
  return { roughnessMap, bumpMap };
}

export function makeContactShadow(width = 3.2, depth = 3.2, opacity = 0.42) {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 126);
  grad.addColorStop(0.0, `rgba(12, 14, 18, ${opacity})`);
  grad.addColorStop(0.55, `rgba(12, 14, 18, ${opacity * 0.45})`);
  grad.addColorStop(1.0, 'rgba(12, 14, 18, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.008;
  return m;
}

export function createPBRCutawayKit() {
  const brushed = makeBrushedMetalMaps();
  const knurled = makeKnurledMaps();
  const polymer = makePolymerGrainMaps();

  const aluminum = new THREE.MeshStandardMaterial({
    color: 0xc8d0da,
    roughness: 0.72,
    metalness: 0.92,
    roughnessMap: brushed.roughnessMap,
    bumpMap: brushed.bumpMap,
    bumpScale: 0.012,
    envMapIntensity: 1.15,
  });
  const darkAnodized = new THREE.MeshStandardMaterial({
    color: 0x262c35,
    roughness: 0.85,
    metalness: 0.74,
    roughnessMap: polymer.roughnessMap,
    bumpMap: polymer.bumpMap,
    bumpScale: 0.015,
    envMapIntensity: 1.0,
  });
  const brushedCopper = new THREE.MeshStandardMaterial({
    color: 0xe07a48,
    roughness: 0.65,
    metalness: 0.94,
    roughnessMap: brushed.roughnessMap,
    bumpMap: brushed.bumpMap,
    bumpScale: 0.014,
    envMapIntensity: 1.2,
  });
  const knurledSteel = new THREE.MeshStandardMaterial({
    color: 0x8e98a4,
    roughness: 0.75,
    metalness: 0.88,
    roughnessMap: knurled.roughnessMap,
    bumpMap: knurled.bumpMap,
    bumpScale: 0.028,
    envMapIntensity: 1.1,
  });
  const glossClearcoat = new THREE.MeshPhysicalMaterial({
    color: 0xc43124,
    roughness: 0.16,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.15,
  });
  const glassShell = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    metalness: 0.0,
    transmission: 0.90,
    thickness: 0.42,
    ior: 1.50,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.96,
  });

  const makeLeaderCallout = (fromVec, toVec, colorHex = 0x2563eb) => {
    const g = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([fromVec, toVec]);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 8, 0.018, 6, false),
      new THREE.MeshBasicMaterial({ color: colorHex }),
    );
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 10),
      new THREE.MeshBasicMaterial({ color: colorHex }),
    );
    dot.position.copy(fromVec);
    g.add(tube, dot);
    return g;
  };

  return {
    aluminum,
    darkAnodized,
    brushedCopper,
    knurledSteel,
    glossClearcoat,
    glassShell,
    makeLeaderCallout,
    makeContactShadow,
  };
}

// ==================== 4. CANVAS MOTION GRAPHICS & TALKING-HEAD CARD KIT ====================

export function makeUICardTexture({
  tag = 'LIVE METRICS',
  title = 'കേരള ഗ്രിഡ് ലോഡ്',
  metric = '34,000 MW',
  accentHex = '#2563eb',
  bars = [0.35, 0.52, 0.48, 0.76, 0.92],
} = {}) {
  const [c, ctx] = makeCanvas(640, 440);
  // Frosted crisp editorial card
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(8, 8, 624, 424, 34);
  ctx.fill();
  ctx.strokeStyle = '#181c22';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Accent pill
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.roundRect(38, 36, 210, 44, 22);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px FredokaLocal, sans-serif';
  ctx.fillText(tag, 58, 65);

  // Main title + metric
  ctx.fillStyle = '#181c22';
  ctx.font = 'bold 38px AnekMalayalamLocal, FredokaLocal, sans-serif';
  ctx.fillText(title, 38, 134);

  ctx.fillStyle = accentHex;
  ctx.font = '800 68px FredokaLocal, sans-serif';
  ctx.fillText(metric, 38, 222);

  // Animated-look vector bars
  bars.forEach((v, idx) => {
    const bx = 42 + idx * 112;
    const bh = Math.round(v * 145);
    ctx.fillStyle = idx === bars.length - 1 ? accentHex : '#cbd5e1';
    ctx.beginPath();
    ctx.roundRect(bx, 395 - bh, 82, bh, 12);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildMotionCanvasSet(scene, cardSpecs = []) {
  const group = new THREE.Group();
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34),
    new THREE.MeshStandardMaterial({ map: makeFloorTexture('#f4f1ea', '#ebe6dc'), roughness: 0.96 }),
  );
  backdrop.position.z = -3.0;
  group.add(backdrop);

  const cards = [];
  const specs = cardSpecs.length ? cardSpecs : [
    { tag: 'STEP 01', title: 'വേഗത കൂടിയ കറക്കം', metric: '90,000 RPM', accentHex: '#e63928', x: 0, y: 1.8, z: 0 },
  ];
  for (const s of specs) {
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.34),
      new THREE.MeshStandardMaterial({ map: makeUICardTexture(s), roughness: 0.45 }),
    );
    card.position.set(s.x ?? 0, s.y ?? 1.8, s.z ?? 0);
    card.castShadow = true;
    cards.push(card);
    group.add(card);
  }
  scene.add(group);
  return { group, cards };
}

/**
 * Deterministic 24fps Picture-in-Picture real-camera Talking Head card inside a 3D Canvas scene.
 * Pre-extract frames cleanly via `python3 shared/prep_pip.py <clip.mp4> <slug>`.
 */
export function makeTalkingHeadPiP({
  framePattern = '/assets/pip/demo/f_%04d.jpg',
  totalFrames = 1,
  fps = 24,
  width = 2.6,
  height = 1.9,
  borderColor = 0x181c22,
} = {}) {
  const group = new THREE.Group();

  const frameMesh = makeBoldExtrude(
    makeRoundedShapeRect(width + 0.16, height + 0.16, 0.16),
    new THREE.MeshStandardMaterial({ color: borderColor, roughness: 0.45 }),
    0.08,
    0.02,
    0.032,
    true,
  );
  group.add(frameMesh);

  const tex = new THREE.Texture();
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const screenMat = new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(width, height), screenMat);
  screen.position.z = 0.065;
  group.add(screen);

  const cache = new Map();
  let lastIdx = -1;

  const formatUrl = (idx) => framePattern.replace('%04d', String(idx).padStart(4, '0'));

  const setFrameAtTime = async (tSec) => {
    const idx = Math.max(1, Math.min(totalFrames, Math.floor(tSec * fps) + 1));
    if (idx === lastIdx && tex.image) return;
    lastIdx = idx;
    const url = formatUrl(idx);
    if (!cache.has(url)) {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = url;
      });
      cache.set(url, img);
    }
    tex.image = cache.get(url);
    tex.needsUpdate = true;
  };

  return { group, setFrameAtTime };
}
