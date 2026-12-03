import * as THREE from "three";

function makeCanvas(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext("2d") };
}

export function createCheckeredFloorTexture() {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);
  const sq = size / 4;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#eef2f6" : "#181d26";
      ctx.fillRect(x * sq, y * sq, sq, sq);
    }
  }
  // Subtle tile grout lines
  ctx.strokeStyle = "rgba(80, 92, 110, 0.4)";
  ctx.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * sq, 0);
    ctx.lineTo(i * sq, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * sq);
    ctx.lineTo(size, i * sq);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = 8;
  return tex;
}

export function createHullWallTexture() {
  const w = 1024;
  const h = 1024;
  const { canvas, ctx } = makeCanvas(w, h);

  ctx.fillStyle = "#262f3d";
  ctx.fillRect(0, 0, w, h);

  // Panel seams
  ctx.strokeStyle = "#161c26";
  ctx.lineWidth = 6;
  for (let x = 0; x <= w; x += 256) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 256) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Rivets along seams
  ctx.fillStyle = "#414e63";
  for (let px = 0; px < w; px += 256) {
    for (let py = 0; py < h; py += 256) {
      for (let r = 24; r < 240; r += 48) {
        ctx.beginPath();
        ctx.arc(px + r, py + 16, 4, 0, Math.PI * 2);
        ctx.arc(px + r, py + 240, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Signature Rick's Clips horizontal safety-orange stripe
  ctx.fillStyle = "#ff7a14";
  ctx.fillRect(0, 700, w, 46);
  ctx.fillStyle = "#181d26";
  ctx.fillRect(0, 694, w, 6);
  ctx.fillRect(0, 746, w, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createEarthTexture() {
  const w = 1024;
  const h = 512;
  const { canvas, ctx } = makeCanvas(w, h);

  const ocean = ctx.createLinearGradient(0, 0, 0, h);
  ocean.addColorStop(0, "#1d6fe8");
  ocean.addColorStop(0.5, "#1158c7");
  ocean.addColorStop(1, "#0e439c");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, w, h);

  // Stylized painterly continents
  ctx.fillStyle = "#4cb85c";
  const blobs = [
    [220, 180, 95, 65],
    [290, 270, 55, 85],
    [540, 175, 130, 75],
    [590, 290, 65, 70],
    [790, 240, 90, 55],
  ];
  blobs.forEach(([x, y, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0.25, 0, Math.PI * 2);
    ctx.fill();
  });

  // Swirling white clouds
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  for (let i = 0; i < 16; i++) {
    const cx = ((i * 173) % 920) + 50;
    const cy = ((i * 89) % 380) + 60;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 75 + (i % 3) * 25, 18 + (i % 2) * 8, -0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMonitorTexture() {
  const w = 512;
  const h = 320;
  const { canvas, ctx } = makeCanvas(w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function drawState(mode) {
    ctx.fillStyle = "#0a1019";
    ctx.fillRect(0, 0, w, h);

    // Subtle HUD grid
    ctx.strokeStyle = "rgba(80, 140, 220, 0.16)";
    ctx.lineWidth = 2;
    for (let x = 0; x <= w; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const isAlert = mode === "alert";
    ctx.fillStyle = isAlert ? "#ff2430" : "#c81d25";
    ctx.fillRect(28, 36, w - 56, 92);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 36, w - 56, 92);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 40px Inter, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isAlert ? "ZERO-G BREACH!" : "NO SODA IN ORBIT", w / 2, 84);

    // Crossed-out soda can icon
    ctx.save();
    ctx.translate(w / 2, 222);
    ctx.fillStyle = "#35c9ff";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.fillRect(-24, -42, 48, 84);
    ctx.strokeRect(-24, -42, 48, 84);

    ctx.strokeStyle = "#ff2e3a";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.moveTo(-40, -40);
    ctx.lineTo(40, 40);
    ctx.stroke();
    ctx.restore();

    tex.needsUpdate = true;
  }

  drawState("warning");
  return { tex, drawState };
}

export function createSodaCanTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, "#12a4f5");
  grad.addColorStop(0.5, "#39d5ff");
  grad.addColorStop(1, "#0b7dc2");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = "#ff2f4e";
  ctx.fillRect(0, 92, 256, 72);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 42px Inter, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FIZZ", 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
