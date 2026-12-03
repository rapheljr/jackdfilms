import * as THREE from 'three';
import {
  makeBrushedMetalTexture,
  makeBanknoteTextures,
  makeHudSprite,
} from './textures.js';

export function buildXRayMachine(parent) {
  const root = new THREE.Group();
  root.position.y = 0.085; // flush onto turntable bezel surface (y = 0.068 + 0.017)
  parent.add(root);

  const metalTex = makeBrushedMetalTexture('#9CA6B4', '#2A313D');
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#222733',
    roughness: 0.35,
    metalness: 0.78,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    map: metalTex,
    color: '#b8c2d0',
    roughness: 0.24,
    metalness: 0.88,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    map: metalTex,
    color: '#d4a14b',
    roughness: 0.22,
    metalness: 0.90,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: '#c86d3b',
    roughness: 0.28,
    metalness: 0.86,
  });
  const magGlowMat = new THREE.MeshStandardMaterial({
    color: '#ff8a00',
    emissive: '#ff8a00',
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const edgeGlowMat = new THREE.MeshStandardMaterial({
    color: '#00e5ff',
    emissive: '#00e5ff',
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });

  const acrylicMat = new THREE.MeshPhysicalMaterial({
    color: '#e8f4ff',
    transmission: 0.86,
    transparent: true,
    opacity: 1.0,
    roughness: 0.13,
    metalness: 0.02,
    ior: 1.49,
    thickness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    depthWrite: false,
  });

  // 1. Lower Chassis Frame + Solenoid Trapdoor Chute
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 0.88), darkMetalMat);
  basePlate.position.y = 0.035;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  root.add(basePlate);

  const railFront = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.014, 0.014), edgeGlowMat);
  railFront.position.set(0, 0.075, 0.42);
  const railBack = railFront.clone();
  railBack.position.z = -0.42;
  root.add(railFront, railBack);

  const postGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.66, 16);
  for (const sx of [-0.61, 0.61]) {
    for (const sz of [-0.36, 0.36]) {
      const post = new THREE.Mesh(postGeo, titaniumMat);
      post.position.set(sx, 0.40, sz);
      post.castShadow = true;
      root.add(post);
    }
  }

  // Clear Acrylic Side Walls
  const wallF = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.50, 0.028), acrylicMat);
  wallF.position.set(0, 0.33, 0.38);
  const wallB = wallF.clone();
  wallB.position.z = -0.38;
  root.add(wallF, wallB);

  const trackBed = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.022, 0.60), darkMetalMat);
  trackBed.position.set(0, 0.17, 0);
  trackBed.receiveShadow = true;
  root.add(trackBed);

  // Hinged Trapdoor Flap + Solenoid Arm for Counterfeit Reject
  const trapPivot = new THREE.Group();
  trapPivot.position.set(0.28, 0.16, 0);
  root.add(trapPivot);
  const trapDoor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.50), acrylicMat);
  trapDoor.position.set(-0.21, 0, 0);
  trapPivot.add(trapDoor);

  const solenoidPivot = new THREE.Group();
  solenoidPivot.position.set(0.40, 0.42, 0.22);
  root.add(solenoidPivot);
  const solArm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.05), copperMat);
  solArm.position.set(-0.12, 0, 0);
  solArm.castShadow = true;
  const solTip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.075), edgeGlowMat);
  solTip.position.set(-0.26, -0.02, 0);
  solenoidPivot.add(solArm, solTip);

  // 2. Banknotes (Genuine Cotton Note w/ Emissive UV fibers + Counterfeit Fake Note)
  const { map: goodMap, emissiveMap: goodUvMap } = makeBanknoteTextures({ fake: false });
  const goodNoteMat = new THREE.MeshStandardMaterial({
    map: goodMap,
    emissiveMap: goodUvMap,
    emissive: '#ffffff',
    emissiveIntensity: 0.0,
    roughness: 0.55,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const noteGeo = new THREE.PlaneGeometry(0.86, 0.37);
  noteGeo.rotateX(-Math.PI * 0.5);

  const goodNote = new THREE.Mesh(noteGeo, goodNoteMat);
  goodNote.position.set(-1.35, 0.225, 0);
  goodNote.castShadow = true;
  root.add(goodNote);

  const { map: fakeMap, emissiveMap: fakeUvMap } = makeBanknoteTextures({ fake: true });
  const fakeNoteMat = new THREE.MeshStandardMaterial({
    map: fakeMap,
    emissiveMap: fakeUvMap,
    emissive: '#ff2a3c',
    emissiveIntensity: 0.0,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const fakeNote = new THREE.Mesh(noteGeo, fakeNoteMat);
  fakeNote.position.set(-1.45, 0.225, 0);
  fakeNote.visible = false;
  root.add(fakeNote);

  // 3. Exploded Mechanical Carriage (Brass Pinch Rollers + Copper Mag Coil + Laser Gantry)
  const mechCarriage = new THREE.Group();
  root.add(mechCarriage);

  const rGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.50, 24);
  rGeo.rotateX(Math.PI * 0.5);
  const rollerUpper = new THREE.Mesh(rGeo, brassMat);
  rollerUpper.position.set(-0.22, 0.315, 0);
  rollerUpper.castShadow = true;

  const rollerLower = new THREE.Mesh(rGeo, brassMat);
  rollerLower.position.set(-0.22, 0.13, 0);

  for (let i = 0; i < 6; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.011, 0.51), darkMetalMat);
    fin.rotation.z = (i * Math.PI) / 6;
    rollerUpper.add(fin);
    rollerLower.add(fin.clone());
  }

  const magCore = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.30), darkMetalMat);
  magCore.position.set(0.20, 0.35, 0);
  magCore.castShadow = true;
  const magCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.20, 20), copperMat);
  magCoil.rotation.z = Math.PI * 0.5;
  magCoil.position.set(0.20, 0.35, 0);
  const magPulseStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.24), magGlowMat);
  magPulseStrip.position.set(0.20, 0.28, 0);

  mechCarriage.add(rollerUpper, rollerLower, magCore, magCoil, magPulseStrip);

  const scanHead = new THREE.Group();
  scanHead.position.set(-0.50, 0.49, 0);
  mechCarriage.add(scanHead);

  const gantry = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 0.68), titaniumMat);
  scanHead.add(gantry);

  const laserLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.018, 0.58),
    new THREE.MeshStandardMaterial({ color: '#00e5ff', emissive: '#00e5ff', emissiveIntensity: 3.0 })
  );
  laserLine.position.y = -0.036;
  scanHead.add(laserLine);

  const laserBeamMat = new THREE.MeshBasicMaterial({
    color: '#00e5ff',
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const laserCurtain = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.26), laserBeamMat);
  laserCurtain.rotation.y = Math.PI * 0.5;
  laserCurtain.position.y = -0.17;
  scanHead.add(laserCurtain);

  // 4. Explodable Top Acrylic Hood Assembly
  const topAssembly = new THREE.Group();
  root.add(topAssembly);

  const topLid = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.05, 0.84), acrylicMat);
  topLid.position.set(0, 0.72, 0);
  topLid.castShadow = true;
  topAssembly.add(topLid);

  const bF = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.036, 0.042), titaniumMat);
  bF.position.set(0, 0.685, 0.42);
  const bB = bF.clone();
  bB.position.z = -0.42;
  const bL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.036, 0.88), titaniumMat);
  bL.position.set(-0.67, 0.685, 0);
  const bR = bL.clone();
  bR.position.x = 0.67;
  topAssembly.add(bF, bB, bL, bR);

  const boltGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.026, 12);
  for (const sx of [-0.61, 0.61]) {
    for (const sz of [-0.36, 0.36]) {
      const bolt = new THREE.Mesh(boltGeo, edgeGlowMat);
      bolt.position.set(sx, 0.745, sz);
      topAssembly.add(bolt);
    }
  }

  // 5. Floating CAD Telemetry Sprites (sized for 9:16 mobile framing)
  const hudUV = makeHudSprite('OPTICAL PASS', 'UV 365NM', '#00e5ff');
  hudUV.position.set(0.02, 0.90, 0.14);
  hudUV.scale.set(0.56, 0.165, 1);

  const hudThick = makeHudSprite('CALIPER', '0.11 MM OK', '#ff8a00');
  hudThick.position.set(-0.22, 0.94, 0.14);
  hudThick.scale.set(0.54, 0.16, 1);

  const hudMag = makeHudSprite('IRON INK COIL', 'MAG VERIFIED', '#ff8a00');
  hudMag.position.set(0.24, 0.72, -0.05);
  hudMag.scale.set(0.54, 0.16, 1);

  const hudReject = makeHudSprite('TRAPDOOR', 'FAKE REJECT', '#ff2a3c');
  hudReject.position.set(0.22, 0.80, 0.16);
  hudReject.scale.set(0.56, 0.165, 1);

  const hudVerified = makeHudSprite('PIPELINE', '0.20S LOCKED', '#00e5ff');
  hudVerified.position.set(0.0, 0.98, 0.0);
  hudVerified.scale.set(0.68, 0.20, 1);

  for (const sp of [hudUV, hudThick, hudMag, hudReject, hudVerified]) {
    sp.material.opacity = 0;
    root.add(sp);
  }

  return {
    root,
    topAssembly,
    mechCarriage,
    acrylicMat,
    goodNote,
    goodNoteMat,
    fakeNote,
    fakeNoteMat,
    scanHead,
    laserBeamMat,
    laserLine,
    rollerUpper,
    rollerLower,
    magGlowMat,
    edgeGlowMat,
    solenoidPivot,
    trapPivot,
    hudUV,
    hudThick,
    hudMag,
    hudReject,
    hudVerified,
  };
}
