import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

import { createKeralaHero } from "./character.js";
import { createBedroomScene } from "./scenes/bedroomScene.js";
import { createValleyScene } from "./scenes/valleyScene.js";
import { DURATION, applyTimeline } from "./timeline.js";

const params = new URLSearchParams(window.location.search);
const isCaptureMode = params.get("capture") === "1";
const noSubs = params.get("nosubs") === "1";

if (isCaptureMode) document.body.classList.add("capture-mode");
if (noSubs) document.body.classList.add("no-subs");

const stage = document.getElementById("stage");
const subtitleEl = document.getElementById("subtitle");
const stampWrap = document.getElementById("stamp-wrap");
const stampWord = document.getElementById("stamp-word");
const stampMl = document.getElementById("stamp-ml");
const powerHud = document.getElementById("power-hud");
const hudPush = document.getElementById("hud-push");
const hudFlow = document.getElementById("hud-flow");
const roomPin = document.getElementById("room-pin");
const playBtn = document.getElementById("play-btn");
const scrubber = document.getElementById("scrubber");
const timecode = document.getElementById("timecode");

if (scrubber) scrubber.max = String(DURATION);

const pushCells = [];
const flowCells = [];
for (let i = 0; i < 10; i++) {
  const pc = document.createElement("div");
  pc.className = "hud-cell";
  hudPush.appendChild(pc);
  pushCells.push(pc);

  const fc = document.createElement("div");
  fc.className = "hud-cell";
  hudFlow.appendChild(fc);
  flowCells.push(fc);
}

const ui = {
  subtitleEl,
  stampWrap,
  stampWord,
  stampMl,
  powerHud,
  pushCells,
  flowCells,
  roomPin,
};

const getStageSize = () => {
  if (isCaptureMode) return { width: 1080, height: 1920 };
  const rect = stage.getBoundingClientRect();
  return {
    width: Math.max(360, Math.round(rect.width)),
    height: Math.max(640, Math.round(rect.height)),
  };
};

let { width, height } = getStageSize();

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(isCaptureMode ? 1 : Math.min(window.devicePixelRatio, 2));
renderer.setSize(width, height, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.insertBefore(renderer.domElement, stage.firstChild);

const scene = new THREE.Scene();
// Soft stylized IBL bounce environment for copper coils, glass insulators, ceramics, & wood
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;
scene.environmentIntensity = 0.34;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(46, width / height, 0.08, 180);

const bedroom = createBedroomScene(scene);
const valley = createValleyScene(scene);
const hero = createKeralaHero();
scene.add(hero.root);

const renderTarget = new THREE.WebGLRenderTarget(width, height, {
  type: THREE.HalfFloatType,
  samples: 4,
});
const composer = new EffectComposer(renderer, renderTarget);
composer.setPixelRatio(isCaptureMode ? 1 : Math.min(window.devicePixelRatio, 2));
composer.setSize(width, height);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), 0.28, 0.3, 1.18));
composer.addPass(new OutputPass());

let currentTime = 0;
let playing = !isCaptureMode;

function renderAt(t) {
  currentTime = ((t % DURATION) + DURATION) % DURATION;
  applyTimeline(currentTime, { camera, bedroom, valley, hero, ui, width, height });
  composer.render();

  if (!isCaptureMode) {
    scrubber.value = currentTime.toFixed(2);
    timecode.textContent = `${currentTime.toFixed(2).padStart(6, "0")}s`;
  }
}

renderAt(0);

playBtn?.addEventListener("click", () => {
  playing = !playing;
  playBtn.textContent = playing ? "Pause" : "Play";
});

scrubber?.addEventListener("input", () => {
  playing = false;
  if (playBtn) playBtn.textContent = "Play";
  renderAt(parseFloat(scrubber.value));
});

let lastTs = performance.now();
function tick(now) {
  const dt = Math.min(0.1, (now - lastTs) / 1000);
  lastTs = now;
  if (playing) {
    renderAt((currentTime + dt) % DURATION);
  }
  requestAnimationFrame(tick);
}

if (!isCaptureMode) {
  requestAnimationFrame(tick);
}

window.addEventListener("resize", () => {
  if (isCaptureMode) return;
  const sz = getStageSize();
  width = sz.width;
  height = sz.height;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  composer.setSize(width, height);
  renderAt(currentTime);
});

window.__keralagrid = {
  duration: DURATION,
  setTime: (t) => renderAt(t),
  getState: () => ({
    width,
    height,
    t: currentTime,
    bedroomVisible: bedroom.root.visible,
    valleyVisible: valley.root.visible,
  }),
};
