import * as THREE from "three";
import { addCartoonMesh, createToonMat, roundedBox } from "./toon.js";

export function createKeralaHero() {
  const root = new THREE.Group();

  const skinColor = 0xc98354;
  const cheekColor = 0xd87562;
  const shirtColor = 0xeab537;
  const shirtShade = 0xd69d22;
  const munduColor = 0xf7f1e3;
  const munduBorderColor = 0xe1a627;
  const slipperColor = 0x6b3e1f;
  const hairColor = 0x1a1e29;

  const hip = new THREE.Group();
  hip.position.y = 0.85;
  root.add(hip);

  // Legs (left/right under mundu)
  const makeLeg = (xOff) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOff, -0.05, 0);
    const shin = addCartoonMesh(
      legPivot,
      new THREE.CapsuleGeometry(0.082, 0.54, 8, 14),
      skinColor,
      { outline: 0.011, matOpts: { roughness: 0.72 } }
    );
    shin.position.y = -0.35;

    // Leather Kerala sandal
    const sole = addCartoonMesh(
      legPivot,
      roundedBox(0.165, 0.055, 0.29, 0.02),
      slipperColor,
      { outline: 0.008 }
    );
    sole.position.set(0, -0.72, 0.05);

    const strap = addCartoonMesh(
      legPivot,
      new THREE.TorusGeometry(0.068, 0.022, 6, 12, Math.PI),
      0x492710,
      { outline: 0 }
    );
    strap.rotation.y = Math.PI / 2;
    strap.position.set(0, -0.69, 0.06);

    hip.add(legPivot);
    return legPivot;
  };
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);

  // Mundu wrap (soft tapered dhoti skirt with gold kasavu border + front pleat)
  const munduGroup = new THREE.Group();
  const munduCylinder = addCartoonMesh(
    munduGroup,
    new THREE.CylinderGeometry(0.245, 0.275, 0.58, 22),
    munduColor,
    { outline: 0.011, matOpts: { roughness: 0.86 } }
  );
  munduCylinder.position.y = -0.22;

  const kasavuBand = addCartoonMesh(
    munduGroup,
    new THREE.CylinderGeometry(0.272, 0.278, 0.08, 22),
    munduBorderColor,
    { outline: 0.006, matOpts: { roughness: 0.52, metalness: 0.25 } }
  );
  kasavuBand.position.y = -0.455;

  const foldTrim = addCartoonMesh(
    munduGroup,
    roundedBox(0.06, 0.57, 0.04, 0.015),
    0x1e614e,
    { outline: 0 }
  );
  foldTrim.position.set(0.07, -0.22, 0.25);

  const waistBand = addCartoonMesh(
    munduGroup,
    new THREE.TorusGeometry(0.242, 0.032, 8, 22),
    0xeee5d0,
    { outline: 0 }
  );
  waistBand.rotation.x = Math.PI / 2;
  waistBand.position.y = 0.065;
  hip.add(munduGroup);

  // Torso (warm golden Kerala shirt + pointed collar + buttons + pocket)
  const torso = new THREE.Group();
  torso.position.y = 0.06;
  hip.add(torso);

  const chest = addCartoonMesh(
    torso,
    new THREE.CapsuleGeometry(0.245, 0.36, 8, 18),
    shirtColor,
    { outline: 0.012, matOpts: { roughness: 0.78 } }
  );
  chest.scale.set(1.06, 1.0, 0.88);
  chest.position.y = 0.31;

  // Center front placket & pearl buttons
  const placket = addCartoonMesh(torso, roundedBox(0.065, 0.44, 0.03, 0.01), 0xf4c954, { outline: 0 });
  placket.position.set(0, 0.34, 0.21);
  for (const by of [0.22, 0.34, 0.46]) {
    const btn = addCartoonMesh(torso, new THREE.CylinderGeometry(0.016, 0.016, 0.015, 10), 0xfff8ea, { outline: 0 });
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, by, 0.228);
  }

  // Collar flaps
  for (const s of [-1, 1]) {
    const flap = addCartoonMesh(torso, roundedBox(0.14, 0.09, 0.04, 0.015), 0xf6cf62, { outline: 0.006 });
    flap.position.set(s * 0.085, 0.59, 0.12);
    flap.rotation.set(0.4, s * 0.35, -s * 0.28);
  }

  const pocket = addCartoonMesh(torso, roundedBox(0.125, 0.14, 0.035, 0.015), shirtShade, { outline: 0.005 });
  pocket.position.set(0.125, 0.41, 0.205);

  // Articulated Arms with shoulder puff + rolled shirt cuff
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.295, 0.52, 0);

    const sleeve = addCartoonMesh(
      shoulder,
      new THREE.CapsuleGeometry(0.082, 0.16, 6, 14),
      shirtColor,
      { outline: 0.011 }
    );
    sleeve.position.y = -0.11;

    const cuff = addCartoonMesh(
      shoulder,
      new THREE.TorusGeometry(0.078, 0.02, 8, 14),
      0xf6cf62,
      { outline: 0 }
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.21;

    const forearm = new THREE.Group();
    forearm.position.y = -0.22;
    const armMesh = addCartoonMesh(
      forearm,
      new THREE.CapsuleGeometry(0.062, 0.3, 6, 14),
      skinColor,
      { outline: 0.01, matOpts: { roughness: 0.72 } }
    );
    armMesh.position.y = -0.18;

    const hand = addCartoonMesh(
      forearm,
      new THREE.SphereGeometry(0.08, 14, 14),
      skinColor,
      { outline: 0.01, matOpts: { roughness: 0.72 } }
    );
    hand.scale.set(1.0, 1.05, 0.88);
    hand.position.y = -0.39;
    shoulder.add(forearm);
    torso.add(shoulder);
    return { shoulder, forearm };
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Head + Neck
  const neck = addCartoonMesh(
    torso,
    new THREE.CylinderGeometry(0.078, 0.095, 0.15, 14),
    skinColor,
    { outline: 0.009, matOpts: { roughness: 0.72 } }
  );
  neck.position.y = 0.66;

  const head = new THREE.Group();
  head.position.y = 0.96;
  torso.add(head);

  const cranium = addCartoonMesh(
    head,
    new THREE.SphereGeometry(0.32, 24, 24),
    skinColor,
    { outline: 0.012, matOpts: { roughness: 0.7 } }
  );
  cranium.scale.set(1.02, 1.04, 0.96);

  // Subtle warm cheeks
  const blushMat = createToonMat(cheekColor, { roughness: 0.85, transparent: true, opacity: 0.45 });
  for (const s of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), blushMat);
    blush.scale.set(1.2, 0.7, 0.4);
    blush.position.set(s * 0.165, -0.055, 0.255);
    head.add(blush);
  }

  // Sculpted Ears with inner ear fold
  for (const s of [-1, 1]) {
    const ear = addCartoonMesh(head, new THREE.SphereGeometry(0.075, 12, 12), skinColor, { outline: 0.01 });
    ear.scale.set(0.65, 1.05, 0.75);
    ear.position.set(s * 0.315, -0.02, -0.01);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), createToonMat(0x9d5b34));
    inner.scale.set(0.5, 0.9, 0.6);
    inner.position.set(s * 0.33, -0.02, 0.01);
    head.add(inner);
  }

  // Rich sculpted messy wavy-spiky hair crown (matte dark charcoal so specular rim never looks grey)
  const hairMat = createToonMat(hairColor, { roughness: 0.94, metalness: 0.0 });
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.352, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hairMat
  );
  hairCap.castShadow = true;
  hairCap.rotation.x = -0.32;
  hairCap.position.set(0, 0.055, -0.04);
  head.add(hairCap);

  const spikes = [];
  const lockSpecs = [
    [0, 0.36, 0.06, 0.16, 0, 0, 0.12, 0.21],
    [-0.13, 0.35, 0.07, 0.2, 0, 0.32, 0.11, 0.2],
    [0.13, 0.35, 0.07, 0.2, 0, -0.32, 0.11, 0.2],
    [-0.23, 0.27, -0.02, 0.05, 0, 0.65, 0.1, 0.18],
    [0.23, 0.27, -0.02, 0.05, 0, -0.65, 0.1, 0.18],
    [0, 0.32, -0.16, -0.45, 0, 0, 0.12, 0.2],
    [-0.14, 0.31, -0.14, -0.38, 0, 0.28, 0.105, 0.19],
    [0.14, 0.31, -0.14, -0.38, 0, -0.28, 0.105, 0.19],
    [-0.07, 0.24, 0.21, 0.96, 0.15, 0.22, 0.078, 0.12],
    [0.08, 0.23, 0.21, 0.98, -0.15, -0.25, 0.075, 0.11],
  ];
  for (const [x, y, z, rx, ry, rz, rad, h] of lockSpecs) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 10), hairMat);
    sp.castShadow = true;
    sp.position.set(x, y, z);
    sp.rotation.set(rx, ry, rz);
    head.add(sp);
    spikes.push(sp);
  }

  // Expressive Layered Eyes (sclera + warm brown iris + dark pupil + white catchlight + eyelid!)
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xfffcf5 });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0x452613 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x101219 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lidMat = createToonMat(skinColor, { roughness: 0.7 });
  const browMat = createToonMat(0x161922, { roughness: 0.65 });

  const makeEye = (x) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(x, 0.028, 0.285);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.064, 16, 16), whiteMat);
    sclera.scale.set(1.0, 1.12, 0.45);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.039, 14, 14), irisMat);
    iris.position.set(0, 0, 0.019);
    iris.scale.set(1, 1, 0.55);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.023, 12, 12), pupilMat);
    pupil.position.set(0, 0, 0.029);
    pupil.scale.set(1, 1, 0.55);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), shineMat);
    shine.position.set(0.013, 0.014, 0.036);

    // Articulated upper eyelid (closes smoothly for blink or tired pose!)
    const upperLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      lidMat
    );
    upperLid.scale.set(1.04, 1.15, 0.52);
    upperLid.rotation.x = -Math.PI * 0.45; // open

    eyeGroup.add(sclera, iris, pupil, shine, upperLid);
    head.add(eyeGroup);
    return { eyeGroup, sclera, iris, pupil, upperLid };
  };
  const leftEye = makeEye(-0.105);
  const rightEye = makeEye(0.105);

  // Cute round nose
  const nose = addCartoonMesh(head, new THREE.SphereGeometry(0.044, 14, 14), 0xb46c42, { outline: 0.006 });
  nose.scale.set(1.1, 0.9, 0.9);
  nose.position.set(0, -0.042, 0.322);

  // Expressive sculpted capsule eyebrows
  const makeBrow = (x) => {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.075, 4, 8), browMat);
    b.rotation.z = Math.PI / 2;
    b.position.set(x, 0.132, 0.295);
    head.add(b);
    return b;
  };
  const leftBrow = makeBrow(-0.105);
  const rightBrow = makeBrow(0.105);

  // Mouth
  const mouthMat = new THREE.MeshBasicMaterial({ color: 0x621e22 });
  const mouth = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.052, 6, 12), mouthMat);
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(0, -0.138, 0.288);
  head.add(mouth);

  // Translucent cyan electric shock aura (keeps character face clearly readable!)
  const zapGroup = new THREE.Group();
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x7ef2ff,
    transparent: true,
    opacity: 0.42,
    wireframe: true,
  });
  const auraHead = new THREE.Mesh(new THREE.SphereGeometry(0.39, 10, 10), auraMat);
  auraHead.position.y = 0.96;
  const auraBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.85, 10, 3), auraMat);
  auraBody.position.y = 0.28;
  zapGroup.add(auraHead, auraBody);

  // Dizzy star orbs orbiting top of head
  const starGeo = new THREE.OctahedronGeometry(0.075, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffe45e });
  const dizzyStars = [];
  for (let i = 0; i < 3; i++) {
    const st = new THREE.Mesh(starGeo, starMat);
    zapGroup.add(st);
    dizzyStars.push(st);
  }
  zapGroup.visible = false;
  hip.add(zapGroup);

  function setMood(mood = "neutral", blink = false) {
    if (blink) {
      leftEye.upperLid.rotation.x = 0.15;
      rightEye.upperLid.rotation.x = 0.15;
    } else if (mood === "tired") {
      leftEye.upperLid.rotation.x = -0.35;
      rightEye.upperLid.rotation.x = -0.35;
    } else {
      leftEye.upperLid.rotation.x = -Math.PI * 0.46;
      rightEye.upperLid.rotation.x = -Math.PI * 0.46;
    }

    if (mood === "effort") {
      leftBrow.rotation.z = Math.PI / 2 - 0.22;
      rightBrow.rotation.z = Math.PI / 2 + 0.22;
      mouth.scale.set(1.1, 0.8, 1);
    } else if (mood === "shock") {
      leftBrow.rotation.z = Math.PI / 2 + 0.26;
      rightBrow.rotation.z = Math.PI / 2 - 0.26;
      leftEye.eyeGroup.scale.setScalar(1.18);
      rightEye.eyeGroup.scale.setScalar(1.18);
      mouth.scale.set(1.45, 1.55, 1);
    } else if (mood === "happy") {
      leftBrow.rotation.z = Math.PI / 2 + 0.12;
      rightBrow.rotation.z = Math.PI / 2 - 0.12;
      leftEye.eyeGroup.scale.setScalar(1);
      rightEye.eyeGroup.scale.setScalar(1);
      mouth.scale.set(1.35, 0.95, 1);
    } else if (mood === "tired") {
      leftBrow.rotation.z = Math.PI / 2 + 0.18;
      rightBrow.rotation.z = Math.PI / 2 - 0.18;
      leftEye.eyeGroup.scale.setScalar(1);
      rightEye.eyeGroup.scale.setScalar(1);
      mouth.scale.set(1.15, 1.2, 1);
    } else {
      leftBrow.rotation.z = Math.PI / 2;
      rightBrow.rotation.z = Math.PI / 2;
      leftEye.eyeGroup.scale.setScalar(1);
      rightEye.eyeGroup.scale.setScalar(1);
      mouth.scale.set(1.0, 0.72, 1);
    }
  }

  return {
    root,
    hip,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    munduGroup,
    spikes,
    zapGroup,
    dizzyStars,
    setMood,
  };
}
