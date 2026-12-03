import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import cues from './cue_map.json';
import { buildEnvironment } from './environment.js';
import { buildXRayMachine } from './machine.js';
import { applyTimeline } from './timeline.js';

function init() {
  const params = new URLSearchParams(location.search);
  const captureMode = params.get('capture') === '1';
  const noSubs = params.get('nosubs') === '1';
  let activeLang = params.get('lang') === 'ml' ? 'ml' : 'en';

  if (captureMode) document.body.classList.add('capture-mode');
  if (noSubs) document.body.classList.add('nosubs');

  const canvas = document.getElementById('webgl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(captureMode ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1080 / 1920, 0.1, 40);

  const env = buildEnvironment(scene);
  const machine = buildXRayMachine(env.turntableGroup);

  // HalfFloatType 4x MSAA post-processing composer
  const rt = new THREE.WebGLRenderTarget(1080, 1920, {
    type: THREE.HalfFloatType,
    samples: 4,
  });
  const composer = new EffectComposer(renderer, rt);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1080, 1920), 0.19, 0.28, 0.94);
  const outputPass = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);

  function resize() {
    const w = captureMode ? 1080 : window.innerWidth;
    const h = captureMode ? 1920 : window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  const hudStageEl = document.getElementById('hud-stage');
  const hudStatusEl = document.getElementById('hud-status');
  const subtitleEl = noSubs ? null : (document.getElementById('subtitle-pill') || document.getElementById('subtitle-text'));

  function setTime(t) {
    applyTimeline(t, activeLang, cues, {
      camera,
      env,
      machine,
      hudStageEl,
      hudStatusEl,
      subtitleEl,
    });
    composer.render();
  }

  window.__brandXray = {
    setTime,
    setLang: (l) => {
      activeLang = l === 'ml' ? 'ml' : 'en';
    },
    duration: cues.dur,
  };

  setTime(0);

  // Interactive browser preview controls
  if (!captureMode) {
    const btnPlay = document.getElementById('btn-play');
    const btnLang = document.getElementById('btn-lang');
    const scrub = document.getElementById('scrubber') || document.getElementById('scrub');
    const readout = document.getElementById('time-readout');

    let audio = new Audio(`./out/mix_${activeLang}.wav`);
    let playing = false;

    if (btnLang) {
      btnLang.textContent = `Lang: ${activeLang.toUpperCase()}`;
      btnLang.onclick = () => {
        const wasPlaying = playing;
        audio.pause();
        playing = false;
        activeLang = activeLang === 'en' ? 'ml' : 'en';
        btnLang.textContent = `Lang: ${activeLang.toUpperCase()}`;
        audio = new Audio(`./out/mix_${activeLang}.wav`);
        setTime(parseFloat(scrub.value));
        if (wasPlaying) {
          audio.currentTime = parseFloat(scrub.value);
          audio.play().catch(() => {});
          playing = true;
        }
      };
    }

    btnPlay.onclick = () => {
      if (playing) {
        audio.pause();
        playing = false;
        btnPlay.textContent = 'Play';
      } else {
        if (audio.ended || audio.currentTime >= cues.dur - 0.05) audio.currentTime = 0;
        audio.play().catch(() => {});
        playing = true;
        btnPlay.textContent = 'Pause';
      }
    };

    scrub.oninput = () => {
      const t = parseFloat(scrub.value);
      audio.currentTime = t;
      readout.textContent = `${t.toFixed(2)}s`;
      setTime(t);
    };

    function loop() {
      if (playing) {
        const cur = Math.min(cues.dur, audio.currentTime);
        scrub.value = String(cur);
        readout.textContent = `${cur.toFixed(2)}s`;
        setTime(cur);
        if (audio.ended) {
          playing = false;
          btnPlay.textContent = 'Replay';
        }
      }
      requestAnimationFrame(loop);
    }
    loop();
  }
}

init();
