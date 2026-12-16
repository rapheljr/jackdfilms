import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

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

export function initStage({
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
  renderer.setSize(STAGE_W, STAGE_H, false);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = options.exposure ?? 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const bgHex = options.background ?? 0xdfd0b0;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.Fog(bgHex, options.fogNear ?? 28, options.fogFar ?? 52);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = options.environmentIntensity ?? 0.30;
  pmrem.dispose();

  const hemi = new THREE.HemisphereLight(0xfff6e0, 0x8f7e64, options.hemiIntensity ?? 0.58);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff7ea, options.keyIntensity ?? 1.15);
  keyLight.position.set(-4.5, 11.5, 9.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 36;
  keyLight.shadow.camera.left = -9;
  keyLight.shadow.camera.right = 9;
  keyLight.shadow.camera.top = 9;
  keyLight.shadow.camera.bottom = -9;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xeef5ff, options.rimIntensity ?? 0.35);
  rimLight.position.set(7, 6, -4);
  scene.add(rimLight);

  const camera = new THREE.PerspectiveCamera(options.fov ?? 38, STAGE_W / STAGE_H, 0.1, 90);
  camera.position.set(0, 2.5, 9.5);

  const world = createWorld(scene);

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
  composer.addPass(new OutputPass());

  const ui = getUIHandles();
  if (options.badgeText) {
    ui.badgeTop.textContent = options.badgeText;
  }

  const renderAt = (tSec) => {
    const t = ((Number(tSec) || 0) % duration + duration) % duration;
    resetUI(ui);
    applyTimeline(t, world, camera, ui, cueMap);
    syncSubtitle(t, subtitles, ui);
    composer.render();
  };

  window.__renderReady = true;
  window.setTime = (tSec) => renderAt(tSec);
  window.getDuration = () => duration;
  window.setThumb = ({ t, title, sub, kicker } = {}) => {
    const tThumb = t ?? cueMap.THUMB?.t ?? duration * 0.4;
    renderAt(tThumb);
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

  const isCapture = new URLSearchParams(window.location.search).get('capture') === '1';
  if (isCapture) {
    renderAt(0);
  } else {
    const t0 = performance.now();
    const tick = (now) => {
      renderAt((now - t0) / 1000);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
