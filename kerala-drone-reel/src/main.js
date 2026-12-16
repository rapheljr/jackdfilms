import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

import { createDroneRig } from "./droneRig.js";
import { createMemsMacro } from "./memsMacro.js";
import { createCourtyardScene } from "./scenes/courtyardScene.js";
import { createLivingRoomScene } from "./scenes/livingRoomScene.js";
import { DURATION, applyTimeline } from "./timeline.js";

const params = new URLSearchParams(window.location.search);
const isCaptureMode = params.get("capture") === "1";
const noSubs = params.get("nosubs") === "1";

if (isCaptureMode) document.body.classList.add("capture-mode");
if (noSubs) document.body.classList.add("no-subs");

const stage = document.getElementById("stage");
const subtitleEl = document.getElementById("subtitle");
const badgeTop = document.getElementById("badge-top");
const stampWrap = document.getElementById("stamp-wrap");
const stampThe = document.getElementById("stamp-the");
const stampWord = document.getElementById("stamp-word");
const stampMl = document.getElementById("stamp-ml");
const counterFloat = document.getElementById("counter-float");
const counterNum = document.getElementById("counter-num");
const powerHud = document.getElementById("power-hud");
const hudPush = document.getElementById("hud-push");
const hudFlow = document.getElementById("hud-flow");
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
  badgeTop,
  stampWrap,
  stampThe,
  stampWord,
  stampMl,
  counterFloat,
  counterNum,
  powerHud,
  pushCells,
  flowCells,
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
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.insertBefore(renderer.domElement, stage.firstChild);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6bbbe8);

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;
scene.environmentIntensity = 0.36;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(50, width / height, 0.05, 160);

const courtyard = createCourtyardScene(scene);
const livingRoom = createLivingRoomScene(scene);
const mems = createMemsMacro();
scene.add(mems.root);

const memsLights = new THREE.Group();
memsLights.visible = false;
memsLights.add(new THREE.HemisphereLight(0xffffff, 0x3b4d3f, 1.0));
const memsSun = new THREE.DirectionalLight(0xfff8e6, 2.0);
memsSun.position.set(2.2, 4.5, 2.5);
memsLights.add(memsSun);
scene.add(memsLights);

const drone = createDroneRig();
scene.add(drone.root);

const renderTarget = new THREE.WebGLRenderTarget(width, height, {
  type: THREE.HalfFloatType,
  samples: 4,
});
const composer = new EffectComposer(renderer, renderTarget);
composer.setPixelRatio(isCaptureMode ? 1 : Math.min(window.devicePixelRatio, 2));
composer.setSize(width, height);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), 0.24, 0.28, 1.18));
composer.addPass(new OutputPass());

let currentTime = 0;
let playing = !isCaptureMode;

function renderAt(t) {
  currentTime = ((t % DURATION) + DURATION) % DURATION;
  applyTimeline(currentTime, { camera, courtyard, livingRoom, mems, memsLights, drone, ui });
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

window.__keraladrone = {
  duration: DURATION,
  setTime: (t) => renderAt(t),
  getState: () => ({
    width,
    height,
    t: currentTime,
    courtyardVisible: courtyard.root.visible,
    livingRoomVisible: livingRoom.root.visible,
    memsVisible: mems.root.visible,
  }),
};
