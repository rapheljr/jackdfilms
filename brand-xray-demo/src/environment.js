import * as THREE from 'three';
import { makeBrushedMetalTexture } from './textures.js';

export function buildEnvironment(scene) {
  scene.background = new THREE.Color('#080A0F');
  scene.fog = new THREE.FogExp2('#080A0F', 0.14);

  // Ground studio floor receiving sharp hardware shadows
  const floorGeo = new THREE.CircleGeometry(9, 64);
  const floorMat = new THREE.MeshStandardMaterial({
    color: '#0D1017',
    roughness: 0.48,
    metalness: 0.35,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  scene.add(floor);

  // Subtle concentric calibration grid rings on obsidian studio floor
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#1E2A3A',
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });
  for (const r of [1.15, 1.65, 2.25]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.008, 96), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.002;
    scene.add(ring);
  }

  // Brushed aluminum & carbon turntable plinth
  const metalTex = makeBrushedMetalTexture('#9CA6B4', '#2A313D');
  const turntableGroup = new THREE.Group();
  turntableGroup.position.y = 0.06;
  scene.add(turntableGroup);

  const plinthBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.98, 0.12, 64),
    new THREE.MeshStandardMaterial({
      color: '#151923',
      roughness: 0.38,
      metalness: 0.65,
    })
  );
  plinthBody.castShadow = true;
  plinthBody.receiveShadow = true;
  turntableGroup.add(plinthBody);

  const bevelRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.89, 0.92, 0.025, 64),
    new THREE.MeshStandardMaterial({
      map: metalTex,
      roughness: 0.28,
      metalness: 0.85,
    })
  );
  bevelRing.position.y = 0.068;
  bevelRing.receiveShadow = true;
  turntableGroup.add(bevelRing);

  const ledRingMat = new THREE.MeshStandardMaterial({
    color: '#00E5FF',
    emissive: '#00E5FF',
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.006, 12, 96), ledRingMat);
  ledRing.rotation.x = Math.PI / 2;
  ledRing.position.y = 0.015;
  turntableGroup.add(ledRing);

  // 3-Point Hardware Lab Lighting
  const hemi = new THREE.HemisphereLight('#C6DCF7', '#10141F', 0.65);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#EEF5FF', 2.4);
  keyLight.position.set(2.4, 4.2, 2.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 12;
  keyLight.shadow.camera.left = -2.2;
  keyLight.shadow.camera.right = 2.2;
  keyLight.shadow.camera.top = 2.2;
  keyLight.shadow.camera.bottom = -2.2;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  // Warm tungsten edge kicker for machined metal chamfers
  const rimLight = new THREE.DirectionalLight('#FFB066', 1.45);
  rimLight.position.set(-2.6, 2.0, -2.2);
  scene.add(rimLight);

  // Internal dynamic scanner light inside acrylic box
  const scanLight = new THREE.PointLight('#00E5FF', 2.2, 3.2, 2.0);
  scanLight.position.set(0, 0.56, 0.15);
  turntableGroup.add(scanLight);

  return {
    turntableGroup,
    ledRingMat,
    scanLight,
  };
}
