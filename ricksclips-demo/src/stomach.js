import * as THREE from "three";

/**
 * Builds the 3D Cutaway Stomach Chamber shown during the fly-through (4.5s - 10.0s):
 * - Earth 1G mode (4.5s - 7.1s): liquid settled cleanly at bottom, gas bubbles rising out top
 * - Zero-G mode (7.1s - 10.0s): liquid & bubbles swirling together in floating green foam
 */

function createStatusBadge() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.46, 0.125, 1);

  let prev = "";
  function setMode(mode) {
    if (mode === prev) return;
    prev = mode;
    ctx.clearRect(0, 0, 512, 140);
    const isZeroG = mode === "zerog";
    ctx.fillStyle = "rgba(10, 14, 22, 0.92)";
    ctx.beginPath();
    ctx.roundRect(16, 16, 480, 108, 24);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = isZeroG ? "#ff3b4e" : "#2be3ff";
    ctx.stroke();

    ctx.fillStyle = isZeroG ? "#ff5263" : "#42ebff";
    ctx.font = "900 46px Inter, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isZeroG ? "ZERO-G: MIXED!" : "EARTH 1G: BURP", 256, 72);
    tex.needsUpdate = true;
  }

  setMode("earth");
  return { sprite, setMode };
}

export function createStomachCutaway(scene) {
  const group = new THREE.Group();
  group.visible = false;

  // Translucent cutaway stomach outer ring + dark medical backdrop
  const backDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 48),
    new THREE.MeshBasicMaterial({ color: 0x1e111a }),
  );
  backDisc.position.z = -0.02;
  group.add(backDisc);

  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.022, 16, 48),
    new THREE.MeshStandardMaterial({
      color: 0xff9f40,
      emissive: 0xff6a1a,
      emissiveIntensity: 0.4,
      roughness: 0.35,
    }),
  );
  group.add(rimRing);

  // Earth-gravity liquid pool (sits in lower half of stomach circle)
  const poolMat = new THREE.MeshStandardMaterial({
    color: 0x45e880,
    emissive: 0x19a64c,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    transparent: true,
    opacity: 0.9,
  });
  const liquidPool = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 40, Math.PI, Math.PI),
    poolMat,
  );
  liquidPool.position.set(0, -0.02, 0.01);
  group.add(liquidPool);

  // Glowing gravity arrow pointing down (visible in Earth 1G mode)
  const gravArrow = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.14, 0.02),
    new THREE.MeshBasicMaterial({ color: 0x3ce8ff }),
  );
  stem.position.y = 0.04;
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.045, 0.07, 4),
    new THREE.MeshBasicMaterial({ color: 0x3ce8ff }),
  );
  tip.rotation.z = Math.PI;
  tip.rotation.y = Math.PI / 4;
  tip.position.y = -0.05;
  gravArrow.add(stem, tip);
  gravArrow.position.set(0.21, -0.08, 0.04);
  group.add(gravArrow);

  // 26 Soda liquid + gas bubble spheres inside chamber
  const bubbles = [];
  const gasGeo = new THREE.SphereGeometry(0.022, 14, 14);
  const foamGeo = new THREE.SphereGeometry(0.038, 16, 16);
  const gasMat = new THREE.MeshBasicMaterial({ color: 0xe6ffff });
  const foamMat = new THREE.MeshStandardMaterial({
    color: 0x52f28a,
    emissive: 0x1cb854,
    emissiveIntensity: 0.45,
    roughness: 0.18,
  });

  for (let i = 0; i < 26; i++) {
    const isFoam = i % 2 === 0;
    const m = new THREE.Mesh(isFoam ? foamGeo : gasGeo, isFoam ? foamMat : gasMat);
    m.position.z = 0.03;
    group.add(m);
    bubbles.push({
      mesh: m,
      isFoam,
      phase: (i / 26) * Math.PI * 2,
      radius: 0.05 + ((i * 19) % 10) * 0.019,
      speed: 1.6 + (i % 5) * 0.35,
    });
  }

  // Foam jet burst particles for 11.8s-13.2s rocket-burp payoff
  const jetGroup = new THREE.Group();
  const jetParticles = [];
  const jetGeo = new THREE.SphereGeometry(0.035, 12, 12);
  for (let i = 0; i < 30; i++) {
    const m = new THREE.Mesh(jetGeo, i % 3 === 0 ? gasMat : foamMat);
    m.visible = false;
    jetGroup.add(m);
    jetParticles.push({
      mesh: m,
      speed: 1.6 + ((i * 23) % 10) * 0.25,
      spreadY: (((i * 37) % 10) - 4.5) * 0.11,
      spreadZ: (((i * 13) % 10) - 4.5) * 0.08,
      delay: (i % 6) * 0.06,
    });
  }
  scene.add(jetGroup);

  const badge = createStatusBadge();
  badge.sprite.position.set(0, 0.41, 0.08);
  group.add(badge.sprite);

  scene.add(group);

  return {
    group,
    liquidPool,
    gravArrow,
    bubbles,
    badge,
    jetGroup,
    jetParticles,
  };
}
