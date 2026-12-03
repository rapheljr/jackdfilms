import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

import { createEnvironment } from "./environment.js";
import { createSawStopModels } from "./models.js";
import { createVfxSystem } from "./vfx.js";
import { DURATION, applyTimeline } from "./timeline.js";

const params = new URLSearchParams(window.location.search);
const isCaptureMode = params.get("capture") === "1";
const noSubs = params.get("nosubs") === "1";

if (isCaptureMode) {
  document.body.classList.add("capture-mode");
}
if (noSubs) {
  document.body.classList.add("no-subs");
}

const stage = document.getElementById("stage");
const subtitleEl = document.getElementById("subtitle");
const playBtn = document.getElementById("play-btn");
const muteBtn = document.getElementById("mute-btn");
const scrubber = document.getElementById("scrubber");
const timecode = document.getElementById("timecode");
const voAudio = document.getElementById("vo-audio");

const getStageSize = () => {
  if (isCaptureMode) {
    return { width: 1080, height: 1920 };
  }
  const rect = stage.getBoundingClientRect();
  return {
    width: Math.max(360, Math.round(rect.width)),
    height: Math.max(640, Math.round(rect.height)),
  };
};

const { width, height } = getStageSize();

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(isCaptureMode ? 1 : Math.min(window.devicePixelRatio, 2));
renderer.setSize(width, height, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.insertBefore(renderer.domElement, stage.firstChild);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, width / height, 0.05, 50);

const env = createEnvironment(scene, renderer);
const models = createSawStopModels(scene);
const vfx = createVfxSystem(scene);

// MSAA-enabled half-float composer for crisp PBR + selective HDR bloom (>1.35 luminance only)
const renderTarget = new THREE.WebGLRenderTarget(width, height, {
  type: THREE.HalfFloatType,
  samples: 4,
});
const composer = new EffectComposer(renderer, renderTarget);
composer.setPixelRatio(isCaptureMode ? 1 : Math.min(window.devicePixelRatio, 2));
composer.setSize(width, height);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.16, 0.2, 1.85);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

let currentTime = 0;
let playing = !isCaptureMode;

function renderAt(t) {
  currentTime = Math.max(0, Math.min(DURATION, t));
  applyTimeline(currentTime, { camera, models, vfx, env, subtitleEl });
  composer.render();

  if (!isCaptureMode) {
    scrubber.value = currentTime.toFixed(2);
    timecode.textContent = `${currentTime.toFixed(2).padStart(5, "0")}s`;
  }
}

// Initial Frame 0 cover render
renderAt(0);

// Interactive controls + synced Web audio playback
function syncAudioToTime(t) {
  if (!voAudio || isCaptureMode) return;
  if (Math.abs(voAudio.currentTime - t) > 0.12) {
    voAudio.currentTime = t;
  }
}

if (voAudio && !isCaptureMode) {
  voAudio.muted = true;
}

playBtn?.addEventListener("click", () => {
  playing = !playing;
  playBtn.textContent = playing ? "Pause" : "Play";
  if (voAudio) {
    if (playing) {
      voAudio.muted = false;
      if (muteBtn) muteBtn.textContent = "Mute";
      syncAudioToTime(currentTime);
      voAudio.play().catch(() => {});
    } else {
      voAudio.pause();
    }
  }
});

muteBtn?.addEventListener("click", () => {
  if (!voAudio) return;
  voAudio.muted = !voAudio.muted;
  muteBtn.textContent = voAudio.muted ? "Unmute" : "Mute";
  if (!voAudio.muted && playing) {
    syncAudioToTime(currentTime);
    voAudio.play().catch(() => {});
  }
});

scrubber?.addEventListener("input", (e) => {
  playing = false;
  playBtn.textContent = "Play";
  const t = parseFloat(e.target.value);
  if (voAudio) {
    voAudio.pause();
    voAudio.currentTime = t;
  }
  renderAt(t);
});

window.addEventListener("resize", () => {
  if (isCaptureMode) return;
  const size = getStageSize();
  camera.aspect = size.width / size.height;
  camera.updateProjectionMatrix();
  renderer.setSize(size.width, size.height, false);
  composer.setSize(size.width, size.height);
  renderAt(currentTime);
});

// Deterministic animation / Playwright capture API
window.__sawstop = {
  getDuration: () => DURATION,
  setTime: (t) => {
    playing = false;
    renderAt(t);
  },
  getState: () => ({
    time: currentTime,
    width: renderer.domElement.width,
    height: renderer.domElement.height,
    subtitle: subtitleEl.textContent,
    bladeAngle: models.blade.group.rotation.z,
    cutawayOpen: models.table.frontCutawayGroup.visible,
    padlockVisible: vfx.padlock.visible,
  }),
};

if (!isCaptureMode) {
  const timer = new THREE.Timer();
  timer.connect(document);

  renderer.setAnimationLoop(() => {
    timer.update();
    if (playing) {
      let next = currentTime + timer.getDelta();
      if (next > DURATION) {
        next = 0;
        syncAudioToTime(0);
      }
      renderAt(next);
    }
  });
}
