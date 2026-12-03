import * as THREE from "three";

/**
 * Generates procedural PBR CanvasTextures (sRGB for color maps, linear for scalar bump/roughness maps).
 */

function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext("2d") };
}

export function createBrushedSteelTexture() {
  const size = 1024;
  const { canvas, ctx } = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  const baseGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
  baseGrad.addColorStop(0, "#cfd6de");
  baseGrad.addColorStop(0.45, "#b7c0ca");
  baseGrad.addColorStop(0.85, "#dce2e8");
  baseGrad.addColorStop(1, "#9aa4b0");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Concentric brushed machining rings
  for (let r = 64; r < size * 0.49; r += 2) {
    const alpha = 0.03 + ((r * 17) % 10) * 0.006;
    ctx.strokeStyle = r % 4 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(40,48,58,${alpha})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Printed laser-etched blade markings
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "rgba(35, 42, 50, 0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 235, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "rgba(25, 30, 36, 0.72)";
  ctx.font = "bold 28px Inter, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("10\" · 40T CARBIDE", 0, -180);
  ctx.font = "bold 22px Inter, Arial, sans-serif";
  ctx.fillText("MAX 4500 RPM", 0, 198);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createWoodTextures() {
  const w = 1024;
  const h = 1024;
  const { canvas: cColor, ctx } = makeCanvas(w, h);
  const { canvas: cBump, ctx: bCtx } = makeCanvas(w, h);

  ctx.fillStyle = "#b98452";
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, w, h);

  // Maple plank seams & wood grain
  const plankCount = 8;
  const plankH = h / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const toneOffset = ((p * 29) % 18) - 9;
    ctx.fillStyle = `rgb(${182 + toneOffset}, ${130 + toneOffset}, ${80 + Math.floor(toneOffset * 0.7)})`;
    ctx.fillRect(0, y0, w, plankH - 2);

    ctx.fillStyle = "rgba(65, 38, 18, 0.35)";
    ctx.fillRect(0, y0 + plankH - 2, w, 2);

    bCtx.fillStyle = "#484848";
    bCtx.fillRect(0, y0 + plankH - 2, w, 2);

    for (let i = 0; i < 42; i++) {
      const gy = y0 + (i / 42) * (plankH - 4);
      const wave = Math.sin(i * 0.65 + p * 2.1) * 4;
      ctx.strokeStyle = i % 3 === 0 ? "rgba(95, 56, 25, 0.16)" : "rgba(220, 175, 125, 0.12)";
      ctx.lineWidth = 1.5 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(w * 0.33, gy + wave, w * 0.66, gy - wave, w, gy + wave * 0.4);
      ctx.stroke();

      bCtx.strokeStyle = i % 2 === 0 ? "rgba(155,155,155,0.22)" : "rgba(105,105,105,0.22)";
      bCtx.lineWidth = 1.5;
      bCtx.beginPath();
      bCtx.moveTo(0, gy);
      bCtx.lineTo(w, gy);
      bCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(cColor);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.5, 1.5);
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.5, 1.5);

  return { map, bumpMap };
}

export function createFenceDecalTexture() {
  const { canvas, ctx } = makeCanvas(1024, 256);

  // Crimson enameled steel rip fence
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#cc232c");
  grad.addColorStop(0.5, "#b31922");
  grad.addColorStop(1, "#8f131a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Subtle metallic edge highlight
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.fillRect(0, 0, 1024, 10);

  // Subtle Zack D. Films in-world branding decal positioned cleanly above blade rim
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.font = "900 42px Inter, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("JACK S FILMS", 512, 92);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
  ctx.lineWidth = 3;
  ctx.strokeRect(326, 52, 372, 80);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createSkinTextures() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const { canvas: bCanvas, ctx: bCtx } = makeCanvas(512, 512);

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, "#eab89b");
  grad.addColorStop(0.5, "#f2c6ab");
  grad.addColorStop(1, "#df9f82");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle knuckle crease & warmth variation
  ctx.fillStyle = "rgba(190, 110, 85, 0.16)";
  ctx.fillRect(150, 0, 22, 512);
  ctx.fillRect(310, 0, 18, 512);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    bCtx.fillStyle = i % 2 === 0 ? "rgba(150,150,150,0.18)" : "rgba(110,110,110,0.18)";
    bCtx.fillRect(x, y, 2, 2);
  }
  // Knuckle wrinkle grooves
  bCtx.fillStyle = "#5a5a5a";
  bCtx.fillRect(154, 60, 10, 392);
  bCtx.fillRect(314, 70, 8, 372);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  return { map, bumpMap };
}

export function createAluminumTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = "#c8cfd6";
  ctx.fillRect(0, 0, 512, 512);

  // Cast aluminum micro-grain
  for (let i = 0; i < 4000; i++) {
    const x = (i * 53) % 512;
    const y = (i * 97) % 512;
    const v = 175 + ((i * 19) % 50);
    ctx.fillStyle = `rgba(${v},${v + 3},${v + 6},0.28)`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTileFloorTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = "#26303a";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "#182028";
  ctx.lineWidth = 6;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}
