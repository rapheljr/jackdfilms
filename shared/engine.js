import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

function buildStudioSoftboxScene() {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x161920);

  const addPanel = (w, h, x, y, z, rx, ry, colHex, intensity) => {
    const col = new THREE.Color(colHex).multiplyScalar(intensity);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    envScene.add(m);
  };

  // Overhead hero softbox diffuser + warm/cool crisp rim light strips + gentle camera-side fill bounce + floor
  addPanel(16, 12, 0, 12, 2, Math.PI / 2, 0, 0xffffff, 2.8);
  addPanel(12, 5, -9, 5, 4, 0, Math.PI / 2.6, 0xfff0d4, 3.6);
  addPanel(10, 6, 9, 4, 3, 0, -Math.PI / 2.4, 0xd8ecff, 3.2);
  addPanel(14, 3.5, 0, 8, -9, 0.35, 0, 0xffffff, 2.4);
  addPanel(14, 7, 0, 3.2, 11, 0, 0, 0xfff9f0, 1.45);
  addPanel(18, 18, 0, -6, 0, -Math.PI / 2, 0, 0x454c58, 0.85);
  return envScene;
}

export const STAGE_W = 1080;
export const STAGE_H = 1920;

export function getUIHandles() {
  return {
    badgeTop: document.getElementById('badge-top'),
    stampMain: document.getElementById('stamp-main'),
    stampSub: document.getElementById('stamp-sub'),
    crossX: document.getElementById('cross-x'),
    counterFloat: document.getElementById('counter-float'),
    counterMain: document.getElementById('counter-main'),
    counterSub: document.getElementById('counter-sub'),
    hudChip: document.getElementById('hud-chip'),
    hudChipIcon: document.getElementById('hud-chip-icon'),
    hudChipText: document.getElementById('hud-chip-text'),
    calloutTag: document.getElementById('callout-tag'),
    calloutLabel: document.getElementById('callout-label'),
    calloutArrow: document.getElementById('callout-arrow'),
    subtitlePill: document.getElementById('subtitle-pill'),
    thumbOverlay: document.getElementById('thumb-overlay'),
    thumbKicker: document.getElementById('thumb-kicker'),
    thumbTitle: document.getElementById('thumb-title'),
    thumbSub: document.getElementById('thumb-sub'),
    safezoneGuide: document.getElementById('safezone-guide'),
  };
}

export function resetUI(ui) {
  ui.badgeTop.style.display = '';
  ui.stampMain.style.display = '';
  ui.stampSub.style.display = '';
  ui.counterFloat.style.display = '';
  ui.hudChip.style.display = 'flex';
  ui.calloutTag.style.display = 'flex';
  ui.subtitlePill.style.display = 'inline-block';
  ui.crossX.style.opacity = '0';
  ui.counterFloat.style.opacity = '0';
  ui.hudChip.style.opacity = '0';
  ui.calloutTag.style.opacity = '0';
  ui.stampMain.style.opacity = '0';
  ui.stampSub.style.opacity = '0';
  ui.stampMain.className = 'stamp';
  ui.stampSub.className = 'stamp sub-ml';
  if (ui.thumbOverlay) ui.thumbOverlay.style.display = 'none';
}

export function syncSubtitle(t, subtitles, ui) {
  let active = null;
  for (let i = 0; i < subtitles.length; i++) {
    const s = subtitles[i];
    if (t >= s.t0 && t <= s.t1) {
      active = s;
      break;
    }
  }
  if (active) {
    ui.subtitlePill.textContent = active.text;
    ui.subtitlePill.style.opacity = '1';
  } else {
    ui.subtitlePill.style.opacity = '0';
  }
}

export async function initStage({
  createWorld,
  applyTimeline,
  cueMap,
  subtitles = [],
  options = {},
}) {
  const duration = cueMap.duration || 60.0;
  const stageEl = document.getElementById('stage');
  const fitStage = () => {
    const s = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
    stageEl.style.transform = `scale(${s})`;
    stageEl.style.left = `${Math.max(0, (window.innerWidth - STAGE_W * s) / 2)}px`;
    stageEl.style.top = `${Math.max(0, (window.innerHeight - STAGE_H * s) / 2)}px`;
  };
  fitStage();
  window.addEventListener('resize', fitStage);

  const canvas = document.getElementById('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const PRESETS = {
    studio:      { bg: 0xdfd0b0, fogNear: 28, fogFar: 52, env: 0.30, exposure: 0.98, hemiSky: 0xfff6e0, hemiGnd: 0x8f7e64, hemi: 0.58, keyCol: 0xfff7ea, key: 1.15, rim: 0.35 },
    outdoor:     { bg: 0xd9e8f5, fogNear: 18, fogFar: 56, env: 0.24, exposure: 1.00, hemiSky: 0xc2defa, hemiGnd: 0x6b5c47, hemi: 0.42, keyCol: 0xfff0d0, key: 2.15, rim: 0.45 },
    pbr:         { bg: 0xe6e8ec, fogNear: 26, fogFar: 56, env: 0.85, exposure: 1.04, hemiSky: 0xffffff, hemiGnd: 0x7b8089, hemi: 0.45, keyCol: 0xfffcf5, key: 1.35, rim: 0.55 },
    documentary: { bg: 0x1d1916, fogNear: 12, fogFar: 34, env: 0.18, exposure: 1.02, hemiSky: 0xffe4be, hemiGnd: 0x241d17, hemi: 0.34, keyCol: 0xffd599, key: 1.85, rim: 0.38 },
    canvas:      { bg: 0xf4f1ea, fogNear: 32, fogFar: 64, env: 0.35, exposure: 1.00, hemiSky: 0xffffff, hemiGnd: 0xd8d2c6, hemi: 0.72, keyCol: 0xffffff, key: 0.95, rim: 0.25 },
  };
  const cfg = PRESETS[options.preset] || PRESETS.studio;

  renderer.setSize(STAGE_W, STAGE_H, false);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = options.exposure ?? cfg.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const bgHex = options.background ?? cfg.bg;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.Fog(bgHex, options.fogNear ?? cfg.fogNear, options.fogFar ?? cfg.fogFar);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envSource = (options.preset === 'pbr' || options.studioSoftboxes)
    ? buildStudioSoftboxScene()
    : new RoomEnvironment();
  const envRT = pmrem.fromScene(envSource, options.preset === 'pbr' ? 0.025 : 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = options.environmentIntensity ?? cfg.env;
  pmrem.dispose();

  const hemi = new THREE.HemisphereLight(cfg.hemiSky, cfg.hemiGnd, options.hemiIntensity ?? cfg.hemi);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(cfg.keyCol, options.keyIntensity ?? cfg.key);
  keyLight.position.set(-4.5, 11.5, 9.5);
  keyLight.castShadow = true;
  const shadowSize = options.shadowSize ?? 4096;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 42;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.015;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xeef5ff, options.rimIntensity ?? cfg.rim);
  rimLight.position.set(7, 6, -4);
  scene.add(rimLight);

  const camera = new THREE.PerspectiveCamera(options.fov ?? 38, STAGE_W / STAGE_H, 0.1, 90);
  camera.position.set(0, 2.5, 9.5);

  const world = await createWorld(scene);

  const msaaRT = new THREE.WebGLRenderTarget(STAGE_W, STAGE_H, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, msaaRT);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(STAGE_W, STAGE_H),
    options.bloomStrength ?? 0.22,
    options.bloomRadius ?? 0.35,
    options.bloomThreshold ?? 1.65,
  );
  composer.addPass(bloomPass);
  if (options.dof) {
    composer.addPass(new BokehPass(scene, camera, {
      focus: options.dof.focus ?? 6.5,
      aperture: options.dof.aperture ?? 0.00018,
      maxblur: options.dof.maxblur ?? 0.006,
    }));
  }
  composer.addPass(new OutputPass());

  const ui = getUIHandles();
  const params = new URLSearchParams(window.location.search);
  const brand = options.brand || {};
  const badgeBg = options.badgeBg || brand.badgeBg;
  const badgeBorder = options.badgeBorder || brand.badgeBorder;
  const badgeColor = options.badgeColor || brand.badgeColor;
  const accentHex = options.accentHex || brand.accentHex;
  if (badgeBg) ui.badgeTop.style.background = badgeBg;
  if (badgeBorder) ui.badgeTop.style.borderColor = badgeBorder;
  if (badgeColor) ui.badgeTop.style.color = badgeColor;
  if (accentHex) document.documentElement.style.setProperty('--brand-accent', accentHex);
  if (options.badgeText || brand.badgeText) {
    ui.badgeTop.textContent = options.badgeText || brand.badgeText;
  }
  if (ui.safezoneGuide && params.get('safezone') === '1') {
    ui.safezoneGuide.style.display = 'block';
  }

  const renderAt = async (tSec) => {
    const t = ((Number(tSec) || 0) % duration + duration) % duration;
    resetUI(ui);
    await applyTimeline(t, world, camera, ui, cueMap);
    syncSubtitle(t, subtitles, ui);
    composer.render();
  };

  window.setTime = async (tSec) => renderAt(tSec);
  window.getDuration = () => duration;
  window.setThumb = async ({ t, title, sub, kicker } = {}) => {
    const tThumb = t ?? cueMap.THUMB?.t ?? duration * 0.4;
    await renderAt(tThumb);
    // Clean clutter from video HUD immediately (bypass CSS opacity transition)
    ui.badgeTop.style.display = 'none';
    ui.stampMain.style.display = 'none';
    ui.stampSub.style.display = 'none';
    ui.counterFloat.style.display = 'none';
    ui.hudChip.style.display = 'none';
    ui.calloutTag.style.display = 'none';
    ui.subtitlePill.style.display = 'none';
    ui.thumbOverlay.style.display = 'flex';
    const kTxt = kicker ?? cueMap.THUMB?.kicker ?? '';
    ui.thumbKicker.textContent = kTxt;
    ui.thumbKicker.style.display = kTxt ? 'inline-block' : 'none';
    ui.thumbTitle.textContent = title ?? cueMap.THUMB?.title ?? 'HOW IT WORKS?';
    const sTxt = sub ?? cueMap.THUMB?.sub ?? '';
    ui.thumbSub.textContent = sTxt;
    ui.thumbSub.style.display = sTxt ? 'block' : 'none';
  };

  const isCapture = params.get('capture') === '1';
  if (isCapture) {
    await renderAt(0);
  }
  window.__renderReady = true;
  if (!isCapture) {
    const t0 = performance.now();
    const tick = async (now) => {
      await renderAt((now - t0) / 1000);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
