import * as THREE from "three";
import {
  makeLateriteStrataTexture,
  makeWoodGrainTexture,
  makeGravelBedTexture,
  makeBrickWallTexture,
  makeExtrudedIRailGeometry,
} from "./textures.js";

function makeCanvasSign(w, h, bgColor, borderColor, drawFn) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);
  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, w - 20, h - 20);
  }
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createPalmTree(scale = 1, seed = 1) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b472d, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2f8f3b,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });

  const curvePts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(Math.sin(seed) * 0.45, 2.2, Math.cos(seed) * 0.35),
    new THREE.Vector3(Math.sin(seed) * 0.9, 4.6, Math.cos(seed) * 0.5),
  ];
  const trunkGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 8, 0.16, 7, false);
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  g.add(trunk);

  const top = curvePts[2];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + seed;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.5, 4), leafMat);
    frond.position.set(top.x + Math.cos(a) * 1.05, top.y - 0.15, top.z + Math.sin(a) * 1.05);
    frond.rotation.z = -Math.PI * 0.48;
    frond.rotation.y = -a;
    frond.scale.set(0.55, 1, 1.3);
    frond.castShadow = true;
    g.add(frond);
  }
  g.scale.setScalar(scale);
  return g;
}

function createCloudCluster(scale = 1) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    emissive: 0xdceeff,
    emissiveIntensity: 0.18,
  });
  const blobs = [
    [0, 0, 0, 2.1],
    [-1.8, -0.35, 0.2, 1.5],
    [1.9, -0.3, -0.2, 1.6],
    [-0.9, 0.75, 0.1, 1.4],
    [1.0, 0.6, 0.2, 1.3],
  ];
  for (const [bx, by, bz, r] of blobs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.position.set(bx, by, bz);
    m.scale.set(1.2, 0.8, 0.85);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

function buildLatticeTower(height, topW, bottomW, depth, steelMat) {
  const g = new THREE.Group();
  const tiers = 5;
  const th = height / tiers;

  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers;
    const t1 = (i + 1) / tiers;
    const w0 = THREE.MathUtils.lerp(bottomW, topW, t0) * 0.5;
    const w1 = THREE.MathUtils.lerp(bottomW, topW, t1) * 0.5;
    const d = depth * 0.5;
    const y0 = -height + i * th;
    const y1 = y0 + th;

    // 4 corner leg chords + cross X braces on front & back + side collars
    for (const sz of [-d, d]) {
      for (const sx of [-1, 1]) {
        const p0 = new THREE.Vector3(sx * w0, y0, sz);
        const p1 = new THREE.Vector3(sx * w1, y1, sz);
        const len = p0.distanceTo(p1);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, len, 0.18), steelMat);
        leg.position.copy(p0).add(p1).multiplyScalar(0.5);
        leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
        leg.castShadow = true;
        g.add(leg);
      }
      // Horizontal tie
      const tie = new THREE.Mesh(new THREE.BoxGeometry(w1 * 2, 0.14, 0.14), steelMat);
      tie.position.set(0, y1, sz);
      g.add(tie);
      // Diagonal X struts
      for (const dir of [-1, 1]) {
        const a = new THREE.Vector3(-dir * w0, y0, sz);
        const b = new THREE.Vector3(dir * w1, y1, sz);
        const diag = new THREE.Mesh(new THREE.BoxGeometry(0.09, a.distanceTo(b), 0.09), steelMat);
        diag.position.copy(a).add(b).multiplyScalar(0.5);
        diag.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        g.add(diag);
      }
    }
    // Side tie Z
    for (const sx of [-1, 1]) {
      const zTie = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, depth), steelMat);
      zTie.position.set(sx * w1, y1, 0);
      g.add(zTie);
    }
  }
  return g;
}

export function createSteamLocomotive() {
  const loco = new THREE.Group();

  const ironDark = new THREE.MeshStandardMaterial({ color: 0x1c222d, roughness: 0.42, metalness: 0.5 });
  const redPaint = new THREE.MeshStandardMaterial({ color: 0xc92c2c, roughness: 0.42, metalness: 0.18 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xe6b43c, roughness: 0.25, metalness: 0.88 });
  const glassGlow = new THREE.MeshStandardMaterial({
    color: 0xfff5c0,
    emissive: 0xffd266,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.42, 2.05), ironDark);
  frame.position.set(0, 0.86, 0);
  frame.castShadow = true;
  loco.add(frame);

  const buffer = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 2.2), redPaint);
  buffer.position.set(2.9, 0.88, 0);
  buffer.castShadow = true;
  loco.add(buffer);

  const cowcatcher = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.95, 4), redPaint);
  cowcatcher.rotation.set(0, Math.PI * 0.25, -Math.PI * 0.5);
  cowcatcher.position.set(3.25, 0.46, 0);
  cowcatcher.scale.set(1.0, 0.75, 0.6);
  loco.add(cowcatcher);

  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 3.6, 24), ironDark);
  boiler.rotation.z = Math.PI * 0.5;
  boiler.position.set(0.85, 1.95, 0);
  boiler.castShadow = true;
  loco.add(boiler);

  for (const bx of [-0.5, 0.6, 1.7]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.1, 24), brass);
    band.rotation.z = Math.PI * 0.5;
    band.position.set(bx, 1.95, 0);
    loco.add(band);
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), brass);
  dome.position.set(0.3, 2.86, 0);
  loco.add(dome);

  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.2, 1.0, 16), ironDark);
  stack.position.set(2.05, 3.05, 0);
  stack.castShadow = true;
  loco.add(stack);
  const stackRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 18), brass);
  stackRim.rotation.x = Math.PI * 0.5;
  stackRim.position.set(2.05, 3.55, 0);
  loco.add(stackRim);

  const lampHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 16), brass);
  lampHousing.rotation.z = Math.PI * 0.5;
  lampHousing.position.set(2.74, 2.35, 0);
  loco.add(lampHousing);
  const lampLens = new THREE.Mesh(new THREE.CircleGeometry(0.21, 16), glassGlow);
  lampLens.rotation.y = Math.PI * 0.5;
  lampLens.position.set(2.93, 2.35, 0);
  loco.add(lampLens);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.15, 2.18), ironDark);
  cab.position.set(-1.75, 2.1, 0);
  cab.castShadow = true;
  loco.add(cab);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.16, 2.4), redPaint);
  roof.position.set(-1.75, 3.22, 0);
  roof.castShadow = true;
  loco.add(roof);

  const wheels = [];
  for (const wx of [-1.85, -0.25, 1.35]) {
    for (const wz of [-0.95, 0.95]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.16, 20), redPaint);
      wheel.rotation.x = Math.PI * 0.5;
      wheel.position.set(wx, 0.56, wz);
      wheel.castShadow = true;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 12), brass);
      wheel.add(hub);
      loco.add(wheel);
      wheels.push(wheel);
    }
  }

  const puffs = [];
  const puffMat = new THREE.MeshStandardMaterial({
    color: 0xe6ecf5,
    roughness: 0.92,
    transparent: true,
    opacity: 0.86,
  });
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.38 + i * 0.09, 10, 10), puffMat);
    loco.add(p);
    puffs.push(p);
  }

  loco.userData = { wheels, puffs };
  return loco;
}

export function animateLocomotive(loco, t, speed = 1) {
  const { wheels, puffs } = loco.userData;
  for (const w of wheels) {
    w.rotation.y = -t * speed * 6.5;
  }
  for (let i = 0; i < puffs.length; i++) {
    const phase = (t * 1.4 + i / puffs.length) % 1;
    const p = puffs[i];
    p.position.set(
      2.05 - phase * 4.8,
      3.7 + phase * 2.6 + Math.sin(phase * 6) * 0.16,
      Math.sin(i * 1.9 + t * 3) * 0.25
    );
    const s = 0.55 + phase * 1.85;
    p.scale.setScalar(s);
    p.visible = speed > 0.05;
  }
}

export function createWorld(scene) {
  // Procedural Textures
  const lateriteTex = makeLateriteStrataTexture();
  const woodSleeperTex = makeWoodGrainTexture("#593a24", "#361e10", 1);
  const woodBoardwalkTex = makeWoodGrainTexture("#8c5e3a", "#52321b", 8);
  woodBoardwalkTex.repeat.set(8, 2);
  const gravelTex = makeGravelBedTexture();
  const brickTex = makeBrickWallTexture();

  // Sun & Sky Clouds
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xffe484 });
  const sunSphere = new THREE.Mesh(new THREE.SphereGeometry(5.2, 24, 24), sunMat);
  sunSphere.position.set(16, 26, -54);
  scene.add(sunSphere);

  const sunHalo = new THREE.Mesh(
    new THREE.SphereGeometry(9.0, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xffc64d, transparent: true, opacity: 0.28 })
  );
  sunSphere.add(sunHalo);

  const cloudsGroup = new THREE.Group();
  scene.add(cloudsGroup);
  const cloudPlacements = [
    [-22, 18, -42, 1.4],
    [12, 21, -48, 1.7],
    [38, 17, -38, 1.35],
    [-8, 16, 98, 1.5],
    [14, 18, 92, 1.4],
    [-6, 15, 240, 1.3],
    [26, 16, 242, 1.5],
  ];
  for (const [cx, cy, cz, cs] of cloudPlacements) {
    const c = createCloudCluster(cs);
    c.position.set(cx, cy, cz);
    cloudsGroup.add(c);
  }

  // ============================================================================
  // ZONE 1: KERALA WESTERN GHATS / IDUKKI DEEP GORGE + OPEN LATTICE VIADUCT BRIDGE
  // ============================================================================
  const zoneGorge = new THREE.Group();
  scene.add(zoneGorge);

  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(220, 180),
    new THREE.MeshStandardMaterial({ color: 0x165169, roughness: 0.2, metalness: 0.38 })
  );
  river.rotation.x = -Math.PI * 0.5;
  river.position.set(0, -20.5, -4);
  river.receiveShadow = true;
  zoneGorge.add(river);

  const strataCliffMat = new THREE.MeshStandardMaterial({ map: lateriteTex, roughness: 0.92 });
  const greenRidgeMat = new THREE.MeshStandardMaterial({ color: 0x2b7536, roughness: 0.88 });
  const greenLightMat = new THREE.MeshStandardMaterial({ color: 0x429144, roughness: 0.86 });

  function buildCliffBank(xStart, xEnd, sideSign) {
    const bank = new THREE.Group();
    const spanW = Math.abs(xEnd - xStart);
    const cx = (xStart + xEnd) * 0.5;

    for (let tier = 0; tier < 3; tier++) {
      const h = 6.2;
      const y = -17.5 + tier * 6.0;
      const offsetShift = tier * 1.4 * sideSign;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(spanW + Math.abs(offsetShift) * 2, h, 78), strataCliffMat);
      slab.position.set(cx + offsetShift, y, -4);
      slab.receiveShadow = true;
      slab.castShadow = true;
      bank.add(slab);
    }
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(spanW + 3, 1.8, 78), greenRidgeMat);
    topCap.position.set(cx + sideSign * 2.5, -1.05, -4);
    topCap.receiveShadow = true;
    bank.add(topCap);

    // Undulating Western Ghats hills along horizon
    for (let i = 0; i < 4; i++) {
      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(14 + i * 2.0, 16, 12),
        i % 2 === 0 ? greenRidgeMat : greenLightMat
      );
      hill.scale.set(1.25, 0.72 + (i % 2) * 0.25, 1.1);
      hill.position.set(cx + (i - 1.5) * 14 * sideSign, 2.2, -38 - (i % 2) * 10);
      bank.add(hill);
    }

    // Kerala coconut palms along ridge
    for (let i = 0; i < 7; i++) {
      const palm = createPalmTree(0.95 + (i % 3) * 0.22, i * 1.7 + sideSign);
      palm.position.set(xStart + sideSign * (4 + i * 5.2), -0.15, i % 2 === 0 ? -9 : 7.5);
      bank.add(palm);
    }

    // Wooden telegraph poles along embankment
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x4b3120, roughness: 0.88 });
    for (let i = 0; i < 4; i++) {
      const px = xStart + sideSign * (5 + i * 8.5);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.6, 8), poleMat);
      pole.position.set(px, 2.15, -3.4);
      pole.castShadow = true;
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.1), poleMat);
      cross.position.set(px, 4.1, -3.4);
      bank.add(pole, cross);
    }
    return bank;
  }

  zoneGorge.add(buildCliffBank(-62, -18, -1));
  zoneGorge.add(buildCliffBank(18, 72, 1));

  // Open Steel Lattice Trestle Towers + Multi-Chord Steel Arch Viaduct (x = -18..+18)
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6e5d52, roughness: 0.92 });
  const steelBridgeMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    metalness: 0.62,
    roughness: 0.38,
  });

  for (const px of [-17.5, -6.2, 6.2, 17.5]) {
    const footing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.0, 4.8), stoneMat);
    footing.position.set(px, -19.2, 0);
    zoneGorge.add(footing);

    const tower = buildLatticeTower(17.5, 2.2, 3.4, 3.6, steelBridgeMat);
    tower.position.set(px, -0.55, 0);
    zoneGorge.add(tower);
  }

  // Open Steel Truss Arch Spans & Bridge Deck Planking
  const bridgePlankMat = new THREE.MeshStandardMaterial({ map: woodBoardwalkTex, roughness: 0.82 });
  const bridgeDeckMesh = new THREE.Mesh(new THREE.BoxGeometry(38.5, 0.65, 4.6), steelBridgeMat);
  bridgeDeckMesh.position.set(0, -0.38, 0);
  bridgeDeckMesh.receiveShadow = true;
  bridgeDeckMesh.castShadow = true;
  zoneGorge.add(bridgeDeckMesh);

  const bridgeWoodCatwalk = new THREE.Mesh(new THREE.BoxGeometry(38.4, 0.12, 4.2), bridgePlankMat);
  bridgeWoodCatwalk.position.set(0, -0.02, 0);
  bridgeWoodCatwalk.receiveShadow = true;
  zoneGorge.add(bridgeWoodCatwalk);

  // Under-deck multi-rib open steel arch chords + vertical struts
  for (const ax of [-11.8, 0, 11.8]) {
    for (const az of [-1.75, 1.75]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.22, 8, 22, Math.PI), steelBridgeMat);
      arch.position.set(ax, -5.8, az);
      zoneGorge.add(arch);
      for (const sx of [-4.0, -2.0, 0, 2.0, 4.0]) {
        const yArch = -5.8 + Math.sqrt(Math.max(0, 5.6 * 5.6 - sx * sx));
        const strutH = Math.max(0.2, -0.5 - yArch);
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, strutH, 0.14), steelBridgeMat);
        strut.position.set(ax + sx, yArch + strutH * 0.5, az);
        zoneGorge.add(strut);
      }
    }
  }

  // Open side steel railings & jutting inspection timber plank (for boss dangling legs shot!)
  for (const gz of [-2.15, 2.15]) {
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(37.8, 0.12, 0.14), steelBridgeMat);
    topRail.position.set(0, 0.45, gz);
    zoneGorge.add(topRail);
    for (let px = -18; px <= 18; px += 2.2) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.1), steelBridgeMat);
      post.position.set(px, 0.18, gz);
      zoneGorge.add(post);
    }
  }
  const juttingPlank = new THREE.Mesh(
    new THREE.BoxGeometry(9.5, 0.24, 1.3),
    new THREE.MeshStandardMaterial({ map: woodSleeperTex, roughness: 0.85 })
  );
  juttingPlank.position.set(0, -0.22, 2.55);
  juttingPlank.castShadow = true;
  zoneGorge.add(juttingPlank);

  // Ballast bed along bridge & right approach (textured gravel!)
  const ballastMat = new THREE.MeshStandardMaterial({ map: gravelTex, roughness: 0.96 });
  const ballastGeo = new THREE.BoxGeometry(128, 0.22, 4.1);
  const ballast = new THREE.Mesh(ballastGeo, ballastMat);
  ballast.position.set(6, -0.04, 0);
  ballast.receiveShadow = true;
  zoneGorge.add(ballast);

  // Deformable Viaduct Track + Wood-Grained Sleepers
  const sleeperMat = new THREE.MeshStandardMaterial({ map: woodSleeperTex, roughness: 0.85 });
  const tiePlateMat = new THREE.MeshStandardMaterial({ color: 0x262b34, metalness: 0.72, roughness: 0.45 });
  const bridgeSleepers = [];
  for (let i = 0; i < 90; i++) {
    const sx = -42 + i * 0.95;
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 2.85), sleeperMat);
    sleeper.position.set(sx, 0.14, 0);
    sleeper.castShadow = true;
    sleeper.receiveShadow = true;
    zoneGorge.add(sleeper);
    bridgeSleepers.push({ mesh: sleeper, baseX: sx });
  }

  // Segmented Continuous Extruded Steel I-Beam Rails across Viaduct Bridge (x = -42 .. +20)
  const rivalRailMat = new THREE.MeshStandardMaterial({
    color: 0xaab8c7,
    metalness: 0.86,
    roughness: 0.2,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  function buildDeformableIRail(zOffset) {
    const len = 62;
    const geo = makeExtrudedIRailGeometry(len, 96);
    const basePos = new Float32Array(geo.attributes.position.array);
    const mesh = new THREE.Mesh(geo, rivalRailMat);
    mesh.position.set(-11, 0.23, zOffset);
    mesh.castShadow = true;
    zoneGorge.add(mesh);
    return { mesh, geo, basePos, zOffset };
  }
  const rivalRailL = buildDeformableIRail(-0.92);
  const rivalRailR = buildDeformableIRail(0.92);

  // Sun-kink Metallic Sparks pool
  const sparkGroup = new THREE.Group();
  zoneGorge.add(sparkGroup);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffe46b });
  const sparks = [];
  for (let i = 0; i < 28; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.06), sparkMat);
    sp.visible = false;
    sparkGroup.add(sp);
    sparks.push(sp);
  }

  // ============================================================================
  // HERO EXPANSION-GAP STAGE (x = 34) — Extruded I-Rails, Bolted Fishplates, 3D Stones
  // ============================================================================
  const gapStage = new THREE.Group();
  gapStage.position.set(34, 0, 0);
  zoneGorge.add(gapStage);

  // Wood-grained sleepers + Iron tie-plates + track spikes
  const plateGeo = new THREE.BoxGeometry(0.32, 0.04, 0.36);
  const spikeGeo = new THREE.BoxGeometry(0.05, 0.08, 0.05);
  for (let sx = -12; sx <= 12; sx += 0.9) {
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 2.95), sleeperMat);
    sl.position.set(sx, 0.14, 0);
    sl.castShadow = true;
    sl.receiveShadow = true;
    gapStage.add(sl);

    for (const rz of [-0.92, 0.92]) {
      const plate = new THREE.Mesh(plateGeo, tiePlateMat);
      plate.position.set(sx, 0.24, rz);
      gapStage.add(plate);
      for (const sz of [-0.13, 0.13]) {
        const spk = new THREE.Mesh(spikeGeo, tiePlateMat);
        spk.position.set(sx, 0.28, rz + sz);
        gapStage.add(spk);
      }
    }
  }

  // InstancedMesh 3D Crushed Granite Pebble Ballast along foreground & approach track!
  const pebbleGeo = new THREE.DodecahedronGeometry(0.085, 0);
  const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x8f8278, roughness: 0.92 });
  const pebbleCount = 720;
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();
  const stonePalette = [0x9e8f84, 0x73665d, 0xb5a699, 0x5d5149, 0x877a70];
  for (let i = 0; i < pebbleCount; i++) {
    const px = ((i * 1.37) % 24.0) - 12.0;
    const pz = (((i * 2.91) % 3.6) - 1.8);
    dummy.position.set(px, 0.07 + (i % 3) * 0.014, pz);
    dummy.rotation.set(i * 0.5, i * 1.1, i * 0.7);
    dummy.scale.set(0.85 + (i % 4) * 0.25, 0.55 + (i % 3) * 0.15, 0.9 + (i % 5) * 0.15);
    dummy.updateMatrix();
    pebbleInst.setMatrixAt(i, dummy.matrix);
    cColor.setHex(stonePalette[i % stonePalette.length]);
    pebbleInst.setColorAt(i, cColor);
  }
  pebbleInst.instanceMatrix.needsUpdate = true;
  if (pebbleInst.instanceColor) pebbleInst.instanceColor.needsUpdate = true;
  pebbleInst.receiveShadow = true;
  gapStage.add(pebbleInst);

  // Ruler marking decal ("39 FT") beside gap sleeper
  const rulerTex = makeCanvasSign(256, 96, "#e8dec8", "#2b2118", (ctx, w) => {
    ctx.fillStyle = "#1c1f29";
    ctx.font = "bold 46px 'Fredoka', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("39 FT", w / 2, 62);
  });
  const rulerMarker = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.04, 0.38),
    new THREE.MeshStandardMaterial({ map: rulerTex, roughness: 0.85 })
  );
  rulerMarker.position.set(1.1, 0.09, 1.55);
  gapStage.add(rulerMarker);

  const heroRailMat = new THREE.MeshStandardMaterial({
    color: 0xbac8d8,
    metalness: 0.88,
    roughness: 0.18,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  // Left & Right true Extruded I-beam rails
  function makeGapIRailPair(zOffset) {
    const railGeo = makeExtrudedIRailGeometry(12, 1);
    const west = new THREE.Mesh(railGeo, heroRailMat);
    west.position.set(-6.0 - 0.14, 0.25, zOffset);
    west.castShadow = true;
    const east = new THREE.Mesh(railGeo, heroRailMat);
    east.position.set(6.0 + 0.14, 0.25, zOffset);
    east.castShadow = true;
    gapStage.add(west, east);
    return { west, east };
  }
  const heroGapRailL = makeGapIRailPair(-0.92);
  const heroGapRailR = makeGapIRailPair(0.92);

  // Bolted Steel Fishplate Splice Bars + 4 Hex Bolts (front rail joint z = +0.92)
  const fishplateGroup = new THREE.Group();
  fishplateGroup.position.set(0, 0.37, 0.92);
  const fpBarMat = new THREE.MeshStandardMaterial({ color: 0x424a56, metalness: 0.78, roughness: 0.32 });
  const fpFront = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.11, 0.055), fpBarMat);
  fpFront.position.z = 0.055;
  const fpBack = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.11, 0.055), fpBarMat);
  fpBack.position.z = -0.055;
  fishplateGroup.add(fpFront, fpBack);
  const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.19, 6);
  boltGeo.rotateX(Math.PI * 0.5);
  for (const bx of [-0.32, -0.14, 0.14, 0.32]) {
    const bolt = new THREE.Mesh(boltGeo, fpBarMat);
    bolt.position.x = bx;
    fishplateGroup.add(bolt);
  }
  gapStage.add(fishplateGroup);

  // Brass Rupee Coin & White Paper Gauge Props
  const coinMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.055, 24),
    new THREE.MeshStandardMaterial({ color: 0xf2bc3d, metalness: 0.9, roughness: 0.2 })
  );
  coinMesh.rotation.y = Math.PI * 0.5;
  coinMesh.position.set(0, 0.65, 0.92);
  coinMesh.visible = false;
  gapStage.add(coinMesh);

  const paperMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.72, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xfffef6, roughness: 0.58 })
  );
  paperMesh.position.set(0, 0.72, 0.92);
  paperMesh.visible = false;
  gapStage.add(paperMesh);

  // Green Wooden Engineer Toolbox WITH Open Hinged Lid holding Calendar + Thermometer!
  const toolbox = new THREE.Group();
  toolbox.position.set(0.0, 0.08, -2.05);
  const boxWoodMat = new THREE.MeshStandardMaterial({ color: 0x266e43, roughness: 0.65 });
  const boxTrimMat = new THREE.MeshStandardMaterial({ color: 0x18472b, roughness: 0.6 });
  const boxBody = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.65, 0.85), boxWoodMat);
  boxBody.position.y = 0.32;
  boxBody.castShadow = true;
  const boxRim = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.12, 0.92), boxTrimMat);
  boxRim.position.y = 0.65;
  // Open hinged vertical lid rising directly above back of toolbox
  const boxLid = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.55, 0.12), boxWoodMat);
  boxLid.position.set(0, 1.44, -0.36);
  boxLid.castShadow = true;
  const lidFrame = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.12, 0.18), boxTrimMat);
  lidFrame.position.set(0, 2.22, -0.36);
  toolbox.add(boxBody, boxRim, boxLid, lidFrame);
  gapStage.add(toolbox);

  // 3D Flip Calendar ("MAY" -> "JULY") + Thermometer mounted neatly INSIDE open toolbox lid!
  const calTexMay = makeCanvasSign(256, 256, "#fffcf5", "#202636", (ctx, w) => {
    ctx.fillStyle = "#d12c2c";
    ctx.fillRect(10, 10, w - 20, 68);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 42px 'Fredoka', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("MAY", w / 2, 58);
    ctx.fillStyle = "#1c2230";
    ctx.font = "bold 92px 'Fredoka', sans-serif";
    ctx.fillText("15", w / 2, 182);
    ctx.font = "bold 28px 'AnekMalayalam', sans-serif";
    ctx.fillText("വേനൽക്കാലം", w / 2, 224);
  });
  const calTexJuly = makeCanvasSign(256, 256, "#fff5e8", "#202636", (ctx, w) => {
    ctx.fillStyle = "#ff4d1a";
    ctx.fillRect(10, 10, w - 20, 68);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 42px 'Fredoka', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("JULY", w / 2, 58);
    ctx.fillStyle = "#b82214";
    ctx.font = "bold 92px 'Fredoka', sans-serif";
    ctx.fillText("24", w / 2, 182);
    ctx.font = "bold 28px 'AnekMalayalam', sans-serif";
    ctx.fillText("കൊടുംചൂട്", w / 2, 224);
  });
  const calGroup = new THREE.Group();
  calGroup.position.set(0.55, 1.46, -0.24);
  const calBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 1.08, 0.08),
    new THREE.MeshStandardMaterial({ map: calTexMay, roughness: 0.6 })
  );
  calBoard.castShadow = true;
  calGroup.add(calBoard);
  toolbox.add(calGroup);

  const thermoGroup = new THREE.Group();
  thermoGroup.position.set(-0.62, 1.44, -0.22);
  const thermoBack = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.18, 0.92, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xf6f3ea, roughness: 0.5 })
  );
  const thermoBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xe62e2e, emissive: 0x7a0808, emissiveIntensity: 0.5 })
  );
  thermoBulb.position.set(0, -0.5, 0.1);
  const mercuryMat = new THREE.MeshStandardMaterial({
    color: 0xff3624,
    emissive: 0xff2200,
    emissiveIntensity: 0.6,
  });
  const mercuryCol = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.85, 12), mercuryMat);
  mercuryCol.position.set(0, -0.08, 0.14);
  thermoGroup.add(thermoBack, thermoBulb, mercuryCol);
  toolbox.add(thermoGroup);

  // Beach Umbrella & Sunlounger for Rival Baron on left bank
  const loungeGroup = new THREE.Group();
  loungeGroup.position.set(-22.5, 0.05, 4.4);
  const lounger = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.25, 0.95),
    new THREE.MeshStandardMaterial({ color: 0xf4ebd9, roughness: 0.7 })
  );
  lounger.position.y = 0.25;
  loungeGroup.add(lounger);
  const umbPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 2.7, 8),
    new THREE.MeshStandardMaterial({ color: 0x7c5432 })
  );
  umbPole.position.set(-0.6, 1.35, -0.55);
  loungeGroup.add(umbPole);
  const umbCanopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.75, 0.65, 8),
    new THREE.MeshStandardMaterial({ color: 0xe63b3b, roughness: 0.65 })
  );
  umbCanopy.position.set(-0.6, 2.68, -0.55);
  loungeGroup.add(umbCanopy);
  zoneGorge.add(loungeGroup);

  // ============================================================================
  // ZONE 2: VAULTED KERALA JUNCTION TERMINAL + GANTRY CRANE (centered at z = 140)
  // ============================================================================
  const zoneStation = new THREE.Group();
  zoneStation.position.set(0, 0, 140);
  scene.add(zoneStation);

  const stGround = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 100),
    new THREE.MeshStandardMaterial({ map: gravelTex, roughness: 0.95 })
  );
  stGround.rotation.x = -Math.PI * 0.5;
  stGround.position.y = -0.1;
  stGround.receiveShadow = true;
  zoneStation.add(stGround);

  // Teak wooden boardwalk platform
  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.9, 12),
    new THREE.MeshStandardMaterial({ map: woodBoardwalkTex, roughness: 0.85 })
  );
  platform.position.set(0, 0.35, -4.5);
  platform.receiveShadow = true;
  platform.castShadow = true;
  zoneStation.add(platform);

  // Kerala Brick-and-Cream Heritage Terminal Pavilion Back Wall + Brass Clock
  const brickWallMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf5ecd8, roughness: 0.72 });
  const backFacade = new THREE.Mesh(new THREE.BoxGeometry(36, 9.5, 1.5), brickWallMat);
  backFacade.position.set(0, 5.2, -10.2);
  backFacade.castShadow = true;
  zoneStation.add(backFacade);

  // Vaulted Iron-and-Glass Arched Train Shed Ribs over platform & tracks!
  const ironRibMat = new THREE.MeshStandardMaterial({ color: 0x3b4452, metalness: 0.65, roughness: 0.42 });
  const glassRoofMat = new THREE.MeshStandardMaterial({
    color: 0xdaf0ff,
    transparent: true,
    opacity: 0.32,
    roughness: 0.2,
  });
  for (const rz of [-8.0, -3.0, 2.0, 7.0]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.22, 8, 24, Math.PI), ironRibMat);
    rib.position.set(0, 5.8, rz - 1.5);
    zoneStation.add(rib);
  }
  const glassVault = new THREE.Mesh(
    new THREE.CylinderGeometry(11.4, 11.4, 20, 20, 1, true, 0, Math.PI),
    glassRoofMat
  );
  glassVault.rotation.z = Math.PI * 0.5;
  glassVault.rotation.y = Math.PI * 0.5;
  glassVault.position.set(0, 5.8, -2.0);
  zoneStation.add(glassVault);

  // Overhead Competition Banner: "ആദ്യം തീർക്കുന്നവർക്ക് മുഴുവൻ കരാറും!"
  const bannerTex = makeCanvasSign(1024, 256, "#fff7df", "#1b2030", (ctx, w) => {
    ctx.fillStyle = "#b82222";
    ctx.fillRect(14, 14, w - 28, 66);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 36px 'Fredoka', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("FIRST TO FINISH • GRAND RAILWAY CONTRACT", w / 2, 60);
    ctx.fillStyle = "#192030";
    ctx.font = "bold 48px 'AnekMalayalam', sans-serif";
    ctx.fillText("ആദ്യം തീർക്കുന്നവർക്ക് മുഴുവൻ കരാറും!", w / 2, 174);
  });
  const stBanner = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.45, 0.22),
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.55 })
  );
  stBanner.position.set(0, 5.1, -0.8);
  zoneStation.add(stBanner);

  // Station track with wood-grained sleepers & Extruded I-rails
  const stRailGeo = makeExtrudedIRailGeometry(52, 1);
  for (const rz of [2.58, 4.42]) {
    const sr = new THREE.Mesh(stRailGeo, heroRailMat);
    sr.position.set(0, 0.23, rz);
    zoneStation.add(sr);
  }
  for (let i = -24; i <= 24; i++) {
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 2.85), sleeperMat);
    sl.position.set(i * 0.95, 0.1, 3.5);
    zoneStation.add(sl);
  }

  // Yellow Lattice Gantry Crane hoisting flush rail section in `rival_rail_drop`
  const gantryGroup = new THREE.Group();
  const craneYellow = new THREE.MeshStandardMaterial({ color: 0xe8b225, roughness: 0.45, metalness: 0.35 });
  const craneLegL = buildLatticeTower(5.4, 0.55, 0.78, 0.6, craneYellow);
  craneLegL.position.set(-2.35, 5.4, 3.5);
  const craneLegR = buildLatticeTower(5.4, 0.55, 0.78, 0.6, craneYellow);
  craneLegR.position.set(2.35, 5.4, 3.5);
  const craneBridge = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.55, 0.75), craneYellow);
  craneBridge.position.set(0, 5.55, 3.5);
  const hoistedRail = new THREE.Mesh(makeExtrudedIRailGeometry(4.4, 1), heroRailMat);
  hoistedRail.position.set(0, 2.2, 3.5);
  const hoistCableL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 6), steelBridgeMat);
  hoistCableL.position.set(-1.1, 3.9, 3.5);
  const hoistCableR = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 6), steelBridgeMat);
  hoistCableR.position.set(1.1, 3.9, 3.5);
  gantryGroup.add(craneLegL, craneLegR, craneBridge, hoistedRail, hoistCableL, hoistCableR);
  gantryGroup.visible = false;
  zoneStation.add(gantryGroup);

  // Gold Money Bags beside Baron on Station Platform
  const bagsGroup = new THREE.Group();
  bagsGroup.position.set(2.4, 0.8, 0.1);
  const bagMat = new THREE.MeshStandardMaterial({ color: 0xe6b235, roughness: 0.55 });
  const coinTrim = new THREE.MeshStandardMaterial({ color: 0xd92c2c, roughness: 0.6 });
  for (const [bx, bz, s] of [
    [-0.55, 0.15, 1.0],
    [0.45, -0.1, 1.15],
    [0.05, 0.55, 0.9],
  ]) {
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 14), bagMat);
    bag.scale.set(1, 1.25, 0.9);
    bag.position.set(bx, 0.65 * s, bz);
    bag.scale.multiplyScalar(s);
    bag.castShadow = true;
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.24 * s, 0.06 * s, 8, 14), coinTrim);
    tie.rotation.x = Math.PI * 0.5;
    tie.position.set(bx, 1.22 * s, bz);
    bagsGroup.add(bag, tie);
  }
  zoneStation.add(bagsGroup);

  for (let i = 0; i < 6; i++) {
    const p = createPalmTree(1.05, i * 2.1);
    p.position.set(-16 + i * 6.5, 0, -14 - (i % 2) * 3);
    zoneStation.add(p);
  }

  // ============================================================================
  // ZONE 3: VAULTED LUXURY EXPRESS ("VANDERGOLD") & ARCHED WOOD BOSS COACH (z = 280)
  // ============================================================================
  const zoneCoaches = new THREE.Group();
  zoneCoaches.position.set(0, 0, 280);
  scene.add(zoneCoaches);

  const cGround = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 120),
    new THREE.MeshStandardMaterial({ color: 0x4b8744, roughness: 0.92 })
  );
  cGround.rotation.x = -Math.PI * 0.5;
  cGround.position.y = -0.1;
  zoneCoaches.add(cGround);

  const coachBgPalms = [];
  for (let i = 0; i < 10; i++) {
    const cp = createPalmTree(1.15, i * 1.3);
    cp.position.set(-36 + i * 8, 0, -11);
    zoneCoaches.add(cp);
    coachBgPalms.push(cp);
  }

  // Rival Luxury Express ("മലബാർ എക്സ്പ്രസ് • MALABAR EXPRESS") with hanging globe lamps & wood paneling
  const rivalCoach = new THREE.Group();
  rivalCoach.position.set(0, 0.85, 0);
  zoneCoaches.add(rivalCoach);
  const forestGreenMat = new THREE.MeshStandardMaterial({ color: 0x1e4a38, roughness: 0.35, metalness: 0.15 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe3b33d, roughness: 0.3, metalness: 0.78 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0xb82438, roughness: 0.85 });
  const teakInterior = new THREE.MeshStandardMaterial({ map: woodSleeperTex, roughness: 0.7 });

  const coachBottom = new THREE.Mesh(new THREE.BoxGeometry(10, 1.45, 2.85), forestGreenMat);
  coachBottom.position.y = 0.72;
  const coachSillFront = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.42, 0.25), forestGreenMat);
  coachSillFront.position.set(0, 1.58, 1.3);
  const coachTop = new THREE.Mesh(new THREE.BoxGeometry(10, 0.85, 2.9), forestGreenMat);
  coachTop.position.y = 3.65;
  const nameplateTex = makeCanvasSign(768, 160, "#1e4a38", "#e3b33d", (ctx, w) => {
    ctx.fillStyle = "#ffe699";
    ctx.font = "bold 36px 'AnekMalayalam', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("മലബാർ എക്സ്പ്രസ്", w / 2, 72);
    ctx.font = "bold 28px 'Fredoka', sans-serif";
    ctx.fillText("MALABAR EXPRESS", w / 2, 122);
  });
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(3.05, 0.62, 0.08),
    new THREE.MeshStandardMaterial({ map: nameplateTex, roughness: 0.4 })
  );
  plaque.position.set(0, 3.65, 1.47);
  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.1, 2.8), teakInterior);
  pillarL.position.set(-3.6, 2.3, 0);
  const pillarR = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.1, 2.8), teakInterior);
  pillarR.position.set(3.6, 2.3, 0);
  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(10.08, 0.14, 2.88), goldMat);
  goldTrim.position.y = 1.35;
  const plushSeat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 1.4), velvetMat);
  plushSeat.position.set(-0.55, 1.65, -0.2);
  const smallTable = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 1.0), goldMat);
  smallTable.position.set(0.75, 1.98, 0.1);

  // Two warm glowing interior hanging globe lamps
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffd266,
    emissiveIntensity: 1.8,
  });
  for (const lx of [-1.25, 1.25]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 6), goldMat);
    cord.position.set(lx, 3.12, 0.4);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), lampGlowMat);
    globe.position.set(lx, 2.92, 0.4);
    rivalCoach.add(cord, globe);
  }
  rivalCoach.add(coachBottom, coachSillFront, coachTop, plaque, pillarL, pillarR, goldTrim, plushSeat, smallTable);

  // Boss Rattling Coach (Teak-framed arched carriage window bay at x = 22)
  const bossCoach = new THREE.Group();
  bossCoach.position.set(22, 0.85, 0);
  zoneCoaches.add(bossCoach);
  const bBottom = new THREE.Mesh(new THREE.BoxGeometry(10, 1.45, 2.85), teakInterior);
  bBottom.position.y = 0.72;
  const bSillFront = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.42, 0.25), teakInterior);
  bSillFront.position.set(0, 1.58, 1.3);
  const bTop = new THREE.Mesh(new THREE.BoxGeometry(10, 0.85, 2.9), creamMat);
  bTop.position.y = 3.65;
  const bPillarL = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.1, 2.8), teakInterior);
  bPillarL.position.set(-3.6, 2.3, 0);
  const bPillarR = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.1, 2.8), teakInterior);
  bPillarR.position.set(3.6, 2.3, 0);
  const bArch = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.2, 8, 18, Math.PI), teakInterior);
  bArch.position.set(0, 2.75, 1.32);
  const bBackWall = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.2, 0.25), new THREE.MeshStandardMaterial({ color: 0x3a2417, roughness: 0.85 }));
  bBackWall.position.set(0, 2.3, -1.25);
  bossCoach.add(bBottom, bSillFront, bTop, bPillarL, bPillarR, bArch, bBackWall);

  // Steam Locomotives
  const locoHook = createSteamLocomotive();
  locoHook.position.set(52, 0.4, 0);
  locoHook.rotation.y = Math.PI;
  zoneGorge.add(locoHook);

  const locoDerail = createSteamLocomotive();
  locoDerail.position.set(-28, 0.4, 0);
  zoneGorge.add(locoDerail);

  return {
    sunSphere,
    sunHalo,
    cloudsGroup,
    zoneGorge,
    zoneStation,
    zoneCoaches,
    gapStage,
    toolbox,
    gantryGroup,
    hoistedRail,
    hoistCableL,
    hoistCableR,
    calGroup,
    thermoGroup,
    calBoard,
    calTexMay,
    calTexJuly,
    mercuryCol,
    coinMesh,
    paperMesh,
    fishplateGroup,
    rivalCoach,
    bossCoach,
    coachBgPalms,
    locoHook,
    locoDerail,
    updateHeroGap(gapWidth, heat = 0) {
      const half = gapWidth * 0.5;
      for (const pair of [heroGapRailL, heroGapRailR]) {
        pair.west.position.x = -6.0 - half;
        pair.east.position.x = 6.0 + half;
      }
      if (heat > 0.05) {
        const c = new THREE.Color(0xbac8d8).lerp(new THREE.Color(0xff942e), heat * 0.78);
        heroRailMat.color.copy(c);
        heroRailMat.emissive.setHex(0xff4a0a);
        heroRailMat.emissiveIntensity = heat * 0.36;
      } else {
        heroRailMat.color.setHex(0xbac8d8);
        heroRailMat.emissiveIntensity = 0;
      }
    },
    updateBridgeThermal(heat = 0, kink = 0, t = 0) {
      const cSteel = new THREE.Color(0xaab8c7);
      const cViolet = new THREE.Color(0xa84dff);
      const cHot = new THREE.Color(0xffaa22);
      if (heat < 0.5) {
        rivalRailMat.color.copy(cSteel).lerp(cViolet, heat * 2);
        rivalRailMat.emissive.setHex(0x8822ff);
        rivalRailMat.emissiveIntensity = heat * 1.4;
      } else {
        rivalRailMat.color.copy(cViolet).lerp(cHot, (heat - 0.5) * 2);
        rivalRailMat.emissive.setHex(0xff6a00);
        rivalRailMat.emissiveIntensity = 0.7 + (heat - 0.5) * 1.9;
      }

      for (const rail of [rivalRailL, rivalRailR]) {
        const pos = rail.geo.attributes.position;
        const base = rail.basePos;
        for (let i = 0; i < pos.count; i++) {
          const lx = base[i * 3];
          const wx = lx - 11;
          const distEnv = Math.exp(-(wx * wx) / 68.0);
          const groaning = heat * 0.12 * Math.sin(t * 22 + wx * 0.8) * distEnv;
          const snakeZ = kink * 2.25 * Math.sin(wx * 0.42) * distEnv + groaning;
          const liftY = kink * 0.38 * Math.abs(Math.sin(wx * 0.42)) * distEnv;
          pos.array[i * 3] = base[i * 3];
          pos.array[i * 3 + 1] = base[i * 3 + 1] + liftY;
          pos.array[i * 3 + 2] = base[i * 3 + 2] + snakeZ;
        }
        pos.needsUpdate = true;
      }

      for (const s of bridgeSleepers) {
        const wx = s.baseX;
        const distEnv = Math.exp(-(wx * wx) / 68.0);
        const snakeZ = kink * 1.95 * Math.sin(wx * 0.42) * distEnv;
        s.mesh.position.z = snakeZ;
        s.mesh.rotation.y = kink * 0.28 * Math.cos(wx * 0.42) * distEnv;
      }

      sparkGroup.visible = kink > 0.15;
      if (sparkGroup.visible) {
        for (let i = 0; i < sparks.length; i++) {
          const sp = sparks[i];
          const phase = (t * 3.8 + i * 0.13) % 1;
          const angle = i * 2.4;
          sp.visible = true;
          sp.position.set(
            Math.sin(i * 1.7) * 6.0,
            0.4 + phase * (2.0 + (i % 3) * 0.7),
            Math.cos(angle) * phase * 2.8
          );
          sp.rotation.set(t * 9 + i, angle, t * 7);
        }
      }
    },
  };
}
