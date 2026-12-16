import * as THREE from "three";
import {
  addCartoonMesh,
  createAthangudiMosaicTexture,
  createKathakaliWallArt,
  createStraightArrowMesh,
  createTileFloorTexture,
  createToonMat,
  createWallPlasterTexture,
  roundedBox,
} from "../toon.js";

export function createLivingRoomScene(parentScene) {
  const root = new THREE.Group();
  root.visible = false;
  parentScene.add(root);

  // Warm Indoor Sunlit Living Room Lighting
  const hemi = new THREE.HemisphereLight(0xfff4de, 0x8d7258, 1.05);
  root.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff5e0, 1.85);
  keyLight.position.set(-4.5, 6.2, 5.0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.bias = -0.0005;
  root.add(keyLight);

  // Tiled floor (y = 0.0)
  const tileTex = createTileFloorTexture();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    createToonMat(0xffffff, { map: tileTex, roughness: 0.55, metalness: 0.04 })
  );
  floor.rotation.x = -Math.PI * 0.5;
  floor.receiveShadow = true;
  root.add(floor);

  // Traditional Kerala Athangudi Mandala Patterned Floor Mat (high-contrast optical-flow surface!)
  const rugBorder = addCartoonMesh(root, roundedBox(4.36, 0.020, 3.76, 0.01), 0x5c3a1e, { outline: 0.008 });
  rugBorder.position.set(0, 0.010, 0.15);
  const athTex = createAthangudiMosaicTexture();
  const rug = addCartoonMesh(root, roundedBox(4.12, 0.025, 3.52, 0.01), 0xffffff, {
    outline: 0.006,
    matOpts: { map: athTex, roughness: 0.85 },
  });
  rug.position.set(0, 0.014, 0.15);

  // Warm Plastered Back & Side Walls + Teak Skirting + Explicit Ceiling Plane
  const wallTex = createWallPlasterTexture("#f3e7d0");
  const wallMat = createToonMat(0xffffff, { map: wallTex, roughness: 0.88 });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.2), wallMat);
  backWall.position.set(0, 2.6, -4.4);
  backWall.receiveShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 5.2), wallMat);
  leftWall.position.set(-5.2, 2.6, 0);
  leftWall.rotation.y = Math.PI * 0.5;
  root.add(leftWall);

  const skirt = addCartoonMesh(root, roundedBox(14, 0.16, 0.08, 0.01), 0x72492a, { outline: 0 });
  skirt.position.set(0, 0.08, -4.38);

  // Framed Kathakali Wall Art on Kerala living room wall
  const artFrame = addCartoonMesh(root, roundedBox(0.95, 1.18, 0.06, 0.02), 0x6b4123, { outline: 0.010 });
  artFrame.position.set(-0.85, 2.25, -4.35);
  const artTex = createKathakaliWallArt();
  const artCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.98),
    createToonMat(0xffffff, { map: artTex, roughness: 0.7 })
  );
  artCanvas.position.set(-0.85, 2.25, -4.31);
  root.add(artCanvas);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), createToonMat(0xf7efe0, { roughness: 0.95 }));
  ceiling.rotation.x = Math.PI * 0.5;
  ceiling.position.y = 4.9;
  root.add(ceiling);

  // Sunlit Olive-Green Cushioned Teak Sofa (echoes reference sofa behind drone!)
  const sofa = new THREE.Group();
  sofa.position.set(1.25, 0, -2.95);
  root.add(sofa);
  addCartoonMesh(sofa, roundedBox(3.1, 0.42, 1.25, 0.05), 0x865934, { outline: 0.015 }).position.y = 0.25;
  for (const cx of [-0.95, 0, 0.95]) {
    addCartoonMesh(sofa, roundedBox(0.92, 0.24, 1.05, 0.08), 0x8e9d63, { outline: 0.012 }).position.set(cx, 0.56, 0.06);
    addCartoonMesh(sofa, roundedBox(0.90, 0.65, 0.26, 0.08), 0x829159, { outline: 0.012 }).position.set(cx, 0.94, -0.44);
  }
  for (const ax of [-1.46, 1.46]) {
    addCartoonMesh(sofa, roundedBox(0.22, 0.72, 1.22, 0.06), 0x7d8c54, { outline: 0.012 }).position.set(ax, 0.52, 0);
  }
  // Sofa throw cushions & wooden corner legs
  for (const [px, col] of [[-1.08, 0xf2b544], [1.08, 0xd85c3a]]) {
    const pil = addCartoonMesh(sofa, roundedBox(0.36, 0.36, 0.16, 0.06), col, { outline: 0.009 });
    pil.position.set(px, 0.84, -0.18);
    pil.rotation.z = px < 0 ? 0.22 : -0.22;
  }
  for (const lx of [-1.38, 1.38]) {
    for (const lz of [-0.50, 0.50]) {
      addCartoonMesh(sofa, new THREE.CylinderGeometry(0.055, 0.038, 0.18, 10), 0x5c3a1e, {
        outline: 0.006,
      }).position.set(lx, 0.08, lz);
    }
  }

  // Side Teak Coffee Table + ceramic cup & coaster + Potted Areca Plant on Left
  const sideTable = new THREE.Group();
  sideTable.position.set(-1.75, 0, -2.55);
  root.add(sideTable);
  addCartoonMesh(sideTable, roundedBox(1.15, 0.07, 0.75, 0.02), 0x9b663c, { outline: 0.012 }).position.y = 0.52;
  addCartoonMesh(sideTable, roundedBox(0.36, 0.025, 0.28, 0.005), 0xf6efe0, { outline: 0.005 }).position.set(-0.18, 0.565, 0.04);
  addCartoonMesh(sideTable, new THREE.CylinderGeometry(0.06, 0.05, 0.10, 12), 0xe68a3e, { outline: 0.005 }).position.set(0.24, 0.60, -0.05);
  for (const lx of [-0.45, 0.45]) {
    for (const lz of [-0.26, 0.26]) {
      addCartoonMesh(sideTable, roundedBox(0.08, 0.52, 0.08, 0.015), 0x7c4e2c, { outline: 0.008 }).position.set(lx, 0.26, lz);
    }
  }

  const pot = addCartoonMesh(root, new THREE.CylinderGeometry(0.26, 0.19, 0.48, 14), 0xc4603e, { outline: 0.012 });
  pot.position.set(-2.95, 0.24, -3.15);
  const foliage = addCartoonMesh(root, new THREE.SphereGeometry(0.45, 12, 10), 0x529b44, { outline: 0.012 });
  foliage.position.set(-2.95, 0.72, -3.15);

  // Floor Optical-Flow Motion Arrows on the Hex Rug (red drift left -> green correct right!)
  const driftArrows = new THREE.Group();
  driftArrows.position.set(0, 0.045, 0.22);
  driftArrows.visible = false;
  root.add(driftArrows);

  const redArrows = new THREE.Group();
  for (const zOff of [-0.14, 0.14]) {
    const ra = createStraightArrowMesh(0.32, 0xf24e44, 0.024);
    ra.rotation.z = Math.PI * 0.5; // points -X (drifting left!)
    ra.position.set(0.16, 0.02, zOff);
    redArrows.add(ra);
  }
  driftArrows.add(redArrows);

  const greenArrow = createStraightArrowMesh(0.38, 0x3ad674, 0.028);
  greenArrow.rotation.z = -Math.PI * 0.5; // points +X (correcting right!)
  greenArrow.position.set(-0.18, 0.02, 0);
  greenArrow.visible = false;
  driftArrows.add(greenArrow);

  return {
    root,
    driftArrows,
    redArrows,
    greenArrow,
  };
}
