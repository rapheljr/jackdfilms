import * as THREE from 'three';

export function makeBrushedMetalTexture(baseHex = '#9AA4B2', darkHex = '#5F6978') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Anisotropic brushed metal micro-grooves
  for (let i = 0; i < 420; i++) {
    const y = (i * 1.23) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, 512, 1);
  }
  // Radial degree scale ticks for turntable edge
  ctx.fillStyle = darkHex;
  for (let i = 0; i < 64; i++) {
    const x = (i / 64) * 512;
    ctx.fillRect(x, 470, i % 4 === 0 ? 3 : 1.5, i % 4 === 0 ? 36 : 20);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeBanknoteTextures({ fake = false } = {}) {
  const W = 1024;
  const H = 440;

  // Color diffuse map
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  ctx.fillStyle = fake ? '#B8544A' : '#CFE0C8';
  ctx.fillRect(0, 0, W, H);

  // Outer intricate security border
  ctx.strokeStyle = fake ? '#6B1F1B' : '#234229';
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, W - 40, H - 40);
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Guilloche oval & concentric waves
  ctx.strokeStyle = fake ? 'rgba(120,30,30,0.35)' : 'rgba(28,72,38,0.35)';
  ctx.lineWidth = 2;
  for (let r = 30; r <= 145; r += 16) {
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.5, r * 1.35, r * 0.9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Portrait geometric crest
  ctx.fillStyle = fake ? '#7D2923' : '#1E3A24';
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.45, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(W * 0.5, H * 0.72, 68, 42, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Metallic security ribbon (genuine only)
  if (!fake) {
    const grad = ctx.createLinearGradient(310, 0, 345, 0);
    grad.addColorStop(0, '#8FA8B8');
    grad.addColorStop(0.5, '#E4F5FF');
    grad.addColorStop(1, '#7993A3');
    ctx.fillStyle = grad;
    ctx.fillRect(310, 36, 32, H - 72);
  }

  // Corner denominations & serial stamps
  ctx.font = '900 54px monospace';
  ctx.fillStyle = fake ? '#4A1210' : '#162F1B';
  const label = fake ? 'XXX' : '100';
  ctx.fillText(label, 62, 102);
  ctx.fillText(label, W - 175, 102);
  ctx.fillText(label, 62, H - 56);
  ctx.fillText(label, W - 175, H - 56);

  ctx.font = '700 22px monospace';
  ctx.fillStyle = fake ? '#5E1818' : '#1F4B32';
  ctx.fillText(fake ? 'COUNTERFEIT TEST' : 'SEC-COTTON // MAGNETIC INK', 68, H * 0.52);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  // Emissive UV phosphor fiber map (lights up strictly on real bills under UV!)
  const e = document.createElement('canvas');
  e.width = W;
  e.height = H;
  const ectx = e.getContext('2d');
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  if (!fake) {
    // Glowing security strip
    ectx.fillStyle = '#00E5FF';
    ectx.fillRect(315, 42, 22, H - 84);
    // Tiny deterministic micro-phosphor threads scattered through cotton paper
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 85; i++) {
      const fx = 60 + rand() * (W - 120);
      const fy = 48 + rand() * (H - 96);
      const ang = rand() * Math.PI * 2;
      ectx.strokeStyle = i % 3 === 0 ? '#00E5FF' : '#FF9500';
      ectx.lineWidth = 4;
      ectx.beginPath();
      ectx.moveTo(fx, fy);
      ectx.lineTo(fx + Math.cos(ang) * 24, fy + Math.sin(ang) * 24);
      ectx.stroke();
    }
  } else {
    // Fake note lacks security strip and glows dull flat crimson alert wash
    ectx.fillStyle = '#38050A';
    ectx.fillRect(40, 40, W - 80, H - 80);
  }

  const emissiveMap = new THREE.CanvasTexture(e);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

export function makeHudSprite(tag, value, accentHex = '#00E5FF') {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 140;
  const ctx = c.getContext('2d');

  // Dark translucent hardware telemetry card
  ctx.fillStyle = 'rgba(10, 14, 22, 0.92)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 464, 124, 14);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Left color pip bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(24, 26, 8, 88);

  ctx.font = '700 26px monospace';
  ctx.fillStyle = accentHex;
  ctx.fillText(tag, 50, 56);

  ctx.font = '900 42px -apple-system, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(value, 50, 108);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.68, 0.20, 1);
  sprite.renderOrder = 25;
  return sprite;
}
