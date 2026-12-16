import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function makeWallTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#ddd0b3';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle matte workshop surface speckle
  for (let i = 0; i < 2600; i++) {
    const x = (i * 197) % 512;
    const y = (i * 313) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,240,0.16)' : 'rgba(130,115,90,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Signature recessed pegboard dots every 64px
  for (let y = 32; y < 512; y += 64) {
    for (let x = 32; x < 512; x += 64) {
      ctx.beginPath();
      ctx.arc(x, y, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(134, 120, 96, 0.42)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x + 1.1, y + 1.3, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(248, 239, 218, 0.35)';
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 11);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeFloorTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  const step = 128;
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      const shade = ((gx + gy) % 2 === 0) ? '#dfd1b4' : '#dad0b6';
      ctx.fillStyle = shade;
      ctx.fillRect(gx * step, gy * step, step, step);
    }
  }

  // Crisp matte grout seams matching reference table
  ctx.strokeStyle = 'rgba(148, 134, 108, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeCutawayHatchTexture(baseHex, stripeHex, lineStep = 22, lineWidth = 4) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = stripeHex;
  ctx.lineWidth = lineWidth;
  for (let d = -256; d < 512; d += lineStep) {
    ctx.beginPath();
    ctx.moveTo(d, 0);
    ctx.lineTo(d + 256, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeRiflingTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#4e5f70';
  ctx.fillRect(0, 0, 512, 512);

  // Diagonal helical spiral bands (steel lands & brass/amber-etched rifling grooves)
  const stripes = 12;
  const bandW = 512 / stripes;
  for (let i = -stripes; i < stripes * 2; i++) {
    const x0 = i * bandW;
    ctx.fillStyle = (i % 2 === 0) ? '#b7c7d8' : '#2e3844';
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + bandW * 0.56, 0);
    ctx.lineTo(x0 + bandW * 0.56 + 512, 512);
    ctx.lineTo(x0 + 512, 512);
    ctx.closePath();
    ctx.fill();

    // Subtle golden copper fouling edge along rifling groove
    if (i % 2 === 0) {
      ctx.strokeStyle = '#df9a38';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + 512, 512);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeGaugeFaceTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  // Ivory dial face
  ctx.fillStyle = '#f8f5ea';
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  // Subtle dial border ring
  ctx.strokeStyle = '#1d232b';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.stroke();

  // Colored pressure arc: green (0..20k), amber (20k..30k), red (30k..40k)
  const startA = Math.PI * 0.78;
  const spanA = Math.PI * 1.44;
  const segments = [
    [0.0, 0.50, '#58b947'],
    [0.50, 0.78, '#f5b027'],
    [0.78, 1.0, '#e33b2b'],
  ];
  for (const [a0, a1, col] of segments) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.arc(cx, cy, 192, startA + a0 * spanA, startA + a1 * spanA);
    ctx.stroke();
  }

  // Dial tick marks
  for (let i = 0; i <= 20; i++) {
    const a = startA + (i / 20) * spanA;
    const rOuter = 212;
    const rInner = i % 5 === 0 ? 168 : 186;
    ctx.strokeStyle = '#181c22';
    ctx.lineWidth = i % 5 === 0 ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
    ctx.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
    ctx.stroke();
  }

  // Brand micro-label inside gauge like reference
  ctx.fillStyle = '#252b34';
  ctx.font = 'bold 28px FredokaLocal, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PSI ×1000', cx, cy + 92);
  ctx.font = 'bold 22px FredokaLocal, sans-serif';
  ctx.fillStyle = '#55606e';
  ctx.fillText('@jackdfilms', cx, cy + 128);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeCaliperScaleTexture() {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#b4c1ce';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#1b212a';
  ctx.lineWidth = 3;
  for (let x = 16; x < 500; x += 14) {
    const h = ((x - 16) / 14) % 5 === 0 ? 44 : 24;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  ctx.fillStyle = '#20262f';
  ctx.font = 'bold 26px FredokaLocal, sans-serif';
  ctx.fillText('0     10     20 mm', 24, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeRulerTexture() {
  const [c, ctx] = makeCanvas(128, 512);
  ctx.fillStyle = '#ffd140';
  ctx.fillRect(0, 0, 128, 512);
  ctx.strokeStyle = '#181c22';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 508);
  for (let y = 24; y <= 488; y += 19) {
    const isMajor = Math.round((y - 24) / 19) % 5 === 0;
    ctx.beginPath();
    ctx.moveTo(124, y);
    ctx.lineTo(124 - (isMajor ? 54 : 30), y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeBrassGrainTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e5b03e';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,244,195,0.14)' : 'rgba(130,86,12,0.10)';
    ctx.fillRect(0, y, 256, 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
