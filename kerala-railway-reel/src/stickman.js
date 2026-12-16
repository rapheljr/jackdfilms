import * as THREE from "three";

const INK_COLOR = 0x121622;
const inkMat = new THREE.MeshBasicMaterial({ color: INK_COLOR, side: THREE.BackSide });
const blackJointMat = new THREE.MeshStandardMaterial({
  color: 0x151926,
  roughness: 0.65,
  metalness: 0.08,
});

function createFaceCanvasTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { canvas, ctx, tex };
}

function drawFace(ctx, tex, opts = {}) {
  const {
    expr = "calm",
    purple = 0,
    moustache = false,
    monocle = false,
    blink = false,
    browTilt = 0,
  } = opts;

  const w = 512;
  const h = 512;
  ctx.clearRect(0, 0, w, h);

  // Subtle shading circle (transparent outside, matching head sphere tint)
  if (purple > 0.02) {
    const p = Math.min(1, purple);
    const grad = ctx.createRadialGradient(256, 220, 40, 256, 256, 250);
    grad.addColorStop(0, `rgba(176, 92, 245, ${0.82 * p})`);
    grad.addColorStop(1, `rgba(116, 40, 186, ${0.95 * p})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(256, 256, 248, 0, Math.PI * 2);
    ctx.fill();
  }

  const eyeY = 236;
  const eyeLX = 186;
  const eyeRX = 326;
  const ink = "#121622";

  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Eyes
  const eyeH = blink ? 3 : expr === "shocked" ? 36 : expr === "furious" ? 20 : 28;
  const eyeW = expr === "shocked" ? 26 : 20;

  if (blink) {
    ctx.lineWidth = 11;
    for (const ex of [eyeLX, eyeRX]) {
      ctx.beginPath();
      ctx.moveTo(ex - 22, eyeY);
      ctx.quadraticCurveTo(ex, eyeY + 10, ex + 22, eyeY);
      ctx.stroke();
    }
  } else {
    for (const ex of [eyeLX, eyeRX]) {
      if (expr === "shocked") {
        ctx.fillStyle = "#ffffff";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, eyeW + 8, eyeH + 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(ex, eyeY, 10, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, eyeW * 0.72, eyeH, 0, 0, Math.PI * 2);
        ctx.fill();
        // Specular catchlight
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex - 5, eyeY - 9, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Monocle for Baron
  if (monocle) {
    ctx.strokeStyle = "#d4a63a";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(eyeRX, eyeY, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(eyeRX + 42, eyeY + 12);
    ctx.quadraticCurveTo(eyeRX + 54, eyeY + 80, eyeRX + 36, eyeY + 140);
    ctx.stroke();
  }

  // Brows
  ctx.strokeStyle = ink;
  ctx.lineWidth = 12;
  const tilt =
    expr === "furious"
      ? 24
      : expr === "focused"
      ? 14
      : expr === "smug"
      ? -10
      : expr === "shocked"
      ? -22
      : browTilt;

  ctx.beginPath();
  ctx.moveTo(eyeLX - 34, eyeY - 46 - tilt * 0.5);
  ctx.lineTo(eyeLX + 28, eyeY - 46 + tilt * 0.65);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(eyeRX - 28, eyeY - 46 + tilt * 0.65);
  ctx.lineTo(eyeRX + 34, eyeY - 46 - tilt * 0.5);
  ctx.stroke();

  // Moustache (drawn behind mouth corner or framing it)
  if (moustache) {
    ctx.fillStyle = "#4b4e59";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(256, 304);
    ctx.bezierCurveTo(215, 290, 165, 305, 148, 338);
    ctx.bezierCurveTo(188, 344, 232, 332, 256, 318);
    ctx.bezierCurveTo(280, 332, 324, 344, 364, 338);
    ctx.bezierCurveTo(347, 305, 297, 290, 256, 304);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Mouth
  const mY = moustache ? 352 : 340;
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = 12;
  if (expr === "calm" || expr === "focused") {
    ctx.beginPath();
    ctx.moveTo(212, mY);
    ctx.quadraticCurveTo(256, mY + (expr === "calm" ? 18 : 2), 300, mY);
    ctx.stroke();
  } else if (expr === "smug" || expr === "thrilled") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(192, mY - 8);
    ctx.quadraticCurveTo(256, mY + 62, 320, mY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expr === "furious" || expr === "yell") {
    ctx.fillStyle = "#3a0e22";
    ctx.beginPath();
    ctx.moveTo(198, mY + 18);
    ctx.quadraticCurveTo(256, mY - 38, 314, mY + 18);
    ctx.quadraticCurveTo(256, mY + 42, 198, mY + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gritted upper teeth
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(218, mY - 4, 76, 14);
  } else if (expr === "shocked") {
    ctx.fillStyle = "#3a1426";
    ctx.beginPath();
    ctx.ellipse(256, mY + 8, 28, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === "sipping") {
    ctx.beginPath();
    ctx.arc(256, mY + 4, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  tex.needsUpdate = true;
}

function createTorsoTexture(vestColor = "#1f6a6e", shirtColor = "#dce8f5", tieColor = null, buttons = true) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = vestColor;
  ctx.fillRect(0, 0, 256, 512);

  // Shirt V-neck front panel (center UV area at u ~ 0.25..0.75)
  ctx.fillStyle = shirtColor;
  ctx.beginPath();
  ctx.moveTo(90, 40);
  ctx.lineTo(166, 40);
  ctx.lineTo(128, 235);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#121622";
  ctx.lineWidth = 8;
  ctx.stroke();

  if (tieColor) {
    ctx.fillStyle = tieColor;
    ctx.beginPath();
    ctx.moveTo(118, 86);
    ctx.lineTo(138, 86);
    ctx.lineTo(146, 200);
    ctx.lineTo(128, 224);
    ctx.lineTo(110, 200);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.stroke();
  }

  if (buttons) {
    ctx.fillStyle = "#f2c14e";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(128, 265 + i * 52, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Belt
  ctx.fillStyle = "#1d202b";
  ctx.fillRect(0, 420, 256, 36);
  ctx.fillStyle = "#e8ba44";
  ctx.fillRect(108, 418, 40, 40);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStripeCapTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#eef6ff";
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = "#2068b8";
  for (let x = 0; x < 256; x += 24) {
    ctx.fillRect(x, 0, 12, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createOutlinedLimb(length, radius = 0.068) {
  const pivot = new THREE.Group();
  const geo = new THREE.CapsuleGeometry(radius, Math.max(0.05, length - radius * 2), 8, 12);
  geo.translate(0, -length * 0.5, 0);
  const mesh = new THREE.Mesh(geo, blackJointMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  pivot.add(mesh);

  const tip = new THREE.Group();
  tip.position.set(0, -length, 0);
  pivot.add(tip);
  return { pivot, tip, mesh };
}

export function createStickman(options = {}) {
  const {
    role = "hero",
    vestColor = role === "hero"
      ? "#1c6b70"
      : role === "boss"
      ? "#7f7b2a"
      : role === "baron"
      ? "#1b1f2c"
      : role === "worker"
      ? "#2b638f"
      : "#d96b3b",
    shirtColor = role === "baron" ? "#ffffff" : "#e3eef8",
    tieColor = role === "baron" ? "#cc2434" : role === "boss" ? "#5a3216" : null,
    scale = 1,
  } = options;

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Pelvis anchor
  const hips = new THREE.Group();
  hips.position.y = 0.92;
  root.add(hips);

  // Torso pill
  const torsoPivot = new THREE.Group();
  hips.add(torsoPivot);

  const torsoTex = createTorsoTexture(vestColor, shirtColor, tieColor, role !== "crowd");
  const torsoMat = new THREE.MeshStandardMaterial({
    map: torsoTex,
    roughness: 0.62,
    metalness: 0.04,
  });
  const torsoGeo = new THREE.CapsuleGeometry(0.24, 0.48, 10, 20);
  const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
  torsoMesh.position.y = 0.44;
  torsoMesh.rotation.y = -Math.PI * 0.5;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoPivot.add(torsoMesh);

  const torsoOutline = new THREE.Mesh(torsoGeo, inkMat);
  torsoOutline.position.copy(torsoMesh.position);
  torsoOutline.scale.setScalar(1.07);
  torsoPivot.add(torsoOutline);

  // Hero red bandana scarf around neck
  if (role === "hero") {
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.65 });
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 18), scarfMat);
    scarfRing.rotation.x = Math.PI * 0.48;
    scarfRing.position.set(0, 0.85, 0.01);
    scarfRing.castShadow = true;
    torsoPivot.add(scarfRing);

    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 8), scarfMat);
    knot.position.set(0.08, 0.72, 0.19);
    knot.rotation.set(0.4, 0, -0.35);
    torsoPivot.add(knot);
  }

  // Head group
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.18, 0);
  torsoPivot.add(headPivot);

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xf0eee6,
    roughness: 0.88,
    metalness: 0.0,
  });
  const headRadius = role === "boss" ? 0.36 : 0.34;
  const headGeo = new THREE.SphereGeometry(headRadius, 24, 20);
  const headMesh = new THREE.Mesh(headGeo, headMat);
  headMesh.scale.set(1.02, 1.0, 0.88);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  const headOutline = new THREE.Mesh(headGeo, inkMat);
  headOutline.scale.set(1.09, 1.07, 0.94);
  headPivot.add(headOutline);

  // Comic 2D face decal mounted smoothly just in front of sphere front surface
  const { ctx: faceCtx, tex: faceTex } = createFaceCanvasTexture();
  const facePlaneGeo = new THREE.CircleGeometry(headRadius * 0.96, 32);
  const facePlaneMat = new THREE.MeshBasicMaterial({
    map: faceTex,
    transparent: true,
    depthWrite: false,
  });
  const facePlane = new THREE.Mesh(facePlaneGeo, facePlaneMat);
  facePlane.position.z = headRadius * 0.91;
  headPivot.add(facePlane);

  // Role Hats
  if (role === "hero") {
    const capTex = createStripeCapTexture();
    const capGroup = new THREE.Group();
    capGroup.position.set(0, headRadius * 0.62, 0.02);
    capGroup.rotation.x = -0.15;
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.2, 18),
      new THREE.MeshStandardMaterial({ map: capTex, roughness: 0.65 })
    );
    crown.castShadow = true;
    capGroup.add(crown);
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.29, 0.31, 0.04, 16, 1, false, -0.9, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x164178, roughness: 0.6 })
    );
    brim.position.set(0, -0.09, 0.14);
    brim.rotation.y = Math.PI;
    capGroup.add(brim);
    headPivot.add(capGroup);
  } else if (role === "boss") {
    const bowlerMat = new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.55 });
    const bowler = new THREE.Group();
    bowler.position.set(0, headRadius * 0.78, 0);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      bowlerMat
    );
    dome.castShadow = true;
    bowler.add(dome);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 24), bowlerMat);
    brim.position.y = -0.02;
    bowler.add(brim);
    headPivot.add(bowler);
  } else if (role === "baron") {
    const topMat = new THREE.MeshStandardMaterial({ color: 0x13161e, roughness: 0.42, metalness: 0.1 });
    const topHat = new THREE.Group();
    topHat.position.set(0, headRadius * 0.76, 0);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.21, 0.44, 20), topMat);
    cyl.position.y = 0.22;
    cyl.castShadow = true;
    topHat.add(cyl);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.218, 0.215, 0.07, 20),
      new THREE.MeshStandardMaterial({ color: 0xb82530, roughness: 0.5 })
    );
    band.position.y = 0.06;
    topHat.add(band);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.04, 24), topMat);
    topHat.add(brim);
    headPivot.add(topHat);
  }

  // Boss furious ear steam puffs
  const steamL = new THREE.Group();
  const steamR = new THREE.Group();
  const steamMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7ff,
    roughness: 0.9,
    transparent: true,
    opacity: 0.92,
  });
  for (const [grp, dir] of [
    [steamL, -1],
    [steamR, 1],
  ]) {
    grp.position.set(dir * headRadius * 1.05, 0.02, 0);
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11 + i * 0.045, 10, 10), steamMat);
      puff.position.set(dir * (0.14 + i * 0.16), 0.08 + i * 0.12, 0);
      grp.add(puff);
    }
    grp.visible = false;
    headPivot.add(grp);
  }

  // Arms
  const upperLen = 0.42;
  const foreLen = 0.4;
  const armUL = createOutlinedLimb(upperLen, 0.056);
  armUL.pivot.position.set(-0.26, 0.76, 0);
  torsoPivot.add(armUL.pivot);
  const armFL = createOutlinedLimb(foreLen, 0.052);
  armUL.tip.add(armFL.pivot);

  const armUR = createOutlinedLimb(upperLen, 0.056);
  armUR.pivot.position.set(0.26, 0.76, 0);
  torsoPivot.add(armUR.pivot);
  const armFR = createOutlinedLimb(foreLen, 0.052);
  armUR.tip.add(armFR.pivot);

  // Hand ball tips
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), headMat);
  const handLO = new THREE.Mesh(new THREE.SphereGeometry(0.084, 10, 10), inkMat);
  armFL.tip.add(handL, handLO);

  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), headMat);
  const handRO = new THREE.Mesh(new THREE.SphereGeometry(0.084, 10, 10), inkMat);
  armFR.tip.add(handR, handRO);

  // Legs
  const thighLen = 0.47;
  const shinLen = 0.46;
  const legUL = createOutlinedLimb(thighLen, 0.068);
  legUL.pivot.position.set(-0.13, 0.02, 0);
  hips.add(legUL.pivot);
  const legLL = createOutlinedLimb(shinLen, 0.062);
  legUL.tip.add(legLL.pivot);

  const legUR = createOutlinedLimb(thighLen, 0.068);
  legUR.pivot.position.set(0.13, 0.02, 0);
  hips.add(legUR.pivot);
  const legLR = createOutlinedLimb(shinLen, 0.062);
  legUR.tip.add(legLR.pivot);

  // Boots
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 0.75 });
  const bootGeo = new THREE.BoxGeometry(0.14, 0.1, 0.24);
  for (const shinTip of [legLL.tip, legLR.tip]) {
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.set(0, -0.02, 0.05);
    boot.castShadow = true;
    shinTip.add(boot);
  }

  // Hand prop attach sockets
  const handSocketL = armFL.tip;
  const handSocketR = armFR.tip;

  const rig = {
    root,
    hips,
    torso: torsoPivot,
    head: headPivot,
    headMesh,
    headMat,
    faceCtx,
    faceTex,
    steamL,
    steamR,
    armUL: armUL.pivot,
    armFL: armFL.pivot,
    armUR: armUR.pivot,
    armFR: armFR.pivot,
    legUL: legUL.pivot,
    legLL: legLL.pivot,
    legUR: legUR.pivot,
    legLR: legLR.pivot,
    handSocketL,
    handSocketR,
    role,
    lastFaceKey: "",
    setExpression(expr = "calm", purple = 0, blink = false) {
      const pBucket = Math.round(purple * 10) / 10;
      const key = `${expr}|${pBucket}|${blink ? 1 : 0}`;
      if (key !== this.lastFaceKey) {
        this.lastFaceKey = key;
        drawFace(faceCtx, faceTex, {
          expr,
          purple: pBucket,
          moustache: role === "boss" || role === "baron",
          monocle: role === "baron",
          blink,
        });
      }
      if (pBucket > 0.02) {
        headMat.color.setRGB(
          THREE.MathUtils.lerp(1.0, 0.72, pBucket),
          THREE.MathUtils.lerp(0.996, 0.38, pBucket),
          THREE.MathUtils.lerp(0.97, 0.92, pBucket)
        );
      } else {
        headMat.color.setHex(0xfffef8);
      }
    },
    setPose(poseName, t = 0) {
      // Reset neutral
      hips.position.set(0, 0.92, 0);
      torsoPivot.rotation.set(0, 0, 0);
      headPivot.rotation.set(0, 0, 0);
      armUL.pivot.rotation.set(0, 0, 0.14);
      armFL.pivot.rotation.set(-0.25, 0, 0);
      armUR.pivot.rotation.set(0, 0, -0.14);
      armFR.pivot.rotation.set(-0.25, 0, 0);
      legUL.pivot.rotation.set(0, 0, 0.04);
      legLL.pivot.rotation.set(0, 0, 0);
      legUR.pivot.rotation.set(0, 0, -0.04);
      legLR.pivot.rotation.set(0, 0, 0);
      steamL.visible = false;
      steamR.visible = false;

      if (poseName === "kneelSaw") {
        hips.position.y = 0.56;
        torsoPivot.rotation.x = 0.58;
        headPivot.rotation.x = -0.35;
        legUL.pivot.rotation.x = -1.2;
        legLL.pivot.rotation.x = 1.65;
        legUR.pivot.rotation.x = -0.5;
        legLR.pivot.rotation.x = 1.45;
        const stroke = Math.sin(t * 16.0);
        armUR.pivot.rotation.set(-0.95 + stroke * 0.45, 0, -0.18);
        armFR.pivot.rotation.set(-0.45 - stroke * 0.35, 0, 0);
        armUL.pivot.rotation.set(-0.85, 0, 0.25);
        armFL.pivot.rotation.set(-0.7, 0, 0);
      } else if (poseName === "hammer") {
        const swing = Math.pow(Math.max(0, Math.sin(t * 7.2)), 1.6);
        torsoPivot.rotation.x = 0.18 + (1 - swing) * 0.28;
        armUR.pivot.rotation.set(-2.4 + (1 - swing) * 1.4, 0, -0.15);
        armFR.pivot.rotation.set(-0.35, 0, 0);
        armUL.pivot.rotation.set(-2.3 + (1 - swing) * 1.4, 0, 0.18);
        armFL.pivot.rotation.set(-0.35, 0, 0);
        legUL.pivot.rotation.x = -0.25;
        legUR.pivot.rotation.x = 0.22;
      } else if (poseName === "sitDangle") {
        hips.position.y = 0.35;
        torsoPivot.rotation.x = 0.06 + Math.sin(t * 2.2) * 0.04;
        legUL.pivot.rotation.x = -1.5;
        legLL.pivot.rotation.x = 1.32 + Math.sin(t * 3.4) * 0.18;
        legUR.pivot.rotation.x = -1.5;
        legLR.pivot.rotation.x = 1.32 - Math.sin(t * 3.4) * 0.18;
        armUL.pivot.rotation.set(0.22, 0, 0.26);
        armFL.pivot.rotation.set(-0.45, 0, 0);
        armUR.pivot.rotation.set(0.22, 0, -0.26);
        armFR.pivot.rotation.set(-0.45, 0, 0);
      } else if (poseName === "crouchInspect") {
        hips.position.y = 0.44;
        torsoPivot.rotation.set(0.68, 0, 0);
        headPivot.rotation.set(-0.28, 0, 0);
        legUL.pivot.rotation.x = -1.25;
        legLL.pivot.rotation.x = 1.65;
        legUR.pivot.rotation.x = -1.1;
        legLR.pivot.rotation.x = 1.55;
        armUR.pivot.rotation.set(-0.65, 0, -0.2);
        armFR.pivot.rotation.set(-0.7, 0, 0);
        armUL.pivot.rotation.set(-0.95, 0.15, 0.2);
        armFL.pivot.rotation.set(-0.55, 0, 0);
      } else if (poseName === "pointGap") {
        torsoPivot.rotation.x = 0.16;
        armUR.pivot.rotation.set(-1.15, -0.2, -0.15);
        armFR.pivot.rotation.set(-0.15, 0, 0);
        armUL.pivot.rotation.set(0.15, 0, 0.32);
        armFL.pivot.rotation.set(-0.75, 0, 0);
      } else if (poseName === "bossFurious") {
        const shake = Math.sin(t * 38.0) * 0.035;
        torsoPivot.rotation.set(0.05, shake, shake * 0.7);
        headPivot.rotation.set(-0.08, shake * 1.4, -shake);
        armUL.pivot.rotation.set(-0.3, 0, 0.42);
        armFL.pivot.rotation.set(-1.15, 0, 0);
        armUR.pivot.rotation.set(-0.3, 0, -0.42);
        armFR.pivot.rotation.set(-1.15, 0, 0);
        steamL.visible = true;
        steamR.visible = true;
        const puffPulse = 0.85 + Math.abs(Math.sin(t * 14.0)) * 0.45;
        steamL.scale.setScalar(puffPulse);
        steamR.scale.setScalar(puffPulse);
      } else if (poseName === "bossThrilled") {
        torsoPivot.rotation.x = 0.1;
        headPivot.rotation.z = 0.08;
        armUR.pivot.rotation.set(-0.42, 0, -0.2);
        armFR.pivot.rotation.set(-0.55, 0, 0);
        armUL.pivot.rotation.set(0.15, 0, 0.3);
        armFL.pivot.rotation.set(-0.95, 0, 0);
      } else if (poseName === "sipTea") {
        hips.position.y = 0.42;
        legUL.pivot.rotation.x = -1.42;
        legLL.pivot.rotation.x = 1.38;
        legUR.pivot.rotation.x = -1.42;
        legLR.pivot.rotation.x = 1.38;
        const sip = Math.sin(t * 2.4) * 0.14;
        armUR.pivot.rotation.set(-0.95 + sip, 0.25, -0.15);
        armFR.pivot.rotation.set(-1.1 - sip, 0, 0);
        armUL.pivot.rotation.set(-0.4, 0, 0.28);
        armFL.pivot.rotation.set(-0.9, 0, 0);
      } else if (poseName === "leanPaper") {
        const rattle = Math.sin(t * 26.0) * 0.08;
        hips.position.y = 0.65 + rattle * 0.35;
        torsoPivot.rotation.set(0.45, 0, rattle);
        headPivot.rotation.set(-0.22, 0, -rattle * 1.4);
        armUL.pivot.rotation.set(-1.05, -0.22, 0.18);
        armFL.pivot.rotation.set(-0.55, 0, 0);
        armUR.pivot.rotation.set(-1.05, 0.22, -0.18);
        armFR.pivot.rotation.set(-0.55, 0, 0);
      } else if (poseName === "lounge") {
        hips.position.y = 0.35;
        torsoPivot.rotation.x = -0.48;
        headPivot.rotation.x = 0.32;
        legUL.pivot.rotation.x = -1.35;
        legLL.pivot.rotation.x = 0.2;
        legUR.pivot.rotation.x = -1.35;
        legLR.pivot.rotation.x = 0.2;
        armUL.pivot.rotation.set(-2.2, 0, 0.55);
        armFL.pivot.rotation.set(-1.3, 0, 0);
        armUR.pivot.rotation.set(-0.55, 0, -0.32);
        armFR.pivot.rotation.set(-0.8, 0, 0);
      } else if (poseName === "run") {
        const stride = Math.sin(t * 14.0);
        hips.position.y = 0.92 + Math.abs(Math.cos(t * 14.0)) * 0.08;
        torsoPivot.rotation.x = 0.22;
        legUL.pivot.rotation.x = stride * 0.85;
        legLL.pivot.rotation.x = Math.max(0, -stride) * 1.1;
        legUR.pivot.rotation.x = -stride * 0.85;
        legLR.pivot.rotation.x = Math.max(0, stride) * 1.1;
        armUL.pivot.rotation.x = -stride * 0.75;
        armFL.pivot.rotation.x = -0.85;
        armUR.pivot.rotation.x = stride * 0.75;
        armFR.pivot.rotation.x = -0.85;
      } else if (poseName === "cheer") {
        const hop = Math.abs(Math.sin(t * 8.0)) * 0.14;
        hips.position.y = 0.92 + hop;
        armUL.pivot.rotation.set(-2.45 + Math.sin(t * 10) * 0.25, 0, 0.35);
        armUR.pivot.rotation.set(-2.45 - Math.sin(t * 10) * 0.25, 0, -0.35);
      } else {
        // idle breathing
        torsoPivot.rotation.x = Math.sin(t * 2.1) * 0.025;
        armUL.pivot.rotation.z = 0.14 + Math.sin(t * 2.1) * 0.02;
        armUR.pivot.rotation.z = -0.14 - Math.sin(t * 2.1) * 0.02;
      }
    },
  };

  rig.setExpression("calm", 0, false);
  return rig;
}

export function createHandsaw() {
  const g = new THREE.Group();
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.14, 0.76),
    new THREE.MeshStandardMaterial({ color: 0xd0d8e2, metalness: 0.78, roughness: 0.28 })
  );
  blade.position.set(0, -0.02, 0.42);
  blade.castShadow = true;
  g.add(blade);

  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.16, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xb55324, roughness: 0.72 })
  );
  handle.position.set(0, 0.02, 0.04);
  g.add(handle);
  return g;
}

export function createHammer() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.78, 8),
    new THREE.MeshStandardMaterial({ color: 0x9c6632, roughness: 0.78 })
  );
  shaft.position.set(0, 0.32, 0);
  g.add(shaft);
  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.28, 12),
    new THREE.MeshStandardMaterial({ color: 0x4b5361, metalness: 0.75, roughness: 0.35 })
  );
  head.rotation.z = Math.PI * 0.5;
  head.position.set(0, 0.68, 0);
  head.castShadow = true;
  g.add(head);
  return g;
}

export function createWalkingCane() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.55 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.92, 8), mat);
  shaft.position.y = -0.44;
  g.add(shaft);
  const crook = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.024, 8, 14, Math.PI), mat);
  crook.position.set(0.07, 0.02, 0);
  g.add(crook);
  return g;
}

export function createTeacup() {
  const g = new THREE.Group();
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xfffcf2, roughness: 0.25 });
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.025, 16), porcelain);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.052, 0.09, 14), porcelain);
  cup.position.y = 0.055;
  const tea = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.015, 14),
    new THREE.MeshStandardMaterial({ color: 0x7c3e18, roughness: 0.2 })
  );
  tea.position.y = 0.09;
  g.add(saucer, cup, tea);
  return g;
}

export function createNewspaper() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f2ead6";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "#1c1f29";
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 488);

  // Masthead
  ctx.fillStyle = "#1a1e29";
  ctx.font = "bold 28px serif";
  ctx.textAlign = "center";
  ctx.fillText("THE KERALA HERALD • കേരള ഹെറാൾഡ്", 256, 56);
  ctx.fillRect(28, 70, 456, 4);

  // Red banner headline
  ctx.fillStyle = "#b82222";
  ctx.fillRect(28, 84, 456, 76);
  ctx.fillStyle = "#fff9ec";
  ctx.font = "bold 34px 'AnekMalayalam', sans-serif";
  ctx.fillText("കടക്-മടക് എക്സ്പ്രസ്!", 256, 134);

  ctx.fillStyle = "#1d2230";
  ctx.font = "bold 26px 'Fredoka', sans-serif";
  ctx.fillText("THE CLICKETY CLACK LINE!", 256, 198);

  // Cartoon rattling steam locomotive sketch inside newspaper
  ctx.fillStyle = "#262b38";
  ctx.fillRect(140, 265, 220, 72);
  ctx.fillRect(140, 228, 75, 42);
  ctx.fillRect(305, 215, 32, 52);
  ctx.fillStyle = "#8a2222";
  for (const wx of [175, 245, 315]) {
    ctx.beginPath();
    ctx.arc(wx, 345, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rattle wave lines around train
  ctx.strokeStyle = "#b82222";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(95, 250);
  ctx.lineTo(120, 270);
  ctx.lineTo(95, 290);
  ctx.moveTo(415, 250);
  ctx.lineTo(390, 270);
  ctx.lineTo(415, 290);
  ctx.stroke();

  // Newspaper body columns
  ctx.fillStyle = "#7a7e8a";
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(34, 385 + i * 32, 206, 14);
    ctx.fillRect(272, 385 + i * 32, 206, 14);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.95, 0.025),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })
  );
}

export function createAllAboardSign() {
  const g = new THREE.Group();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 280;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff4d9";
  ctx.fillRect(0, 0, 512, 280);
  ctx.strokeStyle = "#2b1d12";
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 260);
  ctx.fillStyle = "#b82222";
  ctx.font = "bold 54px 'Fredoka', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("ALL ABOARD!", 256, 118);
  ctx.fillStyle = "#192030";
  ctx.font = "bold 46px 'AnekMalayalam', sans-serif";
  ctx.fillText("എല്ലാവരും കയറൂ!", 256, 204);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x4b3121, roughness: 0.85 })
  );
  pole.position.y = 1.1;
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.96, 0.08),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 })
  );
  board.position.y = 2.15;
  board.castShadow = true;
  g.add(pole, board);
  return g;
}
