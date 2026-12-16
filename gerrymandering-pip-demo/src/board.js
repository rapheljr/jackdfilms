// Tabletop props & printed board decals: 5x10 district wash, 3D extruded district fences, and printed result bars.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE } from './palette.js';
import { ROWS, COLS, CELL, GRID_Z_OFF, MAPS, boundarySegments, districtWinner } from './maps.js';

export function makeDistrictWash(scene) {
  const cw = 1024, ch = 512;
  const cvs = document.createElement('canvas');
  cvs.width = cw; cvs.height = ch;
  const g = cvs.getContext('2d');
  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(COLS * CELL, ROWS * CELL), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.002, GRID_Z_OFF);
  scene.add(mesh);

  let currentId = null;
  function setMap(mapId) {
    if (currentId === mapId) return;
    currentId = mapId;
    const m = MAPS[mapId];
    g.clearRect(0, 0, cw, ch);
    if (!m) { tex.needsUpdate = true; return; }
    const cellW = cw / COLS, cellH = ch / ROWS;
    const winners = [0, 1, 2, 3, 4].map(d => districtWinner(m.grid, d));
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const w = winners[m.grid[r][c]];
        g.fillStyle = w === 'cobalt' ? PALETTE.team.cobaltSoft : PALETTE.team.tomatoSoft;
        g.fillRect(c * cellW + 3, r * cellH + 3, cellW - 6, cellH - 6);
      }
    }
    tex.needsUpdate = true;
  }

  return { mesh, mat, setMap };
}

export function makeFenceGroup(scene, mapId) {
  const grid = MAPS[mapId].grid;
  const segs = boundarySegments(grid);
  const group = new THREE.Group();
  group.visible = false;

  const railMat = new THREE.MeshStandardMaterial({
    color: PALETTE.ink,
    roughness: 0.72,
    metalness: 0.05,
  });
  const outerMat = new THREE.MeshStandardMaterial({
    color: PALETTE.gridMajor,
    roughness: 0.88,
    metalness: 0,
  });

  const postKeys = new Set();
  const x0 = -(COLS / 2) * CELL;
  const z0 = GRID_Z_OFF - (ROWS / 2) * CELL;

  for (const s of segs) {
    const thick = s.outer ? 0.055 : 0.095;
    const h = s.outer ? 0.14 : 0.24;
    const w = s.orient === 'h' ? s.len + (s.outer ? 0.02 : 0.08) : thick;
    const d = s.orient === 'v' ? s.len + (s.outer ? 0.02 : 0.08) : thick;
    const geo = new RoundedBoxGeometry(w, h, d, 2, 0.02);
    const m = new THREE.Mesh(geo, s.outer ? outerMat : railMat);
    m.position.set(s.x, h * 0.5, s.z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);

    if (!s.outer) {
      if (s.orient === 'v') {
        postKeys.add(`${(s.x - x0).toFixed(3)},${(s.z - CELL / 2 - z0).toFixed(3)}`);
        postKeys.add(`${(s.x - x0).toFixed(3)},${(s.z + CELL / 2 - z0).toFixed(3)}`);
      } else {
        postKeys.add(`${(s.x - CELL / 2 - x0).toFixed(3)},${(s.z - z0).toFixed(3)}`);
        postKeys.add(`${(s.x + CELL / 2 - x0).toFixed(3)},${(s.z - z0).toFixed(3)}`);
      }
    }
  }

  const postGeo = new THREE.CylinderGeometry(0.058, 0.062, 0.26, 12);
  for (const key of postKeys) {
    const [dx, dz] = key.split(',').map(Number);
    const post = new THREE.Mesh(postGeo, railMat);
    post.position.set(x0 + dx, 0.13, z0 + dz);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);
  }

  scene.add(group);
  return group;
}

// Printed paper ledger printed flat onto the lower portion of the board slab (shows all 3 outcomes under Pips into the chart).
export function makeChartLedger(scene) {
  const cw = 1536, ch = 560;
  const cvs = document.createElement('canvas');
  cvs.width = cw; cvs.height = ch;
  const g = cvs.getContext('2d');

  // Bar paper slab print
  g.fillStyle = PALETTE.barPaper;
  g.beginPath();
  g.roundRect(12, 12, cw - 24, ch - 24, 34);
  g.fill();
  g.strokeStyle = PALETTE.gridMajor;
  g.lineWidth = 4;
  g.stroke();

  // Header
  g.fillStyle = 'rgba(38,42,59,0.58)';
  g.font = '600 26px Inter';
  g.textBaseline = 'middle';
  g.fillText('SAME 50 VOTERS (60% COBALT · 40% TOMATO)', 58, 66);

  const rows = [
    { label: 'COMPACT', c: 3, t: 2, note: '3–2 COBALT' },
    { label: 'CRACKED', c: 5, t: 0, note: '5–0 COBALT' },
    { label: 'PACK + CRACK', c: 2, t: 3, note: '2–3 TOMATO' },
  ];

  rows.forEach((row, idx) => {
    const y = 158 + idx * 116;
    g.fillStyle = PALETTE.ink;
    g.font = '600 34px Inter';
    g.textAlign = 'left';
    g.fillText(row.label, 58, y);

    // 5 district seat blocks
    const bx0 = 370, bw = 122, bh = 58, gap = 14;
    for (let s = 0; s < 5; s++) {
      const isC = s < row.c;
      g.fillStyle = isC ? PALETTE.team.cobalt : PALETTE.team.tomato;
      g.beginPath();
      g.roundRect(bx0 + s * (bw + gap), y - bh / 2, bw, bh, 14);
      g.fill();
    }

    g.fillStyle = row.t > row.c ? PALETTE.team.tomato : PALETTE.team.cobalt;
    g.font = '600 40px Fredoka';
    g.textAlign = 'right';
    g.fillText(row.note, cw - 58, y);
  });

  // Neutral attribution printed in footer inside paper card
  g.fillStyle = 'rgba(38,42,59,0.52)';
  g.font = '500 22px Inter';
  g.textAlign = 'left';
  g.fillText('Source: Wikipedia — "Gerrymandering" (en.wikipedia.org)', 58, ch - 48);

  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 4.15), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.004, 4.15);
  scene.add(mesh);
  return { mesh, mat };
}

// Printed header strip above the 2 sorted Pip stacks on the paper board ("30 COBALT (60%)" vs "20 TOMATO (40%)")
export function makeChartColHeaders(scene) {
  const cw = 1536, ch = 128;
  const cvs = document.createElement('canvas');
  cvs.width = cw; cvs.height = ch;
  const g = cvs.getContext('2d');

  g.textBaseline = 'middle';
  g.fillStyle = PALETTE.team.cobalt;
  g.font = '600 44px Fredoka';
  g.textAlign = 'center';
  g.fillText('30 COBALT  (60%)', cw * 0.28, 64);

  g.fillStyle = PALETTE.team.tomato;
  g.fillText('20 TOMATO  (40%)', cw * 0.74, 64);

  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 0.96), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.004, -3.55);
  scene.add(mesh);
  return { mesh, mat };
}
