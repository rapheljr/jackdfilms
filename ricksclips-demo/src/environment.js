import * as THREE from "three";
import {
  createCheckeredFloorTexture,
  createEarthTexture,
  createHullWallTexture,
  createMonitorTexture,
  createSodaCanTexture,
} from "./textures.js";

/**
 * Builds the Rick's Clips spacecraft galley diorama:
 * - Black/white checkered floor catching stickman shadows
 * - Riveted gunmetal hull walls with safety-orange trim
 * - Porthole window looking onto rotating Earth + starfield
 * - Glowing "NO SODA IN ORBIT" LED monitor + soda can + mop prop
 */
export function createSpacecraftEnvironment(scene) {
  scene.background = new THREE.Color(0x060a14);

  // Cool space fill + warm interior bounce
  const hemi = new THREE.HemisphereLight(0xd9ecff, 0x262f3d, 0.75);
  scene.add(hemi);

  // Dramatic porthole sunlight throwing crisp shadows across checkered floor
  const sunLight = new THREE.DirectionalLight(0xfff5e4, 2.2);
  sunLight.position.set(2.4, 3.6, 3.4);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 14;
  sunLight.shadow.camera.left = -2.8;
  sunLight.shadow.camera.right = 2.8;
  sunLight.shadow.camera.top = 2.8;
  sunLight.shadow.camera.bottom = -2.8;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Cabin overhead fill
  const cabinPoint = new THREE.PointLight(0x9acdff, 1.4, 7.5, 1.5);
  cabinPoint.position.set(-0.4, 2.15, 0.85);
  scene.add(cabinPoint);

  const cabin = new THREE.Group();

  // Checkered glossy cabin floor
  const floorTex = createCheckeredFloorTexture();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 4.4),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.22,
      metalness: 0.08,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  cabin.add(floor);

  // Ceiling hull
  const wallTex = createHullWallTexture();
  const hullMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.52,
    metalness: 0.35,
  });

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 4.4), hullMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 2.45;
  ceiling.receiveShadow = true;
  cabin.add(ceiling);

  // Back wall split around a large right-side porthole window opening
  const backLeftWall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 0.14), hullMat);
  backLeftWall.position.set(-1.3, 1.22, -1.2);
  backLeftWall.receiveShadow = true;
  cabin.add(backLeftWall);

  const backRightTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 0.14), hullMat);
  backRightTop.position.set(1.3, 2.12, -1.2);
  cabin.add(backRightTop);

  const backRightBottom = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 0.14), hullMat);
  backRightBottom.position.set(1.3, 0.36, -1.2);
  cabin.add(backRightBottom);

  const backRightEdge = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.04, 0.14), hullMat);
  backRightEdge.position.set(2.05, 1.24, -1.2);
  cabin.add(backRightEdge);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.5), hullMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-2.2, 1.22, 0);
  leftWall.receiveShadow = true;
  cabin.add(leftWall);

  // Porthole frame around opening centered at (0.75, 1.24, -1.16)
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x4b5668,
    metalness: 0.72,
    roughness: 0.3,
  });
  const portholeRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.065, 16, 48), frameMat);
  portholeRing.position.set(0.75, 1.24, -1.14);
  cabin.add(portholeRing);

  // Glowing "NO SODA IN ORBIT" LED monitor mounted on back-left wall
  const monitor = createMonitorTexture();
  const monitorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 0.66),
    new THREE.MeshBasicMaterial({ map: monitor.tex }),
  );
  monitorMesh.position.set(-0.72, 1.46, -1.11);
  cabin.add(monitorMesh);

  const monitorBezel = new THREE.Mesh(
    new THREE.BoxGeometry(1.14, 0.74, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x151a22, roughness: 0.4, metalness: 0.5 }),
  );
  monitorBezel.position.set(-0.72, 1.46, -1.14);
  cabin.add(monitorBezel);

  // Galley counter under the porthole
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.62, 0.52),
    new THREE.MeshStandardMaterial({ color: 0x394454, metalness: 0.4, roughness: 0.48 }),
  );
  counter.position.set(0.75, 0.31, -0.88);
  counter.castShadow = true;
  counter.receiveShadow = true;
  cabin.add(counter);

  // Space outside the porthole: rotating Earth + starfield
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(2.8, 48, 32),
    new THREE.MeshStandardMaterial({
      map: createEarthTexture(),
      roughness: 0.55,
      metalness: 0.05,
    }),
  );
  earth.position.set(1.6, -0.6, -5.6);
  cabin.add(earth);

  // Starfield points
  const starPos = [];
  for (let i = 0; i < 420; i++) {
    const sx = ((i * 97) % 100) / 10 - 5.0;
    const sy = ((i * 53) % 80) / 10 - 1.5;
    const sz = -2.2 - ((i * 31) % 60) / 10;
    starPos.push(sx, sy, sz);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.045 }),
  );
  cabin.add(stars);

  // Hero Fizz Soda Can prop
  const sodaCan = new THREE.Group();
  const canBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.145, 24),
    new THREE.MeshStandardMaterial({
      map: createSodaCanTexture(),
      metalness: 0.65,
      roughness: 0.24,
    }),
  );
  sodaCan.add(canBody);
  const canRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.055, 0.015, 24),
    new THREE.MeshStandardMaterial({ color: 0xdce4ed, metalness: 0.92, roughness: 0.18 }),
  );
  canRim.position.y = 0.075;
  sodaCan.add(canRim);
  sodaCan.castShadow = true;
  cabin.add(sodaCan);

  // Mop prop for Captain's deadpan finale
  const mopGroup = new THREE.Group();
  const mopHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.92, 12),
    new THREE.MeshStandardMaterial({ color: 0xc28a4e, roughness: 0.65 }),
  );
  mopHandle.position.y = 0.46;
  mopGroup.add(mopHandle);
  const mopHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.06, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xe8edf2, roughness: 0.9 }),
  );
  mopHead.position.y = 0.03;
  mopGroup.add(mopHead);
  mopGroup.visible = false;
  cabin.add(mopGroup);

  scene.add(cabin);

  return {
    cabin,
    earth,
    sodaCan,
    mopGroup,
    monitor,
    sunLight,
  };
}
