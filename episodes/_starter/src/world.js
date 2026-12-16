import * as THREE from 'three';
import {
  makeBoldExtrude,
  makeCharacterCard,
  makeDualBubbleInstanced,
  makeFloorTexture,
  makeGroundScatter,
  makeRoundedShapeRect,
  makeWallTexture,
} from '@shared/lookdev.js';

export const sceneConfig = {
  badgeText: 'JACKDFILMS • STARTER',
  preset: 'studio',
  shadowSize: 4096,
};

export async function createWorld(scene) {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 32),
    new THREE.MeshStandardMaterial({ map: makeFloorTexture(), roughness: 0.85 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 28),
    new THREE.MeshStandardMaterial({ map: makeWallTexture(), roughness: 0.92 }),
  );
  wall.position.set(0, 12, -5.0);
  wall.receiveShadow = true;
  scene.add(wall);

  const hero = makeBoldExtrude(
    makeRoundedShapeRect(2.1, 1.35, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xeeb941, roughness: 0.35, metalness: 0.42 }),
    0.52,
    0.04,
    0.048,
    true,
  );
  hero.position.set(-0.35, 1.35, 0);
  scene.add(hero);

  const bubbles = makeDualBubbleInstanced(12, 0.14);
  bubbles.core.position.set(-0.35, 1.35, 0);
  bubbles.hull.position.set(-0.35, 1.35, 0);
  scene.add(bubbles.core, bubbles.hull);

  const host = makeCharacterCard({ shirtHex: '#2f6fc4', munduHex: '#f5efe0', height: 1.75 });
  host.position.set(1.42, 0.0, 0.35);
  scene.add(host);

  const scatter = makeGroundScatter({ count: 320, spreadX: 9, spreadZ: 6, clearCorridorX: 1.8 });
  scatter.position.z = -1.2;
  scene.add(scatter);

  return { hero, bubbles, host };
}
