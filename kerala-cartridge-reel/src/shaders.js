import * as THREE from 'three';

export function createGasGlowMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalView;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        float n = noise(vUv * 8.0 - vec2(uTime * 5.0, uTime * 2.0));
        float n2 = noise(vUv * 16.0 + vec2(uTime * 3.0, -uTime * 4.0));
        float fbm = n * 0.65 + n2 * 0.35;
        float core = pow(max(0.0, vNormalView.z), 0.7);
        float alpha = uIntensity * 0.52 * core * (0.45 + 0.55 * fbm);
        vec3 col = mix(vec3(1.1, 0.32, 0.04), vec3(1.45, 0.88, 0.22), clamp(fbm + core * 0.35, 0.0, 1.0));
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
  });
}

export function createShockwaveMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float ring = smoothstep(0.18, 0.0, abs(r - (0.25 + uProgress * 0.72)));
        float alpha = ring * uOpacity * (1.0 - uProgress);
        vec3 col = mix(vec3(2.2, 0.95, 0.32), vec3(2.6, 2.2, 1.6), ring);
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
  });
}
