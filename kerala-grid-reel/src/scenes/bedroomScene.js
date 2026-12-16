import * as THREE from "three";
import {
  addCartoonMesh,
  createClockTexture,
  createKathakaliArtTexture,
  createKitchenCheckTexture,
  createLightningBolt,
  createMountainArtTexture,
  createRugTexture,
  createToonMat,
  createWallPlasterTexture,
  createWoodPlankTexture,
  makeRng,
  roundedBox,
} from "../toon.js";

export function createBedroomScene(parentScene) {
  const root = new THREE.Group();
  parentScene.add(root);

  const woodTex = createWoodPlankTexture();
  const checkTex = createKitchenCheckTexture();
  const rugTex = createRugTexture();
  const wallPlasterTex = createWallPlasterTexture("#4f8aa8");
  const kitchenPlasterTex = createWallPlasterTexture("#efe5cf");

  // Floors
  const bedFloor = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 0.2, 6.6),
    createToonMat(0xffffff, { map: woodTex, roughness: 0.72 })
  );
  bedFloor.position.set(-0.4, -0.1, 0);
  bedFloor.receiveShadow = true;
  root.add(bedFloor);

  const kitchenFloor = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.2, 6.6),
    createToonMat(0xffffff, { map: checkTex, roughness: 0.62 })
  );
  kitchenFloor.position.set(6.0, -0.095, 0);
  kitchenFloor.receiveShadow = true;
  root.add(kitchenFloor);

  // Subtle sunlit floor glow patch (for daytime/switch beats)
  const sunPatchMat = new THREE.MeshBasicMaterial({
    color: 0xffe4a3,
    transparent: true,
    opacity: 0.14,
  });
  const sunPatch = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.2), sunPatchMat);
  sunPatch.rotation.x = -Math.PI / 2;
  sunPatch.rotation.z = -0.18;
  sunPatch.position.set(-0.2, 0.008, -0.8);
  root.add(sunPatch);

  // Woven round Kerala blue-gold rug under the crank wheel
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(1.62, 1.65, 0.028, 36),
    createToonMat(0xffffff, { map: rugTex, roughness: 0.88 })
  );
  rug.position.set(0.45, 0.015, 0.3);
  rug.receiveShadow = true;
  root.add(rug);

  const wallMat = createToonMat(0xffffff, { map: wallPlasterTex, roughness: 0.85 });
  const kitchenWallMat = createToonMat(0xffffff, { map: kitchenPlasterTex, roughness: 0.85 });
  const dadoMat = createToonMat(0x8c552b, { roughness: 0.75 });

  // Back wall broken around window (-1.5..0.5, y: 1.55..3.15)
  const addWallSeg = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    root.add(m);
    return m;
  };
  addWallSeg(12.8, 1.55, 0.25, 2.3, 0.775, -3.0, wallMat);
  addWallSeg(12.8, 1.45, 0.25, 2.3, 3.875, -3.0, wallMat);
  addWallSeg(2.6, 1.6, 0.25, -2.8, 2.35, -3.0, wallMat);
  addWallSeg(2.7, 1.6, 0.25, 1.85, 2.35, -3.0, wallMat);
  addWallSeg(5.8, 4.6, 0.26, 6.0, 2.3, -3.0, kitchenWallMat);

  // Wooden skirting board & dado rail along bedroom back & left walls
  const dadoBack = new THREE.Mesh(roundedBox(7.5, 0.1, 0.08, 0.02), dadoMat);
  dadoBack.position.set(-0.35, 0.92, -2.85);
  root.add(dadoBack);
  const skirtBack = new THREE.Mesh(roundedBox(7.5, 0.18, 0.08, 0.02), dadoMat);
  skirtBack.position.set(-0.35, 0.09, -2.85);
  root.add(skirtBack);

  // Left bedroom wall + warm cream ceiling (no black gap when looking up at bulb!)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.6, 6.6), wallMat);
  leftWall.position.set(-4.05, 2.3, 0);
  leftWall.receiveShadow = true;
  root.add(leftWall);

  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(13.8, 0.2, 7.2),
    createToonMat(0xf4eee0, { roughness: 0.9 })
  );
  ceiling.position.set(2.3, 4.65, 0);
  ceiling.receiveShadow = true;
  root.add(ceiling);

  // Window frame + teak shutters + exterior painted trees & moonlit/sunlit sky!
  const winGroup = new THREE.Group();
  winGroup.position.set(-0.5, 2.35, -2.92);
  addCartoonMesh(winGroup, roundedBox(2.08, 0.13, 0.24, 0.02), 0x7b4926, { outline: 0.008 }).position.y = 0.8;
  addCartoonMesh(winGroup, roundedBox(2.08, 0.16, 0.28, 0.02), 0x7b4926, { outline: 0.008 }).position.y = -0.8;
  addCartoonMesh(winGroup, roundedBox(0.13, 1.7, 0.24, 0.02), 0x7b4926, { outline: 0.008 }).position.x = -0.97;
  addCartoonMesh(winGroup, roundedBox(0.13, 1.7, 0.24, 0.02), 0x7b4926, { outline: 0.008 }).position.x = 0.97;
  addCartoonMesh(winGroup, roundedBox(0.08, 1.56, 0.16, 0.015), 0x7b4926, { outline: 0.006 });

  for (const gy of [-0.36, 0.36]) {
    const bar = addCartoonMesh(winGroup, new THREE.CylinderGeometry(0.02, 0.02, 1.85, 8), 0x262c38, { outline: 0 });
    bar.position.set(0, gy, -0.02);
    bar.rotation.z = Math.PI / 2;
  }

  // Curtain rod & pleated coral Kerala curtains
  const rod = addCartoonMesh(winGroup, new THREE.CylinderGeometry(0.026, 0.026, 2.36, 10), 0x5c361a, { outline: 0 });
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 0.92, 0.12);
  const curtainMat = createToonMat(0xdf7b65, { roughness: 0.85 });
  for (const sx of [-0.82, 0.82]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 1.58, 12), curtainMat);
    c.scale.set(0.85, 1, 0.55);
    c.position.set(sx, -0.02, 0.11);
    winGroup.add(c);
  }
  root.add(winGroup);

  // Exterior backdrop outside window (sky + distant mountains + rounded palm trees!)
  const windowSkyMat = new THREE.MeshBasicMaterial({ color: 0x3b63a3 });
  const windowSky = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 4.0), windowSkyMat);
  windowSky.position.set(-0.5, 2.4, -4.3);
  root.add(windowSky);

  const winMountain = new THREE.Mesh(
    new THREE.ConeGeometry(1.7, 1.8, 6),
    new THREE.MeshBasicMaterial({ color: 0x456e78 })
  );
  winMountain.position.set(-0.9, 2.0, -4.1);
  root.add(winMountain);
  const winHill = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x3f8f4b })
  );
  winHill.scale.set(2.2, 0.65, 0.2);
  winHill.position.set(-0.5, 1.5, -3.9);
  root.add(winHill);
  for (const [tx, ty] of [[-1.1, 2.05], [0.25, 2.1], [0.75, 1.95]]) {
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x59b84f })
    );
    canopy.position.set(tx, ty, -3.75);
    root.add(canopy);
  }

  // Framed wall art (Kathakali + Mountain) & Analog Wall Clock
  const kathakaliFrame = new THREE.Group();
  kathakaliFrame.position.set(-2.35, 2.48, -2.84);
  addCartoonMesh(kathakaliFrame, roundedBox(0.9, 1.1, 0.08, 0.02), 0x734424, { outline: 0.008 });
  const kArt = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.92),
    new THREE.MeshBasicMaterial({ map: createKathakaliArtTexture() })
  );
  kArt.position.z = 0.044;
  kathakaliFrame.add(kArt);
  root.add(kathakaliFrame);

  const mtnFrame = new THREE.Group();
  mtnFrame.position.set(1.22, 2.58, -2.84);
  addCartoonMesh(mtnFrame, roundedBox(0.8, 0.8, 0.08, 0.02), 0x734424, { outline: 0.008 });
  const mArt = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.64),
    new THREE.MeshBasicMaterial({ map: createMountainArtTexture() })
  );
  mArt.position.z = 0.044;
  mtnFrame.add(mArt);
  root.add(mtnFrame);

  const clockMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.07, 24),
    createToonMat(0xffffff, { map: createClockTexture(), roughness: 0.65 })
  );
  clockMesh.rotation.x = Math.PI / 2;
  clockMesh.position.set(2.38, 3.0, -2.84);
  root.add(clockMesh);

  // Wooden Kerala Bed with Orange Blanket & Pillow (left side)
  const bed = new THREE.Group();
  bed.position.set(-2.48, 0, -1.15);
  addCartoonMesh(bed, roundedBox(1.8, 0.32, 2.8, 0.04), 0x854c26, { outline: 0.009 }).position.y = 0.36;
  addCartoonMesh(bed, roundedBox(1.8, 1.18, 0.14, 0.04), 0x74401d, { outline: 0.009 }).position.set(0, 0.66, -1.33);
  for (const lx of [-0.78, 0.78]) {
    for (const lz of [-1.25, 1.25]) {
      addCartoonMesh(bed, new THREE.CylinderGeometry(0.06, 0.05, 0.3, 10), 0x5c3014, { outline: 0.007 })
        .position.set(lx, 0.15, lz);
    }
  }
  addCartoonMesh(bed, roundedBox(1.66, 0.25, 2.58, 0.06), 0xfaf5eb, { outline: 0.006 }).position.set(0, 0.62, 0);
  addCartoonMesh(bed, roundedBox(1.7, 0.28, 1.88, 0.07), 0xeb8d2e, { outline: 0.008 }).position.set(0, 0.64, 0.34);
  addCartoonMesh(bed, roundedBox(0.98, 0.2, 0.5, 0.08), 0xffffff, { outline: 0.008 }).position.set(0, 0.83, -0.92);
  root.add(bed);

  // Bedside lamp / side table next to bed for extra warmth & realism
  const sideTable = new THREE.Group();
  sideTable.position.set(-1.18, 0, -2.35);
  addCartoonMesh(sideTable, roundedBox(0.62, 0.58, 0.52, 0.04), 0x854c26, { outline: 0.008 }).position.y = 0.29;
  addCartoonMesh(sideTable, new THREE.CylinderGeometry(0.06, 0.09, 0.22, 10), 0xd4a448, { outline: 0.005 }).position.y = 0.69;
  addCartoonMesh(sideTable, new THREE.CylinderGeometry(0.14, 0.22, 0.24, 12), 0xf7dca2, { outline: 0.007, matOpts: { emissive: new THREE.Color(0x553b12), emissiveIntensity: 0.4 } }).position.y = 0.88;
  root.add(sideTable);

  // Loose fluttering paper sheet on floor
  const paperSheet = addCartoonMesh(root, new THREE.PlaneGeometry(0.46, 0.6, 4, 4), 0xfcf9f2, {
    outline: 0,
    castShadow: false,
    matOpts: { side: THREE.DoubleSide, roughness: 0.9 },
  });
  paperSheet.position.set(-0.92, 0.038, 0.82);
  paperSheet.rotation.x = -Math.PI / 2;
  paperSheet.rotation.z = 0.35;

  // Hanging Bare Ceiling Bulb (glass envelope + inner coiled glowing filament + porcelain socket!)
  const bulbGroup = new THREE.Group();
  bulbGroup.position.set(0.0, 3.15, -0.45);
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1.5, 10),
    createToonMat(0x212530)
  );
  cord.position.y = 0.75;
  bulbGroup.add(cord);

  const socket = addCartoonMesh(bulbGroup, new THREE.CylinderGeometry(0.095, 0.115, 0.17, 14), 0x4b5368, { outline: 0.008, matOpts: { metalness: 0.35, roughness: 0.45 } });
  socket.position.y = 0.02;

  const bulbGlassMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: new THREE.Color(0xffd260),
    emissiveIntensity: 0.15,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.9,
  });
  const bulbGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 20), bulbGlassMat);
  bulbGlobe.position.y = -0.19;
  bulbGroup.add(bulbGlobe);

  const filamentMat = new THREE.MeshBasicMaterial({ color: 0xffe488 });
  const filament = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 14, Math.PI * 1.4), filamentMat);
  filament.position.y = -0.19;
  filament.rotation.z = -0.7;
  bulbGroup.add(filament);

  const bulbPointLight = new THREE.PointLight(0xffcf5c, 0, 16, 1.35);
  bulbPointLight.position.set(0, -0.35, 0);
  bulbPointLight.castShadow = true;
  bulbPointLight.shadow.bias = -0.002;
  bulbPointLight.shadow.normalBias = 0.035;
  bulbGroup.add(bulbPointLight);

  // Explosion glass shards
  const shardRng = makeRng(540);
  const shards = [];
  const shardMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
  const shardGroup = new THREE.Group();
  shardGroup.position.set(0, -0.18, 0);
  for (let i = 0; i < 24; i++) {
    const s = new THREE.Mesh(new THREE.TetrahedronGeometry(0.058), shardMat);
    const dir = new THREE.Vector3(
      (shardRng() - 0.5) * 2,
      (shardRng() - 0.2) * 1.8,
      (shardRng() - 0.5) * 2
    ).normalize();
    s.userData.vel = dir.multiplyScalar(2.6 + shardRng() * 3.0);
    shardGroup.add(s);
    shards.push(s);
  }
  shardGroup.visible = false;
  bulbGroup.add(shardGroup);
  root.add(bulbGroup);

  // Wooden Crank Wheel Assembly (A-frame + 6-spoke wheel + handle + red/blue magnets + copper coils!)
  const wheelStand = new THREE.Group();
  wheelStand.position.set(0.45, 0, 0.25);

  const legColor = 0x874d24;
  for (const sz of [-0.26, 0.26]) {
    const strutL = addCartoonMesh(wheelStand, roundedBox(0.11, 1.48, 0.1, 0.02), legColor, { outline: 0.008 });
    strutL.position.set(-0.34, 0.72, sz);
    strutL.rotation.z = -0.38;
    const strutR = addCartoonMesh(wheelStand, roundedBox(0.11, 1.48, 0.1, 0.02), legColor, { outline: 0.008 });
    strutR.position.set(0.34, 0.72, sz);
    strutR.rotation.z = 0.38;
    const foot = addCartoonMesh(wheelStand, roundedBox(1.2, 0.09, 0.14, 0.02), legColor, { outline: 0.008 });
    foot.position.set(0, 0.045, sz);
  }
  addCartoonMesh(wheelStand, roundedBox(0.18, 0.12, 0.62, 0.02), 0x6b3a19, { outline: 0.006 }).position.set(0, 1.22, 0);

  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(0, 1.22, 0);
  wheelStand.add(wheelPivot);

  addCartoonMesh(wheelPivot, new THREE.TorusGeometry(0.9, 0.088, 14, 36), 0xb84c28, { outline: 0.01 });
  const hub = addCartoonMesh(wheelPivot, new THREE.CylinderGeometry(0.17, 0.17, 0.25, 18), 0xe2af46, { outline: 0.008, matOpts: { metalness: 0.45, roughness: 0.35 } });
  hub.rotation.x = Math.PI / 2;

  for (let i = 0; i < 6; i++) {
    const sp = addCartoonMesh(wheelPivot, new THREE.CylinderGeometry(0.038, 0.038, 1.72, 10), 0x995a2d, { outline: 0.006 });
    sp.rotation.z = (i / 6) * Math.PI;
  }

  const crankHandle = addCartoonMesh(wheelPivot, new THREE.CylinderGeometry(0.045, 0.045, 0.4, 10), 0x6a3b1b, { outline: 0.006 });
  crankHandle.rotation.x = Math.PI / 2;
  crankHandle.position.set(0, -0.58, 0.2);

  // 8 Rim Magnets (distinct Red-White-Blue dipole poles matching reference!)
  const wheelMagnets = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const mg = new THREE.Group();
    mg.position.set(Math.cos(ang) * 0.9, Math.sin(ang) * 0.9, 0);
    mg.rotation.z = ang;
    addCartoonMesh(mg, roundedBox(0.24, 0.14, 0.22, 0.02), 0xdf362c, { outline: 0.007 }).position.y = 0.11;
    addCartoonMesh(mg, roundedBox(0.24, 0.08, 0.22, 0.01), 0xf6f7fa, { outline: 0 }).position.y = 0.0;
    addCartoonMesh(mg, roundedBox(0.24, 0.14, 0.22, 0.02), 0x2b66cc, { outline: 0.007 }).position.y = -0.11;
    wheelPivot.add(mg);
    wheelMagnets.push(mg);
  }

  // Copper Coils (metallic luster + subtle emissive glow when pulsed!)
  const copperMat = createToonMat(0xf0842d, {
    metalness: 0.52,
    roughness: 0.32,
    emissive: new THREE.Color(0xff9c38),
    emissiveIntensity: 0.15,
  });
  const singleCoilStand = new THREE.Group();
  singleCoilStand.position.set(1.36, 1.22, 0);
  addCartoonMesh(singleCoilStand, roundedBox(0.18, 1.26, 0.18, 0.02), 0x734222, { outline: 0.008 }).position.y = -0.6;
  const makeCopperCoil = () => {
    const g = new THREE.Group();
    const core = addCartoonMesh(g, new THREE.CylinderGeometry(0.1, 0.1, 0.28, 14), 0x626c82, { outline: 0.006, matOpts: { metalness: 0.45, roughness: 0.4 } });
    core.rotation.z = Math.PI / 2;
    for (let k = 0; k < 5; k++) {
      const turn = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.033, 10, 18), copperMat);
      turn.rotation.y = Math.PI / 2;
      turn.position.x = -0.095 + k * 0.048;
      g.add(turn);
    }
    return g;
  };
  const singleCoil = makeCopperCoil();
  singleCoil.position.set(-0.18, 0, 0);
  singleCoilStand.add(singleCoil);
  wheelStand.add(singleCoilStand);

  const statorRingGroup = new THREE.Group();
  statorRingGroup.position.set(0, 1.22, -0.14);
  addCartoonMesh(statorRingGroup, new THREE.TorusGeometry(1.18, 0.055, 10, 36), 0x3b4860, { outline: 0.008, matOpts: { metalness: 0.4, roughness: 0.45 } });
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const c = makeCopperCoil();
    c.position.set(Math.cos(ang) * 1.15, Math.sin(ang) * 1.15, 0.12);
    c.rotation.z = ang;
    statorRingGroup.add(c);
  }
  wheelStand.add(statorRingGroup);
  root.add(wheelStand);

  const coilArcBolt = createLightningBolt(0xffe766, 0.042);
  root.add(coilArcBolt);

  // Open Book prop
  const openBook = new THREE.Group();
  addCartoonMesh(openBook, roundedBox(0.3, 0.04, 0.38, 0.015), 0x2f5e9e, { outline: 0.006 });
  addCartoonMesh(openBook, roundedBox(0.26, 0.05, 0.34, 0.015), 0xfdfaf2, { outline: 0 }).position.y = 0.015;
  openBook.visible = false;
  root.add(openBook);

  // Switch Cutaway Plaster & Brick Wall (x = 3.2)
  const switchWall = new THREE.Group();
  switchWall.position.set(3.2, 2.2, 0.2);
  const mainPartition = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.6, 6.2), wallMat);
  mainPartition.receiveShadow = true;
  switchWall.add(mainPartition);

  const brickMat = createToonMat(0xb64c30, { roughness: 0.85 });
  const brickBacking = addCartoonMesh(switchWall, roundedBox(0.14, 1.5, 2.65, 0.03), 0x997358, { outline: 0.008 });
  brickBacking.position.set(-0.11, -0.35, 0.2);
  for (let i = 0; i < 8; i++) {
    const b = new THREE.Mesh(roundedBox(0.085, 0.16, 0.32, 0.015), brickMat);
    b.position.set(-0.175, i % 2 === 0 ? 0.38 : -1.08, -0.82 + i * 0.32);
    switchWall.add(b);
  }
  root.add(switchWall);

  const wireOrangeMat = createToonMat(0xf59836, {
    metalness: 0.45,
    roughness: 0.35,
    emissive: new THREE.Color(0xff9c24),
    emissiveIntensity: 0.25,
  });
  const wallWireLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.15, 12), wireOrangeMat);
  wallWireLeft.rotation.x = Math.PI / 2;
  wallWireLeft.position.set(-0.19, -0.35, -0.46);
  switchWall.add(wallWireLeft);

  const wallWireRight = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.08, 12), wireOrangeMat);
  wallWireRight.rotation.x = Math.PI / 2;
  wallWireRight.position.set(-0.19, -0.35, 0.72);
  switchWall.add(wallWireRight);

  const wallWireBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.38, 12), wireOrangeMat);
  wallWireBridge.rotation.x = Math.PI / 2;
  wallWireBridge.position.set(-0.19, -0.35, 0.15);
  switchWall.add(wallWireBridge);

  const rockerSwitchBox = new THREE.Group();
  rockerSwitchBox.position.set(-0.22, -0.35, 0.15);
  addCartoonMesh(rockerSwitchBox, roundedBox(0.13, 0.56, 0.4, 0.03), 0xf8f5ec, { outline: 0.008 });
  addCartoonMesh(rockerSwitchBox, roundedBox(0.06, 0.34, 0.22, 0.02), 0xcbd4e0, { outline: 0.005 }).position.x = -0.055;
  const rockerPaddle = addCartoonMesh(rockerSwitchBox, roundedBox(0.12, 0.24, 0.15, 0.02), 0xf5b92e, { outline: 0.007 });
  rockerPaddle.position.x = -0.095;
  rockerPaddle.rotation.z = -0.28;
  switchWall.add(rockerSwitchBox);

  // ==================== KERALA KITCHEN & MCB BREAKER ====================
  const kitchenGroup = new THREE.Group();
  kitchenGroup.position.set(6.0, 0, 0);

  // Lower cabinets with drawer handles & oak counter top
  addCartoonMesh(kitchenGroup, roundedBox(3.9, 1.02, 1.25, 0.03), 0x35827b, { outline: 0.009 }).position.set(0, 0.51, -2.2);
  addCartoonMesh(kitchenGroup, roundedBox(4.06, 0.11, 1.38, 0.03), 0xe6dac4, { outline: 0.008 }).position.set(0, 1.06, -2.2);
  for (const dx of [-1.2, 0, 1.2]) {
    addCartoonMesh(kitchenGroup, roundedBox(0.28, 0.04, 0.05, 0.01), 0xdfe4eb, { outline: 0 }).position.set(dx, 0.85, -1.56);
  }

  // Open wall kitchen shelf with plates & bowls (matches reference background craft!)
  addCartoonMesh(kitchenGroup, roundedBox(2.4, 0.08, 0.45, 0.02), 0x8d542b, { outline: 0.007 }).position.set(-0.35, 3.15, -2.65);
  for (let p = 0; p < 4; p++) {
    const plateMesh = addCartoonMesh(kitchenGroup, new THREE.CylinderGeometry(0.16, 0.14, 0.03, 14), p % 2 === 0 ? 0xf7f5ef : 0xf4c44e, { outline: 0.005 });
    plateMesh.rotation.x = Math.PI / 2 - 0.15;
    plateMesh.position.set(-1.1 + p * 0.48, 3.34, -2.68);
  }

  // 1) Electric Kettle
  const kettle = new THREE.Group();
  kettle.position.set(-1.15, 1.12, -2.15);
  addCartoonMesh(kettle, new THREE.CylinderGeometry(0.18, 0.24, 0.44, 16), 0xd43b32, { outline: 0.008, matOpts: { roughness: 0.38 } }).position.y = 0.22;
  addCartoonMesh(kettle, new THREE.CylinderGeometry(0.19, 0.19, 0.06, 16), 0x242a38, { outline: 0.006 }).position.y = 0.45;
  addCartoonMesh(kettle, roundedBox(0.06, 0.28, 0.14, 0.02), 0x242a38, { outline: 0.006 }).position.set(0.24, 0.24, 0);
  kitchenGroup.add(kettle);

  // 2) Kerala Mixer-Grinder
  const mixer = new THREE.Group();
  mixer.position.set(-0.15, 1.12, -2.15);
  addCartoonMesh(mixer, roundedBox(0.42, 0.34, 0.36, 0.04), 0xf6f7fa, { outline: 0.008 }).position.y = 0.17;
  addCartoonMesh(mixer, new THREE.CylinderGeometry(0.16, 0.15, 0.34, 16), 0xcbd3de, { outline: 0.007, matOpts: { metalness: 0.55, roughness: 0.3 } }).position.y = 0.5;
  addCartoonMesh(mixer, new THREE.CylinderGeometry(0.17, 0.17, 0.06, 16), 0x2c3445, { outline: 0.005 }).position.y = 0.69;
  kitchenGroup.add(mixer);

  // 3) Glowing Coil Heater + Clothes Iron (clearly reads heavy thermal load!)
  const heater = new THREE.Group();
  heater.position.set(1.05, 1.12, -2.08);
  addCartoonMesh(heater, roundedBox(0.56, 0.32, 0.42, 0.04), 0xd8dde6, { outline: 0.008 }).position.y = 0.16;
  const heaterGlowMat = createToonMat(0xff5b1f, { emissive: new THREE.Color(0xff420a), emissiveIntensity: 1.6 });
  for (const hy of [0.1, 0.22]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.42, 10), heaterGlowMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, hy, 0.21);
    heater.add(bar);
  }
  kitchenGroup.add(heater);

  // Brick/plaster kitchen wall groove revealing overheating copper wire above counter
  const overloadSlot = new THREE.Mesh(roundedBox(2.28, 0.3, 0.08, 0.02), createToonMat(0x8a644b));
  overloadSlot.position.set(-0.2, 2.02, -2.84);
  kitchenGroup.add(overloadSlot);

  const overloadWireMat = createToonMat(0xf58d2e, { emissive: new THREE.Color(0x000000), emissiveIntensity: 1.8 });
  const overloadWire = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.12, 12), overloadWireMat);
  overloadWire.rotation.z = Math.PI / 2;
  overloadWire.position.set(-0.2, 2.02, -2.79);
  kitchenGroup.add(overloadWire);

  // Cartoon Flames
  const flameGroup = new THREE.Group();
  flameGroup.position.set(-0.2, 2.06, -2.75);
  const flames = [];
  for (let i = 0; i < 6; i++) {
    const f = new THREE.Mesh(
      new THREE.ConeGeometry(0.16 + (i % 2) * 0.06, 0.54 + (i % 3) * 0.16, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffa424 : 0xff421f })
    );
    f.position.set(-0.75 + i * 0.3, 0.22, (i % 2 - 0.5) * 0.06);
    flameGroup.add(f);
    flames.push(f);
  }
  flameGroup.visible = false;
  kitchenGroup.add(flameGroup);

  // MCB Distribution Breaker Box
  const breakerPanel = new THREE.Group();
  breakerPanel.position.set(1.75, 2.55, -2.78);
  addCartoonMesh(breakerPanel, roundedBox(1.48, 1.08, 0.2, 0.04), 0xf0ebe0, { outline: 0.009 });
  addCartoonMesh(breakerPanel, roundedBox(1.24, 0.74, 0.06, 0.02), 0xdad4c6, { outline: 0.005 }).position.z = 0.085;

  const breakerToggles = [];
  const breakerLedMats = [];
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const swGroup = new THREE.Group();
    swGroup.position.set(-0.34 + col * 0.34, 0.16 - row * 0.34, 0.13);
    addCartoonMesh(swGroup, roundedBox(0.25, 0.28, 0.08, 0.02), 0x22293a, { outline: 0.005 });

    const ledMat = new THREE.MeshBasicMaterial({ color: 0x38dc76 });
    const led = new THREE.Mesh(roundedBox(0.14, 0.05, 0.03, 0.01), ledMat);
    led.position.set(0, 0.08, 0.045);
    swGroup.add(led);

    const toggleMat = createToonMat(i === 4 ? 0xf5b82e : 0x525d75);
    const toggle = new THREE.Mesh(roundedBox(0.14, 0.075, 0.11, 0.015), toggleMat);
    toggle.position.set(0, -0.02, 0.06);
    toggle.rotation.x = -0.35;
    swGroup.add(toggle);

    breakerPanel.add(swGroup);
    breakerToggles.push({ toggle, toggleMat });
    breakerLedMats.push(ledMat);
  }
  kitchenGroup.add(breakerPanel);
  root.add(kitchenGroup);

  // Balanced warm & cool interior lighting (readable even in dark intro!)
  const roomHemi = new THREE.HemisphereLight(0xaad2ff, 0x6b543c, 0.85);
  root.add(roomHemi);

  const roomFrontFill = new THREE.DirectionalLight(0xd2e6ff, 0.9);
  roomFrontFill.position.set(1.5, 3.6, 5.8);
  root.add(roomFrontFill);

  const windowSunLight = new THREE.DirectionalLight(0xffe9b5, 0.95);
  windowSunLight.position.set(-1.5, 4.4, -5.5);
  root.add(windowSunLight);

  return {
    root,
    wheelStand,
    wheelPivot,
    wheelMagnets,
    singleCoilStand,
    statorRingGroup,
    coilArcBolt,
    bulbGroup,
    bulbGlobe,
    bulbGlassMat,
    filamentMat,
    bulbPointLight,
    shardGroup,
    shards,
    paperSheet,
    openBook,
    wallWireLeft,
    wallWireRight,
    wallWireBridge,
    wireOrangeMat,
    rockerSwitchBox,
    rockerPaddle,
    kitchenGroup,
    overloadWireMat,
    flameGroup,
    flames,
    breakerPanel,
    breakerToggles,
    breakerLedMats,
    windowSkyMat,
    sunPatchMat,
    roomHemi,
    roomFrontFill,
    windowSunLight,
  };
}
