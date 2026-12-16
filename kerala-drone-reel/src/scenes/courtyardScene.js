import * as THREE from "three";
import {
  addCartoonMesh,
  createCaneWeaveTexture,
  createGrassGroundTexture,
  createLateriteWallTexture,
  createMangaloreTileTexture,
  createPaverPatioTexture,
  createTeakPicnicTexture,
  createToonMat,
  createTxScreenTexture,
  createWallPlasterTexture,
  makeRng,
  roundedBox,
} from "../toon.js";

function buildCoconutPalm(height = 4.6, seed = 1) {
  const rng = makeRng(seed);
  const g = new THREE.Group();
  const trunkMat = createToonMat(0x8b6748, { roughness: 0.9 });
  const leafMat = createToonMat(0x3b8e3e, { roughness: 0.75 });
  const segs = 7;
  let cx = 0;
  let cy = 0;
  const lean = (rng() - 0.5) * 0.45;
  for (let i = 0; i < segs; i++) {
    const sh = height / segs;
    const r0 = 0.14 * (1 - i * 0.08);
    const r1 = 0.12 * (1 - i * 0.08);
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, sh + 0.06, 8), trunkMat);
    const xOff = Math.sin((i / segs) * 1.1) * lean;
    seg.position.set(xOff, cy + sh * 0.5, 0);
    seg.rotation.z = -lean * 0.25;
    seg.castShadow = true;
    g.add(seg);
    cx = xOff;
    cy += sh;
  }
  const crown = new THREE.Group();
  crown.position.set(cx, cy, 0);
  g.add(crown);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const frond = new THREE.Mesh(roundedBox(0.24, 0.05, 1.35, 0.02), leafMat);
    frond.position.set(Math.cos(a) * 0.62, -0.05, Math.sin(a) * 0.62);
    frond.rotation.y = -a + Math.PI * 0.5;
    frond.rotation.x = 0.35;
    frond.castShadow = true;
    crown.add(frond);
  }
  return { group: g, crown };
}

function buildBroadleafTree(scale = 1.0) {
  const g = new THREE.Group();
  const trunk = addCartoonMesh(g, new THREE.CylinderGeometry(0.18 * scale, 0.25 * scale, 2.0 * scale, 10), 0x7b5539, {
    outline: 0.015,
  });
  trunk.position.y = 1.0 * scale;
  const cols = [0x4c9e3f, 0x5fb34a, 0x3e8935];
  const puffs = [
    [0, 2.55, 0, 1.15],
    [-0.68, 2.25, 0.32, 0.78],
    [0.65, 2.30, -0.25, 0.82],
    [0.12, 3.05, 0.22, 0.76],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [px, py, pz, r] = puffs[i];
    const m = addCartoonMesh(g, new THREE.SphereGeometry(r * scale, 14, 10), cols[i % cols.length], {
      outline: 0.016,
      matOpts: { roughness: 0.85 },
    });
    m.position.set(px * scale, py * scale, pz * scale);
  }
  return g;
}

export function createCourtyardScene(parentScene) {
  const root = new THREE.Group();
  parentScene.add(root);

  // Sunlit Sky Dome (smooth daylight gradient!)
  const skyGeo = new THREE.SphereGeometry(95, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x52a6eb) },
      uHoriz: { value: new THREE.Color(0xbce4fb) },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uHoriz;
      varying vec3 vPos;
      void main() {
        float h = clamp((vPos.y + 8.0) / 55.0, 0.0, 1.0);
        gl_FragColor = vec4(mix(uHoriz, uTop, pow(h, 0.72)), 1.0);
      }
    `,
  });
  root.add(new THREE.Mesh(skyGeo, skyMat));

  // Sun Key + Warm Fill Lights
  const hemi = new THREE.HemisphereLight(0xcbe8ff, 0x7cb456, 0.92);
  root.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff4d9, 2.15);
  sun.position.set(7.5, 13.5, 8.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 36;
  const d = 6.5;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.025;
  root.add(sun);

  const rimLight = new THREE.DirectionalLight(0x98d4ff, 0.45);
  rimLight.position.set(-8, 5, -7);
  root.add(rimLight);

  // Patio level at y = -0.85 so picnic table surface sits cleanly at y = 0.0!
  const PATIO_Y = -0.85;

  // Tropical Kerala lawn ground
  const grassTex = createGrassGroundTexture();
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(75, 75),
    createToonMat(0xffffff, { map: grassTex, roughness: 0.92, metalness: 0 })
  );
  lawn.rotation.x = -Math.PI * 0.5;
  lawn.position.y = PATIO_Y - 0.015;
  lawn.receiveShadow = true;
  root.add(lawn);

  // Instanced Wispy Clustered Grass Blades (720 thin tapered blades instead of chunky cones!)
  const tuftGeo = new THREE.ConeGeometry(0.018, 0.16, 3);
  const tuftMat = createToonMat(0x63b23b, { roughness: 0.88 });
  const tuftCount = 720;
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  const dummy = new THREE.Object3D();
  const tRng = makeRng(552);
  for (let i = 0; i < tuftCount; i++) {
    const clusterX = Math.floor(i / 3) * 1.0;
    const gx = ((tRng() - 0.5) * 18) + Math.sin(clusterX) * 0.08;
    const gz = -2.1 - tRng() * 9.5;
    dummy.position.set(gx, PATIO_Y + 0.06, gz);
    dummy.rotation.set((tRng() - 0.5) * 0.45, tRng() * Math.PI * 2, (tRng() - 0.5) * 0.45);
    const s = 0.75 + tRng() * 0.75;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    tufts.setMatrixAt(i, dummy.matrix);
  }
  root.add(tufts);

  // Interlocking Terracotta Brick Patio under the picnic table
  const paverTex = createPaverPatioTexture();
  const patio = addCartoonMesh(root, roundedBox(4.8, 0.06, 4.2, 0.02), 0xffffff, {
    outline: 0,
    matOpts: { map: paverTex, roughness: 0.86 },
  });
  patio.position.set(0, PATIO_Y, 0.2);

  // Hero Teak Garden Picnic Table (top surface sits at y = 0.0!)
  const tableGroup = new THREE.Group();
  root.add(tableGroup);
  const teakTex = createTeakPicnicTexture();
  const teakMatOpts = { map: teakTex, roughness: 0.72, metalness: 0.03 };

  const tableTop = addCartoonMesh(tableGroup, roundedBox(2.55, 0.08, 1.72, 0.025), 0xffffff, {
    outline: 0.010,
    matOpts: teakMatOpts,
  });
  tableTop.position.set(0, -0.04, 0);

  // Under-table cross aprons & A-frame legs down to PATIO_Y
  for (const sx of [-0.95, 0.95]) {
    for (const dir of [-1, 1]) {
      const leg = addCartoonMesh(tableGroup, roundedBox(0.11, 0.94, 0.12, 0.02), 0xb87b45, {
        outline: 0.008,
        matOpts: { roughness: 0.76 },
      });
      leg.position.set(sx, PATIO_Y + 0.42, dir * 0.36);
      leg.rotation.x = -dir * 0.44;
    }
    const cross = addCartoonMesh(tableGroup, roundedBox(0.10, 0.10, 1.75, 0.02), 0xa86e3b, {
      outline: 0.008,
    });
    cross.position.set(sx, PATIO_Y + 0.28, 0);
  }
  // Bench planks on front & back of picnic table
  for (const bz of [-1.05, 1.05]) {
    const bench = addCartoonMesh(tableGroup, roundedBox(2.48, 0.065, 0.36, 0.02), 0xffffff, {
      outline: 0.009,
      matOpts: teakMatOpts,
    });
    bench.position.set(0, PATIO_Y + 0.43, bz);
  }

  // Two Kerala Teak & Woven Cane Veranda Armchairs (ചാരുക്കസേര) with terracotta cushion pads
  const caneTex = createCaneWeaveTexture();
  for (const [cx, cz, ry] of [[-1.65, -2.55, 0.45], [-0.45, -2.75, -0.22]]) {
    const ch = new THREE.Group();
    ch.position.set(cx, PATIO_Y, cz);
    ch.rotation.y = ry;
    root.add(ch);
    // Dark teak frame + warm terracotta cushion pad
    addCartoonMesh(ch, roundedBox(0.62, 0.06, 0.56, 0.02), 0x6e4225, { outline: 0.008 }).position.y = 0.40;
    addCartoonMesh(ch, roundedBox(0.54, 0.065, 0.48, 0.03), 0xc7523a, { outline: 0.008 }).position.set(0, 0.455, 0.02);
    // Framed woven cane backrest panel (cleanly angled without tilting legs!)
    const backGrp = new THREE.Group();
    backGrp.position.set(0, 0.42, -0.25);
    backGrp.rotation.x = -0.14;
    ch.add(backGrp);
    addCartoonMesh(backGrp, roundedBox(0.58, 0.72, 0.055, 0.015), 0x6e4225, { outline: 0.009 }).position.y = 0.36;
    const canePanel = addCartoonMesh(backGrp, roundedBox(0.46, 0.56, 0.062, 0.01), 0xffffff, {
      outline: 0.004,
      matOpts: { map: caneTex, roughness: 0.78 },
    });
    canePanel.position.y = 0.38;
    // Wide teak curved armrests & turned legs
    for (const ax of [-0.30, 0.30]) {
      const arm = addCartoonMesh(ch, roundedBox(0.10, 0.04, 0.64, 0.015), 0x7c4c2c, { outline: 0.008 });
      arm.position.set(ax, 0.60, -0.02);
      const frontLeg = addCartoonMesh(ch, new THREE.CylinderGeometry(0.032, 0.024, 0.60, 10), 0x5c361d, { outline: 0.006 });
      frontLeg.position.set(ax * 0.92, 0.30, 0.22);
      const rearLeg = addCartoonMesh(ch, new THREE.CylinderGeometry(0.032, 0.024, 0.44, 10), 0x5c361d, { outline: 0.006 });
      rearLeg.position.set(ax * 0.92, 0.22, -0.22);
    }
  }

  // Authentic Kerala Tulasi Thara (തുളസിത്തറ stepped planter pedestal) + Brass Uruli bowl on patio!
  const tulasi = new THREE.Group();
  tulasi.position.set(-2.25, PATIO_Y, -1.65);
  root.add(tulasi);
  addCartoonMesh(tulasi, roundedBox(0.56, 0.14, 0.56, 0.02), 0xd8c8af, { outline: 0.010 }).position.y = 0.07;
  addCartoonMesh(tulasi, roundedBox(0.42, 0.52, 0.42, 0.02), 0xc75c3e, { outline: 0.010 }).position.y = 0.38;
  addCartoonMesh(tulasi, roundedBox(0.50, 0.08, 0.50, 0.02), 0xefe3ce, { outline: 0.009 }).position.y = 0.66;
  addCartoonMesh(tulasi, new THREE.SphereGeometry(0.24, 12, 10), 0x4ca640, { outline: 0.010 }).position.y = 0.85;
  addCartoonMesh(tulasi, new THREE.SphereGeometry(0.16, 10, 8), 0x5fc24e, { outline: 0.008 }).position.set(0.08, 0.96, 0.05);

  // Brass Uruli bowl + Terracotta pot beside patio
  addCartoonMesh(root, new THREE.CylinderGeometry(0.26, 0.16, 0.16, 18), 0xd9a134, {
    outline: 0.009,
    matOpts: { roughness: 0.28, metalness: 0.68 },
  }).position.set(-2.28, PATIO_Y + 0.09, -0.78);
  addCartoonMesh(root, new THREE.CylinderGeometry(0.22, 0.22, 0.02, 16), 0x5fb8d9, {
    outline: 0,
    matOpts: { roughness: 0.15, metalness: 0.2 },
  }).position.set(-2.28, PATIO_Y + 0.16, -0.78);

  // Kerala Plastered & Laterite Compound Wall (മതിൽ) with pillared bays & tile coping
  const compoundWall = new THREE.Group();
  root.add(compoundWall);
  const lateriteTex = createLateriteWallTexture();
  const wallSpan = addCartoonMesh(compoundWall, roundedBox(22, 1.55, 0.28, 0.02), 0xffffff, {
    outline: 0.018,
    matOpts: { map: lateriteTex, roughness: 0.88 },
  });
  wallSpan.position.set(0, PATIO_Y + 0.78, -6.4);

  const wallCoping = addCartoonMesh(compoundWall, roundedBox(22.2, 0.12, 0.38, 0.02), 0xc45334, {
    outline: 0.012,
    matOpts: { roughness: 0.75 },
  });
  wallCoping.position.set(0, PATIO_Y + 1.58, -6.4);

  for (let px = -9; px <= 9; px += 3.0) {
    const pillar = addCartoonMesh(compoundWall, roundedBox(0.46, 1.82, 0.42, 0.03), 0xefe3ce, {
      outline: 0.014,
      matOpts: { roughness: 0.86 },
    });
    pillar.position.set(px, PATIO_Y + 0.91, -6.4);
    addCartoonMesh(compoundWall, roundedBox(0.56, 0.12, 0.52, 0.02), 0xc45334, { outline: 0.010 }).position.set(
      px,
      PATIO_Y + 1.85,
      -6.4
    );
  }

  // Sunlit Kerala Courtyard House (behind fence / right side, visible in wide & hero angles!)
  const house = new THREE.Group();
  house.position.set(-0.2, PATIO_Y, -9.2);
  root.add(house);

  const plasterTex = createWallPlasterTexture("#efe1c6");
  const wallMatOpts = { map: plasterTex, roughness: 0.86 };
  const body = addCartoonMesh(house, roundedBox(6.8, 3.1, 3.8, 0.06), 0xffffff, {
    outline: 0.025,
    matOpts: wallMatOpts,
  });
  body.position.y = 1.55;

  // Teal/blue Kerala front door + white-mullioned windows + outdoor AC compressor unit
  const door = addCartoonMesh(house, roundedBox(0.95, 1.95, 0.14, 0.03), 0x406c8f, { outline: 0.016 });
  door.position.set(-1.35, 1.0, 1.88);
  for (const wx of [0.65, 2.05]) {
    const winFrame = addCartoonMesh(house, roundedBox(0.96, 1.08, 0.14, 0.03), 0xf6f3ea, { outline: 0.014 });
    winFrame.position.set(wx, 1.55, 1.88);
    const pane = addCartoonMesh(house, roundedBox(0.76, 0.88, 0.16, 0.02), 0x7cb8e0, {
      outline: 0,
      matOpts: { roughness: 0.25 },
    });
    pane.position.set(wx, 1.55, 1.89);
    // Crisp window mullion crossbars
    addCartoonMesh(house, roundedBox(0.82, 0.06, 0.18, 0.01), 0xf6f3ea, { outline: 0 }).position.set(wx, 1.55, 1.90);
    addCartoonMesh(house, roundedBox(0.06, 0.92, 0.18, 0.01), 0xf6f3ea, { outline: 0 }).position.set(wx, 1.55, 1.90);
  }
  const acUnit = addCartoonMesh(house, roundedBox(0.78, 0.58, 0.36, 0.04), 0xcfd6e0, { outline: 0.012 });
  acUnit.position.set(-2.75, 0.88, 2.04);
  const acFan = addCartoonMesh(house, new THREE.CylinderGeometry(0.19, 0.19, 0.38, 16), 0x262c38, { outline: 0.005 });
  acFan.rotation.x = Math.PI * 0.5;
  acFan.position.set(-2.82, 0.88, 2.05);

  // Mangalore Terracotta Sloped Gable Roof
  const roofTex = createMangaloreTileTexture();
  const roofMatOpts = { map: roofTex, roughness: 0.72 };
  const roofL = addCartoonMesh(house, roundedBox(7.4, 0.18, 2.65, 0.04), 0xffffff, {
    outline: 0.022,
    matOpts: roofMatOpts,
  });
  roofL.position.set(0, 3.55, 0.95);
  roofL.rotation.x = 0.42;
  const roofR = addCartoonMesh(house, roundedBox(7.4, 0.18, 2.65, 0.04), 0xffffff, {
    outline: 0.022,
    matOpts: roofMatOpts,
  });
  roofR.position.set(0, 3.55, -0.95);
  roofR.rotation.x = -0.42;

  // Coconut Palms & Tropical Broadleaf Trees + Western Ghats Hills
  const palms = [];
  for (const [px, pz, h, s] of [[-5.6, -7.8, 5.2, 11], [5.8, -8.5, 4.9, 23], [7.8, -5.5, 5.4, 37]]) {
    const p = buildCoconutPalm(h, s);
    p.group.position.set(px, PATIO_Y, pz);
    root.add(p.group);
    palms.push(p);
  }
  for (const [tx, tz, sc] of [[-5.2, -5.0, 1.1], [4.6, -5.6, 1.15]]) {
    const t = buildBroadleafTree(sc);
    t.position.set(tx, PATIO_Y, tz);
    root.add(t);
  }

  // Distant Western Ghats Hills + Fluffy Clouds
  const hillMat = createToonMat(0x74b383, { roughness: 0.95 });
  for (const [hx, hz, rx, ry] of [[-12, -30, 16, 4.8], [6, -34, 20, 6.2], [22, -32, 15, 4.5]]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), hillMat);
    h.scale.set(rx, ry, 7);
    h.position.set(hx, PATIO_Y, hz);
    root.add(h);
  }
  const clouds = [];
  const cloudMat = createToonMat(0xffffff, { roughness: 0.95 });
  for (const [cx, cy, cz] of [[-7, 11.5, -24], [5, 13, -28], [13, 10.5, -22]]) {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    for (const [ox, oy, r] of [[0, 0, 1.35], [-1.2, -0.2, 0.95], [1.2, -0.2, 1.0]]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
      puff.position.set(ox, oy, 0);
      cg.add(puff);
    }
    root.add(cg);
    clouds.push({ cg, baseX: cx });
  }

  // =========================================================================
  // INTERACTIVE STORYTELLING PROPS ON & ABOVE THE PICNIC TABLE
  // =========================================================================

  // A. Detailed RC Radio Transmitter (ergonomic grips, LCD telemetry screen, gimbal bezels, toggle switches!)
  const controllerGroup = new THREE.Group();
  controllerGroup.position.set(-0.32, 0.048, 0.65);
  controllerGroup.rotation.y = 0.20;
  root.add(controllerGroup);

  const txBody = addCartoonMesh(controllerGroup, roundedBox(0.48, 0.088, 0.30, 0.028), 0x3b4352, {
    outline: 0.007,
    matOpts: { roughness: 0.42 },
  });
  for (const gx of [-0.21, 0.21]) {
    const grip = addCartoonMesh(controllerGroup, roundedBox(0.11, 0.095, 0.28, 0.035), 0x2b313e, { outline: 0.005 });
    grip.position.set(gx, -0.004, 0.03);
  }
  const txScreenTex = createTxScreenTexture();
  const txScreen = addCartoonMesh(controllerGroup, roundedBox(0.15, 0.014, 0.085, 0.004), 0xffffff, {
    outline: 0.003,
    matOpts: { map: txScreenTex, roughness: 0.25 },
  });
  txScreen.position.set(0, 0.045, 0.055);

  // Dual brushed-silver gimbal bezel rings + shoulder toggle switches
  for (const sx of [-0.14, 0.14]) {
    const bezel = addCartoonMesh(controllerGroup, new THREE.TorusGeometry(0.048, 0.008, 8, 20), 0x7b8698, {
      outline: 0.003,
      matOpts: { roughness: 0.3, metalness: 0.7 },
    });
    bezel.rotation.x = Math.PI * 0.5;
    bezel.position.set(sx, 0.046, -0.025);
    const sw = addCartoonMesh(controllerGroup, new THREE.CylinderGeometry(0.006, 0.006, 0.035, 8), 0xd4dde8, {
      outline: 0.002,
    });
    sw.position.set(sx * 1.15, 0.058, -0.115);
    sw.rotation.x = -0.35;
  }

  const stickL = addCartoonMesh(controllerGroup, new THREE.CylinderGeometry(0.012, 0.012, 0.085, 8), 0xd8dee9, {
    outline: 0.003,
  });
  stickL.position.set(-0.14, 0.082, -0.025);
  addCartoonMesh(controllerGroup, new THREE.CylinderGeometry(0.024, 0.022, 0.016, 10), 0x5c6678, {
    outline: 0.003,
  }).position.set(-0.14, 0.125, -0.025);

  const stickRPivot = new THREE.Group();
  stickRPivot.position.set(0.14, 0.044, -0.025);
  controllerGroup.add(stickRPivot);
  const stickR = addCartoonMesh(stickRPivot, new THREE.CylinderGeometry(0.012, 0.012, 0.085, 8), 0xd8dee9, {
    outline: 0.003,
  });
  stickR.position.y = 0.042;
  const stickRCap = addCartoonMesh(stickRPivot, new THREE.CylinderGeometry(0.024, 0.022, 0.016, 10), 0xe6882e, {
    outline: 0.003,
  });
  stickRCap.position.y = 0.086;

  // Center folding antenna
  const ant = addCartoonMesh(controllerGroup, new THREE.CylinderGeometry(0.009, 0.011, 0.19, 8), 0x222633, {
    outline: 0.003,
  });
  ant.position.set(0, 0.09, -0.15);
  ant.rotation.x = -0.35;

  // Yellow radio ring pulses above stick + Red Boing Arc (M06)
  const radioRings = [];
  for (let i = 0; i < 3; i++) {
    const rm = new THREE.Mesh(
      new THREE.TorusGeometry(0.09 + i * 0.045, 0.008, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xf6c92d, transparent: true, opacity: 0.85 })
    );
    rm.rotation.x = Math.PI * 0.5;
    rm.position.set(0.14, 0.18 + i * 0.08, -0.025);
    rm.visible = false;
    controllerGroup.add(rm);
    radioRings.push(rm);
  }
  const boingCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.14, 0.14, -0.025),
    new THREE.Vector3(0.28, 0.52, -0.25),
    new THREE.Vector3(0.42, 0.36, -0.52),
  ]);
  const boingArc = new THREE.Mesh(
    new THREE.TubeGeometry(boingCurve, 16, 0.014, 8, false),
    new THREE.MeshBasicMaterial({ color: 0xf03d2e })
  );
  boingArc.visible = false;
  controllerGroup.add(boingArc);

  // Articulated Multi-Finger Brown-Skinned Kerala Hand + Teal-Blue Sleeve Cuff pushing the stick (M06!)
  const handGroup = new THREE.Group();
  handGroup.position.set(0.32, 0.14, 0.16);
  handGroup.visible = false;
  controllerGroup.add(handGroup);
  const sleeve = addCartoonMesh(handGroup, new THREE.CylinderGeometry(0.056, 0.072, 0.54, 14), 0x35749c, {
    outline: 0.006,
  });
  sleeve.rotation.x = Math.PI * 0.42;
  sleeve.rotation.z = 0.25;
  sleeve.position.set(0.16, -0.06, 0.29);
  const cuff = addCartoonMesh(handGroup, new THREE.CylinderGeometry(0.060, 0.060, 0.045, 14), 0x2b5f80, {
    outline: 0.004,
  });
  cuff.rotation.x = Math.PI * 0.42;
  cuff.rotation.z = 0.25;
  cuff.position.set(0.07, -0.01, 0.13);

  const palm = addCartoonMesh(handGroup, roundedBox(0.12, 0.048, 0.14, 0.022), 0xb9784e, { outline: 0.005 });
  palm.position.set(-0.04, 0.018, 0.02);
  // 4 curled fingers gripping right side + thumb pressing orange stick cap!
  for (let f = 0; f < 4; f++) {
    const fin = addCartoonMesh(handGroup, roundedBox(0.075, 0.026, 0.028, 0.010), 0xb9784e, { outline: 0.003 });
    fin.position.set(-0.02 + f * 0.008, 0.005 - f * 0.005, -0.048 + f * 0.032);
    fin.rotation.z = -0.35;
  }
  const thumb = addCartoonMesh(handGroup, roundedBox(0.034, 0.032, 0.095, 0.015), 0xb9784e, { outline: 0.004 });
  thumb.position.set(-0.105, 0.034, -0.055);
  thumb.rotation.y = 0.42;

  // B. Mirror Comparison Stand with full reflected motor + rotating mirrored propeller (M05 prop_mirror = 42.6s)
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(0.62, 0.0, -0.05);
  mirrorGroup.rotation.y = -0.58;
  mirrorGroup.visible = false;
  root.add(mirrorGroup);

  const mBase = addCartoonMesh(mirrorGroup, roundedBox(0.42, 0.03, 0.22, 0.012), 0x8e5d38, { outline: 0.006 });
  mBase.position.y = 0.015;
  const mRim = addCartoonMesh(mirrorGroup, new THREE.TorusGeometry(0.28, 0.026, 10, 28), 0xc49258, {
    outline: 0.006,
  });
  mRim.position.y = 0.32;
  const mGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.26, 28),
    createToonMat(0xdcf3ff, { roughness: 0.08, metalness: 0.65, side: THREE.DoubleSide })
  );
  mGlass.position.set(0, 0.32, 0.005);
  mirrorGroup.add(mGlass);

  const refProp = new THREE.Group();
  refProp.position.set(0, 0.32, 0.024);
  mirrorGroup.add(refProp);
  addCartoonMesh(refProp, new THREE.CylinderGeometry(0.030, 0.034, 0.026, 12), 0x454e60, { outline: 0.003 });
  const refB1 = addCartoonMesh(refProp, roundedBox(0.22, 0.040, 0.014, 0.006), 0xd8a86b, { outline: 0.003 });
  refB1.position.x = 0.11;
  refB1.rotation.x = -0.28;
  const refB2 = addCartoonMesh(refProp, roundedBox(0.22, 0.040, 0.014, 0.006), 0xd8a86b, { outline: 0.003 });
  refB2.position.x = -0.11;
  refB2.rotation.x = 0.28;

  // C. Three GPS Satellites + Pulsing Locator Beam Cones (framed inside 9:16 sky above drone!)
  const gpsGroup = new THREE.Group();
  gpsGroup.visible = false;
  root.add(gpsGroup);
  const satellites = [];
  const satPos = [
    [-0.62, 1.64, -0.22],
    [0.0, 1.82, -0.35],
    [0.62, 1.64, -0.22],
  ];
  for (const [sx, sy, sz] of satPos) {
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    gpsGroup.add(sg);

    // Golden thermal foil body + twin solar wings
    addCartoonMesh(sg, new THREE.CylinderGeometry(0.14, 0.14, 0.28, 8), 0xf3ba38, {
      outline: 0.008,
      matOpts: { roughness: 0.28, metalness: 0.55 },
    });
    for (const side of [-1, 1]) {
      const wing = addCartoonMesh(sg, roundedBox(0.32, 0.015, 0.16, 0.005), 0x26549c, {
        outline: 0.005,
        matOpts: { roughness: 0.32, metalness: 0.4 },
      });
      wing.position.set(side * 0.30, 0, 0);
    }
    const dish = addCartoonMesh(sg, new THREE.ConeGeometry(0.08, 0.06, 12), 0xd2dae6, { outline: 0.004 });
    dish.position.y = -0.16;

    // Translucent golden beam cone aiming down toward drone center
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffd257,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.85, 16, 1, true), beamMat);
    beam.position.y = -1.08;
    beam.rotation.z = sx * 0.32;
    sg.add(beam);
    satellites.push({ sg, beamMat, basePos: new THREE.Vector3(sx, sy, sz) });
  }

  // D. Wind Gust Ribbons (M07 wind_tilt & M09 wind_drift)
  const windGroup = new THREE.Group();
  windGroup.visible = false;
  root.add(windGroup);
  const windRibbons = [];
  const windMat = new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.78 });
  for (let i = 0; i < 4; i++) {
    const y = 0.62 + i * 0.22;
    const z = -0.25 + (i % 3) * 0.22;
    const pts = [];
    for (let k = 0; k <= 12; k++) {
      const u = k / 12;
      pts.push(new THREE.Vector3(-1.4 + u * 2.8, y + Math.sin(u * Math.PI * 2 + i) * 0.08, z));
    }
    const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.015, 6, false), windMat);
    windGroup.add(rib);
    windRibbons.push(rib);
  }

  return {
    root,
    palms,
    clouds,
    controllerGroup,
    stickRPivot,
    radioRings,
    boingArc,
    handGroup,
    mirrorGroup,
    refProp,
    gpsGroup,
    satellites,
    windGroup,
    windRibbons,
  };
}
