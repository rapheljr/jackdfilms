import * as THREE from 'three';

export function createWaterShaderMaterial({
  deepColor = 0x125a7a,
  shallowColor = 0x3ba8b8,
  foamColor = 0xe8fbff,
  speed = 1.4,
  opacity = 0.88,
} = {}) {
  return new THREE.ShaderMaterial({
    transparent: opacity < 1.0,
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(deepColor) },
      uShallow: { value: new THREE.Color(shallowColor) },
      uFoam: { value: new THREE.Color(foamColor) },
      uSpeed: { value: speed },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpeed;
      varying vec2 vUv;
      varying float vWave;
      void main() {
        vUv = uv;
        vec3 p = position;
        float w = sin(p.x * 2.6 + uTime * uSpeed * 2.0) * 0.045
                + cos(p.z * 3.1 - uTime * uSpeed * 1.6) * 0.035;
        p.y += w;
        vWave = w;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpeed;
      uniform float uOpacity;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uFoam;
      varying vec2 vUv;
      varying float vWave;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }

      void main() {
        float n1 = noise(vUv * 12.0 + vec2(uTime * uSpeed * 0.5, uTime * uSpeed * 0.3));
        float n2 = noise(vUv * 24.0 - vec2(uTime * uSpeed * 0.7, 0.0));
        float ripple = n1 * 0.6 + n2 * 0.4;
        vec3 col = mix(uDeep, uShallow, clamp(ripple + vWave * 6.0, 0.0, 1.0));
        float crest = smoothstep(0.68, 0.86, ripple + vWave * 4.0);
        col = mix(col, uFoam, crest * 0.75);
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
}

export function createFireShaderMaterial({ speed = 2.4, intensity = 1.25 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uSpeed: { value: speed },
      uIntensity: { value: intensity },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpeed;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.x += sin(uv.y * 5.0 - uTime * uSpeed * 4.0) * 0.08 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSpeed;
      uniform float uIntensity;
      varying vec2 vUv;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }

      void main() {
        float xDist = abs(vUv.x - 0.5) * 2.0;
        float shape = smoothstep(1.0 - vUv.y * 0.78, 0.08, xDist) * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
        float fbm = noise(vec2(vUv.x * 5.0, vUv.y * 6.0 - uTime * uSpeed * 2.6)) * 0.65
                  + noise(vec2(vUv.x * 11.0, vUv.y * 12.0 - uTime * uSpeed * 4.1)) * 0.35;
        float alpha = clamp(shape * (0.65 + 0.95 * fbm), 0.0, 1.0);
        vec3 outerFlame = vec3(0.96, 0.24, 0.04);
        vec3 innerFlame = vec3(1.15, 0.85, 0.14);
        vec3 col = mix(outerFlame, innerFlame, clamp(vUv.y * 0.45 + fbm * 0.65, 0.0, 1.0));
        gl_FragColor = vec4(col * uIntensity, alpha);
      }
    `,
  });
}
