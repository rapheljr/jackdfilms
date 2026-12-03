import * as THREE from "three";

export const DURATION = 15.0;

export const SUBTITLES = [
  { start: 0.0, end: 0.7, text: "If you" },
  { start: 0.7, end: 1.35, text: "drink soda" },
  { start: 1.35, end: 2.1, text: "in space," },
  { start: 2.1, end: 2.9, text: "you can't burp." },
  { start: 2.9, end: 3.65, text: "The commander" },
  { start: 3.65, end: 4.5, text: "warned him." },
  { start: 4.5, end: 5.3, text: "On Earth," },
  { start: 5.3, end: 6.2, text: "gravity pulls" },
  { start: 6.2, end: 7.1, text: "liquid down," },
  { start: 7.1, end: 8.05, text: "letting gas escape." },
  { start: 8.05, end: 9.0, text: "In zero-G," },
  { start: 9.0, end: 10.0, text: "it all mixes." },
  { start: 10.0, end: 11.0, text: "Try to burp," },
  { start: 11.0, end: 12.0, text: "and soda" },
  { start: 12.0, end: 13.0, text: "blasts out instead." },
  { start: 13.0, end: 14.0, text: "Now he's" },
  { start: 14.0, end: 15.0, text: "cleaning the ceiling." },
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

function computeCameraState(t) {
  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();
  let fov = 46;

  if (t < 2.6) {
    // Shot 1: Wide galley hook showing full NO SODA monitor, both stickmen, and Earth porthole
    const u = easeInOutCubic(t / 2.6);
    pos.lerpVectors(new THREE.Vector3(-0.16, 1.06, 3.28), new THREE.Vector3(0.14, 0.98, 2.18), u);
    look.lerpVectors(new THREE.Vector3(-0.12, 0.96, -0.35), new THREE.Vector3(0.22, 0.88, 0.0), u);
    fov = THREE.MathUtils.lerp(48, 42, u);
  } else if (t < 4.5) {
    // Shot 2: Whip over to angry Captain pointing at NO SODA monitor, then quick snap back
    if (t < 3.7) {
      const u = easeOutExpo((t - 2.6) / 0.35);
      pos.lerpVectors(new THREE.Vector3(0.14, 0.98, 2.18), new THREE.Vector3(-0.56, 1.04, 2.15), u);
      look.lerpVectors(new THREE.Vector3(0.22, 0.88, 0.0), new THREE.Vector3(-0.64, 1.06, -0.45), u);
      fov = 44;
    } else {
      const u = easeOutExpo((t - 3.7) / 0.35);
      pos.lerpVectors(new THREE.Vector3(-0.56, 1.04, 2.15), new THREE.Vector3(0.26, 0.92, 1.72), u);
      look.lerpVectors(new THREE.Vector3(-0.64, 1.06, -0.45), new THREE.Vector3(0.28, 0.84, 0.0), u);
      fov = THREE.MathUtils.lerp(44, 42, u);
    }
  } else if (t < 10.0) {
    // Shot 3: Smooth fly-through framing full cutaway stomach + status badge (4.5s - 10.0s)
    const uIn = easeOutExpo((t - 4.5) / 0.55);
    const uDrift = easeInOutCubic(Math.max(0, t - 5.05) / 4.95);
    if (t < 5.05) {
      pos.lerpVectors(new THREE.Vector3(0.26, 0.92, 1.72), new THREE.Vector3(0.28, 0.72, 1.62), uIn);
      look.lerpVectors(new THREE.Vector3(0.28, 0.84, 0.0), new THREE.Vector3(0.28, 0.72, 0.18), uIn);
      fov = 42;
    } else {
      pos.lerpVectors(new THREE.Vector3(0.28, 0.72, 1.62), new THREE.Vector3(0.28, 0.72, 1.54), uDrift);
      look.set(0.28, 0.72, 0.18);
      fov = 42;
    }
  } else if (t < 13.0) {
    // Shot 4: Fast pull-out to bloated panic + zero-G rocket burp launch into ceiling
    const uOut = easeOutExpo((t - 10.0) / 0.35);
    pos.lerpVectors(new THREE.Vector3(0.28, 0.72, 1.54), new THREE.Vector3(-0.22, 1.1, 3.05), uOut);
    look.lerpVectors(new THREE.Vector3(0.28, 0.72, 0.18), new THREE.Vector3(-0.26, 1.04, -0.2), uOut);
    fov = THREE.MathUtils.lerp(42, 48, uOut);

    // Subtle cartoon camera shake on rocket burp blast (11.85s - 12.6s)
    if (t >= 11.85 && t <= 12.7) {
      const decay = Math.exp(-(t - 11.85) * 4.5);
      pos.x += Math.sin((t - 11.85) * 75) * 0.024 * decay;
      pos.y += Math.cos((t - 11.85) * 90) * 0.024 * decay;
    }
  } else {
    // Shot 5: Settle framing BOTH deadpan Captain + mop AND upside-down New Guy on ceiling
    const uSettle = easeOutExpo((t - 13.0) / 0.45);
    pos.lerpVectors(new THREE.Vector3(-0.22, 1.1, 3.05), new THREE.Vector3(-0.28, 1.1, 2.98), uSettle);
    look.lerpVectors(new THREE.Vector3(-0.26, 1.04, -0.2), new THREE.Vector3(-0.32, 1.06, -0.22), uSettle);
    fov = 48;
  }

  return { pos, look, fov };
}

export function applyTimeline(t, { camera, env, newGuy, captain, stomach, subtitleEl }) {
  const time = Math.max(0, Math.min(DURATION, t));

  // 1. Camera
  const cam = computeCameraState(time);
  camera.position.copy(cam.pos);
  camera.lookAt(cam.look);
  if (Math.abs(camera.fov - cam.fov) > 0.01) {
    camera.fov = cam.fov;
    camera.updateProjectionMatrix();
  }

  // 2. Rotate Earth gently outside the porthole
  env.earth.rotation.y = time * 0.08;

  // 3. LED monitor mode ("NO SODA IN ORBIT" -> "ZERO-G BREACH!" at 11.4s)
  env.monitor.drawState(time >= 11.4 ? "alert" : "warning");

  // 4. New Guy stickman pose, facial expressions, zero-G float, and rocket launch
  const bobY = Math.sin(time * 2.8) * 0.04;
  let ngX = 0.28;
  let ngY = 0.04 + bobY;
  let ngRotZ = Math.sin(time * 1.9) * 0.04;

  if (time < 0.75) {
    newGuy.setExpression("smug");
    // Outward natural rest arms (negative Z swings leftArm out left; positive Z swings rightArm out right)
    newGuy.leftArm.rotation.z = -0.32;
    newGuy.rightArm.rotation.z = 0.38;
  } else if (time < 4.5) {
    newGuy.setExpression(time > 2.0 && time < 2.9 ? "smug" : "sipping");
    // Lift right soda arm outward & up toward mouth
    const lift = easeInOutCubic((time - 0.75) / 0.45);
    newGuy.rightArm.rotation.z = THREE.MathUtils.lerp(0.38, 2.4, lift);
    newGuy.leftArm.rotation.z = -0.38 - Math.sin(time * 5) * 0.1;
  } else if (time < 10.0) {
    newGuy.setExpression("bloated");
    newGuy.leftArm.rotation.z = -0.5;
    newGuy.rightArm.rotation.z = 0.5;
  } else if (time < 11.85) {
    // Bloated -> Panic!
    newGuy.setExpression(time > 10.9 ? "panic" : "bloated");
    ngY = 0.16 + bobY;
    const swell = 1.0 + 0.12 * Math.sin((time - 10.0) * 10);
    newGuy.headMesh.scale.set(swell, swell, 1);
    newGuy.leftArm.rotation.z = -2.1 + Math.sin(time * 16) * 0.3;
    newGuy.rightArm.rotation.z = 2.1 - Math.sin(time * 16) * 0.3;
  } else {
    // Rocket-burp launch upward into ceiling right-of-center so BOTH characters fit Shot 5!
    newGuy.setExpression("panic");
    newGuy.headMesh.scale.set(1, 1, 1);
    const launch = easeOutExpo((time - 11.85) / 0.95);
    ngX = THREE.MathUtils.lerp(0.28, 0.06, launch);
    ngY = THREE.MathUtils.lerp(0.16, 2.18, launch);
    ngRotZ = THREE.MathUtils.lerp(0, Math.PI * 0.96, launch);
    newGuy.leftArm.rotation.z = -2.2;
    newGuy.rightArm.rotation.z = 2.2;
    newGuy.leftLeg.rotation.z = -0.3;
    newGuy.rightLeg.rotation.z = 0.3;
  }

  if (time < 11.85) {
    newGuy.headMesh.scale.setScalar(time >= 10.0 ? 1.08 : 1.0);
    newGuy.leftLeg.rotation.z = Math.sin(time * 2.5) * 0.08;
    newGuy.rightLeg.rotation.z = -Math.sin(time * 2.5) * 0.08;
  }
  newGuy.root.position.set(ngX, ngY, 0.05);
  newGuy.root.rotation.z = ngRotZ;

  // Soda can follows New Guy's hand until 10.0s, then floats spinning in zero-G
  if (time < 10.0) {
    const canLift = time < 0.75 ? 0 : easeInOutCubic((time - 0.75) / 0.45);
    env.sodaCan.position.set(
      ngX + THREE.MathUtils.lerp(0.24, 0.08, canLift),
      ngY + THREE.MathUtils.lerp(0.55, 0.92, canLift),
      0.16,
    );
    env.sodaCan.rotation.z = canLift * 0.75;
    env.sodaCan.visible = time < 4.55;
  } else {
    env.sodaCan.visible = true;
    env.sodaCan.position.set(0.66, 1.05 + Math.sin(time * 2.1) * 0.1, -0.2);
    env.sodaCan.rotation.set(time * 0.9, time * 1.3, time * 0.7);
  }

  // 5. Captain stickman expressions & mop payoff
  captain.root.position.set(-0.64, 0.0 + Math.sin(time * 2.1 + 1.0) * 0.018, -0.22);
  if (time < 1.3) {
    captain.setExpression("deadpan");
    captain.leftArm.rotation.z = -0.24;
    captain.rightArm.rotation.z = 0.24;
    env.mopGroup.visible = false;
  } else if (time < 4.6) {
    captain.setExpression("shocked");
    // Point left arm outward/upward toward NO SODA monitor without crossing face!
    captain.leftArm.rotation.z = -2.35 + Math.sin(time * 12) * 0.12;
    captain.rightArm.rotation.z = 0.45;
    env.mopGroup.visible = false;
  } else if (time < 13.0) {
    captain.setExpression("shocked");
    captain.leftArm.rotation.z = -1.75;
    captain.rightArm.rotation.z = 1.75;
    env.mopGroup.visible = false;
  } else {
    // Deadpan mop payoff (right hand holds mop cleanly at side)
    captain.setExpression("deadpan");
    captain.leftArm.rotation.z = -0.25;
    captain.rightArm.rotation.z = 0.55;
    env.mopGroup.visible = true;
    env.mopGroup.position.set(-0.34, 0.0, -0.12);
    env.mopGroup.rotation.z = -0.06;
  }

  // 6. Cutaway stomach chamber (visible 4.55s - 10.05s)
  const showStomach = time >= 4.55 && time <= 10.05;
  stomach.group.visible = showStomach;
  if (showStomach) {
    const pop = easeOutBack((time - 4.55) / 0.35);
    stomach.group.position.set(0.28, 0.65, 0.18);
    stomach.group.scale.setScalar(Math.max(0.01, pop));

    const isZeroG = time >= 7.1;
    stomach.badge.setMode(isZeroG ? "zerog" : "earth");
    stomach.liquidPool.visible = !isZeroG;
    stomach.gravArrow.visible = !isZeroG;

    stomach.bubbles.forEach((b) => {
      if (!isZeroG) {
        // Earth 1G: green liquid stays low, white gas bubbles rise smoothly up
        if (b.isFoam) {
          b.mesh.visible = false;
        } else {
          b.mesh.visible = true;
          const yCycle = (((time - 4.5) * 0.45 + b.phase / (Math.PI * 2)) % 1 + 1) % 1;
          b.mesh.position.set(Math.sin(b.phase * 3) * 0.14, -0.18 + yCycle * 0.4, 0.03);
        }
      } else {
        // Zero-G: liquid blobs + gas bubbles swirl together uncontrollably!
        b.mesh.visible = true;
        const angle = b.phase + (time - 7.1) * b.speed;
        const r = b.radius * (0.85 + 0.25 * Math.sin(time * 4 + b.phase));
        b.mesh.position.set(Math.cos(angle) * r, Math.sin(angle * 1.2) * r, 0.03);
      }
    });
  }

  // 7. Pressurized soda foam jet shooting downward during rocket-burp (11.85s - 13.05s)
  if (time >= 11.85 && time <= 13.05) {
    stomach.jetGroup.visible = true;
    stomach.jetParticles.forEach((p) => {
      const dt = time - 11.85 - p.delay;
      if (dt >= 0 && dt <= 0.85) {
        p.mesh.visible = true;
        p.mesh.position.set(
          ngX + p.spreadY * 0.9 * dt,
          ngY + 0.72 - p.speed * dt,
          0.16 + p.spreadZ * dt,
        );
      } else {
        p.mesh.visible = false;
      }
    });
  } else {
    stomach.jetGroup.visible = false;
  }

  // 8. Subtitle chunk
  if (subtitleEl) {
    const active = SUBTITLES.find((s) => time >= s.start && time < s.end);
    subtitleEl.textContent = active ? active.text : time >= DURATION ? "cleaning the ceiling." : "";
  }
}
