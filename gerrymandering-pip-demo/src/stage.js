// Vertical 1080x1920 Blob Simulation stage: renderer, post-processing, warm tabletop lights, floor & matte paper board.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makePost } from './post.js';
import { PALETTE } from './palette.js';

export const W = 1080;
export const H = 1920;

export function makeStage({ fov = 36, ssaa = 1, ao = true, bg = PALETTE.floor, fog = [18, 65] } = {}) {
  const canvas = document.getElementById('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(ssaa);
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  scene.fog = new THREE.Fog(PALETTE.haze, fog[0], fog[1]);

  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 150);
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.36;

  // Warm key, sky fill, back rim — matches pip-simulation/demo/stage.js
  const key = new THREE.DirectionalLight(PALETTE.light, 2.1);
  key.position.set(11, 22, 13);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -14;
  key.shadow.camera.right = 14;
  key.shadow.camera.top = 14;
  key.shadow.camera.bottom = -14;
  key.shadow.camera.near = 2;
  key.shadow.camera.far = 55;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  scene.add(key);

  scene.add(new THREE.HemisphereLight('#FFF9EE', PALETTE.haze, 0.44));
  const rim = new THREE.DirectionalLight('#FFF5E0', 0.34);
  rim.position.set(-14, 10, -16);
  scene.add(rim);

  const post = makePost(renderer, scene, camera, W, H, {
    ssaa,
    ao,
    aoRadius: 0.28,
    aoScale: 2.2,
    aoAmt: 0.72,
  });
  post.vig.uniforms.amt.value = 0.24;
  post.vig.uniforms.warm.value = 0.06;
  post.vig.uniforms.contrast.value = 0.05;
  post.bloom.strength = 0.10;

  return { renderer, scene, camera, post };
}

export function makeFloor(scene) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ color: PALETTE.floor, roughness: 0.96, metalness: 0 })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = -0.34;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

export function makeBoard(scene, halfX = 6.9, halfZ = 8.4) {
  const g = new RoundedBoxGeometry(halfX * 2, 0.34, halfZ * 2, 3, 0.14);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) - 0.17);
  g.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({ color: PALETTE.boardEdge, roughness: 0.9, metalness: 0 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNorm;');
    s.vertexShader = s.vertexShader.replace(
      '#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vWNorm = normalize(mat3(modelMatrix) * objectNormal);'
    );
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNorm;');
    s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      vec2 p = vWPos.xz;
      float minor = 1.0 - min(
        smoothstep(0.0, 0.015, abs(fract(p.x / 1.12 + 0.5) - 0.5)),
        smoothstep(0.0, 0.015, abs(fract(p.y / 1.12 + 0.5) - 0.5))
      );
      float major = 1.0 - min(
        smoothstep(0.0, 0.022, abs(fract(p.x / 2.24 + 0.5) - 0.5)),
        smoothstep(0.0, 0.022, abs(fract(p.y / 2.24 + 0.5) - 0.5))
      );
      float grain = fract(sin(dot(floor(p * 30.0), vec2(12.9898, 78.233))) * 43758.5453) * 0.014 - 0.007;
      vec3 topC = mix(vec3(0.925, 0.902, 0.855) + grain, vec3(0.878, 0.843, 0.780), minor * 0.35);
      topC = mix(topC, vec3(0.827, 0.776, 0.694), major * 0.45);
      diffuseColor.rgb = mix(diffuseColor.rgb, topC, smoothstep(0.4, 0.8, vWNorm.y));`
    );
  };

  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  scene.add(mesh);
  return mesh;
}
