import * as THREE from "three";
import { addCartoonMesh, createPcbTexture, createToonMat, roundedBox } from "./toon.js";

export function createMemsMacro() {
  const root = new THREE.Group();
  root.visible = false;

  // Base oversized emerald PCB board
  const pcbTex = createPcbTexture(true);
  const pcb = new THREE.Mesh(
    roundedBox(3.4, 0.14, 3.4, 0.06),
    createToonMat(0xffffff, { map: pcbTex, roughness: 0.45, metalness: 0.12 })
  );
  pcb.receiveShadow = true;
  root.add(pcb);

  // Dark STM32 MCU chip nearby for authentic context (matches reference!)
  const mcu = addCartoonMesh(root, roundedBox(0.92, 0.12, 0.92, 0.03), 0x1e232e, {
    outline: 0.014,
    matOpts: { roughness: 0.35, metalness: 0.45 },
  });
  mcu.position.set(-0.78, 0.12, 0.85);

  // Etched Gyroscope package frame
  const pkgBase = addCartoonMesh(root, roundedBox(1.55, 0.10, 1.55, 0.04), 0x262d3d, {
    outline: 0.015,
    matOpts: { roughness: 0.38, metalness: 0.5 },
  });
  pkgBase.position.set(0.18, 0.11, -0.15);

  // Recessed silicon wafer cavity
  const cavity = addCartoonMesh(root, roundedBox(1.24, 0.04, 1.24, 0.02), 0x3b4459, {
    outline: 0.008,
    matOpts: { roughness: 0.25, metalness: 0.72 },
  });
  cavity.position.set(0.18, 0.16, -0.15);

  // Inner vibrating & twisting MEMS silicon comb-drive proof mass + anchor springs!
  const memsRig = new THREE.Group();
  memsRig.position.set(0.18, 0.20, -0.15);
  root.add(memsRig);

  // Outer silver silicon frame ring
  const frameBars = [
    [0, -0.46, 0.96, 0.08],
    [0, 0.46, 0.96, 0.08],
    [-0.46, 0, 0.08, 0.96],
    [0.46, 0, 0.08, 0.96],
  ];
  for (const [fx, fz, fw, fd] of frameBars) {
    const b = addCartoonMesh(memsRig, roundedBox(fw, 0.055, fd, 0.015), 0xd4dde8, {
      outline: 0.007,
      matOpts: { roughness: 0.22, metalness: 0.8 },
    });
    b.position.set(fx, 0, fz);
  }

  // Comb teeth along all 4 sides
  for (let i = -3; i <= 3; i++) {
    const off = i * 0.105;
    for (const side of [-1, 1]) {
      const t1 = addCartoonMesh(memsRig, roundedBox(0.028, 0.045, 0.12, 0.006), 0xbcc7d6, {
        outline: 0.004,
        matOpts: { roughness: 0.22, metalness: 0.8 },
      });
      t1.position.set(off, 0, side * 0.36);

      const t2 = addCartoonMesh(memsRig, roundedBox(0.12, 0.045, 0.028, 0.006), 0xbcc7d6, {
        outline: 0.004,
        matOpts: { roughness: 0.22, metalness: 0.8 },
      });
      t2.position.set(side * 0.36, 0, off);
    }
  }

  // Central vibrating golden proof mass + etched grid dots
  const proofMass = new THREE.Group();
  memsRig.add(proofMass);

  const goldPlate = addCartoonMesh(proofMass, roundedBox(0.46, 0.065, 0.46, 0.02), 0xf0b53e, {
    outline: 0.009,
    matOpts: { roughness: 0.26, metalness: 0.72 },
  });
  for (let gx = -2; gx <= 2; gx++) {
    for (let gz = -2; gz <= 2; gz++) {
      const hole = addCartoonMesh(proofMass, roundedBox(0.046, 0.072, 0.046, 0.008), 0x454f63, { outline: 0 });
      hole.position.set(gx * 0.082, 0.003, gz * 0.082);
    }
  }

  // Gold castellation QFN pins along outer gyro package perimeter
  for (let i = -3; i <= 3; i++) {
    for (const s of [-1, 1]) {
      const pH = addCartoonMesh(root, roundedBox(0.11, 0.055, 0.08, 0.01), 0xf4c44e, {
        outline: 0.004,
        matOpts: { roughness: 0.25, metalness: 0.78 },
      });
      pH.position.set(0.18 + i * 0.20, 0.14, -0.15 + s * 0.79);

      const pV = addCartoonMesh(root, roundedBox(0.08, 0.055, 0.11, 0.01), 0xf4c44e, {
        outline: 0.004,
        matOpts: { roughness: 0.25, metalness: 0.78 },
      });
      pV.position.set(0.18 + s * 0.79, 0.14, -0.15 + i * 0.20);
    }
  }

  // Surrounding tan SMD ceramic capacitors & black resistors on PCB
  for (let i = -2; i <= 2; i++) {
    const smd = addCartoonMesh(root, roundedBox(0.16, 0.075, 0.09, 0.015), i % 2 === 0 ? 0xd9a86c : 0x262d3d, {
      outline: 0.006,
      matOpts: { roughness: 0.35, metalness: 0.35 },
    });
    smd.position.set(0.18 + i * 0.30, 0.105, -1.12);
    for (const endCap of [-0.075, 0.075]) {
      const cap = addCartoonMesh(root, roundedBox(0.035, 0.078, 0.092, 0.005), 0xdbe2ec, {
        outline: 0,
        matOpts: { roughness: 0.25, metalness: 0.8 },
      });
      cap.position.set(0.18 + i * 0.30 + endCap, 0.105, -1.12);
    }
  }

  // Folded-beam corner silicon suspension springs linking frame -> golden proof mass
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const sp1 = addCartoonMesh(memsRig, roundedBox(0.14, 0.04, 0.025, 0.005), 0xd4dde8, { outline: 0.003 });
      sp1.position.set(sx * 0.28, 0, sz * 0.34);
      const sp2 = addCartoonMesh(memsRig, roundedBox(0.025, 0.04, 0.14, 0.005), 0xd4dde8, { outline: 0.003 });
      sp2.position.set(sx * 0.34, 0, sz * 0.28);
    }
  }

  // Removable golden QFN lid that floats upward cleanly when opening cutaway
  const lid = addCartoonMesh(root, roundedBox(1.48, 0.08, 1.48, 0.03), 0xde9e2a, {
    outline: 0.012,
    matOpts: { roughness: 0.3, metalness: 0.65, transparent: true, opacity: 1.0 },
  });
  lid.position.set(0.18, 0.23, -0.15);

  return {
    root,
    memsRig,
    proofMass,
    lid,
  };
}
