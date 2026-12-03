import { clamp, lerp, seg, E, snap, lin, steps } from './ease.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

const PAL = {
  page: '#EAE9E5',
  paper: '#FFFFFF',
  gridPage: '#DCD9D0',
  gridPaper: '#E6E4DD',
  grey: '#CFCEC9',
  greyDark: '#8A8880',
  ink: '#111111',
  red: '#E30613',
};

let CUES = null;

// Grid layout helper derived from canvas pixel size (default 1080 x 1920)
function makeGrid(W, H) {
  const mx = Math.round(W * 0.0667); // ~72px at 1080
  const my = Math.round(H * 0.04375); // ~84px at 1920
  const cols = 6;
  const gutter = Math.round(W * 0.0185); // ~20px
  const spanW = W - mx * 2;
  const colW = (spanW - gutter * (cols - 1)) / cols;
  const colX = (c) => mx + c * (colW + gutter); // 0-indexed column start
  const colSpan = (n) => n * colW + (n - 1) * gutter;
  return { W, H, mx, my, cols, gutter, spanW, colW, colX, colSpan };
}

function getBeatIndex(t) {
  const beats = CUES.beats;
  let idx = 0;
  for (let i = 0; i < beats.length; i++) {
    if (t >= beats[i] - 0.015) idx = i + 1;
    else break;
  }
  return idx;
}

function getBeatPulse(t) {
  // Returns 1->0 ease right after a librosa beat
  let best = 0;
  for (const b of CUES.beats) {
    if (t >= b - 0.02 && t < b + 0.16) {
      const p = 1 - seg(t, b - 0.02, b + 0.16);
      best = Math.max(best, E(p));
    }
  }
  return best;
}

function getEnergy(t) {
  const curve = CUES.energy_curve;
  if (!curve || !curve.length) return 0;
  const idx = clamp(Math.floor(t * 20), 0, curve.length - 1);
  return curve[idx].e;
}

function clipTextUp(text, x, yBaseline, font, color, revealP, maxWidth = 940) {
  ctx.save();
  ctx.font = font;
  const lineH = parseFloat(font.match(/(\d+(?:\.\d+)?)px/)?.[1] || '40') * 1.25;
  ctx.beginPath();
  ctx.rect(x - 4, yBaseline - lineH * 1.05, maxWidth + 8, lineH * 1.35);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const offset = (1 - revealP) * lineH * 1.15;
  ctx.fillText(text, x, yBaseline + offset);
  ctx.restore();
}

function drawWipedRect(x, y, w, h, p, color, from = 'left') {
  if (p <= 0.001) return;
  ctx.fillStyle = color;
  if (from === 'left') ctx.fillRect(x, y, w * p, h);
  else if (from === 'bottom') ctx.fillRect(x, y + h * (1 - p), w, h * p);
  else if (from === 'centerY') {
    const ch = h * p;
    ctx.fillRect(x, y + (h - ch) * 0.5, w, ch);
  }
}

function drawPageGrid(g) {
  ctx.fillStyle = PAL.page;
  ctx.fillRect(0, 0, g.W, g.H);

  // Clean structural grid lines across the page
  ctx.strokeStyle = PAL.gridPage;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 0; c < g.cols; c++) {
    const x0 = Math.round(g.colX(c)) + 0.5;
    const x1 = Math.round(g.colX(c) + g.colW) + 0.5;
    ctx.moveTo(x0, g.my);
    ctx.lineTo(x0, g.H - g.my);
    ctx.moveTo(x1, g.my);
    ctx.lineTo(x1, g.H - g.my);
  }
  const baseStep = Math.round(g.H / 40);
  for (let y = g.my; y <= g.H - g.my; y += baseStep) {
    const yr = Math.round(y) + 0.5;
    ctx.moveTo(g.mx, yr);
    ctx.lineTo(g.W - g.mx, yr);
  }
  ctx.stroke();
}

function drawTopProgrammeBar(t, g, shotNum, shotLabel, texts) {
  const yTop = g.my;
  const yRule = yTop + 44;
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(g.mx, yRule, g.spanW, 2);

  ctx.font = '700 22px Archivo';
  ctx.fillStyle = PAL.ink;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const hdrLeft = `0${shotNum} / 06 · ${shotLabel}`;
  ctx.fillText(hdrLeft, g.colX(0), yTop + 26);

  const beatIdx = getBeatIndex(t);
  const pulse = getBeatPulse(t);
  const hdrRight = `BEAT ${String(beatIdx).padStart(2, '0')} · ${Math.round(CUES.tempo_bpm)} BPM`;
  ctx.textAlign = 'right';
  ctx.fillStyle = pulse > 0.35 ? PAL.red : PAL.ink;
  ctx.fillText(hdrRight, g.W - g.mx, yTop + 26);
  ctx.textAlign = 'left';

  texts.push(
    { id: `hdr-${shotNum}`, text: hdrLeft, x0: g.colX(0), y0: yTop, x1: g.colX(3), y1: yRule, pass: true },
    { id: 'hdr-beat', text: hdrRight, x0: g.colX(3), y0: yTop, x1: g.W - g.mx, y1: yRule, pass: true }
  );
}

function drawSubtitles(t, g, texts) {
  const yRule = Math.round(g.H * 0.805); // ~1545px
  // Backing paper strip so subtitles are always high-contrast
  ctx.fillStyle = PAL.page;
  ctx.fillRect(g.mx - 8, yRule - 8, g.spanW + 16, g.H - g.my - yRule + 24);

  ctx.fillStyle = PAL.ink;
  ctx.fillRect(g.mx, yRule, g.spanW, 2);

  // Active subtitle cue (hard switch or clean clip reveal upward)
  const active = CUES.subtitles.find((s) => t >= s.t0 - 0.04 && t <= s.t1);
  if (!active) return;

  const rev = snap(t, active.t0 + 0.16, 0.18);
  const lines = wrapText(active.text, '700 44px Archivo', g.colSpan(6) - 16);
  const baseY = yRule + 68;
  lines.forEach((ln, i) => {
    clipTextUp(ln, g.colX(0), baseY + i * 54, '700 44px Archivo', PAL.ink, rev, g.spanW);
  });

  // Caption micro-note at bottom rule
  const noteY = g.H - g.my - 8;
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(g.mx, noteY - 28, g.spanW, 1);
  ctx.font = '500 18px Archivo';
  ctx.fillStyle = PAL.greyDark;
  ctx.fillText(`TEMPO ${CUES.tempo_bpm} BPM · LIBROSA GRID LOCK · CHANNELS 01/02`, g.colX(0), noteY);

  texts.push({
    id: `sub-${active.t0}`,
    text: active.text,
    x0: g.colX(0),
    y0: yRule,
    x1: g.colX(5) + g.colW,
    y1: baseY + lines.length * 54,
    pass: true, // Subtitles have their own SRT timing check
  });
}

function wrapText(text, font, maxW) {
  ctx.font = font;
  const words = text.split(/\s+/);
  const out = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) {
      out.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) out.push(cur);
  return out;
}

// Paper sheet frame inside middle canvas zone: y = [168 .. 1488]
function paperRect(g) {
  const x = g.colX(0);
  const y = g.my + 76;
  const w = g.spanW;
  const h = Math.round(g.H * 0.805) - y - 34;
  return { x, y, w, h };
}

function drawPaperCard(pRect) {
  ctx.fillStyle = PAL.paper;
  ctx.fillRect(pRect.x, pRect.y, pRect.w, pRect.h);
  ctx.strokeStyle = PAL.gridPaper;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < 6; i++) {
    const gx = Math.round(pRect.x + (pRect.w / 6) * i) + 0.5;
    ctx.moveTo(gx, pRect.y);
    ctx.lineTo(gx, pRect.y + pRect.h);
  }
  for (let j = 1; j < 12; j++) {
    const gy = Math.round(pRect.y + (pRect.h / 12) * j) + 0.5;
    ctx.moveTo(pRect.x, gy);
    ctx.lineTo(pRect.x + pRect.w, gy);
  }
  ctx.stroke();
}

// =====================================================================
// SHOTS 1–6 (each strictly bounded & snapped to librosa cue_map.json)
// =====================================================================

function drawShot1Hook(t, g, pRect, texts) {
  // 0.00 -> crank: Massive numeral "16" + 16-cell stepped filmstrip snapping on beats
  const enter = snap(t, 0.24, 0.22);
  drawPaperCard(pRect);

  // Red signal anchor rule under header inside paper
  drawWipedRect(pRect.x + 28, pRect.y + 32, pRect.w - 56, 6, enter, PAL.red);

  // 16-cell perforation bar moving vertically across top half
  const stripY = pRect.y + 92;
  const cellW = (pRect.w - 56) / 16;
  const activeStep = Math.floor(t * 16) % 16; // genuine 16 FPS chop!
  const stepJump = steps(t, 0.35, CUES.shots.crank - 0.15, 5);
  const runnerCol = Math.floor(stepJump * 15.99);

  for (let i = 0; i < 16; i++) {
    const cx = pRect.x + 28 + i * cellW;
    const isHit = i === activeStep || i === runnerCol;
    ctx.fillStyle = isHit ? (i === runnerCol ? PAL.red : PAL.ink) : PAL.grey;
    ctx.fillRect(cx + 1, stripY, Math.max(2, cellW - 4), 170);
    // Sprocket holes knocked out in paper white
    ctx.fillStyle = PAL.paper;
    ctx.fillRect(cx + cellW * 0.25, stripY + 12, cellW * 0.45, 16);
    ctx.fillRect(cx + cellW * 0.25, stripY + 142, cellW * 0.45, 16);
  }

  // Center architectural ruler strip across middle zone
  const ruleY = pRect.y + 420;
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(pRect.x + 28, ruleY, (pRect.w - 56) * enter, 2);
  ctx.font = '600 20px Archivo';
  ctx.fillStyle = PAL.greyDark;
  ctx.fillText('FRAME INTERVAL · 62.5 MS · HAND-CRANKED', pRect.x + 28, ruleY + 34);

  // Stepped giant "16" optically flush-left, ending cleanly above footer
  ctx.save();
  ctx.beginPath();
  ctx.rect(pRect.x, pRect.y + 470, pRect.w, pRect.h - 560);
  ctx.clip();
  const numRise = steps(t, 0.05, 1.35, 4);
  ctx.font = '800 540px Archivo';
  ctx.fillStyle = PAL.ink;
  ctx.textBaseline = 'alphabetic';
  const yNum = lerp(pRect.y + pRect.h + 420, pRect.y + pRect.h - 110, numRise);
  ctx.fillText('16', pRect.x + 8, yNum);
  ctx.restore();

  ctx.font = '700 26px Archivo';
  ctx.fillStyle = PAL.ink;
  const lbl = '16 FPS';
  ctx.fillText(lbl, pRect.x + 32, pRect.y + pRect.h - 42);
  texts.push({ id: 's1-lbl', text: lbl, x0: pRect.x + 32, y0: pRect.y + pRect.h - 70, x1: pRect.x + 260, y1: pRect.y + pRect.h - 32 });
}

function drawShot2Crank(t, g, pRect, texts) {
  // crank -> bottleneck: Two-column spread comparing 16 FPS vs Sound failure
  const t0 = CUES.shots.crank;
  const wipe = snap(t, t0 + 0.20, 0.20);
  drawPaperCard(pRect);

  const splitX = pRect.x + pRect.w * 0.5;
  const dividerBottom = pRect.y + pRect.h - 86;
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(splitX - 1, pRect.y + 24, 2, (dividerBottom - (pRect.y + 24)) * wipe);

  // Clean horizontal footer separator so vertical rule never touches footer note
  ctx.fillRect(pRect.x + 28, dividerBottom, (pRect.w - 56) * wipe, 2);

  // Left side: 16 FPS OK FOR SILENT
  const colL = pRect.x + 28;
  const colW = pRect.w * 0.5 - 52;
  ctx.font = '800 42px Archivo';
  ctx.fillStyle = PAL.ink;
  const tL = '1895 · SILENT';
  clipTextUp(tL, colL, pRect.y + 84, '800 40px Archivo', PAL.ink, snap(t, t0 + 0.30, 0.20), colW);

  // 16 stacked blocks ticking slowly at 16 FPS
  const rows = 12;
  const activeBlock = Math.floor(t * 16) % rows;
  for (let r = 0; r < rows; r++) {
    const by = pRect.y + 136 + r * 80;
    const fill = r <= activeBlock ? PAL.ink : PAL.grey;
    drawWipedRect(colL, by, colW, 60, wipe, fill);
  }

  // Right side: SOUND CRUSHED ON 16 FPS
  const colR = splitX + 24;
  clipTextUp('1927 · SOUND', colR, pRect.y + 84, '800 40px Archivo', PAL.red, snap(t, t0 + 0.65, 0.22), colW);

  // Jittering smeared red waveform blocks triggered after second clause ("Sound broke it.")
  const failEnter = snap(t, t0 + 1.55, 0.22);
  const pulse = getBeatPulse(t);
  for (let r = 0; r < rows; r++) {
    const by = pRect.y + 136 + r * 80;
    const isError = failEnter > 0.1 && (r >= 6 || r % 2 === 1);
    const barFrac = 0.25 + 0.65 * Math.abs(Math.sin((r + 1) * 1.9 + Math.floor(t * 8) * 0.4));
    const wBar = colW * barFrac * failEnter;
    ctx.fillStyle = isError ? PAL.red : PAL.ink;
    ctx.fillRect(colR, by, Math.max(8, wBar * (1 + pulse * 0.08)), 60);
  }

  // Technical footer note inside sheet
  const note = 'BELOW 18 IN/S: FREQUENCIES COLLAPSE';
  clipTextUp(note, colL, pRect.y + pRect.h - 36, '600 22px Archivo', PAL.ink, snap(t, t0 + 1.90, 0.22), pRect.w - 56);

  texts.push(
    { id: 's2-l', text: tL, x0: colL, y0: pRect.y + 40, x1: colL + colW, y1: pRect.y + 100 },
    { id: 's2-r', text: '1927 · SOUND', x0: colR, y0: pRect.y + 40, x1: colR + colW, y1: pRect.y + 100 },
    { id: 's2-n', text: note, x0: colL, y0: pRect.y + pRect.h - 70, x1: pRect.x + pRect.w - 28, y1: pRect.y + pRect.h - 24 }
  );
}

function drawShot3Bottleneck(t, g, pRect, texts) {
  // bottleneck -> rotate90: Push closely into single Optical Track aperture cell
  const t0 = CUES.shots.bottleneck;
  const zoomP = snap(t, t0 + 0.24, 0.26);
  const widenP = snap(t, t0 + 2.30, 0.45); // widens waveform toward 18 in/s threshold

  drawPaperCard(pRect);

  // Camera scale into center optical frame
  ctx.save();
  const cx = pRect.x + pRect.w * 0.5;
  const cy = pRect.y + pRect.h * 0.5;
  const sc = lerp(0.84, 1.0, zoomP);
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  ctx.translate(-cx, -cy);

  const boxX = pRect.x + 36;
  const boxY = pRect.y + 160;
  const boxW = pRect.w - 72;
  const boxH = pRect.h - 290;

  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  // Optical sound slit bars (rectilinear Swiss graphic blocks, zero blur)
  const bars = 24;
  const pitch = boxH / bars;
  const smearing = 1 - widenP;
  const energy = getEnergy(t);

  for (let i = 0; i < bars; i++) {
    const by = boxY + i * pitch;
    const rawH = Math.max(10, pitch - lerp(22, 4, smearing));
    // Waveform driven cleanly by deterministic trig + librosa audio energy
    const amp = 0.22 + 0.72 * Math.abs(Math.sin(i * 0.52 - t * 6.5)) * (0.65 + 0.5 * energy);
    const barW = boxW * amp;
    const barX = boxX + (boxW - barW) * 0.5;

    ctx.fillStyle = smearing > 0.45 && i % 3 === 0 ? PAL.red : PAL.ink;
    ctx.fillRect(barX, by + 1, barW, rawH + 1); // +1px overdraw seam rule
  }

  // Vertical ruler line showing optical slit width
  const slitX = lerp(boxX + boxW * 0.25, boxX + boxW * 0.85, widenP);
  ctx.fillStyle = PAL.red;
  ctx.fillRect(slitX - 3, boxY - 24, 6, boxH + 48);

  const headTxt = 'OPTICAL AUDIO APERTURE';
  clipTextUp(headTxt, pRect.x + 36, pRect.y + 88, '800 40px Archivo', PAL.ink, snap(t, t0 + 0.35, 0.22), boxW);
  const footTxt = smearing > 0.5 ? '12 IN/S · OVERLAPPING WAVE' : '18 IN/S · CLEAN SEPARATION';
  clipTextUp(footTxt, pRect.x + 36, pRect.y + pRect.h - 46, '700 30px Archivo', smearing > 0.5 ? PAL.red : PAL.ink, snap(t, t0 + 0.50, 0.22), boxW);

  ctx.restore();

  texts.push(
    { id: 's3-h', text: headTxt, x0: pRect.x + 36, y0: pRect.y + 40, x1: pRect.x + pRect.w - 36, y1: pRect.y + 110 },
    { id: 's3-f', text: footTxt, x0: pRect.x + 36, y0: pRect.y + pRect.h - 85, x1: pRect.x + pRect.w - 36, y1: pRect.y + pRect.h - 30, pass: true }
  );
}

function drawShot4Rotate90(t, g, pRect, texts) {
  // SIGNATURE MOVE: Film grid rotates 90 degrees cleanly on beat, settles BEFORE labels wipe in!
  const t0 = CUES.shots.rotate90;
  const rotP = snap(t, t0 + 0.38, 0.36);
  const angle = lerp(0, Math.PI * 0.5, rotP);

  drawPaperCard(pRect);

  // Rotate inner 24-cell bar system cleanly around center of upper stage
  const cx = pRect.x + pRect.w * 0.5;
  const cy = pRect.y + 470;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const span = 620;
  const thickness = 500;
  const cells = 24;
  const step = span / cells;
  const energy = getEnergy(t);
  const beatIdx = getBeatIndex(t);

  for (let i = 0; i < cells; i++) {
    const x = -span * 0.5 + i * step;
    const isLit = i <= (beatIdx % 24);
    const barH = thickness * (0.28 + 0.65 * Math.abs(Math.sin(i * 0.45 + Math.floor(t * 24) * 0.12)) * (0.6 + 0.5 * energy));
    ctx.fillStyle = i === 23 ? PAL.red : isLit ? PAL.ink : PAL.grey;
    // +1px horizontal overdraw to prevent hairline gaps during 90 deg rotation
    ctx.fillRect(x, -barH * 0.5, step + 1, barH);
  }
  ctx.restore();

  // Hold until rotation stops before wiping labels & numeral "24" (STYLE.md pitfall rule!)
  const postRot = snap(t, t0 + 0.72, 0.22);
  const climb = steps(t, t0 + 0.50, t0 + 1.32, 4);

  const footerTop = pRect.y + pRect.h - 90;
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(pRect.x + 32, footerTop, (pRect.w - 64) * postRot, 2);

  ctx.save();
  ctx.beginPath();
  ctx.rect(pRect.x, pRect.y + 770, pRect.w, footerTop - (pRect.y + 770) - 8);
  ctx.clip();
  ctx.font = '800 370px Archivo';
  ctx.fillStyle = PAL.ink;
  ctx.textBaseline = 'alphabetic';
  const numY = lerp(footerTop + 310, footerTop - 22, climb);
  ctx.fillText('24', pRect.x + 20, numY);
  ctx.restore();

  const lbl = '24 CELLS = 456 MM/S · LOCKED';
  clipTextUp(lbl, pRect.x + 32, pRect.y + pRect.h - 32, '700 28px Archivo', PAL.ink, postRot, pRect.w - 64);

  texts.push({ id: 's4-l', text: lbl, x0: pRect.x + 32, y0: pRect.y + pRect.h - 70, x1: pRect.x + pRect.w - 32, y1: pRect.y + pRect.h - 20 });
}

function drawShot5ExceptionKnife(t, g, pRect, texts) {
  // exception -> lock24:
  // Stepped 24 FPS black bars on top half; Linear unsnapped #E30613 60 FPS Exception gliding smoothly below;
  // At shots.knife_cut (~18.76s), diagonal knife slices the 60 FPS Exception cleanly in half!
  const t0 = CUES.shots.exception;
  const tCut = CUES.shots.knife_cut;
  const postCut = t >= tCut;
  const sliceCollapse = snap(t, tCut + 0.24, 0.22);

  drawPaperCard(pRect);

  // Upper lane: stepped 24 FPS column grid (quantized to 12 frames/sec ticks)
  const laneTopY = pRect.y + 110;
  const stepPhase = (Math.floor(t * 24) % 24) / 24;
  ctx.font = '700 24px Archivo';
  ctx.fillStyle = PAL.ink;
  ctx.fillText('24 FPS · STEPPED', pRect.x + 32, laneTopY - 22);

  for (let i = 0; i < 6; i++) {
    const bx = pRect.x + 32 + i * ((pRect.w - 64) / 6);
    const bw = (pRect.w - 64) / 6 - 10;
    const act = i === Math.floor(stepPhase * 6);
    ctx.fillStyle = act ? PAL.ink : PAL.grey;
    ctx.fillRect(bx, laneTopY, bw, 220);
  }

  // Gutter rule
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(pRect.x + 32, pRect.y + 420, pRect.w - 64, 2);

  // Lower lane: THE EXCEPTION (#E30613) moves strictly LINEARLY across columns, violating grid snaps!
  const excY = pRect.y + 520;
  const linP = lin(t, t0, tCut);
  const excX = lerp(pRect.x + 32, pRect.x + pRect.w - 390, linP);
  const excW = 358;
  const excH = 380;

  ctx.font = '700 24px Archivo';
  ctx.fillStyle = PAL.red;
  const coordTxt = postCut ? '60 FPS · REMOVED' : `60 FPS · OFF-GRID X=${Math.round(excX)}`;
  ctx.fillText(coordTxt, pRect.x + 32, excY - 24);

  if (!postCut) {
    ctx.fillStyle = PAL.red;
    ctx.fillRect(excX, excY, excW, excH);
    ctx.font = '800 170px Archivo';
    ctx.fillStyle = PAL.ink; // Swiss overprint: black ink directly over signal red!
    ctx.fillText('60', excX + 26, excY + 250);
  } else {
    // Collapsed by knife cut to midline 0 height!
    const remH = excH * (1 - sliceCollapse);
    if (remH > 2) {
      ctx.fillStyle = PAL.red;
      ctx.fillRect(excX, excY + (excH - remH) * 0.5, excW, remH);
    }
  }

  // Razor guillotine knife cut line sweeping across at tCut - 0.14s -> tCut + 0.16s
  const knifeSweep = lin(t, tCut - 0.16, tCut + 0.08);
  if (knifeSweep > 0 && knifeSweep < 1.0 && !postCut) {
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(excX - 30, excY + excH * 0.55);
    ctx.lineTo(lerp(excX - 30, excX + excW + 40, knifeSweep), excY + excH * 0.45);
    ctx.stroke();
  } else if (postCut) {
    // Thin black cut scar across empty grid
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(pRect.x + 32, excY + excH * 0.5 - 1.5, pRect.w - 64, 3);
  }

  texts.push({ id: 's5-c', text: coordTxt, x0: pRect.x + 32, y0: excY - 56, x1: pRect.x + 620, y1: excY - 12, pass: true });
}

function drawShot6Lock24(t, g, pRect, texts) {
  // lock24 -> 24.00s: Bookend clean 6x4 = 24 Swiss module matrix + giant 24 + single red dot in cell #24
  const t0 = CUES.shots.lock24;
  const enter = snap(t, t0 + 0.24, 0.24);
  const pulse = getBeatPulse(t);

  drawPaperCard(pRect);

  // Clean 6 x 4 = 24 modules grid at top half of paper card
  const cols = 6;
  const rows = 4;
  const gx = pRect.x + 32;
  const gy = pRect.y + 44;
  const gw = pRect.w - 64;
  const gh = 480;
  const cw = (gw - (cols - 1) * 10) / cols;
  const ch = (gh - (rows - 1) * 10) / rows;

  for (let idx = 0; idx < 24; idx++) {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const cx = gx + c * (cw + 10);
    const cy = gy + r * (ch + 10);
    const cellP = snap(t, t0 + 0.15 + idx * 0.03, 0.16);
    if (idx === 23) {
      // Cell 24 holds the single saturated red protagonist signal dot!
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(cx, cy, cw * cellP, ch);
      if (cellP > 0.3) {
        const rad = Math.min(cw, ch) * 0.28 * (1 + pulse * 0.14);
        ctx.fillStyle = PAL.red;
        ctx.beginPath();
        ctx.arc(cx + cw * 0.5, cy + ch * 0.5, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = idx % 2 === 0 ? PAL.ink : PAL.grey;
      ctx.fillRect(cx, cy, cw * cellP, ch);
    }
  }

  // Knife-cut trace line rule separating matrix from hero numeral
  drawWipedRect(pRect.x + 32, gy + gh + 36, gw, 4, enter, PAL.ink);

  // Hero giant numeral "24"
  clipTextUp('24', pRect.x + 18, pRect.y + pRect.h - 140, '800 500px Archivo', PAL.ink, enter, pRect.w - 36);
  const foot = 'FRAMES PER SECOND · SOUND + PICTURE IN SYNC';
  clipTextUp(foot, pRect.x + 32, pRect.y + pRect.h - 36, '700 24px Archivo', PAL.ink, snap(t, t0 + 0.55, 0.22), gw);

  texts.push({ id: 's6-f', text: foot, x0: pRect.x + 32, y0: pRect.y + pRect.h - 70, x1: pRect.x + pRect.w - 32, y1: pRect.y + pRect.h - 20 });
}

function renderFrame(t) {
  if (!CUES) return [];
  const W = window.innerWidth || 1080;
  const H = window.innerHeight || 1920;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }

  const g = makeGrid(W, H);
  const pRect = paperRect(g);
  const texts = [];
  const S = CUES.shots;

  drawPageGrid(g);

  let shotNum = 1;
  let shotLabel = 'SILENT 16 FPS';
  if (t < S.crank) {
    shotNum = 1;
    shotLabel = 'SILENT 16 FPS';
    drawShot1Hook(t, g, pRect, texts);
  } else if (t < S.bottleneck) {
    shotNum = 2;
    shotLabel = 'SPEECH SMEAR';
    drawShot2Crank(t, g, pRect, texts);
  } else if (t < S.rotate90) {
    shotNum = 3;
    shotLabel = '18 IN/S APERTURE';
    drawShot3Bottleneck(t, g, pRect, texts);
  } else if (t < S.exception) {
    shotNum = 4;
    shotLabel = '90° ROTATION';
    drawShot4Rotate90(t, g, pRect, texts);
  } else if (t < S.lock24) {
    shotNum = 5;
    shotLabel = '60 FPS EXCEPTION';
    drawShot5ExceptionKnife(t, g, pRect, texts);
  } else {
    shotNum = 6;
    shotLabel = 'STANDARD 24';
    drawShot6Lock24(t, g, pRect, texts);
  }

  drawTopProgrammeBar(t, g, shotNum, shotLabel, texts);
  drawSubtitles(t, g, texts);
  return texts;
}

async function boot() {
  const res = await fetch('./src/cue_map.json');
  CUES = await res.json();

  await Promise.all([
    document.fonts.load('400 40px Archivo'),
    document.fonts.load('500 40px Archivo'),
    document.fonts.load('700 40px Archivo'),
    document.fonts.load('800 120px Archivo'),
  ]);
  await document.fonts.ready;

  window.DUR = CUES.dur;
  window.EV = CUES.ev;
  window.render = (t) => {
    renderFrame(t);
  };
  window.TEXTS = (t) => renderFrame(t);

  renderFrame(0);
  window.READY = true;

  // Interactive preview controls when opened manually in browser (?play=1 or normal browser)
  if (!navigator.webdriver) {
    const ui = document.createElement('div');
    ui.className = 'preview-ui';
    const btn = document.createElement('button');
    btn.textContent = 'Play w/ Audio';
    const readout = document.createElement('span');
    readout.textContent = '0.00s';
    ui.append(btn, readout);
    document.body.appendChild(ui);

    const audio = new Audio('./out/mix.wav');
    let playing = false;
    btn.onclick = () => {
      if (playing) {
        audio.pause();
        playing = false;
        btn.textContent = 'Play';
      } else {
        audio.currentTime = 0;
        audio.play();
        playing = true;
        btn.textContent = 'Pause';
      }
    };
    function tick() {
      if (playing) {
        const cur = Math.min(CUES.dur, audio.currentTime);
        renderFrame(cur);
        readout.textContent = `${cur.toFixed(2)}s`;
        if (audio.ended) {
          playing = false;
          btn.textContent = 'Replay';
        }
      }
      requestAnimationFrame(tick);
    }
    tick();
  }
}

boot();
