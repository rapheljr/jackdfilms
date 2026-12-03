import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createTileFloorTexture } from "./textures.js";

/**
 * Sets up the high-key Zack D. Films clinical studio lighting, PMREM reflections,
 * and saturated teal/crimson workshop diorama room.
 */
export function createEnvironment(scene, renderer) {
  scene.background = new THREE.Color(0x145d82);
  scene.fog = new THREE.Fog(0x145d82, 9.5, 22);

  // Studio HDR-style reflections for brushed steel, aluminum, and copper
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.26;
  pmremGenerator.dispose();

  // Bright cool hemisphere fill so shadow sides remain mobile-legible
  const hemi = new THREE.HemisphereLight(0xdff2ff, 0x3b2c25, 0.62);
  scene.add(hemi);

  // Overhead clinical softbox key light with crisp PCF shadow map
  const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.55);
  keyLight.position.set(2.4, 4.8, 3.0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 14;
  keyLight.shadow.camera.left = -2.2;
  keyLight.shadow.camera.right = 2.2;
  keyLight.shadow.camera.top = 2.2;
  keyLight.shadow.camera.bottom = -2.2;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  // Rim light from back-right to catch carbide teeth and finger edges
  const rimLight = new THREE.DirectionalLight(0xc9ebff, 0.95);
  rimLight.position.set(-2.5, 2.8, -3.4);
  scene.add(rimLight);

  // Soft angled cavity fill inside cutaway chamber (avoids direct specular blowout on blade)
  const cavityLight = new THREE.PointLight(0xfff4e0, 0.85, 3.8, 1.5);
  cavityLight.position.set(-0.65, -0.78, 1.35);
  scene.add(cavityLight);

  // Saturated Zack D. Films diorama room
  const room = new THREE.Group();

  const floorTex = createTileFloorTexture();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.45,
      metalness: 0.1,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.65;
  floor.receiveShadow = true;
  room.add(floor);

  const wallMatTeal = new THREE.MeshStandardMaterial({
    color: 0x176b94,
    roughness: 0.86,
    metalness: 0.04,
  });
  const wallMatCrimson = new THREE.MeshStandardMaterial({
    color: 0x6f1c26,
    roughness: 0.84,
    metalness: 0.05,
  });

  // Back teal wall
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), wallMatTeal);
  backWall.position.set(0, 2.4, -3.6);
  backWall.receiveShadow = true;
  room.add(backWall);

  // Left teal wall
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), wallMatTeal);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-4.8, 2.4, 0);
  room.add(leftWall);

  // Right crimson accent wall (signature color-blocking contrast)
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), wallMatCrimson);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(4.8, 2.4, 0);
  room.add(rightWall);

  // Subtle overhead studio light panel prop visible in wide reflections
  const ceilingPanel = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.08, 1.4),
    new THREE.MeshBasicMaterial({ color: 0xf4fbff }),
  );
  ceilingPanel.position.set(0, 3.8, -0.4);
  room.add(ceilingPanel);

  scene.add(room);

  return { cavityLight, keyLight };
}
