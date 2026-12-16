import * as THREE from "three";

export function makeLateriteStrataTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  const bands = [
    "#c25027", "#a83c1c", "#d66833", "#8d2f17", "#b54922",
    "#c95b2a", "#7a2714", "#d9753c", "#9e371b", "#b84f26",
  ];
  let y = 0;
  let idx = 0;
  while (y < 512) {
    const bh = 28 + ((idx * 17) % 34);
    ctx.fillStyle = bands[idx % bands.length];
    ctx.fillRect(0, y, 512, bh + 2);
    // Subtle wavy rock seam
    ctx.strokeStyle = "rgba(45, 14, 8, 0.35)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.04 + idx) * 6);
    }
    ctx.stroke();
    y += bh;
    idx++;
  }

  // Vertical erosion cracks & pebble speckles
  ctx.strokeStyle = "rgba(38, 12, 6, 0.25)";
  for (let i = 0; i < 24; i++) {
    const x = (i * 53) % 512;
    ctx.lineWidth = 2 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + ((i % 2 === 0 ? 1 : -1) * 18), 512);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

export function makeWoodGrainTexture(baseHex = "#5c3d28", darkHex = "#3d2617", planks = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle longitudinal wood grain lines
  ctx.strokeStyle = darkHex;
  for (let i = 0; i < 75; i++) {
    const gy = (i * 7.1) % 512;
    ctx.globalAlpha = 0.22 + (i % 4) * 0.08;
    ctx.lineWidth = 1.5 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, gy);
    for (let x = 0; x <= 512; x += 64) {
      ctx.lineTo(x, gy + Math.sin(x * 0.02 + i * 0.7) * 5);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  if (planks > 1) {
    const pw = 512 / planks;
    ctx.strokeStyle = "#22140b";
    ctx.lineWidth = 4;
    for (let p = 1; p < planks; p++) {
      ctx.beginPath();
      ctx.moveTo(0, p * pw);
      ctx.lineTo(512, p * pw);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makeGravelBedTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#6b5d54";
  ctx.fillRect(0, 0, 512, 512);

  const stoneShades = ["#8c7e74", "#544841", "#9e8f84", "#766960", "#453b35", "#b0a296"];
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    const r = 4 + (i % 9);
    ctx.fillStyle = stoneShades[i % stoneShades.length];
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.2, r * 0.85, (i % 6) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 3);
  return tex;
}

export function makeBrickWallTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#d9c9b4";
  ctx.fillRect(0, 0, 512, 512);

  const brickColors = ["#a84b36", "#963f2c", "#b85842", "#8a3826"];
  const rows = 16;
  const cols = 8;
  const bh = 512 / rows;
  const bw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      ctx.fillStyle = brickColors[(r * 3 + c + 10) % brickColors.length];
      ctx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

export function makeExtrudedIRailGeometry(length, segments = 1) {
  // Profile in YZ plane extruded along +X
  // Total height = 0.28, base flange width = 0.24, web = 0.06, crown = 0.14
  const shape = new THREE.Shape();
  shape.moveTo(-0.12, 0.0);
  shape.lineTo(0.12, 0.0);
  shape.lineTo(0.12, 0.04);
  shape.lineTo(0.032, 0.06);
  shape.lineTo(0.032, 0.20);
  shape.lineTo(0.072, 0.22);
  shape.lineTo(0.072, 0.27);
  shape.quadraticCurveTo(0.0, 0.295, -0.072, 0.27);
  shape.lineTo(-0.072, 0.22);
  shape.lineTo(-0.032, 0.20);
  shape.lineTo(-0.032, 0.06);
  shape.lineTo(-0.12, 0.04);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    steps: segments,
    bevelEnabled: false,
  });
  // ExtrudeGeometry extrudes along +Z; rotate +90deg around Y so extrusion runs along +X, then center!
  geo.rotateY(Math.PI * 0.5);
  geo.translate(-length * 0.5, 0, 0);
  geo.computeVertexNormals();
  return geo;
}
