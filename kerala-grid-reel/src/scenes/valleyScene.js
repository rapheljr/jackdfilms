import * as THREE from "three";
import {
  addCartoonMesh,
  createCatenaryCable,
  createConcreteDamTexture,
  createGrassGroundTexture,
  createHazardPlateTexture,
  createLightningBolt,
  createMangaloreTileTexture,
  createToonMat,
  createWaterfallTexture,
  makeRng,
  roundedBox,
} from "../toon.js";

function createCoconutPalm(scale = 1, lean = 0.16) {
  const g = new THREE.Group();
  const trunkSegs = 6;
  const trunkMat = createToonMat(0x845430);
  let curY = 0;
  let curX = 0;
  for (let i = 0; i < trunkSegs; i++) {
    const h = 0.62 * scale;
    const rBot = (0.145 - i * 0.012) * scale;
    const rTop = (0.128 - i * 0.012) * scale;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 8), trunkMat);
    const tilt = lean * (i / trunkSegs);
    seg.position.set(curX + Math.sin(tilt) * (h * 0.4), curY + h * 0.5, 0);
    seg.rotation.z = -tilt;
    seg.castShadow = true;
    g.add(seg);
    curX += Math.sin(tilt) * h * 0.85;
    curY += Math.cos(tilt) * h * 0.96;
  }

  const crown = new THREE.Group();
  crown.position.set(curX, curY, 0);
  for (let c = 0; c < 3; c++) {
    const ang = (c / 3) * Math.PI * 2;
    const nut = addCartoonMesh(crown, new THREE.SphereGeometry(0.11 * scale, 8, 8), 0x623e1e, { outline: 0.008 });
    nut.position.set(Math.cos(ang) * 0.14 * scale, -0.08 * scale, Math.sin(ang) * 0.14 * scale);
  }
  const frondMat = createToonMat(0x41a345, { side: THREE.DoubleSide });
  for (let f = 0; f < 7; f++) {
    const yaw = (f / 7) * Math.PI * 2;
    const frondPivot = new THREE.Group();
    frondPivot.rotation.y = yaw;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.32 * scale, 1.8 * scale, 5), frondMat);
    blade.scale.set(1, 1, 0.18);
    blade.rotation.z = -1.24;
    blade.position.set(0.76 * scale, 0.12 * scale, 0);
    blade.castShadow = true;
    frondPivot.add(blade);
    crown.add(frondPivot);
  }
  g.add(crown);
  g.userData.crown = crown;
  return g;
}

function createRoundedTree(scale = 1, tint = 0x5ab846) {
  const g = new THREE.Group();
  const trunk = addCartoonMesh(g, new THREE.CylinderGeometry(0.16 * scale, 0.24 * scale, 1.5 * scale, 8), 0x794927, { outline: 0.009 });
  trunk.position.y = 0.75 * scale;

  const puffs = [
    [0, 2.05, 0, 1.05, tint],
    [-0.58, 1.78, 0.35, 0.78, 0x4ca63d],
    [0.58, 1.82, -0.25, 0.82, 0x6ac752],
    [0.05, 2.58, -0.1, 0.72, 0x77d15c],
  ];
  for (const [px, py, pz, r, col] of puffs) {
    const s = addCartoonMesh(g, new THREE.SphereGeometry(r * scale, 14, 12), col, { outline: 0.01 });
    s.position.set(px * scale, py * scale, pz * scale);
  }
  return g;
}

function createKeralaCottage(tileTex, scale = 1, isHero = false) {
  const g = new THREE.Group();
  const wallCol = isHero ? 0xfbf4e4 : 0xf6eedb;
  const base = addCartoonMesh(g, roundedBox(2.65 * scale, 1.38 * scale, 2.25 * scale, 0.04), wallCol, { outline: 0.01 });
  base.position.y = 0.69 * scale;

  // Laterite terracotta plinth + small porch step
  const plinth = addCartoonMesh(g, roundedBox(2.8 * scale, 0.26 * scale, 2.42 * scale, 0.03), 0x9b4427, { outline: 0.008 });
  plinth.position.y = 0.13 * scale;

  // Sloped Mangalore Clay-Tiled Gable Roof
  const roofMat = createToonMat(0xffffff, { map: tileTex, roughness: 0.78 });
  const roofL = new THREE.Mesh(roundedBox(1.82 * scale, 0.15 * scale, 2.72 * scale, 0.03), roofMat);
  roofL.position.set(-0.74 * scale, 1.76 * scale, 0);
  roofL.rotation.z = 0.52;
  roofL.castShadow = true;
  g.add(roofL);

  const roofR = new THREE.Mesh(roundedBox(1.82 * scale, 0.15 * scale, 2.72 * scale, 0.03), roofMat);
  roofR.position.set(0.74 * scale, 1.76 * scale, 0);
  roofR.rotation.z = -0.52;
  roofR.castShadow = true;
  g.add(roofR);

  // Ridge beam cap
  const ridge = addCartoonMesh(g, roundedBox(0.22 * scale, 0.16 * scale, 2.76 * scale, 0.03), 0x8f3318, { outline: 0.006 });
  ridge.position.set(0, 2.18 * scale, 0);

  // Front wooden verandah door
  const door = addCartoonMesh(g, roundedBox(0.46 * scale, 0.88 * scale, 0.08 * scale, 0.02), 0x6b3b1e, { outline: 0.006 });
  door.position.set(0, 0.68 * scale, 1.13 * scale);

  // Lit Windows with dark brown wooden frames
  const winMat = new THREE.MeshBasicMaterial({ color: 0x2c3c56 });
  const addWin = (wx, wy, wz, ry = 0) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = ry;
    addCartoonMesh(wg, roundedBox(0.54 * scale, 0.58 * scale, 0.07 * scale, 0.015), 0x5d3318, { outline: 0.005 });
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * scale, 0.46 * scale), winMat);
    pane.position.z = 0.04 * scale;
    wg.add(pane);
    g.add(wg);
  };
  addWin(-0.74 * scale, 0.8 * scale, 1.13 * scale);
  addWin(0.74 * scale, 0.8 * scale, 1.13 * scale);
  addWin(1.33 * scale, 0.8 * scale, 0, Math.PI / 2);

  g.userData.winMat = winMat;
  return g;
}

export function createValleyScene(parentScene) {
  const root = new THREE.Group();
  parentScene.add(root);

  const tileTex = createMangaloreTileTexture();
  const grassTex = createGrassGroundTexture();
  const damTex = createConcreteDamTexture();
  const waterfallTex = createWaterfallTexture();
  const rng = makeRng(2026);

  // ==================== GRADIENT PAINTED SKY DOME + CLOUDS ====================
  const skyUniforms = {
    uTop: { value: new THREE.Color(0x5bb2ee) },
    uHorizon: { value: new THREE.Color(0xdcf3ff) },
  };
  const skyGeo = new THREE.SphereGeometry(95, 28, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      varying vec3 vPos;
      void main() {
        float h = clamp(normalize(vPos).y * 1.45, 0.0, 1.0);
        vec3 col = mix(uHorizon, uTop, pow(h, 0.72));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  root.add(skyDome);

  // Stylized floating fluffy clouds
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xfbfdff, transparent: true, opacity: 0.92 });
  const cloudGroup = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const cg = new THREE.Group();
    const cx = -34 + (i % 6) * 14 + (rng() - 0.5) * 4;
    const cy = 20 + rng() * 9;
    const cz = -42 - Math.floor(i / 6) * 18;
    cg.position.set(cx, cy, cz);
    for (let p = 0; p < 4; p++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1.7 + rng() * 1.3, 10, 8), cloudMat);
      puff.scale.set(1.35, 0.72, 0.75);
      puff.position.set((p - 1.5) * 1.4, (p === 1 || p === 2 ? 0.55 : 0), (rng() - 0.5) * 0.5);
      cg.add(puff);
    }
    cloudGroup.add(cg);
  }
  root.add(cloudGroup);

  // ==================== EMERALD MEADOW TERRAIN + ROAD + RIVER ====================
  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(100, 2, 120),
    createToonMat(0xffffff, { map: grassTex, roughness: 0.92 })
  );
  ground.position.set(0, -1, -20);
  ground.receiveShadow = true;
  root.add(ground);

  // Soft green valley rim hills on left/right sides (never overlapping camera sightlines!)
  for (const [hx, hz, rx, ry, rz, col] of [
    [-19, -8, 9, 4.5, 16, 0x62af43],
    [18, -6, 9, 5.2, 18, 0x5aa63c],
    [-21, 6, 8, 3.6, 12, 0x6cb848],
    [19, 8, 8, 3.8, 12, 0x63af42],
  ]) {
    const hill = addCartoonMesh(root, new THREE.SphereGeometry(1, 14, 10), col, { outline: 0, roughness: 0.9 });
    hill.scale.set(rx, ry, rz);
    hill.position.set(hx, -0.4, hz);
  }

  // Winding dirt/laterite Kerala village lane
  const roadMat = createToonMat(0xd5bd8b, { roughness: 0.9 });
  for (let i = 0; i < 19; i++) {
    const roadSeg = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.28, 0.07, 14), roadMat);
    const z = 14 - i * 2.05;
    const x = Math.sin(i * 0.34) * 1.35 - 0.85;
    roadSeg.position.set(x, 0.02, z);
    roadSeg.scale.set(1.38, 1, 1.5);
    roadSeg.receiveShadow = true;
    root.add(roadSeg);
  }

  // ==================== 3-TIER LAYERED WESTERN GHATS MOUNTAINS ====================
  const peakTiers = [
    // Far misty ridge silhouettes
    { r: 22, h: 36, col: 0xa0c2d4, items: [[-34, -66], [-12, -70], [10, -72], [32, -65]] },
    // Mid emerald-sage mountain slopes
    { r: 17, h: 26, col: 0x67987e, items: [[-24, -56], [-4, -58], [18, -56], [-38, -50], [36, -50]] },
    // Fore misty ridges + mist clouds
    { r: 13, h: 17, col: 0x4c8563, items: [[-18, -44], [15, -43]] },
  ];
  const mistMat = new THREE.MeshBasicMaterial({ color: 0xeef7fc, transparent: true, opacity: 0.72 });
  for (const tier of peakTiers) {
    const mat = createToonMat(tier.col, { roughness: 0.94 });
    for (const [px, pz] of tier.items) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 8), mat);
      cone.position.set(px, tier.h * 0.45, pz);
      root.add(cone);
      const mist = new THREE.Mesh(new THREE.SphereGeometry(tier.r * 0.44, 10, 8), mistMat);
      mist.scale.set(1.9, 0.28, 0.85);
      mist.position.set(px + 1.8, tier.h * 0.65, pz + 3.5);
      root.add(mist);
    }
  }

  // ==================== SPARKLING PERIYAR RIVER + STONES ====================
  const riverMat = createToonMat(0x38bbea, {
    roughness: 0.22,
    metalness: 0.12,
    emissive: new THREE.Color(0x13597a),
    emissiveIntensity: 0.2,
  });
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xbef1ff, transparent: true, opacity: 0.75 });
  const rockMat = createToonMat(0x88867c, { roughness: 0.88 });
  for (let i = 0; i < 19; i++) {
    const z = -21.5 + i * 2.15;
    const x = -5.4 - Math.sin(i * 0.32) * 1.75;
    const seg = new THREE.Mesh(roundedBox(4.3, 0.12, 2.6, 0.04), riverMat);
    seg.position.set(x, 0.03, z);
    seg.rotation.y = Math.cos(i * 0.32) * 0.26;
    seg.receiveShadow = true;
    root.add(seg);

    // Center white ripple streak
    const streak = new THREE.Mesh(roundedBox(0.45 + (i % 3) * 0.2, 0.03, 1.4, 0.015), foamMat);
    streak.position.set(x + (i % 2 - 0.5) * 0.6, 0.095, z);
    streak.rotation.y = seg.rotation.y;
    root.add(streak);

    // Riverbank pebbles
    for (const side of [-1, 1]) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + rng() * 0.22, 1), rockMat);
      rock.scale.set(1.3, 0.65, 1.0);
      rock.position.set(x + side * (2.25 + rng() * 0.35), 0.12, z + (rng() - 0.5) * 1.2);
      rock.castShadow = true;
      root.add(rock);
    }
  }

  // ==================== INSTANCED GRASS TUFTS & WILDFLOWERS ====================
  const grassBladeGeo = new THREE.ConeGeometry(0.055, 0.34, 4);
  grassBladeGeo.translate(0, 0.17, 0);
  const grassInstMat = createToonMat(0x85cf48, { roughness: 0.85 });
  const grassMesh = new THREE.InstancedMesh(grassBladeGeo, grassInstMat, 1200);
  grassMesh.receiveShadow = true;

  const flowerGeo = new THREE.CylinderGeometry(0.075, 0.03, 0.05, 6);
  const flowerMat = createToonMat(0xffffff, { roughness: 0.7 });
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, 260);

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  let gi = 0;
  let fi = 0;
  for (let attempt = 0; attempt < 2600 && gi < 1200; attempt++) {
    const gx = (rng() - 0.5) * 34;
    const gz = -22 + rng() * 38;
    // Skip river & main road
    const roadX = Math.sin(((14 - gz) / 2.05) * 0.34) * 1.35 - 0.85;
    const riverX = -5.4 - Math.sin(((gz + 21.5) / 2.15) * 0.32) * 1.75;
    if (Math.abs(gx - roadX) < 1.8 || Math.abs(gx - riverX) < 2.6) continue;
    // Skip dam/booster/greybox footprints
    if (gz < -20 || (Math.abs(gx + 2.2) < 2.1 && Math.abs(gz + 9.0) < 1.8)) continue;

    dummy.position.set(gx, 0, gz);
    dummy.rotation.set((rng() - 0.5) * 0.3, rng() * Math.PI * 2, (rng() - 0.5) * 0.3);
    const sc = 0.7 + rng() * 0.85;
    dummy.scale.set(sc, sc * (0.8 + rng() * 0.6), sc);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(gi, dummy.matrix);
    cTmp.setHex(rng() > 0.45 ? 0x86cf4a : rng() > 0.5 ? 0x67b33a : 0x9edd5a);
    grassMesh.setColorAt(gi, cTmp);
    gi++;

    if (fi < 260 && rng() > 0.72) {
      dummy.position.set(gx + 0.08, 0.16 * sc, gz + 0.05);
      dummy.rotation.set((rng() - 0.5) * 0.25, rng() * Math.PI, (rng() - 0.5) * 0.25);
      dummy.scale.setScalar(0.8 + rng() * 0.65);
      dummy.updateMatrix();
      flowerMesh.setMatrixAt(fi, dummy.matrix);
      flowerMesh.setColorAt(fi, cTmp.setHex(rng() > 0.35 ? 0xfff6d2 : 0xffd14a));
      fi++;
    }
  }
  grassMesh.count = gi;
  flowerMesh.count = fi;
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  flowerMesh.instanceMatrix.needsUpdate = true;
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  root.add(grassMesh, flowerMesh);

  // ==================== CONCRETE HYDRO DAM (z = -24) ====================
  const damGroup = new THREE.Group();
  damGroup.position.set(-2.5, 0, -24);

  // Organic terraced Western Ghats rocky gorge slopes framing left & right of dam
  for (const [cx, cy, cz, r, h, col] of [
    [-12.5, 6.2, -0.5, 7.2, 14.5, 0x567a54],
    [-16.2, 8.2, -3.0, 9.0, 18.0, 0x4b6e4a],
    [13.0, 6.6, -0.5, 7.8, 15.5, 0x567a54],
    [17.0, 8.8, -3.2, 9.5, 19.0, 0x4b6e4a],
  ]) {
    const slope = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), createToonMat(col, { roughness: 0.88 }));
    slope.position.set(cx, cy, cz);
    slope.castShadow = true;
    slope.receiveShadow = true;
    damGroup.add(slope);
  }

  // 4 Concrete Dam Blocks (drop neatly during "dam" beat)
  const concreteMat = createToonMat(0xffffff, { map: damTex, roughness: 0.85 });
  const damBlocks = [];
  for (let i = 0; i < 4; i++) {
    const blk = new THREE.Mesh(roundedBox(3.9, 11.6, 3.8, 0.08), concreteMat);
    blk.position.set(-6.0 + i * 4.0, 5.8, 0);
    blk.castShadow = true;
    blk.receiveShadow = true;
    // Top concrete roadway parapet lip
    const cap = addCartoonMesh(blk, roundedBox(4.02, 0.55, 4.15, 0.05), 0xb8b29f, { outline: 0.008 });
    cap.position.y = 5.6;
    damBlocks.push(blk);
    damGroup.add(blk);
  }

  // Broad Spillway Waterfall on left bay of Dam (UV-animated in timeline.js!)
  const waterfallMat = createToonMat(0xffffff, {
    map: waterfallTex,
    roughness: 0.25,
    emissive: new THREE.Color(0x2ca2d4),
    emissiveIntensity: 0.22,
  });
  const spillwayFall = new THREE.Mesh(roundedBox(3.4, 10.2, 0.45, 0.08), waterfallMat);
  spillwayFall.position.set(-5.8, 5.0, 2.0);
  damGroup.add(spillwayFall);

  // White foaming splash pool at spillway base
  const splashPool = new THREE.Group();
  splashPool.position.set(-5.8, 0.28, 2.65);
  for (let s = 0; s < 5; s++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.62 + (s % 2) * 0.25, 10, 8), foamMat);
    sp.scale.set(1.4, 0.55, 1.0);
    sp.position.set(-1.3 + s * 0.65, 0.1, (s % 2 - 0.5) * 0.45);
    splashPool.add(sp);
  }
  damGroup.add(splashPool);

  // Penstock Pipe + Gate Valve Wheel + Huge Hydro Turbine Wheel outside Dam!
  const penstockGroup = new THREE.Group();
  penstockGroup.position.set(3.2, 0, 2.6);

  const pipeBody = addCartoonMesh(penstockGroup, new THREE.CylinderGeometry(0.64, 0.64, 10.6, 18), 0x3f8dd2, {
    outline: 0.01,
    matOpts: { metalness: 0.25, roughness: 0.42 },
  });
  pipeBody.position.y = 5.3;

  // Metallic flange rings along penstock pipe
  for (const fy of [1.8, 4.2, 7.8, 9.6]) {
    addCartoonMesh(penstockGroup, new THREE.CylinderGeometry(0.75, 0.75, 0.22, 18), 0x2c5c8a, { outline: 0.007 })
      .position.y = fy;
  }

  // Translucent bright rushing water core
  const waterJet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.4, 9.9, 14),
    new THREE.MeshBasicMaterial({ color: 0x7ee4ff })
  );
  waterJet.position.set(0, 5.0, 0.36);
  penstockGroup.add(waterJet);

  // Gate valve housing & orange spoked turn-wheel
  const gateCollar = addCartoonMesh(penstockGroup, roundedBox(1.55, 0.76, 1.55, 0.06), 0x58657a, { outline: 0.009 });
  gateCollar.position.y = 6.2;

  const gateValve = new THREE.Group();
  gateValve.position.set(0, 6.2, 1.05);
  addCartoonMesh(gateValve, new THREE.TorusGeometry(0.58, 0.095, 12, 24), 0xf06e2e, { outline: 0.01 });
  for (let s = 0; s < 4; s++) {
    const sp = addCartoonMesh(gateValve, new THREE.CylinderGeometry(0.052, 0.052, 1.1, 8), 0xf06e2e, { outline: 0 });
    sp.rotation.z = (s / 4) * Math.PI;
  }
  penstockGroup.add(gateValve);

  // Industrial Turbine Frame + Huge Spoked Wheel with Copper Coils & Magnets!
  const damWheelBase = new THREE.Group();
  damWheelBase.position.set(-1.6, 2.35, 0.55);
  const damWheelPivot = new THREE.Group();
  addCartoonMesh(damWheelPivot, new THREE.TorusGeometry(1.92, 0.18, 14, 36), 0xa84b26, { outline: 0.01 });
  addCartoonMesh(damWheelPivot, new THREE.CylinderGeometry(0.35, 0.35, 0.5, 16), 0xe2af46, { outline: 0.008 }).rotation.x = Math.PI / 2;

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const sp = addCartoonMesh(damWheelPivot, new THREE.CylinderGeometry(0.085, 0.085, 3.65, 8), 0x855128, { outline: 0.006 });
    sp.rotation.z = ang;
    const mag = addCartoonMesh(damWheelPivot, roundedBox(0.48, 0.36, 0.44, 0.04), i % 2 === 0 ? 0xe0372e : 0x2c68cf, { outline: 0.008 });
    mag.position.set(Math.cos(ang) * 1.92, Math.sin(ang) * 1.92, 0);
    mag.rotation.z = ang;
  }
  damWheelBase.add(damWheelPivot);

  const damStatorMat = createToonMat(0xf0842d, { metalness: 0.5, roughness: 0.32 });
  addCartoonMesh(damWheelBase, new THREE.TorusGeometry(2.38, 0.12, 10, 36), 0x3b4860, { outline: 0.008 }).position.z = -0.1;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.4, 12), damStatorMat);
    c.position.set(Math.cos(ang) * 2.38, Math.sin(ang) * 2.38, 0.05);
    c.rotation.z = ang + Math.PI / 2;
    damWheelBase.add(c);
  }
  penstockGroup.add(damWheelBase);
  damGroup.add(penstockGroup);
  root.add(damGroup);

  // ==================== BOOSTER STATION (x=-2.2, z=-9.0) ====================
  const boosterGroup = new THREE.Group();
  boosterGroup.position.set(-2.2, 0, -9.0);

  // Chamfered concrete pad
  addCartoonMesh(boosterGroup, roundedBox(3.5, 0.36, 2.5, 0.06), 0xc7c2b3, { outline: 0.009 }).position.y = 0.18;

  // Thick Brushed-Steel Square Iron Ring
  const ironRing = new THREE.Group();
  ironRing.position.y = 1.68;
  const ringCol = 0x4c5669;
  const ringOpts = { outline: 0.009, matOpts: { metalness: 0.38, roughness: 0.42 } };
  addCartoonMesh(ironRing, roundedBox(2.02, 0.35, 0.44, 0.04), ringCol, ringOpts).position.y = 0.85;
  addCartoonMesh(ironRing, roundedBox(2.02, 0.35, 0.44, 0.04), ringCol, ringOpts).position.y = -0.85;
  addCartoonMesh(ironRing, roundedBox(0.35, 2.02, 0.44, 0.04), ringCol, ringOpts).position.x = -0.84;
  addCartoonMesh(ironRing, roundedBox(0.35, 2.02, 0.44, 0.04), ringCol, ringOpts).position.x = 0.84;
  boosterGroup.add(ironRing);

  const boosterInCoilMat = createToonMat(0xf5902e, {
    metalness: 0.48,
    roughness: 0.3,
    emissive: new THREE.Color(0xff7b1c),
    emissiveIntensity: 0.65,
  });
  const boosterInCoil = new THREE.Group();
  boosterInCoil.position.set(-0.84, 1.68, 0);
  for (let i = 0; i < 3; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.068, 12, 24), boosterInCoilMat);
    loop.rotation.x = Math.PI / 2;
    loop.position.y = -0.36 + i * 0.36;
    boosterInCoil.add(loop);
  }
  boosterGroup.add(boosterInCoil);

  const boosterOutCoilMat = createToonMat(0x55d8ff, {
    metalness: 0.35,
    roughness: 0.25,
    emissive: new THREE.Color(0x2ebfff),
    emissiveIntensity: 0.9,
  });
  const boosterOutCoil = new THREE.Group();
  boosterOutCoil.position.set(0.84, 1.68, 0);
  for (let i = 0; i < 9; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.042, 10, 24), boosterOutCoilMat);
    loop.rotation.x = Math.PI / 2;
    loop.position.y = -0.48 + i * 0.12;
    boosterOutCoil.add(loop);
  }
  boosterGroup.add(boosterOutCoil);

  // Industrial Teal Transformer Housing Shell with Cooling Fins + Bushings
  const boosterShell = new THREE.Group();
  boosterShell.position.y = 1.68;
  addCartoonMesh(boosterShell, roundedBox(2.42, 2.08, 0.38, 0.05), 0x337f75, { outline: 0.009 }).position.z = -0.58;
  addCartoonMesh(boosterShell, roundedBox(0.3, 2.08, 1.4, 0.05), 0x337f75, { outline: 0.009 }).position.x = -1.06;
  addCartoonMesh(boosterShell, roundedBox(0.3, 2.08, 1.4, 0.05), 0x337f75, { outline: 0.009 }).position.x = 1.06;
  addCartoonMesh(boosterShell, roundedBox(2.6, 0.24, 1.56, 0.05), 0x41968b, { outline: 0.008 }).position.y = 1.06;
  // Side cooling radiator fins
  for (const sx of [-1.25, 1.25]) {
    for (let f = -2; f <= 2; f++) {
      addCartoonMesh(boosterShell, roundedBox(0.14, 1.45, 0.08, 0.02), 0x296860, { outline: 0 }).position.set(sx, -0.08, f * 0.24);
    }
  }
  for (const bx of [-0.66, 0.66]) {
    addCartoonMesh(boosterShell, new THREE.CylinderGeometry(0.11, 0.14, 0.58, 14), 0xd8f1fa, { outline: 0.006 }).position.set(bx, 1.42, 0);
  }
  boosterShell.visible = false;
  boosterGroup.add(boosterShell);
  root.add(boosterGroup);

  // ==================== KSEB HIGH-TENSION STEEL PYLON TOWER (x=3.8, z=-2.0) ====================
  const towerGroup = new THREE.Group();
  towerGroup.position.set(3.8, 0, -2.0);
  const steelColor = 0x6c7a8e;
  const legSpreadBot = 1.45;
  const legSpreadTop = 0.44;
  const towerH = 10.6;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = addCartoonMesh(towerGroup, new THREE.CylinderGeometry(0.065, 0.115, towerH, 8), steelColor, {
        outline: 0.007,
        matOpts: { metalness: 0.42, roughness: 0.45 },
      });
      leg.position.set(sx * ((legSpreadBot + legSpreadTop) * 0.5), towerH * 0.5, sz * ((legSpreadBot + legSpreadTop) * 0.5));
      leg.rotation.z = sx * 0.095;
      leg.rotation.x = -sz * 0.095;
    }
  }
  for (let h = 1.5; h < towerH; h += 2.0) {
    const f = 1 - h / towerH;
    const span = legSpreadTop * 2 + (legSpreadBot - legSpreadTop) * 2 * f;
    const bFront = addCartoonMesh(towerGroup, roundedBox(span, 0.085, 0.085, 0.015), steelColor, { outline: 0 });
    bFront.position.set(0, h, span * 0.48);
    const bBack = bFront.clone();
    bBack.position.z = -span * 0.48;
    towerGroup.add(bBack);
  }

  // Glossy translucent teal glass disc insulator strings (dgs_sheet.jpg row 4 col 2!)
  const glassInsMat = new THREE.MeshPhysicalMaterial({
    color: 0x56e4eb,
    roughness: 0.12,
    metalness: 0.05,
    transmission: 0.35,
    transparent: true,
    opacity: 0.9,
  });
  for (const armY of [7.8, 9.6]) {
    const arm = addCartoonMesh(towerGroup, roundedBox(4.5, 0.2, 0.26, 0.03), steelColor, { outline: 0.007 });
    arm.position.y = armY;
    for (const ax of [-1.95, 1.95]) {
      const insString = new THREE.Group();
      insString.position.set(ax, armY - 0.14, 0);
      addCartoonMesh(insString, new THREE.CylinderGeometry(0.035, 0.035, 0.98, 8), 0x454f60, { outline: 0 }).position.y = -0.45;
      for (let d = 0; d < 6; d++) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.095, 16), glassInsMat);
        disc.position.y = -d * 0.155;
        insString.add(disc);
      }
      towerGroup.add(insString);
    }
  }
  root.add(towerGroup);

  // ==================== ROADSIDE GREY STEP-DOWN TRANSFORMER BOX (x=-3.4, z=5.2) ====================
  const greyBoxGroup = new THREE.Group();
  greyBoxGroup.position.set(-3.4, 0, 5.2);

  addCartoonMesh(greyBoxGroup, new THREE.CylinderGeometry(0.18, 0.23, 6.5, 14), 0x774727, { outline: 0.009 }).position.y = 3.25;
  addCartoonMesh(greyBoxGroup, roundedBox(1.5, 0.14, 0.16, 0.02), 0x5d361b, { outline: 0.006 }).position.set(0, 6.1, 0);

  const cabinet = new THREE.Group();
  cabinet.position.set(0, 2.65, 0.65);
  addCartoonMesh(cabinet, roundedBox(1.48, 1.68, 0.88, 0.05), 0x919cab, { outline: 0.009, matOpts: { metalness: 0.3, roughness: 0.52 } }).position.z = -0.3;
  addCartoonMesh(cabinet, roundedBox(1.28, 1.48, 0.12, 0.02), 0x353c4d, { outline: 0 }).position.z = -0.05;

  for (let i = 0; i < 8; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 10, 18), boosterOutCoilMat);
    loop.rotation.x = Math.PI / 2;
    loop.position.set(-0.34, -0.35 + i * 0.1, 0.05);
    cabinet.add(loop);
  }
  for (let i = 0; i < 3; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.05, 10, 18), boosterInCoilMat);
    loop.rotation.x = Math.PI / 2;
    loop.position.set(0.34, -0.15 + i * 0.15, 0.05);
    cabinet.add(loop);
  }

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.72, 0, 0.18);
  addCartoonMesh(doorPivot, roundedBox(1.45, 1.64, 0.11, 0.03), 0xa1acb9, { outline: 0.008 }).position.set(0.72, 0, 0);
  const hazardSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.46),
    new THREE.MeshBasicMaterial({ map: createHazardPlateTexture() })
  );
  hazardSign.position.set(0.72, 0.1, 0.062);
  doorPivot.add(hazardSign);
  cabinet.add(doorPivot);
  greyBoxGroup.add(cabinet);
  root.add(greyBoxGroup);

  // ==================== SAGGING CATENARY POWER LINES + ENERGY PULSES ====================
  const damWire = createCatenaryCable(
    new THREE.Vector3(-0.9, 3.4, -21.2),
    new THREE.Vector3(-3.04, 2.2, -9.0),
    { sag: 0.95, radius: 0.038, color: 0x383f4f, pulseColor: 0xff9f33, pulseCount: 5 }
  );
  // Pre-tower dangling wire + Post-tower high wire
  const hvLowA = createCatenaryCable(
    new THREE.Vector3(-1.35, 3.2, -9.0),
    new THREE.Vector3(1.85, 1.9, -2.0),
    { sag: 0.65, radius: 0.042, color: 0x2c3648, pulseColor: 0x5ae6ff, pulseCount: 5 }
  );
  const hvLowB = createCatenaryCable(
    new THREE.Vector3(1.85, 1.9, -2.0),
    new THREE.Vector3(-3.4, 3.55, 5.2),
    { sag: 0.6, radius: 0.042, color: 0x2c3648, pulseColor: 0x5ae6ff, pulseCount: 5 }
  );
  const hvHighA = createCatenaryCable(
    new THREE.Vector3(-1.35, 3.2, -9.0),
    new THREE.Vector3(1.85, 8.7, -2.0),
    { sag: 0.75, radius: 0.042, color: 0x2c3648, pulseColor: 0x5ae6ff, pulseCount: 5 }
  );
  const hvHighB = createCatenaryCable(
    new THREE.Vector3(1.85, 8.7, -2.0),
    new THREE.Vector3(-3.4, 5.95, 5.2),
    { sag: 0.85, radius: 0.042, color: 0x2c3648, pulseColor: 0x5ae6ff, pulseCount: 5 }
  );
  const dropServiceWire = createCatenaryCable(
    new THREE.Vector3(-3.4, 3.0, 5.7),
    new THREE.Vector3(-4.5, 2.1, 8.6),
    { sag: 0.35, radius: 0.032, color: 0x2c3648, pulseColor: 0xffcb4d, pulseCount: 3 }
  );
  const heroZapBolt = createLightningBolt(0x9ef4ff, 0.07);
  root.add(damWire, hvLowA, hvLowB, hvHighA, hvHighB, dropServiceWire, heroZapBolt);

  // ==================== KERALA COTTAGES + BROADLEAF TREES + COCONUT PALMS ====================
  const cottages = [];
  const homeCottage = createKeralaCottage(tileTex, 1.25, true);
  homeCottage.position.set(-4.6, 0, 9.2);
  homeCottage.rotation.y = 0.25;
  root.add(homeCottage);
  cottages.push(homeCottage);

  const villageSpecs = [
    [2.6, 8.2, -0.35, 1.0],
    [-8.4, 2.4, 0.45, 0.92],
    [7.0, 3.8, -0.5, 0.95],
    [-1.2, -14.6, 0.15, 0.85],
    [6.4, -13.2, -0.4, 0.88],
  ];
  for (const [cx, cz, ry, sc] of villageSpecs) {
    const c = createKeralaCottage(tileTex, sc, false);
    c.position.set(cx, 0, cz);
    c.rotation.y = ry;
    root.add(c);
    cottages.push(c);
  }

  // Lush rounded shade trees mixing seamlessly alongside tall swaying coconut palms!
  const treeSpots = [
    [-11.2, 6.5, 1.15, 0x5cb948], [9.2, 8.5, 1.1, 0x62be4d], [10.8, 1.2, 1.25, 0x4ea63d],
    [-10.8, -6.2, 1.1, 0x5cb948], [9.6, -9.2, 1.2, 0x69c653], [-11.5, -14.2, 1.3, 0x4b9e3b],
    [10.8, -16.8, 1.25, 0x5eb847], [4.2, -18.5, 1.0, 0x54ad42], [-14.2, 1.0, 1.35, 0x4ca33c],
    [12.5, -3.5, 1.3, 0x63bf4d], [2.4, 12.2, 1.05, 0x5bb646], [-8.8, 13.5, 1.2, 0x55af41],
  ];
  for (const [tx, tz, sc, tint] of treeSpots) {
    const tr = createRoundedTree(sc, tint);
    tr.position.set(tx, 0, tz);
    tr.rotation.y = rng() * Math.PI * 2;
    root.add(tr);
  }

  const palms = [];
  const palmSpots = [
    [-8.6, 11.2, 1.25], [-2.0, 13.5, 1.1], [6.0, 10.4, 1.28], [8.8, 6.2, 1.15],
    [-9.5, -2.5, 1.3], [-7.8, -10.2, 1.2], [9.0, -5.5, 1.3], [7.4, -16.2, 1.15],
    [-12.0, -18.5, 1.35], [10.8, -20.2, 1.28], [1.4, 4.4, 1.05], [-0.4, -4.8, 0.95],
    [-9.8, 5.2, 1.15], [5.8, -20.5, 1.22],
  ];
  for (let i = 0; i < palmSpots.length; i++) {
    const [px, pz, sc] = palmSpots[i];
    const p = createCoconutPalm(sc, (rng() - 0.5) * 0.34);
    p.position.set(px, 0, pz);
    p.rotation.y = rng() * Math.PI * 2;
    root.add(p);
    palms.push(p);
  }

  // ==================== EVENING FIREWORKS AT DUSK ====================
  const fireworkBursts = [];
  const fwConfigs = [
    { tStart: 91.4, pos: new THREE.Vector3(-4.2, 11.2, -28), color: 0xff5ca8 },
    { tStart: 92.8, pos: new THREE.Vector3(3.8, 12.4, -30), color: 0xffd152 },
    { tStart: 94.1, pos: new THREE.Vector3(-0.6, 13.0, -31), color: 0x4ef2ff },
  ];
  for (const cfg of fwConfigs) {
    const fg = new THREE.Group();
    fg.position.copy(cfg.pos);
    const sparks = [];
    const smat = new THREE.MeshBasicMaterial({ color: cfg.color });
    for (let k = 0; k < 30; k++) {
      const phi = Math.acos(1 - (2 * (k + 0.5)) / 30);
      const theta = Math.PI * (1 + Math.sqrt(5)) * k;
      const dir = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta)
      );
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), smat);
      orb.userData.dir = dir;
      fg.add(orb);
      sparks.push(orb);
    }
    fg.userData = { tStart: cfg.tStart, sparks };
    fg.visible = false;
    root.add(fg);
    fireworkBursts.push(fg);
  }

  // Sunlit bright golden-daytime + cool sky/green bounce lighting!
  const sunLight = new THREE.DirectionalLight(0xfff4d4, 2.25);
  sunLight.position.set(18, 30, 20);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 96;
  sunLight.shadow.camera.left = -28;
  sunLight.shadow.camera.right = 28;
  sunLight.shadow.camera.top = 28;
  sunLight.shadow.camera.bottom = -28;
  sunLight.shadow.bias = -0.0008;
  sunLight.shadow.normalBias = 0.03;
  root.add(sunLight);

  const skyHemi = new THREE.HemisphereLight(0xb8e8ff, 0x629944, 1.1);
  root.add(skyHemi);

  const rimFill = new THREE.DirectionalLight(0xfff0c8, 0.45);
  rimFill.position.set(-16, 12, -22);
  root.add(rimFill);

  return {
    root,
    skyUniforms,
    cloudMat,
    sunLight,
    skyHemi,
    rimFill,
    waterfallTex,
    damBlocks,
    penstockGroup,
    waterJet,
    gateValve,
    damWheelPivot,
    boosterGroup,
    ironRing,
    boosterInCoil,
    boosterOutCoil,
    boosterShell,
    towerGroup,
    greyBoxGroup,
    doorPivot,
    damWire,
    hvLowA,
    hvLowB,
    hvHighA,
    hvHighB,
    dropServiceWire,
    heroZapBolt,
    homeCottage,
    cottages,
    palms,
    fireworkBursts,
  };
}
