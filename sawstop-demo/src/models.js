import * as THREE from "three";
import {
  createAluminumTexture,
  createBrushedSteelTexture,
  createFenceDecalTexture,
  createSkinTextures,
  createWoodTextures,
} from "./textures.js";

/**
 * Builds the hero SawStop table saw, spinning 40-tooth carbide blade,
 * sliding cutaway deck/housing, dynamic helical spring + fuse + aluminum brake block,
 * and anatomical hand/finger approaching the blade.
 */

export const BLADE_CENTER = new THREE.Vector3(0, -0.34, 0);
export const BLADE_RADIUS = 0.56;
export const CONTACT_ANGLE = THREE.MathUtils.degToRad(24);
export const CONTACT_POINT = new THREE.Vector3(
  -BLADE_RADIUS * Math.sin(CONTACT_ANGLE),
  BLADE_CENTER.y + BLADE_RADIUS * Math.cos(CONTACT_ANGLE),
  0,
);

function createSpringGeometry(height, radius, turns, tubeRadius) {
  const points = [];
  const steps = 140;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const angle = u * turns * Math.PI * 2;
    points.push(
      new THREE.Vector3(
        Math.cos(angle) * radius,
        u * height,
        Math.sin(angle) * radius,
      ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, 140, tubeRadius, 12, false);
}

function createSawBlade() {
  const group = new THREE.Group();
  group.position.copy(BLADE_CENTER);

  const steelTex = createBrushedSteelTexture();
  const bladeMat = new THREE.MeshStandardMaterial({
    map: steelTex,
    color: 0xd8e0e8,
    metalness: 0.82,
    roughness: 0.38,
    envMapIntensity: 0.42,
  });

  // Main circular blade body
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(BLADE_RADIUS - 0.045, BLADE_RADIUS - 0.045, 0.012, 72),
    bladeMat,
  );
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  disc.receiveShadow = true;
  group.add(disc);

  // Dark tungsten-carbide tooth tips + steel gullets around perimeter
  const toothCount = 40;
  const toothBodyMat = new THREE.MeshStandardMaterial({
    color: 0xd0d8e0,
    metalness: 0.9,
    roughness: 0.26,
  });
  const carbideMat = new THREE.MeshStandardMaterial({
    color: 0x262c34,
    metalness: 0.86,
    roughness: 0.16,
  });

  const toothShape = new THREE.Shape();
  toothShape.moveTo(-0.022, 0);
  toothShape.lineTo(0.018, 0);
  toothShape.lineTo(0.032, 0.048);
  toothShape.lineTo(-0.008, 0.034);
  toothShape.closePath();

  const toothGeo = new THREE.ExtrudeGeometry(toothShape, {
    depth: 0.011,
    bevelEnabled: true,
    bevelSize: 0.001,
    bevelThickness: 0.001,
    bevelSegments: 2,
  });
  toothGeo.translate(0, 0, -0.0055);

  const tipGeo = new THREE.BoxGeometry(0.016, 0.016, 0.016);

  for (let i = 0; i < toothCount; i++) {
    const a = (i / toothCount) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.rotation.z = a;

    const tooth = new THREE.Mesh(toothGeo, toothBodyMat);
    tooth.position.set(0, BLADE_RADIUS - 0.048, 0);
    tooth.castShadow = true;
    holder.add(tooth);

    const tip = new THREE.Mesh(tipGeo, carbideMat);
    tip.position.set(0.024, BLADE_RADIUS - 0.005, 0);
    tip.rotation.z = -0.25;
    tip.castShadow = true;
    holder.add(tip);

    group.add(holder);
  }

  // Arbor flange & hex nut
  const flangeMat = new THREE.MeshStandardMaterial({
    color: 0x4b535e,
    metalness: 0.9,
    roughness: 0.3,
  });
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.032, 32), flangeMat);
  flange.rotation.x = Math.PI / 2;
  group.add(flange);

  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.05, 6), carbideMat);
  nut.rotation.x = Math.PI / 2;
  group.add(nut);

  return { group, bladeMat };
}

function createTableSawDeck() {
  const group = new THREE.Group();
  const { map: woodMap, bumpMap: woodBump } = createWoodTextures();

  const castIronMat = new THREE.MeshStandardMaterial({
    color: 0x3b424c,
    metalness: 0.72,
    roughness: 0.42,
  });
  const mapleMat = new THREE.MeshStandardMaterial({
    map: woodMap,
    bumpMap: woodBump,
    bumpScale: 0.004,
    roughness: 0.4,
    metalness: 0.04,
  });
  const throatMat = new THREE.MeshStandardMaterial({
    color: 0xe6a722,
    roughness: 0.45,
    metalness: 0.1,
  });

  // Back fixed cast-iron deck (z < -0.10)
  const backDeck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, 0.72), castIronMat);
  backDeck.position.set(0, -0.045, -0.46);
  backDeck.receiveShadow = true;
  backDeck.castShadow = true;
  group.add(backDeck);

  // Back throat insert strip behind the blade kerf (z = -0.06, zero overlap)
  const throatBack = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.092, 0.08), throatMat);
  throatBack.position.set(0, -0.045, -0.06);
  throatBack.receiveShadow = true;
  group.add(throatBack);

  // Back maple extension wing (visible inside Shot 1 & Shot 5 left edge)
  const backMaple = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.092, 0.72), mapleMat);
  backMaple.position.set(-1.35, -0.045, -0.46);
  backMaple.receiveShadow = true;
  group.add(backMaple);

  // Front cutaway deck (slides forward/left away during cutaway at t=4.5s)
  const frontCutawayGroup = new THREE.Group();

  const frontDeck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, 0.72), castIronMat);
  frontDeck.position.set(0, -0.045, 0.46);
  frontDeck.receiveShadow = true;
  frontDeck.castShadow = true;
  frontCutawayGroup.add(frontDeck);

  const frontMaple = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.092, 0.72), mapleMat);
  frontMaple.position.set(-1.35, -0.045, 0.46);
  frontMaple.receiveShadow = true;
  frontCutawayGroup.add(frontMaple);

  // Front throat insert strip in front of the blade kerf (z = +0.06, leaving clean kerf slot at z = 0)
  const throatFront = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.092, 0.08), throatMat);
  throatFront.position.set(0, -0.045, 0.06);
  throatFront.receiveShadow = true;
  frontCutawayGroup.add(throatFront);

  // Left & right deck side strips flanking the yellow throat plate at z = ±0.06
  const deckWingL = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.16), castIronMat);
  deckWingL.position.set(-0.99, -0.045, 0.0);
  deckWingL.receiveShadow = true;
  group.add(deckWingL);

  const deckWingR = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.16), castIronMat);
  deckWingR.position.set(0.99, -0.045, 0.0);
  deckWingR.receiveShadow = true;
  group.add(deckWingR);

  // Front lower cabinet steel cover (slides down/away during cutaway)
  const cabinetFrontMat = new THREE.MeshStandardMaterial({
    color: 0x262d36,
    metalness: 0.45,
    roughness: 0.65,
  });
  const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.35, 0.06), cabinetFrontMat);
  frontPanel.position.set(0, -0.76, 0.76);
  frontPanel.receiveShadow = true;
  frontCutawayGroup.add(frontPanel);

  group.add(frontCutawayGroup);

  // Permanent rear & side cabinet walls forming the cutaway chamber
  const chamberMat = new THREE.MeshStandardMaterial({
    color: 0x20262e,
    metalness: 0.35,
    roughness: 0.78,
  });
  const backCabinet = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.56, 0.08), chamberMat);
  backCabinet.position.set(0, -0.87, -0.76);
  backCabinet.receiveShadow = true;
  group.add(backCabinet);

  const leftCabinet = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.56, 1.54), chamberMat);
  leftCabinet.position.set(-1.24, -0.87, -0.02);
  leftCabinet.receiveShadow = true;
  group.add(leftCabinet);

  const rightCabinet = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.56, 1.54), chamberMat);
  rightCabinet.position.set(1.24, -0.87, -0.02);
  rightCabinet.receiveShadow = true;
  group.add(rightCabinet);

  const bottomCabinet = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.08, 1.54), chamberMat);
  bottomCabinet.position.set(0, -1.61, -0.02);
  bottomCabinet.receiveShadow = true;
  group.add(bottomCabinet);

  // Crimson rip fence along X behind the blade with "ZACK D FILMS" decal facing camera
  const fenceDecalTex = createFenceDecalTexture();
  const fenceBodyMat = new THREE.MeshStandardMaterial({
    color: 0xa6161e,
    metalness: 0.45,
    roughness: 0.34,
  });
  const fenceFaceMat = new THREE.MeshStandardMaterial({
    map: fenceDecalTex,
    metalness: 0.25,
    roughness: 0.35,
  });

  const fence = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.3, 0.12), [
    fenceBodyMat,
    fenceBodyMat,
    fenceBodyMat,
    fenceBodyMat,
    fenceFaceMat, // +Z face toward camera!
    fenceBodyMat,
  ]);
  fence.position.set(0.1, 0.15, -0.52);
  fence.castShadow = true;
  fence.receiveShadow = true;
  group.add(fence);

  return { group, frontCutawayGroup };
}

function createBrakeCartridge() {
  const group = new THREE.Group();
  // Positioned underneath the lower-right quadrant of the blade, angled toward the arbor
  group.position.set(0.24, -1.16, 0);
  group.rotation.z = THREE.MathUtils.degToRad(22);

  // Open-front C-cradle housing so the compressed red spring coils stay 100% visible in cutaway!
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x38414d,
    roughness: 0.82,
    metalness: 0.12,
  });
  const housingBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.22), housingMat);
  housingBase.position.set(0, -0.14, 0);
  housingBase.castShadow = true;
  housingBase.receiveShadow = true;
  group.add(housingBase);

  const housingBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.05), housingMat);
  housingBack.position.set(0, 0.04, -0.085);
  housingBack.castShadow = true;
  housingBack.receiveShadow = true;
  group.add(housingBack);

  // Heavy glossy red/orange helical spring sitting visibly on top of housingBase (-0.07 -> +0.13)
  const springMat = new THREE.MeshPhysicalMaterial({
    color: 0xff4518,
    roughness: 0.24,
    metalness: 0.3,
    clearcoat: 0.75,
    clearcoatRoughness: 0.15,
  });
  const springGeo = createSpringGeometry(0.2, 0.064, 5.5, 0.015);
  const springMesh = new THREE.Mesh(springGeo, springMat);
  springMesh.position.set(0, -0.07, 0);
  springMesh.castShadow = true;
  group.add(springMesh);

  // Copper fuse wire holding the compressed spring back until t = 8.50s
  const fuseGroup = new THREE.Group();
  fuseGroup.position.set(-0.15, 0.16, 0.115);

  const fuseMat = new THREE.MeshStandardMaterial({
    color: 0xe87b35,
    emissive: 0xff6b1a,
    emissiveIntensity: 0.35,
    metalness: 0.95,
    roughness: 0.18,
  });
  const fuseLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 12), fuseMat);
  fuseLeft.rotation.z = Math.PI / 2;
  fuseLeft.position.x = -0.045;
  fuseGroup.add(fuseLeft);

  const fuseRight = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 12), fuseMat);
  fuseRight.rotation.z = Math.PI / 2;
  fuseRight.position.x = 0.045;
  fuseGroup.add(fuseRight);

  // Terminal posts
  const postMat = new THREE.MeshStandardMaterial({ color: 0xd0d6de, metalness: 0.9, roughness: 0.2 });
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 16), postMat);
  postL.rotation.x = Math.PI / 2;
  postL.position.x = -0.09;
  fuseGroup.add(postL);

  const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 16), postMat);
  postR.rotation.x = Math.PI / 2;
  postR.position.x = 0.09;
  fuseGroup.add(postR);
  group.add(fuseGroup);

  // Raw machined aluminum brake block
  const aluTex = createAluminumTexture();
  const aluMat = new THREE.MeshStandardMaterial({
    map: aluTex,
    color: 0xdbe2ea,
    metalness: 0.92,
    roughness: 0.26,
  });

  const blockGroup = new THREE.Group();
  blockGroup.position.set(0, 0.19, 0);

  const blockMain = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.15), aluMat);
  blockMain.castShadow = true;
  blockMain.receiveShadow = true;
  blockGroup.add(blockMain);

  // Chamfered top nose that catches the teeth
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.13), aluMat);
  nose.position.set(0, 0.095, 0);
  blockGroup.add(nose);

  // Bite notch visual mesh (hidden until blade slams into aluminum)
  const biteMat = new THREE.MeshStandardMaterial({
    color: 0x3b424c,
    metalness: 0.85,
    roughness: 0.45,
  });
  const biteNotch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.135), biteMat);
  biteNotch.position.set(0, 0.095, 0);
  biteNotch.visible = false;
  blockGroup.add(biteNotch);

  group.add(blockGroup);

  return {
    group,
    springMesh,
    blockGroup,
    biteNotch,
    fuseGroup,
    fuseLeft,
    fuseRight,
    fuseMat,
    aluMat,
  };
}

function createHandModel() {
  const group = new THREE.Group();
  const { map: skinMap, bumpMap: skinBump } = createSkinTextures();

  const skinMat = new THREE.MeshPhysicalMaterial({
    map: skinMap,
    bumpMap: skinBump,
    bumpScale: 0.0025,
    roughness: 0.52,
    metalness: 0.0,
    sheen: 0.35,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xffd7c2),
  });

  const nailMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7dcd0,
    roughness: 0.18,
    metalness: 0.0,
    clearcoat: 0.8,
  });

  // Hero index finger pointing right (+X) toward the blade tooth at CONTACT_POINT
  // Local origin (0,0,0) = exact fingertip front edge!
  const fingerGroup = new THREE.Group();

  const tipSphere = new THREE.Mesh(new THREE.SphereGeometry(0.056, 28, 20), skinMat);
  tipSphere.position.set(-0.056, 0, 0);
  tipSphere.castShadow = true;
  fingerGroup.add(tipSphere);

  const distal = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.16, 24), skinMat);
  distal.rotation.z = Math.PI / 2;
  distal.position.set(-0.135, 0, 0);
  distal.castShadow = true;
  fingerGroup.add(distal);

  const proximal = new THREE.Mesh(new THREE.CylinderGeometry(0.063, 0.07, 0.22, 24), skinMat);
  proximal.rotation.z = Math.PI / 2;
  proximal.position.set(-0.31, -0.005, 0);
  proximal.castShadow = true;
  fingerGroup.add(proximal);

  // Subtle sculpted fingernail on top of distal tip
  const nail = new THREE.Mesh(new THREE.SphereGeometry(0.044, 20, 14), nailMat);
  nail.scale.set(1.3, 0.28, 0.82);
  nail.position.set(-0.088, 0.047, 0);
  fingerGroup.add(nail);

  // Knuckle palm & curled neighboring fingers for natural human silhouette
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.28), skinMat);
  palm.position.set(-0.56, -0.02, 0.05);
  palm.rotation.z = 0.08;
  palm.castShadow = true;
  fingerGroup.add(palm);

  for (let i = 1; i <= 2; i++) {
    const curled = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.14, 8, 16), skinMat);
    curled.position.set(-0.42, -0.065, 0.085 * i);
    curled.rotation.z = 1.15;
    curled.castShadow = true;
    fingerGroup.add(curled);
  }

  group.add(fingerGroup);
  return { group, skinMat };
}

export function createSawStopModels(scene) {
  const blade = createSawBlade();
  const table = createTableSawDeck();
  const cartridge = createBrakeCartridge();
  const hand = createHandModel();

  scene.add(table.group);
  scene.add(blade.group);
  scene.add(cartridge.group);
  scene.add(hand.group);

  return { blade, table, cartridge, hand };
}
