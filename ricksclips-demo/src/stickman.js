import * as THREE from "three";

/**
 * Builds Rick's Clips-style 2D comic-ink stickmen inside a 3D lit scene:
 * - Crisp 2D CanvasTexture head & rounded-pill torso with thick black ink outlines
 * - Live expression swapping (smug, sipping, shocked, bloated, panic, deadpan)
 * - Articulated 3D black ink-tube arms & legs that cast real directional shadows
 */

function createLimb(length, radius = 0.022) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0x0f131a,
    roughness: 0.85,
    metalness: 0.05,
  });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 10), mat);
  mesh.position.y = -length / 2;
  mesh.castShadow = true;

  const pivot = new THREE.Group();
  pivot.add(mesh);
  return pivot;
}

function drawTorsoTexture({ suitColor, badgeText, hatType }) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, 512, 640);

  // Rounded-pill torso
  const x = 106;
  const y = 70;
  const w = 300;
  const h = 480;
  const r = 135;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = suitColor;
  ctx.fill();

  // Shading highlight strip on left, subtle shadow on right
  const shade = ctx.createLinearGradient(x, 0, x + w, 0);
  shade.addColorStop(0, "rgba(255,255,255,0.22)");
  shade.addColorStop(0.5, "rgba(255,255,255,0)");
  shade.addColorStop(1, "rgba(0,0,0,0.2)");
  ctx.fillStyle = shade;
  ctx.fill();

  // Suit zipper & belt details
  ctx.strokeStyle = "#11151b";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(256, y + 36);
  ctx.lineTo(256, y + h - 40);
  ctx.stroke();

  ctx.fillStyle = "#18202c";
  ctx.fillRect(x + 8, 355, w - 16, 46);
  ctx.fillStyle = "#f2b824";
  ctx.fillRect(230, 358, 52, 40);

  // Role name tag
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#11151b";
  ctx.lineWidth = 5;
  ctx.fillRect(268, 180, 108, 48);
  ctx.strokeRect(268, 180, 108, 48);
  ctx.fillStyle = "#11151b";
  ctx.font = "900 22px Inter, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText, 322, 205);

  // Thick comic ink outline
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.strokeStyle = "#0e1218";
  ctx.lineWidth = 18;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHeadRenderer(hatType) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  let lastKey = "";

  function setExpression(expr) {
    if (expr === lastKey) return;
    lastKey = expr;

    ctx.clearRect(0, 0, 512, 512);
    const cx = 256;
    const cy = 278;
    const rad = 165;

    // Head fill (turns slightly green when bloated/nauseous!)
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fillStyle = expr === "bloated" || expr === "panic" ? "#d5f5b8" : "#ffffff";
    ctx.fill();

    // Subtle 2D rim shadow
    const grad = ctx.createRadialGradient(cx - 45, cy - 45, 30, cx, cy, rad);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(1, "rgba(180,195,215,0.32)");
    ctx.fillStyle = grad;
    ctx.fill();

    // Ink outline
    ctx.lineWidth = 16;
    ctx.strokeStyle = "#0e1218";
    ctx.stroke();

    // Hair or Captain Cap
    if (hatType === "hair") {
      ctx.fillStyle = "#9c6835";
      ctx.strokeStyle = "#0e1218";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(148, 168);
      ctx.quadraticCurveTo(210, 75, 255, 118);
      ctx.quadraticCurveTo(300, 68, 368, 168);
      ctx.quadraticCurveTo(260, 142, 148, 168);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hatType === "cap") {
      ctx.fillStyle = "#2659b5";
      ctx.strokeStyle = "#0e1218";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(cx, 180, 132, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Visor
      ctx.fillStyle = "#183978";
      ctx.beginPath();
      ctx.ellipse(cx + 35, 178, 145, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Gold star badge
      ctx.fillStyle = "#ffd13b";
      ctx.beginPath();
      ctx.arc(cx, 130, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyes & eyebrows
    ctx.fillStyle = "#0e1218";
    ctx.strokeStyle = "#0e1218";
    ctx.lineCap = "round";

    if (expr === "smug" || expr === "sipping") {
      // Half-lidded smug eyes
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(204, 260, 20, 0, Math.PI * 2);
      ctx.arc(308, 260, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(174, 232, 165, 22);
      // Smug brows
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(176, 234);
      ctx.lineTo(234, 240);
      ctx.moveTo(278, 242);
      ctx.lineTo(338, 226);
      ctx.stroke();
    } else if (expr === "shocked" || expr === "panic") {
      // Wide startled comic white eyes with tiny pupils
      ctx.lineWidth = 10;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(204, 260, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(308, 260, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#0e1218";
      ctx.beginPath();
      ctx.arc(204, 262, 10, 0, Math.PI * 2);
      ctx.arc(308, 262, 10, 0, Math.PI * 2);
      ctx.fill();

      // Raised shocked brows
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(172, 206);
      ctx.quadraticCurveTo(204, 188, 232, 208);
      ctx.moveTo(280, 208);
      ctx.quadraticCurveTo(308, 188, 340, 206);
      ctx.stroke();
    } else if (expr === "deadpan") {
      // Flat unimpressed eyelids
      ctx.fillStyle = "#0e1218";
      ctx.beginPath();
      ctx.arc(204, 266, 16, 0, Math.PI * 2);
      ctx.arc(308, 266, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(178, 240, 158, 22);
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(178, 248);
      ctx.lineTo(232, 248);
      ctx.moveTo(280, 248);
      ctx.lineTo(334, 248);
      ctx.stroke();
    } else {
      // Bloated / worried
      ctx.fillStyle = "#0e1218";
      ctx.beginPath();
      ctx.arc(204, 260, 19, 0, Math.PI * 2);
      ctx.arc(308, 260, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(175, 228);
      ctx.lineTo(230, 214);
      ctx.moveTo(282, 214);
      ctx.lineTo(337, 228);
      ctx.stroke();
    }

    // Mouths
    ctx.lineWidth = 11;
    ctx.strokeStyle = "#0e1218";
    if (expr === "smug") {
      ctx.beginPath();
      ctx.moveTo(218, 348);
      ctx.quadraticCurveTo(260, 376, 304, 336);
      ctx.stroke();
    } else if (expr === "sipping") {
      ctx.fillStyle = "#0e1218";
      ctx.beginPath();
      ctx.arc(266, 352, 16, 0, Math.PI * 2);
      ctx.fill();
    } else if (expr === "shocked" || expr === "panic") {
      ctx.fillStyle = "#911d28";
      ctx.beginPath();
      ctx.ellipse(256, 358, 36, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === "bloated") {
      // Puffed cheeks
      ctx.fillStyle = "#9be070";
      ctx.beginPath();
      ctx.arc(178, 338, 32, 0, Math.PI * 2);
      ctx.arc(334, 338, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(220, 346);
      ctx.lineTo(292, 346);
      ctx.stroke();
    } else if (expr === "deadpan") {
      ctx.beginPath();
      ctx.moveTo(222, 350);
      ctx.lineTo(290, 346);
      ctx.stroke();
    }

    // Comic blue sweat drop on panic/bloated
    if (expr === "bloated" || expr === "panic") {
      ctx.fillStyle = "#48d2ff";
      ctx.strokeStyle = "#0e1218";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(378, 220);
      ctx.quadraticCurveTo(400, 264, 378, 278);
      ctx.quadraticCurveTo(356, 264, 378, 220);
      ctx.fill();
      ctx.stroke();
    }

    tex.needsUpdate = true;
  }

  setExpression("smug");
  return { tex, setExpression };
}

export function createStickman({ suitColor, badgeText, hatType }) {
  const root = new THREE.Group();

  // Torso 2D cutout card (casts directional shadow onto 3D floor)
  const torsoTex = drawTorsoTexture({ suitColor, badgeText, hatType });
  const torsoMat = new THREE.MeshStandardMaterial({
    map: torsoTex,
    alphaTest: 0.45,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.55,
    metalness: 0.05,
  });
  const torsoMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), torsoMat);
  torsoMesh.position.set(0, 0.62, 0);
  torsoMesh.castShadow = true;
  root.add(torsoMesh);

  // Head 2D cutout card
  const headCtrl = createHeadRenderer(hatType);
  const headMat = new THREE.MeshStandardMaterial({
    map: headCtrl.tex,
    alphaTest: 0.45,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.45,
  });
  const headMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), headMat);
  headMesh.position.set(0, 1.0, 0.02);
  headMesh.castShadow = true;
  root.add(headMesh);

  // Articulated 3D ink-tube limbs
  const leftArm = createLimb(0.32, 0.018);
  leftArm.position.set(-0.13, 0.78, 0.02);
  root.add(leftArm);

  const rightArm = createLimb(0.32, 0.018);
  rightArm.position.set(0.13, 0.78, 0.02);
  root.add(rightArm);

  const leftLeg = createLimb(0.38, 0.02);
  leftLeg.position.set(-0.07, 0.42, 0);
  root.add(leftLeg);

  const rightLeg = createLimb(0.38, 0.02);
  rightLeg.position.set(0.07, 0.42, 0);
  root.add(rightLeg);

  return {
    root,
    torsoMesh,
    headMesh,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    setExpression: headCtrl.setExpression,
  };
}
