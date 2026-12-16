import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createWorld } from './world.js';
import { applyTimeline, DURATION } from './timeline.js';

const W = 1080;
const H = 1920;

const stageEl = document.getElementById('stage');
function fitStage() {
  const sx = window.innerWidth / W;
  const sy = window.innerHeight / H;
  const s = Math.min(sx, sy);
  stageEl.style.transform = `scale(${s})`;
  stageEl.style.left = `${Math.max(0, (window.innerWidth - W * s) / 2)}px`;
  stageEl.style.top = `${Math.max(0, (window.innerHeight - H * s) / 2)}px`;
}
fitStage();
window.addEventListener('resize', fitStage);

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdfd0b0);
scene.fog = new THREE.Fog(0xdfd0b0, 28, 52);

// Studio PMREM RoomEnvironment IBL (balanced so hatched/metallic surfaces stay crisp, never blown white)
const pmrem = new THREE.PMREMGenerator(renderer);
const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.30;
pmrem.dispose();

// Studio lighting matching crisp soft floor shadow of reference
const hemiLight = new THREE.HemisphereLight(0xfff6e0, 0x8f7e64, 0.58);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff7ea, 1.15);
keyLight.position.set(-4.5, 11.5, 9.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 35;
keyLight.shadow.camera.left = -9;
keyLight.shadow.camera.right = 9;
keyLight.shadow.camera.top = 9;
keyLight.shadow.camera.bottom = -9;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xeef5ff, 0.35);
rimLight.position.set(7, 6, -4);
scene.add(rimLight);

const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 80);
camera.position.set(0, 2.5, 9.0);

const world = createWorld(scene);

// Selective HDR Bloom pipeline (strict threshold >= 1.65 so brass/steel never bloom)
const msaaRT = new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType,
  samples: 4,
});
const composer = new EffectComposer(renderer, msaaRT);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.22, 0.35, 1.65);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const ui = {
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
};

function renderAt(tSec) {
  applyTimeline(tSec, world, camera, ui);
  composer.render();
}

const isCapture = new URLSearchParams(window.location.search).get('capture') === '1';

window.__renderReady = true;
window.setTime = (tSec) => {
  renderAt(Number(tSec) || 0);
};
window.getDuration = () => DURATION;

if (isCapture) {
  renderAt(0);
} else {
  const startMs = performance.now();
  function tick(now) {
    const tSec = ((now - startMs) / 1000) % DURATION;
    renderAt(tSec);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
