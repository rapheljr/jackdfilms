import * as THREE from "three";
import { BLADE_CENTER, BLADE_RADIUS, CONTACT_POINT } from "./models.js";

/**
 * Builds Zack D. Films-style diegetic 3D VFX overlays:
 * 1. Cyan capacitance shockwave rings on finger contact
 * 2. Amber glowing spring-force arrows inside the cutaway
 * 3. Red impact rings + metallic spark burst on aluminum block jam
 * 4. Glowing emerald lock outline + 3D padlock + crisp 00:05 ms digital readout
 */

function createTimerSprite() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.44, 0.165, 1);

  function updateDisplay(msValue, locked) {
    ctx.clearRect(0, 0, 512, 192);

    // Opaque high-contrast dark pill so bright steel reflections never wash out digits
    ctx.fillStyle = "rgba(8, 14, 20, 0.96)";
    ctx.beginPath();
    ctx.roundRect(24, 24, 464, 144, 28);
    ctx.fill();

    ctx.lineWidth = 6;
    ctx.strokeStyle = locked ? "#25f58a" : "#ff4d3d";
    ctx.stroke();

    ctx.fillStyle = locked ? "#32ff96" : "#ff6347";
    ctx.font = "900 72px 'SF Mono', Menlo, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const padded = String(Math.min(5, Math.max(0, Math.round(msValue)))).padStart(2, "0");
    ctx.fillText(`00:${padded} ms`, 256, 98);
    tex.needsUpdate = true;
  }

  updateDisplay(0, false);
  return { sprite, updateDisplay };
}

function createPadlock3D() {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1ee67b,
    emissive: 0x0ca852,
    emissiveIntensity: 0.25,
    metalness: 0.4,
    roughness: 0.28,
  });
  const shackleMat = new THREE.MeshStandardMaterial({
    color: 0xffd24d,
    emissive: 0xd99b10,
    emissiveIntensity: 0.15,
    metalness: 0.92,
    roughness: 0.2,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.06), bodyMat);
  group.add(body);

  const keyhole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.068, 16),
    new THREE.MeshBasicMaterial({ color: 0x062012 }),
  );
  keyhole.rotation.x = Math.PI / 2;
  keyhole.position.y = -0.01;
  group.add(keyhole);

  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.015, 14, 32, Math.PI), shackleMat);
  shackle.position.y = 0.065;
  group.add(shackle);

  return group;
}

export function createVfxSystem(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // 1. Cyan electrical capacitance rings radiating from finger-tooth contact
  const capacitanceRings = [];
  const capGroup = new THREE.Group();
  capGroup.position.copy(CONTACT_POINT);
  capGroup.position.z = 0.02;
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x26e8ff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.04, 0.065, 48), mat);
    capGroup.add(ring);
    capacitanceRings.push({ ring, mat });
  }
  root.add(capGroup);

  // 2. Electric signal glow arc traveling along blade rim toward arbor
  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0x3bf0ff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const pulseOrb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 16), pulseMat);
  root.add(pulseOrb);

  // 3. Glowing amber 3D chevron pressure arrows inside cutaway cartridge
  const arrowGroup = new THREE.Group();
  arrowGroup.position.set(0.24, -1.16, 0.15);
  arrowGroup.rotation.z = THREE.MathUtils.degToRad(22);

  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.055);
  arrowShape.lineTo(0.048, -0.01);
  arrowShape.lineTo(0.022, -0.01);
  arrowShape.lineTo(0.022, -0.048);
  arrowShape.lineTo(-0.022, -0.048);
  arrowShape.lineTo(-0.022, -0.01);
  arrowShape.lineTo(-0.048, -0.01);
  arrowShape.closePath();

  const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, { depth: 0.012, bevelEnabled: false });
  const arrowMeshes = [];
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffb826,
      transparent: true,
      opacity: 0,
    });
    const m = new THREE.Mesh(arrowGeo, mat);
    m.position.set(0, -0.04 + i * 0.095, 0);
    arrowGroup.add(m);
    arrowMeshes.push({ mesh: m, mat, baseY: -0.04 + i * 0.095 });
  }
  root.add(arrowGroup);

  // 4. Fuse snap flash sphere
  const fuseFlashMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const fuseFlash = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 18), fuseFlashMat);
  fuseFlash.position.set(0.05, -0.96, 0.14);
  root.add(fuseFlash);

  // 5. Red impact shockwave rings at bottom blade-aluminum collision
  const impactPoint = new THREE.Vector3(0.19, -0.84, 0.06);
  const impactRings = [];
  const impactGroup = new THREE.Group();
  impactGroup.position.copy(impactPoint);
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff2e3b,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.085, 48), mat);
    impactGroup.add(ring);
    impactRings.push({ ring, mat });
  }
  root.add(impactGroup);

  // 6. Ballistic metallic sparks at impact
  const sparkCount = 28;
  const sparkGeo = new THREE.BoxGeometry(0.008, 0.045, 0.008);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xffcf56,
    transparent: true,
    opacity: 0,
  });
  const sparks = [];
  for (let i = 0; i < sparkCount; i++) {
    const m = new THREE.Mesh(sparkGeo, sparkMat);
    const angle = (i / sparkCount) * Math.PI * 2 + (i % 3) * 0.25;
    const speed = 0.55 + ((i * 37) % 10) * 0.12;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed * 0.6 + 0.15;
    const vz = (((i * 19) % 10) - 4.5) * 0.12;
    m.visible = false;
    root.add(m);
    sparks.push({ mesh: m, vx, vy, vz, rot: angle });
  }

  // 7. Glowing emerald lock outline around blade + 3D padlock + 00:05 ms digital counter
  const lockRingMat = new THREE.MeshBasicMaterial({
    color: 0x22ff88,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const lockRing = new THREE.Mesh(
    new THREE.RingGeometry(BLADE_RADIUS - 0.015, BLADE_RADIUS + 0.025, 72),
    lockRingMat,
  );
  lockRing.position.set(BLADE_CENTER.x, BLADE_CENTER.y, 0.025);
  root.add(lockRing);

  const padlock = createPadlock3D();
  padlock.position.set(0, -0.34, 0.22);
  padlock.visible = false;
  root.add(padlock);

  const timer = createTimerSprite();
  timer.sprite.position.set(0.04, 0.44, 0.12);
  timer.sprite.visible = false;
  root.add(timer.sprite);

  return {
    capacitanceRings,
    pulseOrb,
    pulseMat,
    arrowMeshes,
    fuseFlash,
    fuseFlashMat,
    impactPoint,
    impactRings,
    sparks,
    sparkMat,
    lockRing,
    lockRingMat,
    padlock,
    timer,
  };
}
