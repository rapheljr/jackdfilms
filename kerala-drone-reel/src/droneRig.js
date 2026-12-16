import * as THREE from "three";
import {
  addCartoonMesh,
  addInkOutline,
  createCurvedArrowMesh,
  createLipoLabelTexture,
  createPcbTexture,
  createPlywoodTexture,
  createStraightArrowMesh,
  createToonMat,
  roundedBox,
} from "./toon.js";

function createAirfoilBladeGeo() {
  const s = new THREE.Shape();
  s.moveTo(0.0, -0.015);
  s.bezierCurveTo(0.08, -0.030, 0.21, -0.034, 0.28, -0.012);
  s.bezierCurveTo(0.295, 0.0, 0.295, 0.014, 0.265, 0.024);
  s.bezierCurveTo(0.18, 0.032, 0.07, 0.022, 0.0, 0.012);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
  });
  geo.rotateX(Math.PI * 0.5);
  geo.translate(0, 0.004, 0);
  return geo;
}

// Diagonal corner coordinates (facing -Z as nose; FL, FR, RL, RR)
export const ARM_COORDS = [
  { name: "FL", x: -0.44, z: -0.44, diag: 0 },
  { name: "FR", x: 0.44, z: -0.44, diag: 1 },
  { name: "RL", x: -0.44, z: 0.44, diag: 1 },
  { name: "RR", x: 0.44, z: 0.44, diag: 0 },
];

export function createDroneRig() {
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group(); // pitch / roll / yaw maneuvers
  root.add(bodyTilt);

  const plyTex = createPlywoodTexture();
  const plyMat = createToonMat(0xffffff, { map: plyTex, roughness: 0.72, metalness: 0.03 });
  const trimCutMat = createToonMat(0xdfb578, { map: plyTex, roughness: 0.74, metalness: 0.03 });

  // 1. Solid Initial Square Plywood Board + 4 Offcut Wedges (zero seam before wood_cut!)
  const plankGroup = new THREE.Group();
  bodyTilt.add(plankGroup);

  const fullBoard = new THREE.Mesh(roundedBox(1.12, 0.042, 1.12, 0.015), plyMat);
  fullBoard.castShadow = true;
  fullBoard.receiveShadow = true;
  addInkOutline(fullBoard, 0.007);
  plankGroup.add(fullBoard);

  const cutChunks = [];
  const wedgeConfigs = [
    { pos: [0, 0, -0.44], rotY: 0 },
    { pos: [0, 0, 0.44], rotY: Math.PI },
    { pos: [-0.44, 0, 0], rotY: Math.PI * 0.5 },
    { pos: [0.44, 0, 0], rotY: -Math.PI * 0.5 },
  ];
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(-0.34, 0.14);
  wedgeShape.lineTo(0.34, 0.14);
  wedgeShape.lineTo(0, -0.26);
  wedgeShape.closePath();
  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, { depth: 0.038, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 });
  wedgeGeo.rotateX(Math.PI * 0.5);
  wedgeGeo.translate(0, 0.019, 0);

  for (const cfg of wedgeConfigs) {
    const chunk = new THREE.Group();
    chunk.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    chunk.rotation.y = cfg.rotY;
    const mesh = new THREE.Mesh(wedgeGeo, trimCutMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    addInkOutline(mesh, 0.007);
    chunk.add(mesh);
    plankGroup.add(chunk);
    cutChunks.push({ group: chunk, basePos: new THREE.Vector3(...cfg.pos), dir: new THREE.Vector3(cfg.pos[0], 0.12, cfg.pos[2]).normalize() });
  }

  // Thin crisp cyan trim cut outline lines flanking X-frame edges
  const cutGuideGroup = new THREE.Group();
  bodyTilt.add(cutGuideGroup);
  const guideMat = new THREE.MeshBasicMaterial({ color: 0x35d6ff, transparent: true, opacity: 0.95 });
  for (const [gx, gz, rot] of [
    [0, -0.28, 0],
    [0, 0.28, 0],
    [-0.28, 0, Math.PI * 0.5],
    [0.28, 0, Math.PI * 0.5],
  ]) {
    const line = new THREE.Mesh(roundedBox(0.32, 0.008, 0.014, 0.002), guideMat);
    line.position.set(gx, 0.026, gz);
    line.rotation.y = rot;
    cutGuideGroup.add(line);
  }

  // Blocked airflow indicator above full board (M01)
  const blockedAirGroup = new THREE.Group();
  bodyTilt.add(blockedAirGroup);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + 0.4;
    const arr = createStraightArrowMesh(0.24, 0x45ccff, 0.015);
    arr.rotation.x = Math.PI;
    arr.position.set(Math.cos(ang) * 0.22, 0.26, Math.sin(ang) * 0.22);
    blockedAirGroup.add(arr);
  }

  // 2. Sculpted X-Frame (always present; visible once edges cut away, or flush inside full board)
  const xFrameGroup = new THREE.Group();
  bodyTilt.add(xFrameGroup);

  const hubPlate = new THREE.Mesh(roundedBox(0.42, 0.042, 0.42, 0.015), plyMat);
  hubPlate.castShadow = true;
  hubPlate.receiveShadow = true;
  addInkOutline(hubPlate, 0.007);
  xFrameGroup.add(hubPlate);

  for (let i = 0; i < 4; i++) {
    const c = ARM_COORDS[i];
    const armLen = Math.hypot(c.x, c.z) * 2 + 0.16;
    if (i < 2) {
      const armBar = new THREE.Mesh(roundedBox(0.145, 0.040, armLen, 0.012), plyMat);
      armBar.rotation.y = i === 0 ? Math.PI * 0.25 : -Math.PI * 0.25;
      armBar.castShadow = true;
      armBar.receiveShadow = true;
      addInkOutline(armBar, 0.007);
      xFrameGroup.add(armBar);
    }
    // Round pad at each arm tip + 4 recessed stainless mounting screw heads
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.042, 18), plyMat);
    pad.position.set(c.x, 0, c.z);
    pad.castShadow = true;
    pad.receiveShadow = true;
    addInkOutline(pad, 0.007);
    xFrameGroup.add(pad);

    for (let k = 0; k < 4; k++) {
      const sa = (k / 4) * Math.PI * 2 + 0.35;
      const bolt = addCartoonMesh(
        xFrameGroup,
        new THREE.CylinderGeometry(0.010, 0.010, 0.046, 8),
        0x7a8394,
        { outline: 0.002, matOpts: { roughness: 0.3, metalness: 0.7 } }
      );
      bolt.position.set(c.x + Math.cos(sa) * 0.072, 0.002, c.z + Math.sin(sa) * 0.072);
    }

    // Center nylon standoff screw heads on hub
    const s = addCartoonMesh(
      xFrameGroup,
      new THREE.CylinderGeometry(0.016, 0.016, 0.048, 8),
      0x9aa4b6,
      { outline: 0.003, matOpts: { roughness: 0.35, metalness: 0.65 } }
    );
    s.position.set(c.x * 0.34, 0.005, c.z * 0.34);

    // 3 colored ESC->Motor phase wires hugging arm top
    const armDir = new THREE.Vector3(c.x, 0, c.z).normalize();
    const sideDir = new THREE.Vector3(-armDir.z, 0, armDir.x);
    const wireColors = [0xd63638, 0xf2ba2e, 0x222633];
    for (let w = 0; w < 3; w++) {
      const p0 = armDir.clone().multiplyScalar(0.15).addScaledVector(sideDir, (w - 1) * 0.018);
      const p1 = armDir.clone().multiplyScalar(0.51).addScaledVector(sideDir, (w - 1) * 0.018);
      p0.y = 0.025;
      p1.y = 0.025;
      const wCurve = new THREE.CatmullRomCurve3([p0, p1]);
      const wire = addCartoonMesh(
        xFrameGroup,
        new THREE.TubeGeometry(wCurve, 8, 0.007, 6, false),
        wireColors[w],
        { outline: 0.002, matOpts: { roughness: 0.55 } }
      );
      wire.visible = false;
      if (!xFrameGroup.userData.wires) xFrameGroup.userData.wires = [];
      xFrameGroup.userData.wires.push(wire);
    }
  }

  // 3. Four Brushless Motors + Cutaway Magnet Rings + Individually Glowing Copper Coils
  const motors = [];
  const props = [];
  const vfxArrows = [];

  for (let i = 0; i < 4; i++) {
    const c = ARM_COORDS[i];
    const mGroup = new THREE.Group();
    mGroup.position.set(c.x, 0.022, c.z);
    bodyTilt.add(mGroup);

    // Stator dark steel base ring
    const base = addCartoonMesh(mGroup, new THREE.CylinderGeometry(0.088, 0.094, 0.020, 20), 0x454e60, {
      outline: 0.006,
      matOpts: { roughness: 0.38, metalness: 0.55 },
    });
    base.position.y = 0.010;

    // Blue stator core inner ring (holds 12 copper coils stationary!)
    const statorHub = addCartoonMesh(mGroup, new THREE.CylinderGeometry(0.068, 0.068, 0.056, 18), 0x4475b8, {
      outline: 0.005,
      matOpts: { roughness: 0.45, metalness: 0.35 },
    });
    statorHub.position.y = 0.044;

    // 12 Copper Electromagnet Coils arranged radially
    const coils = [];
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const coilMat = createToonMat(0xd47634, { roughness: 0.36, metalness: 0.62 });
      const coil = new THREE.Mesh(roundedBox(0.020, 0.044, 0.026, 0.005), coilMat);
      coil.position.set(Math.cos(a) * 0.064, 0.046, Math.sin(a) * 0.064);
      coil.rotation.y = -a;
      coil.castShadow = true;
      addInkOutline(coil, 0.003);
      mGroup.add(coil);
      coils.push(coilMat);
    }

    // Center stationary shaft + bright red top bearing cap
    const shaft = addCartoonMesh(mGroup, new THREE.CylinderGeometry(0.014, 0.014, 0.135, 12), 0xd4dbe8, {
      outline: 0.004,
      matOpts: { roughness: 0.25, metalness: 0.78 },
    });
    shaft.position.y = 0.072;

    const topCap = addCartoonMesh(mGroup, new THREE.SphereGeometry(0.024, 14, 10), 0xde443c, {
      outline: 0.005,
      matOpts: { roughness: 0.38, metalness: 0.25 },
    });
    topCap.position.y = 0.138;

    // Rotating Outer Rotor Bell + 14 Red/Blue Alternating Permanent Magnets!
    const rotorBell = new THREE.Group();
    rotorBell.position.y = 0.046;
    mGroup.add(rotorBell);

    // Outer gunmetal steel bell shell (hides during cutaway so Red/Blue permanent magnets pop brightly!)
    const bellShell = addCartoonMesh(
      rotorBell,
      new THREE.CylinderGeometry(0.100, 0.100, 0.064, 24, 1, true),
      0x5a6375,
      { outline: 0.005, matOpts: { roughness: 0.32, metalness: 0.68, side: THREE.DoubleSide } }
    );
    const bellTopLid = addCartoonMesh(
      rotorBell,
      new THREE.CylinderGeometry(0.100, 0.100, 0.014, 24),
      0x747e92,
      { outline: 0.005, matOpts: { roughness: 0.30, metalness: 0.68 } }
    );
    bellTopLid.position.y = 0.036;

    // Decorative blue band around outer bell
    const bellBand = addCartoonMesh(
      rotorBell,
      new THREE.CylinderGeometry(0.102, 0.102, 0.012, 24, 1, true),
      0x34a8e2,
      { outline: 0, matOpts: { roughness: 0.35, metalness: 0.45 } }
    );
    bellBand.position.y = -0.012;

    // Inner magnet ring (bold alternating Red N / Blue S magnet blocks!)
    const magRing = new THREE.Group();
    rotorBell.add(magRing);
    for (let m = 0; m < 12; m++) {
      const a = (m / 12) * Math.PI * 2;
      const magColor = m % 2 === 0 ? 0xe03d35 : 0x3b7ae0;
      const seg = addCartoonMesh(magRing, roundedBox(0.016, 0.052, 0.038, 0.003), magColor, {
        outline: 0.003,
        matOpts: { roughness: 0.38, metalness: 0.25 },
      });
      seg.position.set(Math.cos(a) * 0.088, 0.002, Math.sin(a) * 0.088);
      seg.rotation.y = -a;
    }

    // Phantom carbon brush + red X badge (floats slightly above/in-front of center shaft!)
    const noBrushGroup = new THREE.Group();
    noBrushGroup.position.set(0, 0.155, 0.045);
    noBrushGroup.visible = false;
    mGroup.add(noBrushGroup);
    const xMat = new THREE.MeshBasicMaterial({ color: 0xe62e28 });
    const bar1 = new THREE.Mesh(roundedBox(0.15, 0.025, 0.026, 0.008), xMat);
    bar1.rotation.z = Math.PI * 0.25;
    const bar2 = new THREE.Mesh(roundedBox(0.15, 0.025, 0.026, 0.008), xMat);
    bar2.rotation.z = -Math.PI * 0.25;
    noBrushGroup.add(bar1, bar2);

    motors.push({
      group: mGroup,
      rotorBell,
      bellShell,
      bellTopLid,
      bellBand,
      coils,
      noBrushGroup,
      baseY: 0.022,
    });

    // Propeller assembly (sits cleanly on top of motor or flat on initial plank!)
    const pGroup = new THREE.Group();
    pGroup.position.set(c.x, 0.148, c.z);
    bodyTilt.add(pGroup);

    const propSpinner = new THREE.Group();
    pGroup.add(propSpinner);

    const pHub = addCartoonMesh(propSpinner, new THREE.CylinderGeometry(0.026, 0.030, 0.022, 12), 0x363d4d, {
      outline: 0.005,
      matOpts: { roughness: 0.38, metalness: 0.48 },
    });

    const bladeGeo = createAirfoilBladeGeo();
    const b1 = addCartoonMesh(propSpinner, bladeGeo, 0xd8a86b, { outline: 0.004, matOpts: { roughness: 0.52 } });
    b1.rotation.x = 0.24;

    const b2 = addCartoonMesh(propSpinner, bladeGeo, 0xd8a86b, { outline: 0.004, matOpts: { roughness: 0.52 } });
    b2.rotation.y = Math.PI;
    b2.rotation.x = 0.24;

    // Motion blur translucent disc when spinning fast
    const blurMat = new THREE.MeshBasicMaterial({ color: 0xffe4b8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    const blurDisc = new THREE.Mesh(new THREE.RingGeometry(0.04, 0.295, 28), blurMat);
    blurDisc.rotation.x = -Math.PI * 0.5;
    blurDisc.position.y = 0.002;
    pGroup.add(blurDisc);

    // VFX overlay indicators above each prop: curved spin arrow + vertical airflow arrow + thrust surge arrow
    const spinCw = createCurvedArrowMesh(0.22, Math.PI * 1.45, 0x26bfff, { tubeR: 0.014, yOffset: 0.05 });
    const spinCcw = createCurvedArrowMesh(0.22, -Math.PI * 1.45, 0xff9224, { tubeR: 0.014, yOffset: 0.05 });
    spinCw.visible = false;
    spinCcw.visible = false;
    pGroup.add(spinCw, spinCcw);

    const airDown = createStraightArrowMesh(0.28, 0x2ac4ff, 0.016);
    airDown.rotation.x = Math.PI;
    airDown.position.set(0, -0.04, 0);
    airDown.visible = false;

    const airUp = createStraightArrowMesh(0.28, 0xff8c24, 0.016);
    airUp.position.set(0, 0.05, 0);
    airUp.visible = false;

    const thrustArrow = createStraightArrowMesh(0.46, 0xff8b1f, 0.025);
    thrustArrow.position.set(0, 0.08, 0);
    thrustArrow.visible = false;

    pGroup.add(airDown, airUp, thrustArrow);

    props.push({
      group: pGroup,
      spinner: propSpinner,
      b1,
      b2,
      pHub,
      blurMat,
      spinCw,
      spinCcw,
      airDown,
      airUp,
      thrustArrow,
      diag: c.diag,
      baseY: 0.148,
    });
  }

  // Giant Red Counter-Torque Arrow Ring (M04 spintorque)
  const bodyTorqueRing = createCurvedArrowMesh(0.68, Math.PI * 1.55, 0xef3e2d, { tubeR: 0.024, yOffset: 0.14 });
  bodyTorqueRing.visible = false;
  bodyTilt.add(bodyTorqueRing);

  // Floating Golden '?' Question Badge (11.5s)
  const qBadge = new THREE.Group();
  qBadge.position.set(0, 0.34, 0);
  qBadge.visible = false;
  bodyTilt.add(qBadge);
  const qCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 0.11, 0),
    new THREE.Vector3(0.0, 0.16, 0),
    new THREE.Vector3(0.055, 0.12, 0),
    new THREE.Vector3(0.01, 0.05, 0),
    new THREE.Vector3(0.0, 0.0, 0),
  ]);
  addCartoonMesh(qBadge, new THREE.TubeGeometry(qCurve, 16, 0.018, 8, false), 0xffcb3c, { outline: 0.005 });
  const qDot = addCartoonMesh(qBadge, new THREE.SphereGeometry(0.022, 10, 10), 0xffcb3c, { outline: 0.005 });
  qDot.position.y = -0.055;

  // 4. Blue 4S LiPo Battery Pack strapped under the belly (printed spec label + yellow XT60 plug!)
  const batteryGroup = new THREE.Group();
  batteryGroup.position.set(0, -0.072, 0);
  bodyTilt.add(batteryGroup);

  const lipoPack = addCartoonMesh(batteryGroup, roundedBox(0.24, 0.095, 0.44, 0.018), 0x3b86eb, {
    outline: 0.007,
    matOpts: { roughness: 0.40 },
  });
  const lipoTex = createLipoLabelTexture();
  const lipoLabel = addCartoonMesh(batteryGroup, roundedBox(0.244, 0.056, 0.28, 0.006), 0xffffff, {
    outline: 0,
    matOpts: { map: lipoTex, roughness: 0.55 },
  });
  // Velcro battery strap
  addCartoonMesh(batteryGroup, roundedBox(0.258, 0.110, 0.052, 0.006), 0x202530, { outline: 0.004 });
  // Molded yellow XT60 connector + red & black leads
  const xt60 = addCartoonMesh(batteryGroup, roundedBox(0.068, 0.036, 0.065, 0.008), 0xf3bd2b, {
    outline: 0.003,
    matOpts: { roughness: 0.42 },
  });
  xt60.position.set(0, 0.015, -0.25);
  for (const [lx, col] of [[-0.025, 0xd83232], [0.025, 0x1b202b]]) {
    const lead = addCartoonMesh(batteryGroup, new THREE.CylinderGeometry(0.011, 0.011, 0.14, 8), col, { outline: 0.002 });
    lead.position.set(lx, 0.055, -0.22);
    lead.rotation.x = 0.55;
  }

  // 5. Detailed 4-in-1 ESC PCB Board (4 MOSFET clusters + rear power capacitor + status LED)
  const escGroup = new THREE.Group();
  escGroup.position.set(0, 0.046, 0);
  bodyTilt.add(escGroup);

  const escTex = createPcbTexture(false);
  const escPcb = new THREE.Mesh(
    roundedBox(0.32, 0.022, 0.32, 0.012),
    createToonMat(0xffffff, { map: escTex, roughness: 0.46, metalness: 0.16 })
  );
  escPcb.castShadow = true;
  addInkOutline(escPcb, 0.006);
  escGroup.add(escPcb);

  for (const sx of [-0.08, 0.08]) {
    for (const sz of [-0.08, 0.08]) {
      for (const mx of [-0.022, 0.022]) {
        const mosfet = addCartoonMesh(escGroup, roundedBox(0.032, 0.016, 0.052, 0.003), 0x161a24, {
          outline: 0.002,
          matOpts: { roughness: 0.30, metalness: 0.50 },
        });
        mosfet.position.set(sx + mx, 0.016, sz);
      }
    }
  }
  // Signature FPV rear cylindrical electrolytic capacitor
  const mainCap = addCartoonMesh(escGroup, new THREE.CylinderGeometry(0.034, 0.034, 0.095, 14), 0x1f2532, {
    outline: 0.004,
    matOpts: { roughness: 0.35, metalness: 0.45 },
  });
  mainCap.rotation.x = Math.PI * 0.5;
  mainCap.position.set(0.055, 0.022, 0.195);
  const capStripe = addCartoonMesh(escGroup, new THREE.CylinderGeometry(0.035, 0.035, 0.018, 14), 0xe6b43c, {
    outline: 0,
  });
  capStripe.rotation.x = Math.PI * 0.5;
  capStripe.position.set(0.055, 0.022, 0.232);

  const escLedMat = new THREE.MeshBasicMaterial({ color: 0x3bf5ff });
  const escLed = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), escLedMat);
  escLed.position.set(0, 0.022, 0.11);
  escGroup.add(escLed);

  // 6. Rich Green Flight Controller PCB ("THE BRAIN" — MCU, Gold Gyro, Inductor, U.FL, JST & SMD rows!)
  const brainGroup = new THREE.Group();
  brainGroup.position.set(0, 0.105, 0);
  bodyTilt.add(brainGroup);

  for (const sx of [-0.125, 0.125]) {
    for (const sz of [-0.125, 0.125]) {
      const st = addCartoonMesh(brainGroup, new THREE.CylinderGeometry(0.012, 0.012, 0.056, 8), 0x2b3140, {
        outline: 0.003,
      });
      st.position.set(sx, -0.028, sz);
    }
  }

  const brainTex = createPcbTexture(true);
  const brainPcb = new THREE.Mesh(
    roundedBox(0.32, 0.022, 0.32, 0.012),
    createToonMat(0xffffff, { map: brainTex, roughness: 0.44, metalness: 0.14 })
  );
  brainPcb.castShadow = true;
  addInkOutline(brainPcb, 0.006);
  brainGroup.add(brainPcb);

  // STM32 MCU + Gold Gyroscope IC + Barrel Power Inductor + Gold U.FL connector
  const mcu = addCartoonMesh(brainGroup, roundedBox(0.105, 0.018, 0.105, 0.004), 0x1a1e28, {
    outline: 0.003,
    matOpts: { roughness: 0.34, metalness: 0.45 },
  });
  mcu.position.set(0.01, 0.018, 0.015);

  const gyroChip = addCartoonMesh(brainGroup, roundedBox(0.066, 0.018, 0.066, 0.004), 0xe6a832, {
    outline: 0.003,
    matOpts: { roughness: 0.25, metalness: 0.72 },
  });
  gyroChip.position.set(-0.078, 0.018, -0.075);

  const inductor = addCartoonMesh(brainGroup, roundedBox(0.048, 0.024, 0.048, 0.008), 0x353b4a, {
    outline: 0.003,
    matOpts: { roughness: 0.4, metalness: 0.5 },
  });
  inductor.position.set(0.088, 0.020, -0.068);

  const ufl = addCartoonMesh(brainGroup, new THREE.CylinderGeometry(0.014, 0.016, 0.015, 12), 0xf0be3c, {
    outline: 0.002,
    matOpts: { roughness: 0.25, metalness: 0.8 },
  });
  ufl.position.set(0.095, 0.018, 0.072);

  // White JST pin header socket + rows of tiny tan SMD ceramic capacitors
  const jst = addCartoonMesh(brainGroup, roundedBox(0.095, 0.022, 0.032, 0.004), 0xf4f6fb, {
    outline: 0.003,
  });
  jst.position.set(0, 0.020, -0.132);

  for (let i = -2; i <= 2; i++) {
    const cap = addCartoonMesh(brainGroup, roundedBox(0.014, 0.010, 0.024, 0.002), 0xd4a46a, {
      outline: 0.001,
      matOpts: { roughness: 0.35, metalness: 0.3 },
    });
    cap.position.set(i * 0.024, 0.015, 0.088);
  }

  const usbPort = addCartoonMesh(brainGroup, roundedBox(0.072, 0.024, 0.055, 0.004), 0xc8d1e0, {
    outline: 0.003,
    matOpts: { roughness: 0.25, metalness: 0.8 },
  });
  usbPort.position.set(0, 0.020, 0.135);

  // 7. Optical Flow Camera Module + Downward Cyan Scan Cone + Floor Motion Arrows (M10a indoor)
  const flowCamGroup = new THREE.Group();
  flowCamGroup.position.set(0, -0.122, 0.02);
  bodyTilt.add(flowCamGroup);

  const camBody = addCartoonMesh(flowCamGroup, new THREE.CylinderGeometry(0.044, 0.048, 0.036, 16), 0x222836, {
    outline: 0.004,
  });
  const camLens = addCartoonMesh(flowCamGroup, new THREE.CylinderGeometry(0.028, 0.028, 0.014, 16), 0x3ec8ff, {
    outline: 0.002,
    matOpts: { roughness: 0.15, metalness: 0.4, emissive: 0x1482c8, emissiveIntensity: 0.5 },
  });
  camLens.position.y = -0.018;

  const scanConeMat = new THREE.MeshBasicMaterial({
    color: 0x3ec8ff,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const scanCone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.35, 24, 1, true), scanConeMat);
  scanCone.position.y = -0.68;
  flowCamGroup.add(scanCone);

  // 8. DJI/Mini-Style Sculpted White Modern Drone Shell (dual obstacle eyes, vents, skids, gimbal!)
  const shellGroup = new THREE.Group();
  bodyTilt.add(shellGroup);

  const shellWhiteMat = { roughness: 0.26, metalness: 0.08 };
  const shellGreyMat = { roughness: 0.48, metalness: 0.18 };
  const canopyMain = addCartoonMesh(shellGroup, roundedBox(0.40, 0.135, 0.56, 0.068), 0xf3f6fa, {
    outline: 0.008,
    matOpts: shellWhiteMat,
  });
  canopyMain.position.set(0, 0.095, 0);

  // Dark charcoal lower belly chassis pan
  const lowerPan = addCartoonMesh(shellGroup, roundedBox(0.35, 0.068, 0.48, 0.03), 0x3b4252, {
    outline: 0.006,
    matOpts: shellGreyMat,
  });
  lowerPan.position.set(0, 0.018, 0.01);

  // Top cooling intake grille vents + subtle hood battery bay seam
  for (const vx of [-0.075, 0.075]) {
    const vent = addCartoonMesh(shellGroup, roundedBox(0.055, 0.014, 0.13, 0.005), 0x383e4d, {
      outline: 0.002,
      matOpts: shellGreyMat,
    });
    vent.position.set(vx, 0.162, 0.08);
  }

  // Sculpted front brow + dual forward obstacle-avoidance sensor eyes!
  const nose = addCartoonMesh(shellGroup, new THREE.SphereGeometry(0.145, 18, 12), 0xf3f6fa, {
    outline: 0.007,
    matOpts: shellWhiteMat,
  });
  nose.scale.set(1.06, 0.60, 1.15);
  nose.position.set(0, 0.078, -0.23);

  for (const ex of [-0.072, 0.072]) {
    const eyeSocket = addCartoonMesh(shellGroup, new THREE.CylinderGeometry(0.030, 0.032, 0.022, 14), 0x1c212b, {
      outline: 0.003,
      matOpts: { roughness: 0.15, metalness: 0.65 },
    });
    eyeSocket.rotation.x = Math.PI * 0.46;
    eyeSocket.position.set(ex, 0.090, -0.365);

    const eyeGlint = addCartoonMesh(shellGroup, new THREE.SphereGeometry(0.014, 10, 10), 0x386ea8, {
      outline: 0,
      matOpts: { roughness: 0.12, metalness: 0.5 },
    });
    eyeGlint.position.set(ex, 0.090, -0.376);
  }

  // 3-Axis Curved Front Camera Gimbal + Matte Glass Optic
  const gimbalFork = addCartoonMesh(shellGroup, roundedBox(0.088, 0.048, 0.068, 0.012), 0x2b313e, {
    outline: 0.004,
    matOpts: shellGreyMat,
  });
  gimbalFork.position.set(0, 0.012, -0.285);
  const gimbalCam = addCartoonMesh(shellGroup, roundedBox(0.092, 0.074, 0.082, 0.018), 0x242a36, {
    outline: 0.005,
    matOpts: { roughness: 0.3, metalness: 0.5 },
  });
  gimbalCam.position.set(0, -0.006, -0.315);
  const gimbalLens = addCartoonMesh(shellGroup, new THREE.CylinderGeometry(0.030, 0.030, 0.022, 16), 0x121620, {
    outline: 0.002,
    matOpts: { roughness: 0.1, metalness: 0.85 },
  });
  gimbalLens.rotation.x = Math.PI * 0.5;
  gimbalLens.position.set(0, -0.006, -0.358);

  // 4 Tapered Curved White Arm Fairings + Motor Cowlings + Front Landing Skids
  for (const c of ARM_COORDS) {
    const dir = new THREE.Vector3(c.x, 0, c.z);
    const shroud = addCartoonMesh(shellGroup, roundedBox(0.112, 0.072, 0.54, 0.032), 0xf3f6fa, {
      outline: 0.006,
      matOpts: shellWhiteMat,
    });
    shroud.position.set(dir.x * 0.54, 0.044, dir.z * 0.54);
    shroud.rotation.y = Math.atan2(c.x, c.z);

    const cowl = addCartoonMesh(shellGroup, new THREE.CylinderGeometry(0.126, 0.110, 0.074, 20), 0xe6ebf2, {
      outline: 0.006,
      matOpts: shellWhiteMat,
    });
    cowl.position.set(c.x, 0.048, c.z);

    // Sleek grey landing skid foot beneath motor nacelle
    const skid = addCartoonMesh(shellGroup, new THREE.CylinderGeometry(0.028, 0.022, 0.068, 12), 0x3b4252, {
      outline: 0.004,
    });
    skid.position.set(c.x, -0.018, c.z);
  }

  // Cyan hero status LED strip across rear shell
  const rearLed = new THREE.Mesh(
    roundedBox(0.18, 0.022, 0.024, 0.008),
    new THREE.MeshBasicMaterial({ color: 0x3ef2ff })
  );
  rearLed.position.set(0, 0.105, 0.278);
  shellGroup.add(rearLed);

  return {
    root,
    bodyTilt,
    plankGroup,
    fullBoard,
    cutChunks,
    cutGuideGroup,
    blockedAirGroup,
    xFrameGroup,
    motors,
    props,
    bodyTorqueRing,
    qBadge,
    batteryGroup,
    escGroup,
    escLedMat,
    brainGroup,
    flowCamGroup,
    scanCone,
    shellGroup,
  };
}
