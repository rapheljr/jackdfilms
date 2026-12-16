import * as THREE from 'three';
import {
  makeBrassGrainTexture,
  makeCaliperScaleTexture,
  makeCutawayHatchTexture,
  makeFloorTexture,
  makeGaugeFaceTexture,
  makeRiflingTexture,
  makeRulerTexture,
  makeWallTexture,
} from './textures.js';
import { createGasGlowMaterial, createShockwaveMaterial } from './shaders.js';

export function addInkOutline(mesh, scale = 1.032) {
  if (!mesh.geometry) return null;
  const mat = new THREE.MeshBasicMaterial({
    color: 0x181c22,
    side: THREE.BackSide,
  });
  const outline = new THREE.Mesh(mesh.geometry, mat);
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

function makeRoundedShapeRect(w, h, r) {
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
 * Extrudes a 2D shape with a matching uniform expanded-bevel BackSide ink silhouette
 * so every silhouette edge AND cutout hole gets a bold ~4px comic ink outline with zero z-fighting.
 */
function makeBoldExtrude(shape, mat, depth = 0.44, bevel = 0.02, outlineExpand = 0.044, centered = true) {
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
  const strokeMesh = new THREE.Mesh(strokeGeo, new THREE.MeshBasicMaterial({
    color: 0x181c22,
    side: THREE.BackSide,
  }));
  mesh.add(strokeMesh);
  addEdgeInk(mesh, 32);
  return mesh;
}

function make3DArrow(colorHex, length = 1.8, headW = 0.68, shaftW = 0.24) {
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

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.36,
    metalness: 0.08,
  });
  return makeBoldExtrude(s, mat, 0.14, 0.02, 0.04, true);
}

function makeCartridgeMeshes(mats, outlined = true) {
  const group = new THREE.Group();

  // Lathe profile for upright 9x19 brass casing (y = 0..1.90) with crisp chamfered base & groove
  const casingPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.45, 0.0),
    new THREE.Vector2(0.495, 0.045),
    new THREE.Vector2(0.495, 0.13),
    new THREE.Vector2(0.395, 0.185),
    new THREE.Vector2(0.395, 0.285),
    new THREE.Vector2(0.492, 0.335),
    new THREE.Vector2(0.484, 1.15),
    new THREE.Vector2(0.474, 1.88),
    new THREE.Vector2(0.445, 1.90),
  ];
  const casingGeo = new THREE.LatheGeometry(casingPts, 40);
  const casingSolid = new THREE.Mesh(casingGeo, mats.brassExt);
  casingSolid.castShadow = true;
  if (outlined) addInkOutline(casingSolid, 1.032);

  // Recessed headstamp ring + primer cup at base bottom (y=0)
  const headstampRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.34, 24), mats.brassHatch);
  headstampRing.rotation.x = Math.PI / 2;
  headstampRing.position.y = -0.002;
  casingSolid.add(headstampRing);

  const basePrimer = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.03, 24), mats.steelBright);
  basePrimer.position.y = 0.004;
  casingSolid.add(basePrimer);

  // Lathe profile for FMJ copper bullet (seated y = 1.60..2.98)
  const bulletPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.442, 0.0),
    new THREE.Vector2(0.448, 0.42),
    new THREE.Vector2(0.422, 0.72),
    new THREE.Vector2(0.352, 0.98),
    new THREE.Vector2(0.235, 1.20),
    new THREE.Vector2(0.095, 1.33),
    new THREE.Vector2(0.0, 1.36),
  ];
  const bulletGeo = new THREE.LatheGeometry(bulletPts, 40);
  const bulletSolid = new THREE.Mesh(bulletGeo, mats.copper);
  bulletSolid.position.y = 1.60;
  bulletSolid.castShadow = true;
  if (outlined) addInkOutline(bulletSolid, 1.032);

  group.add(casingSolid, bulletSolid);
  return { group, casingSolid, bulletSolid };
}

export function createWorld(scene) {
  const wallTex = makeWallTexture();
  const floorTex = makeFloorTexture();
  const steelHatchTex = makeCutawayHatchTexture('#a3b6c9', '#6e8499', 22, 4);
  const polyHatchTex = makeCutawayHatchTexture('#88a86b', '#5d7c44', 24, 4);
  const brassHatchTex = makeCutawayHatchTexture('#db9f27', '#a6710f', 20, 4);
  const riflingTex = makeRiflingTexture();
  const gaugeTex = makeGaugeFaceTexture();
  const caliperTex = makeCaliperScaleTexture();
  const rulerTex = makeRulerTexture();
  const brassGrainTex = makeBrassGrainTexture();

  const mats = {
    wall: new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92, metalness: 0.0 }),
    floor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85, metalness: 0.04 }),
    baseboard: new THREE.MeshStandardMaterial({ color: 0xcab897, roughness: 0.85 }),
    brassExt: new THREE.MeshStandardMaterial({
      map: brassGrainTex,
      color: 0xeeb941,
      roughness: 0.34,
      metalness: 0.45,
    }),
    brassHatch: new THREE.MeshStandardMaterial({
      map: brassHatchTex,
      roughness: 0.54,
      metalness: 0.22,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xd96b3e,
      roughness: 0.30,
      metalness: 0.48,
    }),
    steelBright: new THREE.MeshStandardMaterial({
      color: 0xc4d2e0,
      roughness: 0.30,
      metalness: 0.50,
    }),
    steelDark: new THREE.MeshStandardMaterial({
      color: 0x4b5d6f,
      roughness: 0.42,
      metalness: 0.44,
    }),
    steelHatch: new THREE.MeshStandardMaterial({
      map: steelHatchTex,
      roughness: 0.52,
      metalness: 0.24,
    }),
    polyOlive: new THREE.MeshStandardMaterial({
      color: 0x86a669,
      roughness: 0.58,
      metalness: 0.06,
    }),
    polyHatch: new THREE.MeshStandardMaterial({
      map: polyHatchTex,
      roughness: 0.56,
      metalness: 0.05,
    }),
    rifling: new THREE.MeshStandardMaterial({
      map: riflingTex,
      roughness: 0.36,
      metalness: 0.48,
    }),
    accentOrange: new THREE.MeshStandardMaterial({
      color: 0xe66a22,
      roughness: 0.36,
      metalness: 0.16,
    }),
    accentRed: new THREE.MeshStandardMaterial({
      color: 0xe23828,
      roughness: 0.36,
      metalness: 0.12,
    }),
    powderDark: new THREE.MeshStandardMaterial({
      color: 0x2e343c,
      roughness: 0.48,
      metalness: 0.22,
    }),
    smokeGrey: new THREE.MeshStandardMaterial({
      color: 0x9ca4ad,
      roughness: 0.85,
      metalness: 0.0,
    }),
    woodMatch: new THREE.MeshStandardMaterial({
      color: 0xd9ae73,
      roughness: 0.72,
      metalness: 0.02,
    }),
  };

  // ==================== 1. STUDIO WORKSHOP BACKDROP ====================
  const studioGroup = new THREE.Group();
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(46, 36), mats.floor);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  studioGroup.add(floorMesh);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(46, 34), mats.wall);
  backWall.position.set(0, 14, -5.2);
  backWall.receiveShadow = true;
  studioGroup.add(backWall);

  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(46, 0.36, 0.25), mats.baseboard);
  baseboard.position.set(0, 0.18, -5.08);
  baseboard.receiveShadow = true;
  studioGroup.add(baseboard);
  scene.add(studioGroup);

  // ==================== 2. HERO CARTRIDGE (SOLID + CUTAWAY) ====================
  const heroGroup = new THREE.Group();
  scene.add(heroGroup);

  const { group: solidCartridge, casingSolid, bulletSolid } = makeCartridgeMeshes(mats, true);
  heroGroup.add(solidCartridge);

  // Machined Cutaway Half-Cartridge
  const cutGroup = new THREE.Group();
  cutGroup.visible = false;
  heroGroup.add(cutGroup);

  const cutCasingPts = [
    new THREE.Vector2(0.23, 0.02),
    new THREE.Vector2(0.47, 0.02),
    new THREE.Vector2(0.495, 0.06),
    new THREE.Vector2(0.495, 0.13),
    new THREE.Vector2(0.405, 0.18),
    new THREE.Vector2(0.405, 0.28),
    new THREE.Vector2(0.492, 0.33),
    new THREE.Vector2(0.474, 1.88),
    new THREE.Vector2(0.405, 1.88),
    new THREE.Vector2(0.405, 0.42),
    new THREE.Vector2(0.08, 0.42),
    new THREE.Vector2(0.08, 0.27),
    new THREE.Vector2(0.23, 0.27),
    new THREE.Vector2(0.23, 0.02),
  ];
  const cutCasingGeo = new THREE.LatheGeometry(cutCasingPts, 32, Math.PI, Math.PI);
  const cutCasingHalf = new THREE.Mesh(cutCasingGeo, mats.brassExt);
  cutCasingHalf.castShadow = true;
  addInkOutline(cutCasingHalf, 1.03);
  cutGroup.add(cutCasingHalf);

  const makeWallSection = (sign) => {
    const s = new THREE.Shape();
    s.moveTo(sign * 0.23, 0.02);
    s.lineTo(sign * 0.48, 0.02);
    s.lineTo(sign * 0.495, 0.13);
    s.lineTo(sign * 0.405, 0.22);
    s.lineTo(sign * 0.492, 0.33);
    s.lineTo(sign * 0.474, 1.88);
    s.lineTo(sign * 0.405, 1.88);
    s.lineTo(sign * 0.405, 0.42);
    s.lineTo(sign * 0.08, 0.42);
    s.lineTo(sign * 0.08, 0.27);
    s.lineTo(sign * 0.23, 0.27);
    s.closePath();
    const g = new THREE.ShapeGeometry(s);
    const m = new THREE.Mesh(g, mats.brassHatch);
    m.position.z = 0.008;
    addEdgeInk(m, 15);
    return m;
  };
  const cutWallL = makeWallSection(-1);
  const cutWallR = makeWallSection(1);
  cutGroup.add(cutWallL, cutWallR);

  // Obturation radial flex shell
  const obturSleeveGeo = new THREE.CylinderGeometry(0.495, 0.495, 1.48, 32, 1, true, Math.PI, Math.PI);
  const obturSleeve = new THREE.Mesh(obturSleeveGeo, new THREE.MeshStandardMaterial({
    color: 0xeeb941,
    roughness: 0.42,
    metalness: 0.25,
    side: THREE.DoubleSide,
  }));
  obturSleeve.position.y = 1.15;
  obturSleeve.visible = false;
  cutGroup.add(obturSleeve);

  // Cutaway bullet seated with solid ogive
  const { bulletSolid: cutBullet } = makeCartridgeMeshes(mats, true);
  cutBullet.position.y = 1.60;
  cutGroup.add(cutBullet);

  // Standalone Primer Percussion Cup
  const primerGroup = new THREE.Group();
  const primerCup = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.24, 24), mats.steelBright);
  addInkOutline(primerCup, 1.055);
  const primerAnvil = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.14, 16), mats.accentOrange);
  primerAnvil.position.y = 0.11;
  primerGroup.add(primerCup, primerAnvil);
  primerGroup.position.set(0, 0.14, 0);
  cutGroup.add(primerGroup);

  // Gunpowder InstancedMesh pellets inside cavity + glowing thermal shader core
  const POWDER_COUNT = 220;
  const pelletGeo = new THREE.SphereGeometry(0.056, 10, 8);
  const powderInstanced = new THREE.InstancedMesh(pelletGeo, mats.powderDark, POWDER_COUNT);
  powderInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const pelletSeeds = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < POWDER_COUNT; i++) {
    const r = Math.sqrt((i % 29) / 29) * 0.33;
    const ang = i * 2.39996;
    const row = Math.floor(i / 14) / Math.ceil(POWDER_COUNT / 14);
    const y = 0.48 + row * 1.12;
    const z = -Math.abs(Math.sin(ang)) * r - 0.04;
    const x = Math.cos(ang) * r;
    pelletSeeds.push({ x, y, z, phase: i * 0.47, layer: row });
    dummy.position.set(x, y, z);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    powderInstanced.setMatrixAt(i, dummy.matrix);
    powderInstanced.setColorAt(i, new THREE.Color(0x2e343c));
  }
  powderInstanced.instanceColor.needsUpdate = true;
  cutGroup.add(powderInstanced);

  // Dual-layer Cel-Outlined Expanding Gas Bubbles (f_035, f_041, f_064..068!)
  const BUBBLE_COUNT = 52;
  const bubbleSeeds = [];
  const bubbleCoreGeo = new THREE.SphereGeometry(0.11, 14, 12);
  const bubbleHullGeo = new THREE.SphereGeometry(0.125, 14, 12);
  const gasBubblesCore = new THREE.InstancedMesh(
    bubbleCoreGeo,
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    BUBBLE_COUNT,
  );
  const gasBubblesHull = new THREE.InstancedMesh(
    bubbleHullGeo,
    new THREE.MeshBasicMaterial({ color: 0x181c22, side: THREE.BackSide }),
    BUBBLE_COUNT,
  );
  gasBubblesCore.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  gasBubblesHull.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const bubblePalette = [new THREE.Color(0xffd740), new THREE.Color(0xff9224), new THREE.Color(0xe64526)];
  for (let i = 0; i < BUBBLE_COUNT; i++) {
    const seed = {
      x: ((i * 37) % 100 - 50) / 100 * 0.62,
      y: 0.46 + ((i * 19) % 100) / 100 * 1.25,
      z: ((i * 53) % 100) / 100 * 0.26 - 0.04,
      baseScale: 0.62 + ((i * 23) % 100) / 100 * 0.88,
      phase: i * 0.71,
    };
    bubbleSeeds.push(seed);
    gasBubblesCore.setColorAt(i, bubblePalette[i % 3]);
  }
  gasBubblesCore.instanceColor.needsUpdate = true;
  gasBubblesCore.visible = false;
  gasBubblesHull.visible = false;
  cutGroup.add(gasBubblesCore, gasBubblesHull);

  // Subtle inner GLSL thermal plasma glow
  const gasGlowMat = createGasGlowMaterial();
  const gasGlowMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.24, 24, 1, false), gasGlowMat);
  gasGlowMesh.position.set(0, 1.05, 0.02);
  gasGlowMesh.visible = false;
  cutGroup.add(gasGlowMesh);

  // Ignition Spark Starburst inside flash hole
  const sparkGroup = new THREE.Group();
  const sparkMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.65, 0.45), toneMapped: false });
  const sparkCore = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), sparkMat);
  sparkGroup.add(sparkCore);
  for (let i = 0; i < 6; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.38, 6), sparkMat);
    spike.rotation.z = (i / 6) * Math.PI * 2;
    spike.position.set(-Math.sin(spike.rotation.z) * 0.18, Math.cos(spike.rotation.z) * 0.18, 0);
    sparkGroup.add(spike);
  }
  sparkGroup.position.set(0, 0.38, 0.08);
  sparkGroup.visible = false;
  cutGroup.add(sparkGroup);

  // Stress impact ticks around cartridge collar (f_010)
  const impactTicks = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const a = -0.8 + i * 0.4;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.04), new THREE.MeshBasicMaterial({ color: 0x181c22 }));
    tick.position.set(Math.cos(a) * 0.72, 1.65 + Math.sin(a) * 0.4, 0.15);
    tick.rotation.z = a;
    impactTicks.add(tick);
  }
  impactTicks.visible = false;
  heroGroup.add(impactTicks);

  // ==================== 3. CALIPER & RULER PROPS (M02) ====================
  const caliperGroup = new THREE.Group();
  const calSpine = makeBoldExtrude(
    makeRoundedShapeRect(2.55, 0.24, 0.04),
    new THREE.MeshStandardMaterial({ map: caliperTex, roughness: 0.44, metalness: 0.35 }),
    0.08, 0.015, 0.032, true,
  );
  caliperGroup.add(calSpine);

  const jawShape = makeRoundedShapeRect(0.22, 0.96, 0.04);
  const calJawL = makeBoldExtrude(jawShape, mats.steelBright, 0.09, 0.015, 0.032, true);
  calJawL.position.set(-0.52, -0.50, 0.02);
  const calJawR = makeBoldExtrude(jawShape, mats.steelBright, 0.09, 0.015, 0.032, true);
  calJawR.position.set(0.52, -0.50, 0.02);
  const calBezel = makeBoldExtrude(
    makeRoundedShapeRect(1.06, 0.54, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xffcf3d, roughness: 0.52, metalness: 0.10 }),
    0.12, 0.018, 0.035, true,
  );
  calBezel.position.set(0.75, 0.16, 0.06);
  caliperGroup.add(calJawL, calJawR, calBezel);
  caliperGroup.visible = false;
  scene.add(caliperGroup);

  const rulerGeo = new THREE.BoxGeometry(0.46, 1.90, 0.08);
  const rulerMatSide = new THREE.MeshStandardMaterial({ color: 0xe6b822, roughness: 0.52, metalness: 0.08 });
  const rulerMatFront = new THREE.MeshStandardMaterial({ map: rulerTex, roughness: 0.52, metalness: 0.08 });
  const rulerMesh = new THREE.Mesh(rulerGeo, [
    rulerMatSide, rulerMatSide, rulerMatSide, rulerMatSide, rulerMatFront, rulerMatSide,
  ]);
  addInkOutline(rulerMesh, 1.065);
  rulerMesh.visible = false;
  scene.add(rulerMesh);

  // ==================== 4. EXPLOSION VS MATCHSTICK DEFLAGRATION TRAIL (M03) ====================
  const burnDemoGroup = new THREE.Group();

  // Scattered 44 loose powder grains around explosion / trail
  const trailCount = 44;
  const trailInstanced = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6), mats.powderDark, trailCount);
  trailInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const trailSeeds = [];
  for (let i = 0; i < trailCount; i++) {
    trailSeeds.push({
      ex: ((i * 43) % 100 - 50) / 100 * 2.2,
      ey: 0.06 + ((i * 29) % 100) / 100 * 0.55,
      ez: ((i * 61) % 100 - 50) / 100 * 0.9,
      tx: -1.45 + (i / (trailCount - 1)) * 2.9,
      ty: 0.06 + (i % 3) * 0.02,
      tz: (((i * 17) % 10) - 5) * 0.025,
    });
  }
  burnDemoGroup.add(trailInstanced);

  // Wooden matchstick igniting left end of trail (f_022!)
  const matchGroup = new THREE.Group();
  const matchStick = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.075, 0.075), mats.woodMatch);
  addInkOutline(matchStick, 1.08);
  const matchHead = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), mats.accentRed);
  matchHead.scale.set(1.4, 1.0, 1.0);
  matchHead.position.x = 0.50;
  addInkOutline(matchHead, 1.08);
  matchGroup.add(matchStick, matchHead);
  matchGroup.position.set(-1.95, 0.24, 0.12);
  matchGroup.rotation.z = -0.32;
  burnDemoGroup.add(matchGroup);

  const flameClusters = [];
  for (let i = 0; i < 12; i++) {
    const col = i % 3 === 0 ? 0xff4422 : (i % 3 === 1 ? 0xffa629 : 0xffe44d);
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.18 + (i % 4) * 0.065, 14, 12),
      new THREE.MeshBasicMaterial({ color: col }),
    );
    addInkOutline(puff, 1.09);
    puff.position.set((Math.sin(i * 1.9) * 0.55), 0.18 + (i % 4) * 0.16, Math.cos(i * 2.3) * 0.25);
    flameClusters.push(puff);
    burnDemoGroup.add(puff);
  }

  const smokePuffs = [];
  for (let i = 0; i < 5; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.18 + i * 0.045, 14, 12), mats.smokeGrey);
    addInkOutline(sp, 1.08);
    sp.position.set(-0.3 + i * 0.22, 0.72 + i * 0.16, 0.1);
    smokePuffs.push(sp);
    burnDemoGroup.add(sp);
  }
  burnDemoGroup.visible = false;
  scene.add(burnDemoGroup);

  // ==================== 5. CUTAWAY STEEL CHAMBER, RIFLED BARREL & PSI GAUGE ====================
  const breechGroup = new THREE.Group();
  breechGroup.visible = false;
  scene.add(breechGroup);

  const makeSteelBlock = (w, h, d, x, y, z, mat = mats.steelHatch) => {
    const m = makeBoldExtrude(makeRoundedShapeRect(w, h, 0.06), mat, d, 0.02, 0.036, true);
    m.position.set(x, y, z);
    return m;
  };
  const breechWallTop = makeSteelBlock(2.7, 0.92, 0.52, -0.3, 1.05, -0.18);
  const breechWallBot = makeSteelBlock(2.7, 0.92, 0.52, -0.3, -1.05, -0.18);
  const breechBack = makeSteelBlock(0.95, 2.95, 0.54, -2.05, 0.0, -0.18);
  breechGroup.add(breechWallTop, breechWallBot, breechBack);

  // Helical Rifled Barrel Extension to the right (+X)
  const barrelLen = 6.2;
  const barrelWallTop = makeSteelBlock(barrelLen, 0.42, 0.48, 3.8, 0.72, -0.18);
  const barrelWallBot = makeSteelBlock(barrelLen, 0.42, 0.48, 3.8, -0.72, -0.18);
  breechGroup.add(barrelWallTop, barrelWallBot);

  const boreGeo = new THREE.CylinderGeometry(0.495, 0.495, barrelLen + 0.3, 28, 1, true, 0, Math.PI);
  const boreMesh = new THREE.Mesh(boreGeo, mats.rifling);
  boreMesh.rotation.z = -Math.PI / 2;
  boreMesh.rotation.x = Math.PI;
  boreMesh.position.set(3.8, 0, -0.02);
  breechGroup.add(boreMesh);

  // Reciprocating Silver Firing Pin Needle from left
  const pinGroup = new THREE.Group();
  const pinBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.2, 20), mats.steelBright);
  pinBody.rotation.z = Math.PI / 2;
  addInkOutline(pinBody, 1.05);
  const pinTip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.48, 16), mats.steelBright);
  pinTip.rotation.z = Math.PI / 2;
  pinTip.position.x = 1.28;
  addInkOutline(pinTip, 1.06);
  pinGroup.add(pinBody, pinTip);
  pinGroup.position.set(-2.95, 0, 0.02);
  breechGroup.add(pinGroup);

  // Analog PSI Gauge atop Breech
  const gaugeGroup = new THREE.Group();
  const gaugeStem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.85, 20), mats.steelDark);
  addInkOutline(gaugeStem, 1.055);
  const gaugeBezel = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.24, 36), mats.steelBright);
  gaugeBezel.rotation.x = Math.PI / 2;
  gaugeBezel.position.set(0, 1.32, 0);
  addInkOutline(gaugeBezel, 1.045);
  const gaugeFace = new THREE.Mesh(new THREE.CircleGeometry(0.96, 36), new THREE.MeshBasicMaterial({ map: gaugeTex }));
  gaugeFace.position.set(0, 1.32, 0.13);

  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 1.32, 0.15);
  const needleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.72, 0.02), mats.accentRed);
  needleMesh.position.y = 0.28;
  const needleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16), mats.steelDark);
  needleCap.rotation.x = Math.PI / 2;
  needlePivot.add(needleMesh, needleCap);
  gaugeGroup.add(gaugeStem, gaugeBezel, gaugeFace, needlePivot);
  gaugeGroup.position.set(-0.2, 1.24, 0);
  breechGroup.add(gaugeGroup);

  // Force arrows + 4 Chamber Multi-Directional Pressure Arrows (f_060..062)
  const arrowForward = make3DArrow(0xffc933, 1.9, 0.68, 0.24);
  arrowForward.visible = false;
  scene.add(arrowForward);

  const arrowBackward = make3DArrow(0xe63628, 2.2, 0.72, 0.25);
  arrowBackward.rotation.z = Math.PI;
  arrowBackward.visible = false;
  scene.add(arrowBackward);

  const chamberArrows = [];
  const dirAngles = [0, Math.PI, Math.PI / 2, -Math.PI / 2];
  for (let i = 0; i < 4; i++) {
    const a = make3DArrow(0xffcf3d, 0.68, 0.36, 0.12);
    a.rotation.z = dirAngles[i];
    a.position.set(-0.35 + Math.cos(dirAngles[i]) * 0.45, Math.sin(dirAngles[i]) * 0.38, 0.26);
    chamberArrows.push(a);
    breechGroup.add(a);
    a.visible = false;
  }

  const obturArrows = [];
  for (let i = 0; i < 4; i++) {
    const a = make3DArrow(0xe63628, 0.75, 0.42, 0.14);
    a.rotation.z = i < 2 ? Math.PI / 2 : -Math.PI / 2;
    a.position.set(-0.2 + (i % 2) * 0.75, i < 2 ? 0.48 : -0.48, 0.25);
    obturArrows.push(a);
    breechGroup.add(a);
    a.visible = false;
  }

  const shockwaveMat = createShockwaveMaterial();
  const shockwaveMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), shockwaveMat);
  shockwaveMesh.rotation.y = Math.PI / 2;
  shockwaveMesh.visible = false;
  scene.add(shockwaveMesh);

  const helixGroup = new THREE.Group();
  const helixDots = [];
  for (let i = 0; i < 22; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0xffcf40 : 0xff7c30,
      roughness: 0.3,
    }));
    addInkOutline(d, 1.07);
    helixDots.push(d);
    helixGroup.add(d);
  }
  helixGroup.visible = false;
  scene.add(helixGroup);

  // ==================== 6. PHYSICS COMPARISON PROPS (FOOTBALL, EYES, BOTTLE CORK) ====================
  const footballGroup = new THREE.Group();
  const fbBody = new THREE.Mesh(new THREE.SphereGeometry(0.65, 24, 18), new THREE.MeshStandardMaterial({
    color: 0x9b4d25,
    roughness: 0.46,
    metalness: 0.05,
  }));
  fbBody.scale.set(1.55, 0.88, 0.88);
  addInkOutline(fbBody, 1.045);
  const fbStripe1 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 10, 24), new THREE.MeshStandardMaterial({ color: 0xfaf5eb, roughness: 0.5 }));
  fbStripe1.rotation.y = Math.PI / 2;
  fbStripe1.position.x = -0.45;
  const fbStripe2 = fbStripe1.clone();
  fbStripe2.position.x = 0.45;
  // White lacing ribs atop football
  for (let l = -2; l <= 2; l++) {
    const lace = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.05), new THREE.MeshStandardMaterial({ color: 0xfaf5eb }));
    lace.position.set(l * 0.11, 0.54, 0.08);
    footballGroup.add(lace);
  }
  footballGroup.add(fbBody, fbStripe1, fbStripe2);
  footballGroup.visible = false;
  scene.add(footballGroup);

  // Expressive Cartoon Eyes (M07 < 1 ms blink!)
  const eyePairGroup = new THREE.Group();
  const eyes = [];
  for (const sx of [-0.95, 0.95]) {
    const eg = new THREE.Group();
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.74, 24, 20), new THREE.MeshStandardMaterial({ color: 0xfbf9f4, roughness: 0.35 }));
    sclera.scale.set(1.0, 1.12, 0.65);
    addInkOutline(sclera, 1.055);
    const irisGroup = new THREE.Group();
    const irisRing = new THREE.Mesh(new THREE.CircleGeometry(0.35, 24), new THREE.MeshBasicMaterial({ color: 0x161a20 }));
    irisRing.position.z = 0.502;
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.31, 24), new THREE.MeshBasicMaterial({ color: 0x3b7bc4 }));
    iris.position.z = 0.506;
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20), new THREE.MeshBasicMaterial({ color: 0x111419 }));
    pupil.position.z = 0.512;
    const glint = new THREE.Mesh(new THREE.CircleGeometry(0.065, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(0.10, 0.10, 0.518);
    irisGroup.add(irisRing, iris, pupil, glint);

    const lidMat = new THREE.MeshStandardMaterial({ color: 0xe6b898, roughness: 0.60 });
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.77, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), lidMat);
    lid.scale.set(1.01, 1.13, 0.68);
    addInkOutline(lid, 1.045);
    lid.rotation.x = -1.42;

    const brow = makeBoldExtrude(
      makeRoundedShapeRect(1.02, 0.16, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xb96234, roughness: 0.55 }),
      0.08, 0.015, 0.035, true,
    );
    brow.position.set(0, 1.06, 0.18);

    eg.add(sclera, irisGroup, lid, brow);
    eg.position.set(sx, 0, 0);
    eyes.push({ eg, irisGroup, lid, brow });
    eyePairGroup.add(eg);
  }
  eyePairGroup.visible = false;
  scene.add(eyePairGroup);

  // Soda / Cork Bottle Prop with bubbling Fizz particles (f_069!)
  const corkBottleGroup = new THREE.Group();
  const bottlePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.58, 0),
    new THREE.Vector2(0.60, 0.15),
    new THREE.Vector2(0.60, 1.15),
    new THREE.Vector2(0.28, 1.65),
    new THREE.Vector2(0.26, 2.22),
    new THREE.Vector2(0.32, 2.30),
    new THREE.Vector2(0.23, 2.30),
  ];
  const bottleMesh = new THREE.Mesh(new THREE.LatheGeometry(bottlePts, 28), new THREE.MeshStandardMaterial({
    color: 0x35965d,
    roughness: 0.22,
    metalness: 0.10,
  }));
  addInkOutline(bottleMesh, 1.045);
  const corkMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.20, 0.42, 20), new THREE.MeshStandardMaterial({
    color: 0xd09e65,
    roughness: 0.72,
  }));
  addInkOutline(corkMesh, 1.065);
  corkMesh.position.set(0, 2.38, 0);
  const bottleFizz = [];
  for (let i = 0; i < 10; i++) {
    const fz = new THREE.Mesh(new THREE.SphereGeometry(0.055 + (i % 3) * 0.02, 8, 8), new THREE.MeshBasicMaterial({ color: 0xe8ffba }));
    addInkOutline(fz, 1.15);
    fz.position.set(Math.sin(i * 2.1) * 0.34, 0.4 + (i % 5) * 0.22, 0.56);
    bottleFizz.push(fz);
    corkBottleGroup.add(fz);
  }
  corkBottleGroup.add(bottleMesh, corkMesh);
  corkBottleGroup.visible = false;
  scene.add(corkBottleGroup);

  // ==================== 7. SCULPTED 9MM SEMI-AUTOMATIC PISTOL CUTAWAY (M10..M13) ====================
  const pistolGroup = new THREE.Group();
  pistolGroup.visible = false;
  scene.add(pistolGroup);

  // 7a. Ergonomic Olive-Sage Polymer Frame Cutaway with beavertail, palm swell & finger contour
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-2.38, 0.22);   // Sculpted beavertail tip
  frameShape.quadraticCurveTo(-2.05, 0.05, -1.85, -0.35);
  frameShape.quadraticCurveTo(-2.22, -1.55, -2.55, -3.12); // Grip rear curve
  frameShape.lineTo(-0.88, -3.12);
  frameShape.quadraticCurveTo(-0.62, -1.65, -0.44, -0.68); // Frontstrap + grip undercut
  frameShape.lineTo(0.84, -0.68);   // Trigger guard bottom
  frameShape.quadraticCurveTo(1.06, -0.35, 1.12, 0.14);
  frameShape.lineTo(3.42, 0.14);    // Dust cover muzzle rail
  frameShape.lineTo(3.42, 0.56);
  frameShape.lineTo(-2.16, 0.56);
  frameShape.quadraticCurveTo(-2.45, 0.44, -2.38, 0.22);
  frameShape.closePath();

  const tgHole = new THREE.Path();
  tgHole.moveTo(-0.30, -0.50);
  tgHole.lineTo(0.70, -0.50);
  tgHole.lineTo(0.76, 0.10);
  tgHole.lineTo(-0.36, 0.10);
  tgHole.closePath();
  frameShape.holes.push(tgHole);

  const frameMesh = makeBoldExtrude(frameShape, mats.polyHatch, 0.48, 0.028, 0.052, false);
  pistolGroup.add(frameMesh);

  // Dust-cover Picatinny rail notches underneath barrel
  for (let i = 0; i < 4; i++) {
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.50), mats.steelDark);
    notch.position.set(1.75 + i * 0.42, 0.16, 0.02);
    pistolGroup.add(notch);
  }

  // Curved Trigger & Internal Red Sear Safety Linkage + Locking Block Pin
  const triggerGroup = new THREE.Group();
  const trigCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, 0.14, 0.06),
    new THREE.Vector3(-0.08, -0.18, 0.06),
    new THREE.Vector3(0.09, -0.40, 0.06),
  ]);
  const trigMesh = new THREE.Mesh(new THREE.TubeGeometry(trigCurve, 14, 0.078, 10, false), mats.steelDark);
  addInkOutline(trigMesh, 1.10);
  const triggerBar = makeSteelBlock(1.45, 0.12, 0.10, -0.65, 0.26, 0.24, mats.steelBright);
  const searPin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.52, 16), mats.accentRed);
  searPin.rotation.x = Math.PI / 2;
  searPin.position.set(-1.35, 0.28, 0.04);
  addInkOutline(searPin, 1.09);
  const camLockPin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.52, 16), mats.steelDark);
  camLockPin.rotation.x = Math.PI / 2;
  camLockPin.position.set(0.32, 0.34, 0.04);
  addInkOutline(camLockPin, 1.09);
  triggerGroup.add(trigMesh, triggerBar, searPin, camLockPin);
  pistolGroup.add(triggerGroup);

  const ejectorSpur = makeSteelBlock(0.52, 0.16, 0.12, -1.68, 0.62, 0.18, mats.accentOrange);
  pistolGroup.add(ejectorSpur);

  // 7b. Cutaway Magazine, Bevelled Floorplate & 5 Stacked Live 9x19 Cartridges + Zigzag Spring
  const magGroup = new THREE.Group();
  const magBody = makeSteelBlock(1.22, 2.75, 0.36, 0, 0, -0.05, mats.steelDark);
  const magFloorplate = makeSteelBlock(1.46, 0.24, 0.44, -0.04, -1.42, -0.02, mats.steelDark);
  magGroup.add(magBody, magFloorplate);
  magGroup.position.set(-1.58, -1.78, 0.05);
  magGroup.rotation.z = -0.22;
  pistolGroup.add(magGroup);

  const magSpringPts = [];
  for (let i = 0; i <= 14; i++) {
    const f = i / 14;
    magSpringPts.push(new THREE.Vector3((i % 2 === 0 ? -0.35 : 0.35), -1.25 + f * 1.15, 0.18));
  }
  const magSpring = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(magSpringPts), 28, 0.044, 8, false),
    mats.steelBright,
  );
  addInkOutline(magSpring, 1.12);
  magGroup.add(magSpring);

  const magFollower = makeSteelBlock(0.95, 0.16, 0.16, 0, -0.02, 0.19, mats.accentRed);
  magGroup.add(magFollower);

  const magRounds = [];
  for (let i = 0; i < 5; i++) {
    const { group: rGrp } = makeCartridgeMeshes(mats, true);
    rGrp.scale.setScalar(0.38);
    rGrp.rotation.z = -Math.PI / 2 + 0.12;
    rGrp.position.set(-0.48, 0.16 + i * 0.34, 0.22);
    magRounds.push(rGrp);
    magGroup.add(rGrp);
  }

  // 7c. Tilting-Breech Locking Barrel inside Pistol + bottom locking lug
  const pistolBarrelGroup = new THREE.Group();
  pistolBarrelGroup.position.set(2.85, 0.96, 0);
  const pbTube = makeSteelBlock(4.35, 0.56, 0.34, -2.05, 0, -0.02, mats.steelHatch);
  const pbCamLug = makeSteelBlock(0.68, 0.30, 0.26, -3.55, -0.34, -0.02, mats.steelDark);
  const pbBore = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 4.3, 20, 1, true, 0, Math.PI), mats.rifling);
  pbBore.rotation.z = -Math.PI / 2;
  pbBore.rotation.x = Math.PI;
  pbBore.position.set(-2.05, 0, 0.12);
  pistolBarrelGroup.add(pbTube, pbCamLug, pbBore);
  pistolGroup.add(pistolBarrelGroup);

  // 7d. Helical Recoil Spring & Guide Rod beneath Barrel
  const recoilSpringGroup = new THREE.Group();
  recoilSpringGroup.position.set(3.25, 0.42, 0.12);
  const springPts = [];
  const coils = 13;
  for (let i = 0; i <= coils * 8; i++) {
    const f = i / (coils * 8);
    const ang = f * coils * Math.PI * 2;
    springPts.push(new THREE.Vector3(-f * 2.5, Math.sin(ang) * 0.15, Math.cos(ang) * 0.14));
  }
  const recoilSpringMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 96, 0.044, 8, false),
    mats.accentOrange,
  );
  addInkOutline(recoilSpringMesh, 1.12);
  const guideRod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.55, 12), mats.steelBright);
  guideRod.rotation.z = Math.PI / 2;
  guideRod.position.x = -1.275;
  recoilSpringGroup.add(recoilSpringMesh, guideRod);
  pistolGroup.add(recoilSpringGroup);

  // 7e. Reciprocating Cutaway Steel Slide with 5 Cocking Serrations, Striker Spring & Extractor Hook
  const slideGroup = new THREE.Group();
  const slideTop = makeSteelBlock(5.75, 0.36, 0.44, 0.55, 1.42, -0.02, mats.steelHatch);
  const slideBack = makeSteelBlock(1.45, 0.72, 0.44, -1.70, 0.92, -0.02, mats.steelHatch);
  const slideFront = makeSteelBlock(0.65, 0.72, 0.44, 3.10, 0.92, -0.02, mats.steelHatch);
  const frontSight = makeSteelBlock(0.24, 0.18, 0.16, 3.15, 1.66, 0.0, mats.steelDark);
  const rearSight = makeSteelBlock(0.32, 0.20, 0.18, -2.02, 1.66, 0.0, mats.steelDark);

  // 5 angled rear slide cocking serrations (f_075!)
  for (let s = 0; s < 5; s++) {
    const ser = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.62, 0.50), new THREE.MeshBasicMaterial({ color: 0x26303a }));
    ser.position.set(-2.12 + s * 0.17, 1.02, 0.0);
    ser.rotation.z = -0.14;
    slideGroup.add(ser);
  }

  // Internal Firing Pin + Striker Return Spring inside Slide cutaway!
  const slideStriker = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.25, 12), mats.steelBright);
  slideStriker.rotation.z = Math.PI / 2;
  slideStriker.position.set(-1.62, 0.96, 0.14);
  addInkOutline(slideStriker, 1.09);

  const stSpringPts = [];
  for (let i = 0; i <= 48; i++) {
    const f = i / 48;
    const ang = f * 7 * Math.PI * 2;
    stSpringPts.push(new THREE.Vector3(-2.15 + f * 0.95, 0.96 + Math.sin(ang) * 0.11, 0.14 + Math.cos(ang) * 0.09));
  }
  const strikerSpring = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stSpringPts), 48, 0.024, 6, false),
    mats.steelDark,
  );

  // Bold Orange Extractor Hook gripping rim!
  const extractorHook = makeSteelBlock(0.88, 0.14, 0.14, -1.02, 1.18, 0.22, mats.accentOrange);

  slideGroup.add(slideTop, slideBack, slideFront, frontSight, rearSight, slideStriker, strikerSpring, extractorHook);
  pistolGroup.add(slideGroup);

  // Active Chambered / Ejecting Casing & Feeding Next Round inside Pistol Cycle
  const { group: pistolSpentCasing } = makeCartridgeMeshes(mats, true);
  pistolSpentCasing.scale.setScalar(0.38);
  pistolSpentCasing.children[1].visible = false;
  pistolSpentCasing.rotation.z = -Math.PI / 2;
  pistolGroup.add(pistolSpentCasing);

  const { group: pistolNextRound } = makeCartridgeMeshes(mats, true);
  pistolNextRound.scale.setScalar(0.38);
  pistolNextRound.rotation.z = -Math.PI / 2;
  pistolGroup.add(pistolNextRound);

  return {
    mats,
    heroGroup,
    solidCartridge,
    casingSolid,
    bulletSolid,
    cutGroup,
    cutCasingHalf,
    cutWallL,
    cutWallR,
    obturSleeve,
    cutBullet,
    primerGroup,
    powderInstanced,
    pelletSeeds,
    gasBubblesCore,
    gasBubblesHull,
    bubbleSeeds,
    gasGlowMesh,
    gasGlowMat,
    sparkGroup,
    impactTicks,
    caliperGroup,
    calJawL,
    calJawR,
    rulerMesh,
    burnDemoGroup,
    trailInstanced,
    trailSeeds,
    matchGroup,
    flameClusters,
    smokePuffs,
    breechGroup,
    pinGroup,
    gaugeGroup,
    needlePivot,
    arrowForward,
    arrowBackward,
    chamberArrows,
    obturArrows,
    shockwaveMesh,
    shockwaveMat,
    helixGroup,
    helixDots,
    footballGroup,
    eyePairGroup,
    eyes,
    corkBottleGroup,
    corkMesh,
    bottleFizz,
    pistolGroup,
    frameMesh,
    triggerGroup,
    magGroup,
    magRounds,
    magFollower,
    magSpring,
    pistolBarrelGroup,
    recoilSpringGroup,
    recoilSpringMesh,
    slideGroup,
    extractorHook,
    pistolSpentCasing,
    pistolNextRound,
  };
}
