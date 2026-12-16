// Gerrymandering · Pip Simulation (28.00s, 1080x1920 @ 24fps)
// Deterministic window.render(t) demonstrating Compact (3-2), Cracking (5-0), Packing+Cracking (2-3), and Voter Chart finale.
// Attribution: Source claims grounded in https://en.wikipedia.org/wiki/Gerrymandering

import * as THREE from 'three';
import { makeStage, makeBoard, makeFloor, W, H } from './stage.js';
import { Crowd, makeMats, EXPR } from './blob.js';
import { PALETTE } from './palette.js';
import { ROWS, COLS, cellPos, voterTeam, MAPS, districtWinner } from './maps.js';
import { makeDistrictWash, makeFenceGroup, makeChartLedger, makeChartColHeaders } from './board.js';

export const DUR = 28.0;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a), 0, 1);
const ss = u => u * u * (3 - 2 * u);
const eio = u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const backOut = (u, k = 1.65) => 1 + (k + 1) * Math.pow(u - 1, 3) + k * Math.pow(u - 1, 2);
const lerp = (a, b, u) => a + (b - a) * u;
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export async function build() {
  const cueMap = await (await fetch('./src/cue_map.json')).json();
  const S = cueMap.shots; // { hook: 0, fair: 3.264, crack: 9.76, pack_crack: 15.264, chart: 22.7627, hold: 25.45 }
  const SUBS = cueMap.subtitles;

  const { scene, camera, post } = makeStage({ fov: 42, ssaa: 1, ao: true });
  makeFloor(scene);
  makeBoard(scene, 6.85, 7.25);

  const wash = makeDistrictWash(scene);
  const fences = {
    fair: makeFenceGroup(scene, 'fair'),
    crack: makeFenceGroup(scene, 'crack'),
    pack_crack: makeFenceGroup(scene, 'pack_crack'),
  };
  const chartLedger = makeChartLedger(scene);
  const chartColHeaders = makeChartColHeaders(scene);

  const mats = makeMats('G');
  const crowd = new Crowd(scene, ROWS * COLS, mats);

  // Build 50 fixed voter Pips on the 5x10 grid + target sorted chart positions
  const pips = [];
  let cIdx = 0, tIdx = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const team = voterTeam(r, c);
      const [hx, hz] = cellPos(r, c);

      // Chart finale positions: Left column block = 30 Cobalt (6x5), Right column block = 20 Tomato (4x5)
      let cx, cz;
      if (team === 'cobalt') {
        const cr = Math.floor(cIdx / 6), cc = cIdx % 6;
        cx = -4.55 + cc * 0.72;
        cz = -2.25 + cr * 0.78;
        cIdx++;
      } else {
        const tr = Math.floor(tIdx / 4), tc = tIdx % 4;
        cx = 1.65 + tc * 0.76;
        cz = -2.25 + tr * 0.78;
        tIdx++;
      }

      const id = r * COLS + c;
      pips.push({
        id, r, c, team,
        color: team === 'cobalt' ? PALETTE.team.cobalt : PALETTE.team.tomato,
        hx, hz, cx, cz,
        phase: hash(id * 3.1) * Math.PI * 2,
        blinkAt: 1.2 + hash(id * 7.7) * 2.5,
        hopDelay: (r * 0.08 + c * 0.045),
        winFair: districtWinner(MAPS.fair.grid, MAPS.fair.grid[r][c]) === team,
        winCrack: districtWinner(MAPS.crack.grid, MAPS.crack.grid[r][c]) === team,
        winPack: districtWinner(MAPS.pack_crack.grid, MAPS.pack_crack.grid[r][c]) === team,
      });
    }
  }

  // Camera choreography
  const camForm = (look, dir, dist, fov = 42, aper = 1.8) => ({
    look, dir: dir.clone().normalize(), dist, fov, aper,
  });

  const blendCam = (a, b, u) => camForm(
    a.look.clone().lerp(b.look, u),
    a.dir.clone().lerp(b.dir, u).normalize(),
    lerp(a.dist, b.dist, u),
    lerp(a.fov, b.fov, u),
    lerp(a.aper, b.aper, u)
  );

  // Overhead portrait framing: fits 11.4-wide grid cleanly inside 1080px width with HUD room above & subtitles below
  const camHero = t => {
    const u = ss(seg(t, 0, S.fair - 0.15));
    const low = camForm(V(0.55, 0.34, -1.05), V(-0.28, 0.56, 0.88), 11.2, 36, 4.2);
    const high = camForm(V(0, 0, -0.55), V(0, 1.38, 0.74), 32.8, 42, 1.2);
    return blendCam(low, high, eio(u));
  };

  const camMap = t => {
    const u = seg(t, S.fair, S.chart);
    const az = Math.sin(u * Math.PI * 2) * 0.08;
    const dist = t < S.crack ? 32.5 : t < S.pack_crack ? lerp(32.5, 31.2, ss(seg(t, S.crack, S.crack + 1.1))) : lerp(31.2, 32.0, ss(seg(t, S.pack_crack, S.pack_crack + 1.2)));
    const el = t < S.crack ? 1.38 : 1.30;
    return camForm(V(0, 0, -0.55), V(Math.sin(az) * 0.6, el, Math.cos(az) * 0.76), dist, 42, 1.1);
  };

  const camChart = t => {
    const u = eio(seg(t, S.chart, S.chart + 1.35));
    const settle = ss(seg(t, S.hold - 0.3, S.hold));
    const start = camMap(S.chart - 0.01);
    const end = camForm(V(0, 0, 0.65), V(0, 1.34, 0.86), 34.4, 42, 0.9);
    const blended = blendCam(start, end, u);
    if (t >= S.hold) return end;
    return settle > 0 ? blendCam(blended, end, settle) : blended;
  };

  function cam(t) {
    if (t < S.fair) return camHero(t);
    if (t < S.chart) return camMap(t);
    return camChart(t);
  }

  function applyCam(c) {
    camera.position.copy(c.look).addScaledVector(c.dir, c.dist);
    camera.fov = c.fov;
    camera.setViewOffset(W, H, 0, -45, W, H); // gently nudge 3D stage slightly downward so top HUD breathes cleanly
    camera.updateProjectionMatrix();
    camera.lookAt(c.look);
    camera.updateMatrixWorld();
  }

  // Fence drop + lift timeline helper
  function updateFences(t) {
    const animateGroup = (grp, tIn, tOut) => {
      if (t < tIn - 0.02 || (tOut !== null && t > tOut + 0.45)) {
        grp.visible = false;
        return;
      }
      grp.visible = true;
      if (t < tIn + 0.48) {
        const u = seg(t, tIn, tIn + 0.45);
        grp.position.y = Math.max(0, 1.8 * (1 - backOut(u, 1.45)));
        grp.scale.setScalar(1);
      } else if (tOut !== null && t >= tOut) {
        const u = eio(seg(t, tOut, tOut + 0.40));
        grp.position.y = lerp(0, 2.2, u);
        grp.scale.setScalar(lerp(1, 0.94, u));
      } else {
        grp.position.y = 0;
        grp.scale.setScalar(1);
      }
    };

    animateGroup(fences.fair, S.fair, S.crack - 0.35);
    animateGroup(fences.crack, S.crack, S.pack_crack - 0.35);
    animateGroup(fences.pack_crack, S.pack_crack, S.chart - 0.35);

    // Wash decal follows active fence
    if (t < S.fair + 0.15) {
      wash.mat.opacity = 0;
    } else if (t < S.crack - 0.35) {
      wash.setMap('fair');
      wash.mat.opacity = 0.85 * ss(seg(t, S.fair + 0.25, S.fair + 0.75));
    } else if (t < S.crack + 0.15) {
      wash.mat.opacity = 0.85 * (1 - ss(seg(t, S.crack - 0.35, S.crack)));
    } else if (t < S.pack_crack - 0.35) {
      wash.setMap('crack');
      wash.mat.opacity = 0.85 * ss(seg(t, S.crack + 0.25, S.crack + 0.75));
    } else if (t < S.pack_crack + 0.15) {
      wash.mat.opacity = 0.85 * (1 - ss(seg(t, S.pack_crack - 0.35, S.pack_crack)));
    } else if (t < S.chart - 0.35) {
      wash.setMap('pack_crack');
      wash.mat.opacity = 0.85 * ss(seg(t, S.pack_crack + 0.25, S.pack_crack + 0.75));
    } else {
      wash.mat.opacity = 0.85 * (1 - ss(seg(t, S.chart - 0.35, S.chart)));
    }

    chartLedger.mat.opacity = ss(seg(t, S.chart + 0.1, S.chart + 0.8));
    chartLedger.mesh.visible = chartLedger.mat.opacity > 0.005;
    chartColHeaders.mat.opacity = ss(seg(t, S.chart + 0.2, S.chart + 0.85));
    chartColHeaders.mesh.visible = chartColHeaders.mat.opacity > 0.005;
  }

  // Update 50 Pips with motionless final hold >= S.hold (25.45s..28.00s)
  function updatePips(t) {
    crowd.reset();
    const stillU = t >= S.hold ? 1 : 0;
    const motionDamp = 1 - ss(seg(t, S.hold - 0.35, S.hold));

    // Beat pulse on fence drops
    let shockAt = -10;
    if (t >= S.fair && t < S.fair + 0.6) shockAt = t - S.fair;
    else if (t >= S.crack && t < S.crack + 0.6) shockAt = t - S.crack;
    else if (t >= S.pack_crack && t < S.pack_crack + 0.6) shockAt = t - S.pack_crack;

    for (const p of pips) {
      let x = p.hx, z = p.hz, y = 0, yaw = 0, scaleY = 1, scaleXZ = 1;

      if (t >= S.chart) {
        const u = ss(seg(t, S.chart + p.hopDelay * 0.75, S.chart + p.hopDelay * 0.75 + 0.78));
        x = lerp(p.hx, p.cx, u);
        z = lerp(p.hz, p.cz, u);
        const arc = 4 * u * (1 - u);
        y = arc * 0.92;
        scaleY = 1 + arc * 0.16;
        scaleXZ = 1 / Math.sqrt(scaleY);
        yaw = (1 - u) * Math.sin(p.phase) * 0.22;
      } else {
        // Gentle tabletop alive breath until hold
        const breath = Math.sin(t * 2.3 + p.phase) * 0.025 * motionDamp;
        scaleY = 1 + breath;
        scaleXZ = 1 - breath * 0.5;
        yaw = Math.sin(t * 0.9 + p.phase) * 0.14 * motionDamp;

        // Fence drop startle hop
        if (shockAt >= 0) {
          const su = clamp((shockAt - p.r * 0.025) / 0.34, 0, 1);
          const hop = 4 * su * (1 - su);
          y = hop * 0.14;
          scaleY += hop * 0.12;
        }
      }

      // Freeze subtle blink & bounce completely after S.hold
      const cyc = (t + p.blinkAt) % 3.4;
      const blink = stillU ? 0 : (cyc < 0.14 ? Math.sin((cyc / 0.14) * Math.PI) : 0);

      let expr = EXPR.neutral;
      let happySquint = false;
      if (t >= S.hold) {
        expr = EXPR.determined;
      } else if (t >= S.chart) {
        expr = EXPR.happy;
      } else if (shockAt >= 0 && shockAt < 0.45) {
        expr = EXPR.surprised;
      } else if (t >= S.fair + 0.4 && t < S.crack - 0.35) {
        expr = p.winFair ? EXPR.happy : EXPR.neutral;
        happySquint = p.winFair && (t % 2.1 < 0.8);
      } else if (t >= S.crack + 0.4 && t < S.pack_crack - 0.35) {
        expr = p.winCrack ? EXPR.happy : EXPR.sad;
      } else if (t >= S.pack_crack + 0.4) {
        expr = p.winPack ? EXPR.happy : EXPR.sad;
        happySquint = p.winPack && (t % 2.2 < 0.7);
      }

      crowd.add({
        x, y, z, yaw,
        scale: 0.96,
        scaleXZ,
        scaleY,
        color: p.color,
        expr,
        happySquint,
        blink,
      });
    }
    crowd.done();
  }

  // 2D HUD overlay canvas + text bounding box recorder for window.TEXTS(t)
  const hud = document.getElementById('hud');
  const g = hud.getContext('2d');
  let REC = null;

  function drawText(id, str, x, y, font, alpha = 1, color = PALETTE.ink, align = 'left', letterSpacing = 0) {
    if (alpha <= 0.025) return 0;
    g.save();
    g.font = font;
    g.fillStyle = color;
    g.globalAlpha = clamp(alpha, 0, 1);
    g.textAlign = align;
    g.textBaseline = 'alphabetic';

    const pxMatch = /(\d+(?:\.\d+)?)px/.exec(font);
    const px = pxMatch ? parseFloat(pxMatch[1]) : 28;
    let w = 0;

    if (letterSpacing > 0 && align === 'left') {
      let cx = x;
      for (const ch of str) {
        g.fillText(ch, cx, y);
        cx += g.measureText(ch).width + letterSpacing;
      }
      w = cx - x;
    } else {
      g.fillText(str, x, y);
      w = g.measureText(str).width;
    }
    g.restore();

    if (REC) {
      const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      REC.push({
        id,
        text: str,
        x0: Math.round(x0),
        y0: Math.round(y - px * 0.9),
        x1: Math.round(x0 + w),
        y1: Math.round(y + px * 0.25),
      });
    }
    return w;
  }

  const fadeIn = (t, a, d = 0.4) => {
    const u = ss(seg(t, a, a + d));
    return { a: u, dy: (1 - u) * 16 };
  };
  const fadeOut = (t, a, d = 0.3) => 1 - ss(seg(t, a, a + d));

  function drawHUD(t) {
    g.clearRect(0, 0, W, H);
    const X = 76;

    // 1. HOOK (0.0 .. 3.26s)
    if (t < S.fair + 0.15) {
      const f = fadeIn(t, 0.12, 0.45);
      const out = fadeOut(t, S.fair - 0.30, 0.30);
      const al = f.a * out;
      drawText('hook_eye', 'VOTER SIMULATION · 50 PIPS', X, 170 + f.dy, '600 22px Inter', 0.58 * al, PALETTE.ink, 'left', 2);
      drawText('hook_h1', '50 voters. One board.', X, 266 + f.dy, '600 84px Fredoka', al, PALETTE.ink);
      const wC = drawText('hook_c', '30 Cobalt (60%)', X, 338 + f.dy, '600 42px Fredoka', al, PALETTE.team.cobalt);
      drawText('hook_vs', 'vs', X + wC + 20, 338 + f.dy, '500 34px Inter', 0.62 * al, PALETTE.ink);
      drawText('hook_t', '20 Tomato (40%)', X + wC + 78, 338 + f.dy, '600 42px Fredoka', al, PALETTE.team.tomato);
    }

    // 2. MAP 1 · FAIR COMPACT (3.26 .. 9.76s)
    if (t >= S.fair - 0.1 && t < S.crack + 0.15) {
      const f = fadeIn(t, S.fair + 0.05, 0.40);
      const out = fadeOut(t, S.crack - 0.30, 0.30);
      const al = f.a * out;
      drawText('fair_eye', 'MAP 1 · COMPACT DISTRICTS', X, 170 + f.dy, '600 22px Inter', 0.58 * al, PALETTE.ink, 'left', 2);
      const w1 = drawText('fair_sc', '3', X, 294 + f.dy, '600 116px Fredoka', al, PALETTE.team.cobalt);
      const w2 = drawText('fair_dash', '–', X + w1 + 18, 290 + f.dy, '600 92px Fredoka', 0.5 * al, PALETTE.ink);
      const w3 = drawText('fair_st', '2', X + w1 + w2 + 36, 294 + f.dy, '600 116px Fredoka', al, PALETTE.team.tomato);
      drawText('fair_lbl', 'COBALT SEATS', X + w1 + w2 + w3 + 66, 286 + f.dy, '600 26px Inter', 0.72 * al, PALETTE.ink, 'left', 1.5);
      drawText('fair_sub', 'Origin: 1812 Massachusetts "gerry-mander" · Wikipedia', X, 356 + f.dy, '500 25px Inter', 0.68 * al, PALETTE.ink);
    }

    // 3. MAP 2 · CRACKING (9.76 .. 15.26s)
    if (t >= S.crack - 0.1 && t < S.pack_crack + 0.15) {
      const f = fadeIn(t, S.crack + 0.05, 0.40);
      const out = fadeOut(t, S.pack_crack - 0.30, 0.30);
      const al = f.a * out;
      drawText('crack_eye', 'MAP 2 · CRACKING', X, 170 + f.dy, '600 22px Inter', 0.58 * al, PALETTE.ink, 'left', 2);
      const w1 = drawText('crack_sc', '5', X, 294 + f.dy, '600 116px Fredoka', al, PALETTE.team.cobalt);
      const w2 = drawText('crack_dash', '–', X + w1 + 18, 290 + f.dy, '600 92px Fredoka', 0.5 * al, PALETTE.ink);
      const w3 = drawText('crack_st', '0', X + w1 + w2 + 36, 294 + f.dy, '600 116px Fredoka', al, PALETTE.team.tomato);
      drawText('crack_lbl', 'COBALT SWEEP', X + w1 + w2 + w3 + 66, 286 + f.dy, '600 26px Inter', 0.72 * al, PALETTE.ink, 'left', 1.5);
      drawText('crack_sub', '40% Tomato split across 5 rows → 0 seats', X, 356 + f.dy, '500 25px Inter', 0.72 * al, PALETTE.ink);
    }

    // 4. MAP 3 · PACKING + CRACKING (15.26 .. 22.76s)
    if (t >= S.pack_crack - 0.1 && t < S.chart + 0.15) {
      const f = fadeIn(t, S.pack_crack + 0.05, 0.40);
      const out = fadeOut(t, S.chart - 0.30, 0.30);
      const al = f.a * out;
      drawText('pack_eye', 'MAP 3 · PACKING + CRACKING', X, 170 + f.dy, '600 22px Inter', 0.58 * al, PALETTE.ink, 'left', 2);
      const w1 = drawText('pack_sc', '2', X, 294 + f.dy, '600 116px Fredoka', al, PALETTE.team.cobalt);
      const w2 = drawText('pack_dash', '–', X + w1 + 18, 290 + f.dy, '600 92px Fredoka', 0.5 * al, PALETTE.ink);
      const w3 = drawText('pack_st', '3', X + w1 + w2 + 36, 294 + f.dy, '600 116px Fredoka', al, PALETTE.team.tomato);
      drawText('pack_lbl', 'TOMATO MAJORITY', X + w1 + w2 + w3 + 66, 286 + f.dy, '600 26px Inter', 0.72 * al, PALETTE.ink, 'left', 1.5);
      drawText('pack_sub', '20 Cobalt packed in 2 blocks · 3 Tomato wins', X, 356 + f.dy, '500 25px Inter', 0.72 * al, PALETTE.ink);
    }

    // 5. CHART VERDICT & >=2.5s MOTIONLESS HOLD (22.76 .. 28.00s)
    if (t >= S.chart - 0.1) {
      const f = fadeIn(t, S.chart + 0.25, 0.55);
      const dy = t >= S.hold ? 0 : f.dy;
      const al = t >= S.hold ? 1 : f.a;
      drawText('end_eye', 'GERRYMANDERING · SAME 50 VOTERS', X, 170 + dy, '600 22px Inter', 0.58 * al, PALETTE.ink, 'left', 2);
      drawText('end_h1', 'Same voters.', X, 258 + dy, '600 78px Fredoka', al, PALETTE.ink);
      const wOpp = drawText('end_h2', 'Opposite winner.', X, 344 + dy, '600 78px Fredoka', al, PALETTE.ink);
      const ul = t >= S.hold ? 1 : ss(seg(t, S.chart + 0.55, S.chart + 1.15));
      if (ul > 0.01) {
        g.save();
        g.globalAlpha = al;
        g.fillStyle = PALETTE.mint;
        g.beginPath();
        g.roundRect(X, 360 + dy, wOpp * ul, 8, 4);
        g.fill();
        g.restore();
      }
      drawText('end_sub', 'Boundaries decide seats · Wikipedia', X, 412 + dy, '500 25px Inter', 0.68 * al, PALETTE.ink);
    }

    // Clean burned-in 2-line captions in bottom safe band (excluded from REC so SRT is authoritative, still crystal clear visually)
    const activeSub = SUBS.find(s => t >= s.t0 && t <= s.t1);
    if (activeSub && t < S.hold) {
      g.save();
      g.font = '600 28px Inter';
      const maxW = 910;
      const words = activeSub.text.split(' ');
      const lines = [];
      let line = '';
      for (const word of words) {
        const test = line ? line + ' ' + word : word;
        if (g.measureText(test).width > maxW && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);

      const lineH = 38;
      const totalH = lines.length * lineH + 26;
      const boxW = Math.min(960, Math.max(...lines.map(l => g.measureText(l).width)) + 52);
      const bx = (W - boxW) / 2;
      const by = 1625 - totalH / 2;

      g.fillStyle = 'rgba(236, 230, 218, 0.88)';
      g.beginPath();
      g.roundRect(bx, by, boxW, totalH, 20);
      g.fill();
      g.strokeStyle = 'rgba(211, 198, 177, 0.8)';
      g.lineWidth = 2;
      g.stroke();

      g.fillStyle = PALETTE.ink;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      lines.forEach((l, idx) => {
        g.fillText(l, W / 2, by + 14 + lineH * (idx + 0.5));
      });
      g.restore();
    }
  }

  function render(t) {
    const tt = clamp(t || 0, 0, DUR);
    const c = cam(tt);
    applyCam(c);
    const high = clamp((c.dist - 12) / 22, 0, 1);
    scene.fog.near = lerp(10, 44, high);
    scene.fog.far = lerp(32, 95, high);
    post.dof.maxCoc = tt >= S.fair ? 3.5 : 8.5;
    post.dof.aper = c.aper;
    post.dof.focus = c.dist;

    updateFences(tt);
    updatePips(tt);

    post.composer.render();
    drawHUD(tt);
  }

  window.EV = [
    { name: 'hook', t: S.hook },
    { name: 'fair', t: S.fair },
    { name: 'crack', t: S.crack },
    { name: 'pack_crack', t: S.pack_crack },
    { name: 'chart', t: S.chart },
    { name: 'hold', t: S.hold },
  ];

  window.TEXTS = t => {
    REC = [];
    render(t);
    const out = REC;
    REC = null;
    if (t >= S.chart + 0.35) {
      out.push({ id: 'ledger', text: 'COMPACT 3-2 · CRACK 5-0 · PACK 2-3', x0: 80, y0: 1080, x1: 1000, y1: 1460 });
    }
    return out;
  };

  return { render, dur: DUR };
}
