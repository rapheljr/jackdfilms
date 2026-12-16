import * as THREE from 'three';

const dummy = new THREE.Object3D();

export function applyTimeline(t, world, camera, ui, cueMap) {
  const dur = cueMap.duration || 8.0;
  const loopPhase = (t / dur) * Math.PI * 2;

  ui.badgeTop.style.opacity = '1';
  world.hero.rotation.y = Math.sin(loopPhase) * 0.45;
  world.hero.position.y = 1.35 + Math.sin(loopPhase * 2) * 0.18;

  // Toggle inked billboard character expressions cleanly across loop
  const expr = t > 2.5 && t < 3.0 ? 'blink' : (t >= 3.0 && t < 5.5 ? 'happy' : 'shocked');
  world.host.userData.setExpression(expr);
  world.host.lookAt(camera.position.x, world.host.position.y, camera.position.z);

  for (let i = 0; i < 12; i++) {
    const a = loopPhase + (i / 12) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.35, Math.sin(a) * 0.90, Math.sin(a * 2) * 0.35);
    dummy.scale.setScalar(0.85 + Math.sin(a + loopPhase) * 0.2);
    dummy.updateMatrix();
    world.bubbles.core.setMatrixAt(i, dummy.matrix);
    world.bubbles.hull.setMatrixAt(i, dummy.matrix);
  }
  world.bubbles.core.instanceMatrix.needsUpdate = true;
  world.bubbles.hull.instanceMatrix.needsUpdate = true;

  camera.position.set(Math.sin(loopPhase) * 0.75, 2.35 + Math.cos(loopPhase) * 0.15, 9.8);
  camera.lookAt(0.35, 1.3, 0);
}
