import * as THREE from "three";
import { BLADE_CENTER, CONTACT_POINT } from "./models.js";

export const DURATION = 14.0;

export const SUBTITLES = [
  { start: 0.0, end: 0.65, text: "The moment" },
  { start: 0.65, end: 1.3, text: "your finger" },
  { start: 1.3, end: 1.8, text: "touches" },
  { start: 1.8, end: 2.6, text: "a spinning" },
  { start: 2.6, end: 3.3, text: "saw blade," },
  { start: 3.3, end: 4.2, text: "your skin drains" },
  { start: 4.2, end: 5.2, text: "a tiny" },
  { start: 5.2, end: 6.2, text: "electrical charge." },
  { start: 6.2, end: 7.2, text: "Inside the table," },
  { start: 7.2, end: 8.0, text: "a fuse snaps," },
  { start: 8.0, end: 8.8, text: "firing a" },
  { start: 8.8, end: 9.7, text: "heavy spring" },
  { start: 9.7, end: 10.6, text: "into an" },
  { start: 10.6, end: 11.4, text: "aluminum block." },
  { start: 11.4, end: 12.4, text: "It jams" },
  { start: 12.4, end: 13.2, text: "the teeth" },
  { start: 13.2, end: 14.0, text: "in five milliseconds." },
];

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutExpo(t) {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeOutBack(t) {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

// Closed-form blade angle theta(t) so scrubbing to ANY timestamp t is 100% deterministic
function computeBladeAngle(t) {
  const spinRate = 18.0; // rad/s
  const stopStart = 8.7;
  const stopEnd = 8.86;
  if (t <= stopStart) {
    return t * spinRate;
  }
  const baseAngle = stopStart * spinRate;
  if (t >= stopEnd) {
    // Integral of linear deceleration over [stopStart, stopEnd]
    return baseAngle + 0.5 * spinRate * (stopEnd - stopStart);
  }
  const u = (t - stopStart) / (stopEnd - stopStart);
  // Integral of spinRate * (1 - s) from 0 to u
  return baseAngle + spinRate * (stopEnd - stopStart) * (u - 0.5 * u * u);
}

function computeCameraState(t) {
  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();
  let fov = 44;

  if (t < 2.2) {
    // Shot 1: High 3/4 cold hook push-in framing full hand + spinning blade + "ZACK D FILMS" fence
    const u = easeInOutCubic(t / 2.2);
    pos.lerpVectors(new THREE.Vector3(-0.46, 0.78, 2.95), new THREE.Vector3(-0.28, 0.48, 1.82), u);
    look.lerpVectors(new THREE.Vector3(-0.18, 0.08, -0.06), new THREE.Vector3(-0.18, 0.14, 0.0), u);
    fov = THREE.MathUtils.lerp(46, 40, u);
  } else if (t < 4.5) {
    // Shot 2: Tight macro ECU on fingertip-to-tooth contact & cyan capacitance rings
    const uPush = easeOutExpo((t - 2.2) / 0.55);
    const uDrift = easeInOutCubic(Math.max(0, t - 2.55) / 1.95);
    const startP = new THREE.Vector3(-0.28, 0.48, 1.82);
    const midP = new THREE.Vector3(-0.24, 0.24, 1.08);
    const endP = new THREE.Vector3(-0.14, 0.14, 0.98);
    if (t < 2.75) {
      pos.lerpVectors(startP, midP, uPush);
      look.lerpVectors(new THREE.Vector3(-0.18, 0.14, 0.0), new THREE.Vector3(-0.2, 0.15, 0.0), uPush);
      fov = THREE.MathUtils.lerp(40, 30, uPush);
    } else {
      pos.lerpVectors(midP, endP, uDrift);
      look.lerpVectors(new THREE.Vector3(-0.2, 0.15, 0.0), new THREE.Vector3(-0.12, 0.02, 0.0), uDrift);
      fov = THREE.MathUtils.lerp(30, 32, uDrift);
    }
  } else if (t < 8.5) {
    // Shot 3: Fast whip-pedestal down into cutaway chamber + slow left-to-right arc
    const whip = easeOutExpo((t - 4.5) / 0.42);
    const orbit = easeInOutCubic(Math.max(0, t - 4.92) / 3.58);
    if (t < 4.92) {
      pos.lerpVectors(new THREE.Vector3(-0.14, 0.14, 0.98), new THREE.Vector3(-0.28, -0.82, 1.88), whip);
      look.lerpVectors(new THREE.Vector3(-0.12, 0.02, 0.0), new THREE.Vector3(0.14, -0.84, 0.0), whip);
      fov = THREE.MathUtils.lerp(32, 42, whip);
    } else {
      pos.lerpVectors(new THREE.Vector3(-0.28, -0.82, 1.88), new THREE.Vector3(0.42, -0.88, 1.78), orbit);
      look.set(0.14, -0.84, 0.0);
      fov = 42;
    }
  } else if (t < 11.5) {
    // Shot 4: Fuse snap & snappy impact push-in keeping timer, padlock, and bite all inside frame
    const push = easeOutExpo((t - 8.5) / 0.48);
    pos.lerpVectors(new THREE.Vector3(0.42, -0.88, 1.78), new THREE.Vector3(0.18, -0.72, 1.66), push);
    look.lerpVectors(new THREE.Vector3(0.14, -0.84, 0.0), new THREE.Vector3(0.1, -0.74, 0.0), push);
    fov = THREE.MathUtils.lerp(42, 41, push);

    // Controlled damped impact jolt right at aluminum block collision (8.70s - 9.05s)
    if (t >= 8.7 && t <= 9.05) {
      const decay = Math.exp(-(t - 8.7) * 14.0);
      pos.x += Math.sin((t - 8.7) * 95) * 0.015 * decay;
      pos.y += Math.cos((t - 8.7) * 110) * 0.02 * decay;
    }
  } else {
    // Shot 5: Upward whip-rise back above deck + clean 0.8s payoff hold
    const rise = easeOutExpo((t - 11.5) / 0.55);
    pos.lerpVectors(new THREE.Vector3(0.18, -0.72, 1.66), new THREE.Vector3(-0.36, 0.68, 2.65), rise);
    look.lerpVectors(new THREE.Vector3(0.1, -0.74, 0.0), new THREE.Vector3(-0.08, -0.06, -0.05), rise);
    fov = THREE.MathUtils.lerp(41, 44, rise);
  }

  return { pos, look, fov };
}

export function applyTimeline(t, { camera, models, vfx, env, subtitleEl }) {
  const time = Math.max(0, Math.min(DURATION, t));

  // 1. Camera placement & FOV
  const cam = computeCameraState(time);
  camera.position.copy(cam.pos);
  camera.lookAt(cam.look);
  if (Math.abs(camera.fov - cam.fov) > 0.01) {
    camera.fov = cam.fov;
    camera.updateProjectionMatrix();
  }

  // 2. Blade rotation (spins at 18 rad/s, locks dead at 8.86s)
  models.blade.group.rotation.z = computeBladeAngle(time);

  // 3. Approaching finger (travels left -> right into CONTACT_POINT at t = 2.20s, stays untouched)
  const fingerApproach = easeInOutCubic(time / 2.2);
  const startTipX = CONTACT_POINT.x - 0.24;
  const endTipX = CONTACT_POINT.x - 0.004;
  models.hand.group.position.set(
    THREE.MathUtils.lerp(startTipX, endTipX, fingerApproach),
    CONTACT_POINT.y + 0.008 + Math.sin(time * 2.2) * 0.004 * (1 - fingerApproach),
    0.0,
  );
  // Subtle natural recoil flinch at 11.8s when user realizes blade froze, leaving finger intact
  const flinch = time > 11.7 ? easeOutExpo((time - 11.7) / 0.6) * 0.02 : 0;
  models.hand.group.position.x -= flinch;

  // 4. Cutaway table deck & front housing slide open smoothly during Shot 3
  const cutawayOpen = easeInOutCubic((time - 4.48) / 0.72);
  models.table.frontCutawayGroup.position.set(-cutawayOpen * 1.65, -cutawayOpen * 0.45, cutawayOpen * 1.45);
  models.table.frontCutawayGroup.visible = cutawayOpen < 0.98;
  env.cavityLight.intensity = THREE.MathUtils.lerp(0.2, 0.95, cutawayOpen);

  // 5. Brake cartridge mechanics: fuse snap + spring launch + aluminum block bite
  const springFire = time < 8.54 ? 0 : easeOutBack((time - 8.54) / 0.18);
  models.cartridge.springMesh.scale.y = THREE.MathUtils.lerp(1.0, 1.45, springFire);
  models.cartridge.blockGroup.position.y = THREE.MathUtils.lerp(0.21, 0.34, springFire);
  models.cartridge.biteNotch.visible = time >= 8.7;

  // Copper fuse wire breaks & glows intensely at 8.50s
  if (time < 8.5) {
    models.cartridge.fuseLeft.rotation.y = 0;
    models.cartridge.fuseRight.rotation.y = 0;
    const preGlow = time > 7.2 ? 0.35 + ((time - 7.2) / 1.3) * 2.2 : 0.35;
    models.cartridge.fuseMat.emissiveIntensity = preGlow;
  } else {
    const snap = easeOutExpo((time - 8.5) / 0.25);
    models.cartridge.fuseLeft.rotation.y = snap * 0.75;
    models.cartridge.fuseRight.rotation.y = -snap * 0.75;
    models.cartridge.fuseMat.emissiveIntensity = Math.max(0.2, 4.0 * (1 - snap));
  }

  // 6. VFX: Cyan capacitance rings (2.20s - 4.55s)
  vfx.capacitanceRings.forEach((item, idx) => {
    const localT = time - (2.2 + idx * 0.38);
    if (localT >= 0 && localT <= 1.25 && time <= 4.65) {
      const p = localT / 1.25;
      const s = THREE.MathUtils.lerp(0.4, 5.2, easeOutExpo(p));
      item.ring.scale.set(s, s, 1);
      item.mat.opacity = (1 - p) * 0.92;
    } else {
      item.mat.opacity = 0;
    }
  });

  // Electric signal orb racing from contact tooth down to arbor & cartridge (2.35s - 4.40s)
  if (time >= 2.35 && time <= 4.45) {
    const p = (time - 2.35) / 2.1;
    vfx.pulseOrb.visible = true;
    vfx.pulseOrb.position.lerpVectors(CONTACT_POINT, new THREE.Vector3(0.08, -0.96, 0.08), easeInOutCubic(p));
    vfx.pulseOrb.position.z = 0.04;
    vfx.pulseMat.opacity = Math.sin(p * Math.PI) * 0.95;
  } else {
    vfx.pulseOrb.visible = false;
  }

  // Amber glowing pressure arrows inside cutaway (4.90s - 8.55s)
  const arrowVisible = time >= 4.85 && time <= 8.6;
  vfx.arrowMeshes.forEach((a, idx) => {
    if (!arrowVisible) {
      a.mat.opacity = 0;
      return;
    }
    const wave = ((time * 2.4 - idx * 0.32) % 1 + 1) % 1;
    const fadeIn = clamp01((time - 4.85) / 0.35);
    const fadeOut = clamp01((8.6 - time) / 0.15);
    a.mesh.position.y = a.baseY + wave * 0.045;
    a.mat.opacity = (0.35 + 0.65 * Math.sin(wave * Math.PI)) * fadeIn * fadeOut;
  });

  // Fuse snap flash (8.50s - 8.75s)
  if (time >= 8.5 && time <= 8.8) {
    const p = (time - 8.5) / 0.3;
    const s = THREE.MathUtils.lerp(0.3, 2.2, easeOutExpo(p));
    vfx.fuseFlash.scale.setScalar(s);
    vfx.fuseFlashMat.opacity = (1 - p) * 0.95;
  } else {
    vfx.fuseFlashMat.opacity = 0;
  }

  // Red concentric impact rings at block-tooth slam (8.68s - 9.85s)
  vfx.impactRings.forEach((item, idx) => {
    const localT = time - (8.68 + idx * 0.16);
    if (localT >= 0 && localT <= 0.85) {
      const p = localT / 0.85;
      const s = THREE.MathUtils.lerp(0.4, 4.6, easeOutExpo(p));
      item.ring.scale.set(s, s, 1);
      item.mat.opacity = (1 - p) * 0.95;
    } else {
      item.mat.opacity = 0;
    }
  });

  // Ballistic sparks flying from aluminum block bite (8.70s - 9.45s)
  if (time >= 8.7 && time <= 9.45) {
    const dt = time - 8.7;
    const p = dt / 0.75;
    vfx.sparkMat.opacity = (1 - p) * 0.95;
    vfx.sparks.forEach((sp) => {
      sp.mesh.visible = true;
      sp.mesh.position.set(
        vfx.impactPoint.x + sp.vx * dt,
        vfx.impactPoint.y + sp.vy * dt - 1.8 * dt * dt,
        vfx.impactPoint.z + sp.vz * dt,
      );
      sp.mesh.rotation.z = sp.rot;
    });
  } else {
    vfx.sparks.forEach((sp) => {
      sp.mesh.visible = false;
    });
  }

  // Emerald lock ring, 3D padlock, and 00:05 ms digital counter
  if (time >= 8.7) {
    const lockPop = easeOutBack((time - 8.84) / 0.38);
    const isLocked = time >= 8.86;
    const msElapsed = clamp01((time - 8.7) / 0.16) * 5;

    vfx.lockRingMat.opacity = isLocked ? 0.55 + 0.18 * Math.sin(time * 5) : 0.25;
    vfx.padlock.visible = time >= 8.82;
    vfx.padlock.scale.setScalar(Math.max(0.01, lockPop) * 0.88);

    vfx.timer.sprite.visible = true;
    vfx.timer.updateDisplay(msElapsed, isLocked);
    // Position padlock & timer cleanly inside Shot 4 margins, then lift into Shot 5
    if (time < 11.5) {
      vfx.padlock.position.set(-0.08, -0.46, 0.24);
      vfx.timer.sprite.position.set(0.18, -0.35, 0.26);
    } else {
      const up = easeOutExpo((time - 11.5) / 0.45);
      vfx.padlock.scale.setScalar(THREE.MathUtils.lerp(0.88, 1.15, up));
      vfx.padlock.position.set(
        THREE.MathUtils.lerp(-0.08, BLADE_CENTER.x, up),
        THREE.MathUtils.lerp(-0.46, BLADE_CENTER.y, up),
        0.24,
      );
      vfx.timer.sprite.position.set(
        THREE.MathUtils.lerp(0.18, -0.02, up),
        THREE.MathUtils.lerp(-0.35, 0.48, up),
        0.26,
      );
    }
  } else {
    vfx.lockRingMat.opacity = 0;
    vfx.padlock.visible = false;
    vfx.timer.sprite.visible = false;
  }

  // 7. Subtitle chunk matching current timestamp
  if (subtitleEl) {
    const active = SUBTITLES.find((s) => time >= s.start && time < s.end);
    subtitleEl.textContent = active ? active.text : time >= DURATION ? "in five milliseconds." : "";
  }
}
