import * as THREE from 'three';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(x)));
const easeInOutCubic = (x) => {
  const v = clamp01(x);
  return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
};
const easeOutBack = (x) => {
  const v = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2);
};

function beatPulse(t, beats) {
  let p = 0;
  for (const b of beats) {
    if (t >= b - 0.02 && t <= b + 0.18) {
      p = Math.max(p, 1 - seg(Math.max(0, t), b - 0.02, b + 0.18));
    }
  }
  return p;
}

export function applyTimeline(t, lang, cues, { camera, env, machine, hudStageEl, hudStatusEl, subtitleEl }) {
  const S = cues.shots;
  const pulse = beatPulse(t, cues.beats);

  // 1. Camera Framing tuned for 9:16 mobile frustum (dist ~2.4m-3.2m, fov 46)
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  let fov = 46;

  if (t < S.uv_scan) {
    const u = easeInOutCubic(seg(t, 0, S.uv_scan));
    camPos.lerpVectors(new THREE.Vector3(0.55, 1.32, 3.15), new THREE.Vector3(1.55, 1.48, 2.55), u);
    camLook.lerpVectors(new THREE.Vector3(-0.08, 0.52, 0.0), new THREE.Vector3(0.0, 0.56, 0.0), u);
    fov = THREE.MathUtils.lerp(48, 45, u);
  } else if (t < S.rollers) {
    const u = easeInOutCubic(seg(t, S.uv_scan, S.rollers));
    camPos.lerpVectors(new THREE.Vector3(1.55, 1.48, 2.55), new THREE.Vector3(1.90, 1.72, 2.15), u);
    camLook.lerpVectors(new THREE.Vector3(0.0, 0.56, 0.0), new THREE.Vector3(0.05, 0.54, 0.0), u);
    fov = 45;
  } else if (t < S.counterfeit) {
    const uIn = easeOutExpo(seg(t, S.rollers, S.rollers + 0.65));
    const uDrift = easeInOutCubic(seg(t, S.rollers + 0.65, S.counterfeit));
    const pStart = new THREE.Vector3(1.90, 1.72, 2.15);
    const pMid = new THREE.Vector3(0.32, 1.44, 2.68);
    const pEnd = new THREE.Vector3(-0.28, 1.40, 2.74);
    if (t < S.rollers + 0.65) camPos.lerpVectors(pStart, pMid, uIn);
    else camPos.lerpVectors(pMid, pEnd, uDrift);
    camLook.set(0.02, 0.54, 0.0);
    fov = 46;
  } else if (t < S.relock) {
    const u = easeOutExpo(seg(t, S.counterfeit, S.counterfeit + 0.55));
    camPos.lerpVectors(new THREE.Vector3(-0.28, 1.40, 2.74), new THREE.Vector3(0.90, 1.24, 2.85), u);
    camLook.lerpVectors(new THREE.Vector3(0.03, 0.52, 0.0), new THREE.Vector3(0.04, 0.44, 0.0), u);
    if (t >= S.solenoid && t <= S.solenoid + 0.45) {
      const dec = Math.exp(-(t - S.solenoid) * 10);
      camPos.y += Math.sin((t - S.solenoid) * 65) * 0.025 * dec;
    }
    fov = THREE.MathUtils.lerp(44, 46, u);
  } else {
    const u = easeOutExpo(seg(t, S.relock, S.relock + 0.75));
    camPos.lerpVectors(new THREE.Vector3(0.90, 1.24, 2.85), new THREE.Vector3(0.0, 1.38, 3.15), u);
    camLook.lerpVectors(new THREE.Vector3(0.04, 0.44, 0.0), new THREE.Vector3(0.0, 0.54, 0.0), u);
    fov = 46;
  }
  camera.position.copy(camPos);
  camera.lookAt(camLook);
  camera.fov = fov;
  camera.updateProjectionMatrix();

  // 2. Turntable gentle studio rotation
  const turnA = t < S.relock
    ? THREE.MathUtils.lerp(-0.18, 0.34, easeInOutCubic(seg(t, 0, S.relock)))
    : THREE.MathUtils.lerp(0.34, 0.0, easeOutExpo(seg(t, S.relock, S.relock + 0.9)));
  env.turntableGroup.rotation.y = turnA;

  // 3. Acrylic Explode & Re-lock Animation
  const explodeLift = easeOutBack(seg(t, S.explode - 0.12, S.explode + 0.35));
  const relockDrop = easeOutExpo(seg(t, S.relock, S.relock + 0.95));
  machine.topAssembly.position.y = explodeLift * 0.48 * (1 - relockDrop);

  const mechLift =
    easeInOutCubic(seg(t, S.rollers, S.rollers + 0.45)) *
    (1 - easeInOutCubic(seg(t, S.counterfeit - 0.5, S.counterfeit)));
  machine.mechCarriage.position.y = mechLift * 0.12;

  const xrayOn = seg(t, S.uv_scan, S.uv_scan + 0.4) * (1 - seg(t, S.relock + 0.3, S.relock + 0.9));
  machine.acrylicMat.opacity = THREE.MathUtils.lerp(1.0, 0.68, xrayOn);

  // 4. Genuine Note Feed & UV Phosphor Illumination
  const goodIn = easeOutExpo(seg(t, 0.35, 1.55));
  const goodOut = easeInOutCubic(seg(t, S.counterfeit - 0.65, S.counterfeit + 0.05));
  machine.goodNote.visible = t < S.counterfeit + 0.1;
  machine.goodNote.position.x = THREE.MathUtils.lerp(-1.35, 0.0, goodIn) + goodOut * 1.55;

  const uvActive = t >= S.uv_scan && t < S.rollers + 0.25;
  const faultActive = t >= S.counterfeit + 0.4 && t < S.relock;
  const laserColor = faultActive ? '#ff2a3c' : '#00e5ff';

  machine.edgeGlowMat.color.set(laserColor);
  machine.edgeGlowMat.emissive.set(laserColor);
  machine.edgeGlowMat.emissiveIntensity = (faultActive ? 2.2 : 1.1) + pulse * 0.65;
  env.ledRingMat.color.set(laserColor);
  env.ledRingMat.emissive.set(laserColor);
  env.scanLight.color.set(laserColor);

  if (uvActive) {
    const sweep = Math.sin(seg(t, S.uv_scan, S.rollers) * Math.PI * 2.5);
    machine.scanHead.position.x = sweep * 0.46;
    machine.laserBeamMat.color.set('#00e5ff');
    machine.laserBeamMat.opacity = 0.42;
    machine.laserLine.material.emissive.set('#00e5ff');
    machine.laserLine.material.emissiveIntensity = 2.6;
    machine.goodNoteMat.emissiveIntensity = 1.15 + pulse * 0.35;
    env.scanLight.intensity = 1.35;
  } else if (faultActive) {
    machine.scanHead.position.x = 0.12;
    machine.laserBeamMat.color.set('#ff2a3c');
    machine.laserBeamMat.opacity = 0.58;
    machine.laserLine.material.emissive.set('#ff2a3c');
    machine.laserLine.material.emissiveIntensity = 3.2;
    machine.goodNoteMat.emissiveIntensity = 0.0;
    env.scanLight.intensity = 2.1;
  } else {
    machine.scanHead.position.x = -0.50;
    machine.laserBeamMat.color.set('#00e5ff');
    machine.laserBeamMat.opacity = 0.0;
    machine.laserLine.material.emissive.set('#00e5ff');
    machine.laserLine.material.emissiveIntensity = 0.4;
    machine.goodNoteMat.emissiveIntensity = 0.0;
    env.scanLight.intensity = 0.9;
  }

  // 5. Spinning Brass Rollers & Copper Mag Coil Pulse
  const rollerSpeed = t >= 0.3 && t < S.relock ? 8.0 : 0.0;
  machine.rollerUpper.rotation.z = -t * rollerSpeed;
  machine.rollerLower.rotation.z = t * rollerSpeed;

  const magActive = t >= S.rollers + 1.2 && t < S.counterfeit;
  machine.magGlowMat.emissiveIntensity = magActive ? 1.8 + 1.2 * Math.abs(Math.sin(t * 14)) : 0.0;

  // 6. Counterfeit Note + Pneumatic Solenoid Slam & Trapdoor Drop
  if (t >= S.counterfeit - 0.1 && t < S.relock + 0.5) {
    machine.fakeNote.visible = true;
    const fakeIn = easeOutExpo(seg(t, S.counterfeit - 0.1, S.counterfeit + 0.75));
    const dropP = easeInOutCubic(seg(t, S.solenoid + 0.04, S.solenoid + 0.55));
    machine.fakeNote.position.x = THREE.MathUtils.lerp(-1.45, 0.0, fakeIn);
    machine.fakeNote.position.y = THREE.MathUtils.lerp(0.225, -0.08, dropP);
    machine.fakeNote.rotation.z = -dropP * 0.45;
    machine.fakeNoteMat.emissiveIntensity = faultActive ? 1.1 + pulse * 0.6 : 0.0;
  } else {
    machine.fakeNote.visible = false;
  }

  const slamP =
    easeOutExpo(seg(t, S.solenoid, S.solenoid + 0.10)) *
    (1 - easeInOutCubic(seg(t, S.solenoid + 0.9, S.solenoid + 1.4)));
  machine.solenoidPivot.rotation.z = -slamP * 0.58;
  machine.trapPivot.rotation.z = -slamP * 0.85;

  // 7. 3D Floating HUD Sprite Opacities
  const fadeWin = (a, b) => seg(t, a, a + 0.25) * (1 - seg(t, b - 0.25, b));
  machine.hudUV.material.opacity = fadeWin(S.uv_scan + 0.4, S.rollers - 0.2);
  machine.hudThick.material.opacity = fadeWin(S.rollers + 0.3, S.counterfeit - 0.3);
  machine.hudMag.material.opacity = fadeWin(S.rollers + 1.6, S.counterfeit - 0.2);
  machine.hudReject.material.opacity = fadeWin(S.solenoid - 0.2, S.relock);
  machine.hudVerified.material.opacity = seg(t, S.relock + 0.7, S.relock + 1.05);

  // 8. Top HUD Pills + Subtitles
  if (hudStageEl && hudStatusEl) {
    if (t < S.uv_scan) {
      hudStageEl.textContent = '01 // NOTE INGESTION';
      hudStatusEl.textContent = 'FEEDING';
      hudStatusEl.className = 'hud-pill ok';
    } else if (t < S.rollers) {
      hudStageEl.textContent = '02 // UV-365NM PASS';
      hudStatusEl.textContent = 'FIBERS DETECTED';
      hudStatusEl.className = 'hud-pill ok';
    } else if (t < S.counterfeit) {
      hudStageEl.textContent = '03 // CALIPER + MAG-INK';
      hudStatusEl.textContent = '0.11 MM // OK';
      hudStatusEl.className = 'hud-pill ok';
    } else if (t < S.relock) {
      hudStageEl.textContent = '04 // COUNTERFEIT FAULT';
      hudStatusEl.textContent = 'REJECT // TRAPDOOR';
      hudStatusEl.className = 'hud-pill alert';
    } else {
      hudStageEl.textContent = '05 // HARDWARE SEAL';
      hudStatusEl.textContent = '0.20S // VERIFIED';
      hudStatusEl.className = 'hud-pill ok';
    }
  }

  if (subtitleEl && !document.body.classList.contains('nosubs')) {
    const capList = cues.captions[lang] || cues.captions.en;
    const hit = capList.find((c) => t >= c.t0 - 0.05 && t <= c.t1);
    subtitleEl.textContent = hit ? hit.text : '';
    subtitleEl.parentElement.style.display = hit ? 'flex' : 'none';
  }
}
