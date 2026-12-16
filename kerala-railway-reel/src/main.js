import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { createWorld } from "./world.js";
import { createTimeline } from "./timeline.js";

const params = new URLSearchParams(window.location.search);
const isCapture = params.get("capture") === "1";
const noSubs = params.get("nosubs") === "1";

if (isCapture) document.body.classList.add("capture-mode");
if (noSubs) document.body.classList.add("no-subs");

const stage = document.getElementById("stage");
const width = isCapture ? 1080 : stage.clientWidth || 1080;
const height = isCapture ? 1920 : stage.clientHeight || 1920;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87c9f5);
scene.fog = new THREE.Fog(0x87c9f5, 42, 130);

const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 260);
camera.position.set(31, 2.6, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(width, height, false);
renderer.setPixelRatio(isCapture ? 1 : Math.min(2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.prepend(renderer.domElement);

// Studio / Daylight IBL
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;
scene.environmentIntensity = 0.32;

// Lighting rig
const hemi = new THREE.HemisphereLight(0xcbe8ff, 0x705842, 0.78);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff4d6, 2.0);
sun.position.set(16, 26, 14);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 2;
sun.shadow.camera.far = 90;
sun.shadow.camera.left = -22;
sun.shadow.camera.right = 22;
sun.shadow.camera.top = 22;
sun.shadow.camera.bottom = -22;
sun.shadow.bias = -0.0005;
scene.add(sun);
scene.add(sun.target);

const world = createWorld(scene);
const timeline = createTimeline(scene, world, { hemi, sun });

// Post-processing composer (HalfFloat MSAA)
const rt = new THREE.WebGLRenderTarget(width, height, {
  type: THREE.HalfFloatType,
  samples: 4,
});
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.2, 0.35, 1.18);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const ui = {
  badgeTop: document.getElementById("badge-top"),
  stampWrap: document.getElementById("stamp-wrap"),
  stampKicker: document.getElementById("stamp-kicker"),
  stampWord: document.getElementById("stamp-word"),
  stampMl: document.getElementById("stamp-ml"),
  subtitle: document.getElementById("subtitle"),
};

let currentTime = 0;
let playing = false;
let lastReal = performance.now();

function renderAt(t) {
  currentTime = Math.max(0, Math.min(timeline.dur, Number(t) || 0));
  timeline.update(currentTime, camera, ui);
  composer.render();
  const timeEl = document.getElementById("timecode");
  const scrubEl = document.getElementById("scrubber");
  if (timeEl) timeEl.textContent = `${currentTime.toFixed(2)}s`;
  if (scrubEl && !isCapture) scrubEl.value = String(currentTime);
}

window.__keralarail = {
  setTime(t) {
    renderAt(t);
  },
  getState() {
    return {
      t: currentTime,
      width: renderer.domElement.width,
      height: renderer.domElement.height,
    };
  },
};

if (!isCapture) {
  window.addEventListener("resize", () => {
    const w = stage.clientWidth || 1080;
    const h = stage.clientHeight || 1920;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
  });

  const playBtn = document.getElementById("play-btn");
  const scrubber = document.getElementById("scrubber");
  playBtn.addEventListener("click", () => {
    playing = !playing;
    playBtn.textContent = playing ? "Pause" : "Play";
    lastReal = performance.now();
  });
  scrubber.addEventListener("input", (e) => {
    playing = false;
    playBtn.textContent = "Play";
    renderAt(parseFloat(e.target.value));
  });

  function loop(now) {
    if (playing) {
      const dt = (now - lastReal) / 1000;
      lastReal = now;
      const next = currentTime + dt;
      renderAt(next > timeline.dur ? 0 : next);
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

// Render initial frame synchronously so readiness checks succeed cleanly
renderAt(0);
