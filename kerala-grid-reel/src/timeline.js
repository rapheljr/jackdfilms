import * as THREE from "three";
import cueMap from "./cue_map.json";
import { clamp, easeOutBack, invLerp, lerp, smoothstep } from "./toon.js";

export const DURATION = cueMap.dur; // 104.0s
export const FPS = cueMap.fps; // 24

const STAMP_LABELS = {
  magnet: { main: "magnet", ml: "കാന്തം" },
  generator: { main: "generator", ml: "ജനറേറ്റർ" },
  dam: { main: "dam", ml: "ഡാം" },
  booster: { main: "step-up\ntransformer", ml: "സ്റ്റെപ്പ്-അപ്പ് ട്രാൻസ്‌ഫോർമർ", compact: true },
  tower: { main: "electric\ntower", ml: "ഇലക്ട്രിക് ടവർ", compact: true },
  grey_box: { main: "step-down\ntransformer", ml: "സ്റ്റെപ്പ്-ഡൗൺ ട്രാൻസ്‌ഫോർമർ", compact: true },
  switch: { main: "switch", ml: "സ്വിച്ച്" },
  breaker: { main: "MCB", ml: "എം.സി.ബി (സർക്യൂട്ട് ബ്രേക്കർ)" },
  gate: { main: "dam\nshutter", ml: "ഡാം ഷട്ടർ", compact: true },
};

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _proj = new THREE.Vector3();

const _daySkyTop = new THREE.Color(0x5bb2ee);
const _daySkyHorizon = new THREE.Color(0xdcf3ff);
const _twilightTop = new THREE.Color(0x3a528a);
const _twilightHorizon = new THREE.Color(0x8899c4);
const _duskTop = new THREE.Color(0x132046);
const _duskHorizon = new THREE.Color(0x2f4376);

function setHeroWalkPose(hero, walkPhase) {
  const sw = Math.sin(walkPhase);
  hero.leftLeg.rotation.set(sw * 0.45, 0, 0);
  hero.rightLeg.rotation.set(-sw * 0.45, 0, 0);
  hero.leftArm.shoulder.rotation.set(-sw * 0.38, 0, 0.14);
  hero.rightArm.shoulder.rotation.set(sw * 0.38, 0, -0.14);
  hero.leftArm.forearm.rotation.x = -0.35;
  hero.rightArm.forearm.rotation.x = -0.35;
  hero.hip.position.y = 0.85 + Math.abs(Math.cos(walkPhase)) * 0.04;
}

function setHeroCrankPose(hero, crankAngle) {
  hero.leftLeg.rotation.set(0, 0, 0);
  hero.rightLeg.rotation.set(0, 0, 0);
  hero.hip.position.y = 0.85;
  hero.torso.rotation.x = 0.1 + Math.sin(crankAngle) * 0.04;
  hero.rightArm.shoulder.rotation.set(-0.92 + Math.sin(crankAngle) * 0.24, 0, -0.16 + Math.cos(crankAngle) * 0.14);
  hero.rightArm.forearm.rotation.x = -0.45 + Math.cos(crankAngle) * 0.2;
  hero.leftArm.shoulder.rotation.set(-0.22, 0, 0.22);
  hero.leftArm.forearm.rotation.x = -0.3;
}

function setHeroSitDizzyPose(hero, t) {
  hero.hip.position.y = 0.24;
  hero.leftLeg.rotation.set(-1.35, 0.2, 0);
  hero.rightLeg.rotation.set(-1.35, -0.2, 0);
  hero.torso.rotation.set(-0.1, 0, Math.sin(t * 6) * 0.06);
  hero.leftArm.shoulder.rotation.set(-0.35, 0, 0.4);
  hero.rightArm.shoulder.rotation.set(-0.35, 0, -0.4);
  hero.leftArm.forearm.rotation.x = -0.4;
  hero.rightArm.forearm.rotation.x = -0.4;
}

function updateOverlayStamps(t, ui) {
  let activeKey = null;
  let age = 0;
  for (const [k, st] of Object.entries(cueMap.stamps)) {
    const dt = t - st;
    if (dt >= 0 && dt <= 1.85) {
      activeKey = k;
      age = dt;
      break;
    }
  }
  if (!activeKey) {
    ui.stampWrap.style.opacity = "0";
    return;
  }
  const info = STAMP_LABELS[activeKey];
  ui.stampWord.textContent = info.main;
  ui.stampWord.className = info.compact ? "stamp-main compact" : "stamp-main";
  ui.stampMl.textContent = info.ml;

  const popIn = easeOutBack(clamp(age / 0.22));
  const fadeOut = age > 1.45 ? 1 - invLerp(1.45, 1.85, age) : 1;
  ui.stampWrap.style.opacity = String(fadeOut.toFixed(3));
  ui.stampWrap.style.transform = `scale(${lerp(0.55, 1.0, popIn).toFixed(3)})`;
}

function updateSubtitles(t, subtitleEl) {
  if (!subtitleEl) return;
  let active = null;
  for (const s of cueMap.subtitles) {
    if (t >= s.t0 && t < s.t1) {
      active = s;
      break;
    }
  }
  if (!active) {
    subtitleEl.textContent = "";
    return;
  }
  subtitleEl.textContent = active.text;
  const age = t - active.t0;
  const pop = age < 0.09 ? lerp(0.86, 1.04, age / 0.09) : age < 0.17 ? lerp(1.04, 1.0, (age - 0.09) / 0.08) : 1.0;
  subtitleEl.style.transform = `scale(${pop.toFixed(3)})`;
}

function setPowerHud(ui, show, pushVal, flowVal) {
  if (!show) {
    ui.powerHud.style.display = "none";
    return;
  }
  ui.powerHud.style.display = "flex";
  const pCount = Math.round(clamp(pushVal, 0, 10));
  const fCount = Math.round(clamp(flowVal, 0, 10));
  for (let i = 0; i < 10; i++) {
    ui.pushCells[i].className = i < pCount ? "hud-cell active-push" : "hud-cell";
    ui.flowCells[i].className = i < fCount ? "hud-cell active-flow" : "hud-cell";
  }
}

export function applyTimeline(tRaw, ctx) {
  const t = ((tRaw % DURATION) + DURATION) % DURATION;
  const { camera, bedroom, valley, hero, ui, width, height } = ctx;

  // Reset per-frame transforms cleanly
  hero.zapGroup.visible = false;
  hero.head.scale.setScalar(1);
  for (const sp of hero.spikes) sp.scale.setScalar(1);
  hero.torso.rotation.set(0, 0, 0);
  hero.head.rotation.set(0, 0, 0);
  hero.hip.rotation.set(0, 0, 0);
  hero.hip.position.y = 0.85;
  hero.leftLeg.rotation.set(0, 0, 0);
  hero.rightLeg.rotation.set(0, 0, 0);

  bedroom.openBook.visible = false;
  bedroom.shardGroup.visible = false;
  bedroom.bulbGlobe.visible = true;
  bedroom.flameGroup.visible = false;
  bedroom.coilArcBolt.visible = false;
  bedroom.sunPatchMat.opacity = 0.05;
  valley.heroZapBolt.visible = false;
  valley.boosterShell.visible = false;
  ui.roomPin.style.display = "none";

  // Subtle beat energy pulse (~117.19 BPM)
  const beatPeriod = 60 / 117.19;
  const beatPhase = (t % beatPeriod) / beatPeriod;
  const beatKick = Math.exp(-beatPhase * 6.5);

  // Waterfall UV flow & tropical palm breeze sway
  valley.waterfallTex.offset.y = -(t * 1.45) % 1;
  for (let i = 0; i < valley.palms.length; i++) {
    valley.palms[i].userData.crown.rotation.z = Math.sin(t * 1.4 + i * 0.9) * 0.045;
  }

  // Exact synced interior/exterior ranges matching gemini-3.8-flash-tts cue_map.json (104.0s):
  const inInteriorA = t < 22.9;
  const inInteriorB = t >= 54.2 && t < 57.6;
  const inInteriorC = t >= 63.8 && t < 78.8;
  const inLoopEnd = t >= 101.6;
  const showBedroom = inInteriorA || inInteriorB || inInteriorC || inLoopEnd;

  bedroom.root.visible = showBedroom;
  valley.root.visible = !showBedroom;

  let showRoomPin = false;

  // ==================== PART 1: DARK ROOM -> MAGNET -> GENERATOR -> TIRED (0..22.9s) ====================
  if (inInteriorA) {
    bedroom.root.add(hero.root);
    hero.root.visible = true;
    bedroom.windowSkyMat.color.setHex(0x284785);
    bedroom.windowSunLight.intensity = 0.85;
    bedroom.roomFrontFill.intensity = 0.88;

    const crankSpeed =
      t < 13.8
        ? 2 * Math.PI * 1.0
        : lerp(2 * Math.PI * 1.0, 2 * Math.PI * 2.1, smoothstep(invLerp(15.8, 18.2, t)));
    const wheelAngle = (t - 10.6) * crankSpeed;
    bedroom.wheelPivot.rotation.z = wheelAngle;

    // Rim magnets: 0 -> 1 at 5.2s -> all 8 at 15.6s
    const singleMagScale = t < 5.2 ? 0 : easeOutBack(invLerp(5.2, 5.9, t));
    const allMagScale = t < 15.6 ? 0 : easeOutBack(invLerp(15.6, 16.5, t));
    for (let i = 0; i < 8; i++) {
      const sc = i === 0 ? Math.max(singleMagScale, allMagScale) : allMagScale;
      bedroom.wheelMagnets[i].visible = sc > 0.01;
      bedroom.wheelMagnets[i].scale.setScalar(sc);
    }

    // Copper coil post (pops at 6.8s) -> 8-coil stator ring (pops at 16.2s)
    const coilScale = t < 6.8 ? 0 : easeOutBack(invLerp(6.8, 7.5, t));
    bedroom.singleCoilStand.visible = coilScale > 0.01 && t < 16.5;
    bedroom.singleCoilStand.scale.setScalar(coilScale);

    const statorScale = t < 16.0 ? 0 : easeOutBack(invLerp(16.0, 16.9, t));
    bedroom.statorRingGroup.visible = statorScale > 0.01;
    bedroom.statorRingGroup.scale.setScalar(statorScale);

    // Paper sheet flutters during dark wind beat (0..4.5s)
    const breeze = t < 4.6 ? Math.sin(t * 14) * 0.065 : 0;
    bedroom.paperSheet.position.y = 0.04 + Math.abs(breeze);
    bedroom.paperSheet.rotation.z = 0.35 + breeze * 1.8;

    // Bulb brightness: off -> blink pulse right on "bulb onnu minnum" (10.6s) -> steady glow (18.2s) -> dims as tired (20.8..22.9s)
    let bulbGlow = 0;
    if (t >= 10.2 && t < 11.4) {
      bulbGlow = Math.exp(-Math.pow((t - 10.65) / 0.19, 2)) * 1.3;
      bedroom.coilArcBolt.visible = true;
      bedroom.coilArcBolt.userData.updateBolt(
        new THREE.Vector3(1.55, 1.22, 0.25),
        new THREE.Vector3(1.9, 1.22, 0.25),
        t,
        0.16
      );
    } else if (t >= 16.8 && t < 20.8) {
      bulbGlow = smoothstep(invLerp(16.8, 18.4, t));
    } else if (t >= 20.8) {
      bulbGlow = 1.0 - smoothstep(invLerp(20.8, 22.5, t)) * 0.85;
    }
    bedroom.bulbGlassMat.emissive.setHex(0xffd260);
    bedroom.bulbGlassMat.emissiveIntensity = bulbGlow * 3.8;
    bedroom.filamentMat.color.setHex(bulbGlow > 0.1 ? 0xfff5be : 0x776238);
    bedroom.bulbPointLight.color.setHex(0xffcf5c);
    bedroom.bulbPointLight.intensity = bulbGlow * 8.5;
    bedroom.roomHemi.intensity = 0.72 + bulbGlow * 0.55;

    // Hero choreography inside Bedroom
    if (t < 13.0) {
      hero.root.position.set(-0.5, 0, 0.35);
      hero.root.rotation.y = 0.42;
      setHeroCrankPose(hero, wheelAngle);
      hero.setMood(t < 4.3 ? "effort" : "neutral", (t % 3.2) > 3.08);
    } else if (t < 15.6) {
      hero.root.position.set(-0.62, 0, 0.52);
      hero.root.rotation.y = 0.25;
      hero.leftArm.shoulder.rotation.set(-0.8, 0.2, 0.2);
      hero.rightArm.shoulder.rotation.set(-0.8, -0.2, -0.2);
      bedroom.openBook.visible = true;
      bedroom.openBook.position.set(-0.48, 1.18, 0.92);
      bedroom.openBook.rotation.set(0.55, 0.25, 0);
      hero.setMood("tired", false);
    } else if (t < 20.6) {
      hero.root.position.set(-0.52, 0, 0.42);
      hero.root.rotation.y = 0.25;
      if (t > 18.0) {
        bedroom.openBook.visible = true;
        bedroom.openBook.position.set(-0.38, 1.18, 0.84);
        bedroom.openBook.rotation.set(0.5, 0.25, 0);
        hero.leftArm.shoulder.rotation.set(-0.78, 0.2, 0.15);
        hero.rightArm.shoulder.rotation.set(-0.78, -0.2, -0.15);
        hero.setMood("happy", false);
      } else {
        setHeroCrankPose(hero, wheelAngle);
        hero.setMood("effort", false);
      }
    } else {
      hero.root.position.set(-0.45, 0, 0.45);
      hero.root.rotation.y = 0.22;
      hero.torso.rotation.x = 0.36 + Math.sin(t * 7) * 0.05;
      hero.leftArm.shoulder.rotation.set(-0.35, 0, 0.12);
      hero.rightArm.shoulder.rotation.set(-0.35, 0, -0.12);
      hero.setMood("tired", false);
    }

    // Smooth Bedroom Cameras
    if (t < 4.4) {
      const f = smoothstep(invLerp(0.0, 4.4, t));
      _camPos.set(lerp(0.0, 0.12, f), lerp(1.42, 1.48, f), lerp(5.45, 5.15, f));
      _camTarget.set(0.05, 1.24, 0.1);
    } else if (t < 10.6) {
      const f = smoothstep(invLerp(4.4, 9.8, t));
      _camPos.set(lerp(0.12, 1.15, f), lerp(1.48, 1.44, f), lerp(5.15, 3.65, f));
      _camTarget.set(lerp(0.05, 0.85, f), 1.32, 0.25);
    } else if (t < 13.0) {
      const f = smoothstep(invLerp(10.6, 12.6, t));
      _camPos.set(lerp(1.15, 0.05, f), lerp(1.44, 1.85, f), lerp(3.65, 5.15, f));
      _camTarget.set(0.05, lerp(1.32, 2.02, f), -0.25);
    } else if (t < 20.6) {
      const f = smoothstep(invLerp(13.0, 19.8, t));
      _camPos.set(lerp(0.05, -0.05, f), lerp(1.85, 1.56, f), lerp(5.15, 5.35, f));
      _camTarget.set(0.05, 1.45, -0.1);
    } else {
      const f = smoothstep(invLerp(20.6, 22.9, t));
      _camPos.set(lerp(-0.05, -0.36, f), lerp(1.56, 1.44, f), lerp(5.35, 3.25, f));
      _camTarget.set(-0.35, 1.35, 0.25);
    }
    setPowerHud(ui, false, 0, 0);
  }

  // ==================== PART 2: KERALA VALLEY -> DAM -> STEP-UP -> TOWER (22.9..54.2s) ====================
  else if (t >= 22.9 && t < 54.2) {
    valley.root.add(hero.root);
    valley.skyUniforms.uTop.value.copy(_daySkyTop);
    valley.skyUniforms.uHorizon.value.copy(_daySkyHorizon);
    valley.cloudMat.color.setHex(0xfbfdff);
    valley.sunLight.color.setHex(0xfff4d4);
    valley.sunLight.intensity = 2.25;
    valley.skyHemi.intensity = 1.1;
    for (const c of valley.cottages) c.userData.winMat.color.setHex(0x2c3c56);

    // Dam concrete blocks drop around 24.9..25.7s ("kuruke oru bhitthi ketti")
    const thuds = [24.9, 25.12, 25.34, 25.56];
    for (let i = 0; i < 4; i++) {
      const p = smoothstep(invLerp(thuds[i] - 0.18, thuds[i] + 0.05, t));
      valley.damBlocks[i].position.y = lerp(22.0, 5.8, p);
      valley.damBlocks[i].visible = t >= thuds[i] - 0.22;
    }
    valley.damWheelPivot.rotation.z = t * Math.PI * 2.4;
    valley.waterJet.scale.set(1, 1, 1);

    const wireHeat = t >= 28.8 && t < 38.0 ? smoothstep(invLerp(28.8, 32.8, t)) : 0;
    valley.damWire.visible = true;
    valley.damWire.userData.updatePulse(t, 0.5, wireHeat);

    // Step-Up Transformer iron ring + coils + shell (33.0..44.1s)
    const ringPop = t < 33.2 ? 0 : easeOutBack(invLerp(33.2, 34.0, t));
    valley.ironRing.visible = ringPop > 0.01 || t >= 44.1;
    valley.ironRing.scale.setScalar(t >= 44.1 ? 1 : ringPop);

    const coilPop = t < 34.8 ? 0 : easeOutBack(invLerp(34.8, 35.6, t));
    valley.boosterInCoil.visible = coilPop > 0.01 || t >= 44.1;
    valley.boosterOutCoil.visible = coilPop > 0.01 || t >= 44.1;
    valley.boosterInCoil.scale.setScalar(t >= 44.1 ? 1 : coilPop);
    valley.boosterOutCoil.scale.setScalar(t >= 44.1 ? 1 : coilPop);

    if (t >= 40.6) {
      valley.boosterShell.visible = true;
      const sh = smoothstep(invLerp(40.6, 41.5, t));
      valley.boosterShell.position.y = lerp(6.8, 1.68, sh);
    }

    const towerRaised = t >= 49.0;
    const twP = t < 48.2 ? 0.12 : easeOutBack(invLerp(48.2, 49.3, t));
    valley.towerGroup.scale.set(1, twP, 1);

    const hvOn = t >= 40.6;
    valley.hvLowA.visible = hvOn && !towerRaised;
    valley.hvLowB.visible = hvOn && !towerRaised;
    valley.hvHighA.visible = hvOn && towerRaised;
    valley.hvHighB.visible = hvOn && towerRaised;
    valley.dropServiceWire.visible = true;
    if (hvOn) {
      valley.hvLowA.userData.updatePulse(t, 0.8);
      valley.hvLowB.userData.updatePulse(t, 0.8);
      valley.hvHighA.userData.updatePulse(t, 0.8);
      valley.hvHighB.userData.updatePulse(t, 0.8);
    }
    valley.dropServiceWire.userData.updatePulse(t, 0.55);

    // Hero in valley & electric zap beat (44.1..49.0s)
    if (t < 28.0) {
      hero.root.visible = true;
      hero.root.position.set(-1.2, 0, -14.5);
      hero.root.rotation.y = Math.PI * 0.9;
      setHeroWalkPose(hero, t * 5.0);
    } else if (t >= 44.1 && t < 49.0) {
      hero.root.visible = true;
      hero.root.position.set(1.2, 0, -1.0);
      hero.root.rotation.y = 0.25;
      if (t < 46.8) {
        setHeroWalkPose(hero, t * 5.5);
        hero.setMood("neutral", false);
      } else if (t < 47.9) {
        const zPulse = Math.sin(t * 48) > 0;
        valley.heroZapBolt.visible = true;
        valley.heroZapBolt.userData.updateBolt(
          new THREE.Vector3(1.85, 1.9, -2.0),
          new THREE.Vector3(1.2, 1.35, -1.0),
          t * 3.0,
          0.2
        );
        hero.zapGroup.visible = zPulse;
        hero.setMood("shock", false);
        hero.leftArm.shoulder.rotation.set(-2.2, 0, 0.7);
        hero.rightArm.shoulder.rotation.set(-2.2, 0, -0.7);
        for (const sp of hero.spikes) sp.scale.set(1.3, 1.55, 1.3);
      } else {
        setHeroSitDizzyPose(hero, t);
        hero.zapGroup.visible = true;
        for (let k = 0; k < hero.dizzyStars.length; k++) {
          const ang = t * 4.5 + (k * Math.PI * 2) / 3;
          hero.dizzyStars[k].position.set(Math.cos(ang) * 0.42, 1.48, Math.sin(ang) * 0.42);
        }
        hero.setMood("shock", false);
      }
    } else {
      hero.root.visible = false;
    }

    // Voltage/Current HUD during Step-Up Transformer (37.2..41.5s)
    if (t >= 37.2 && t <= 41.5) {
      const ratio = smoothstep(invLerp(37.5, 40.8, t));
      setPowerHud(ui, true, lerp(2, 9, ratio), lerp(8, 2, ratio));
    } else {
      setPowerHud(ui, false, 0, 0);
    }

    // Valley Cameras
    if (t < 28.0) {
      const f = smoothstep(invLerp(22.9, 27.6, t));
      _camPos.set(lerp(2.2, 3.6, f), lerp(5.4, 7.2, f), lerp(-6.8, -9.2, f));
      _camTarget.set(-1.4, lerp(3.4, 4.4, f), -22.5);
    } else if (t < 33.0) {
      const f = smoothstep(invLerp(28.0, 32.6, t));
      _camPos.set(lerp(1.0, -0.4, f), lerp(9.2, 12.2, f), lerp(20.5, 24.5, f));
      _camTarget.set(-2.6, 1.8, 2.2);
      if (t >= 28.5) showRoomPin = true;
    } else if (t < 44.1) {
      const f = smoothstep(invLerp(33.0, 43.2, t));
      _camPos.set(lerp(-1.9, -0.5, f), lerp(2.35, 2.75, f), lerp(-3.6, -2.0, f));
      _camTarget.set(-2.2, lerp(1.68, 2.0, f), -9.0);
    } else if (t < 49.0) {
      const f = smoothstep(invLerp(44.1, 48.6, t));
      _camPos.set(lerp(0.2, 1.0, f), lerp(1.75, 1.55, f), lerp(4.8, 3.3, f));
      _camTarget.set(1.2, lerp(1.1, 0.85, f), -1.0);
    } else if (t < 51.0) {
      const f = smoothstep(invLerp(49.0, 50.8, t));
      _camPos.set(lerp(0.8, 1.2, f), lerp(7.8, 8.2, f), lerp(2.4, 1.7, f));
      _camTarget.set(1.85, 8.2, -2.0);
    } else {
      const f = smoothstep(invLerp(51.0, 53.8, t));
      _camPos.set(lerp(1.2, 2.2, f), lerp(8.2, 8.6, f), lerp(3.5, 11.4, f));
      _camTarget.set(3.8, lerp(8.0, 6.8, f), -2.0);
    }
  }

  // ==================== PART 3: BULB EXPLOSION + STEP-DOWN TRANSFORMER (54.2..63.8s) ====================
  else if (t >= 54.2 && t < 63.8) {
    setPowerHud(ui, false, 0, 0);
    if (t < 57.6) {
      bedroom.root.add(hero.root);
      hero.root.visible = true;
      hero.root.position.set(-0.5, 0, 0.4);
      hero.root.rotation.y = 0.25;
      bedroom.windowSkyMat.color.setHex(0x8bc9eb);
      bedroom.roomHemi.intensity = 0.82;
      bedroom.roomFrontFill.intensity = 0.92;
      bedroom.sunPatchMat.opacity = 0.14;

      const dt = t - 56.5;
      if (dt < 0) {
        const surge = smoothstep(invLerp(54.4, 56.5, t));
        bedroom.bulbGlassMat.emissive.setHex(0x88f2ff);
        bedroom.bulbGlassMat.emissiveIntensity = 4 + surge * 10;
        bedroom.filamentMat.color.setHex(0xffffff);
        bedroom.bulbPointLight.color.setHex(0x8ef5ff);
        bedroom.bulbPointLight.intensity = 7 + surge * 12;
        hero.setMood("shock", false);
      } else {
        bedroom.bulbGlobe.visible = false;
        bedroom.bulbPointLight.intensity = Math.exp(-dt * 12) * 16;
        bedroom.shardGroup.visible = true;
        for (const s of bedroom.shards) {
          const v = s.userData.vel;
          s.position.set(v.x * dt, v.y * dt - 4.9 * dt * dt, v.z * dt);
          s.rotation.set(dt * 8, dt * 6, dt * 5);
        }
        hero.leftArm.shoulder.rotation.set(-2.3, 0, 0.35);
        hero.rightArm.shoulder.rotation.set(-2.3, 0, -0.35);
        hero.setMood("shock", false);
      }
      _camPos.set(0.1, 2.05, 4.4);
      _camTarget.set(0.05, 2.35, -0.45);
    } else {
      // Roadside Step-Down Transformer outside Kerala cottage!
      hero.root.visible = false;
      valley.skyUniforms.uTop.value.copy(_daySkyTop);
      valley.skyUniforms.uHorizon.value.copy(_daySkyHorizon);
      valley.sunLight.intensity = 2.25;
      valley.skyHemi.intensity = 1.1;
      valley.hvHighA.visible = true;
      valley.hvHighB.visible = true;
      valley.dropServiceWire.visible = true;
      valley.hvHighA.userData.updatePulse(t, 0.8);
      valley.hvHighB.userData.updatePulse(t, 0.8);
      valley.dropServiceWire.userData.updatePulse(t, 0.55);

      valley.doorPivot.rotation.y = -smoothstep(invLerp(57.8, 59.4, t)) * 2.15;

      if (t >= 58.6 && t <= 61.8) {
        const ratio = smoothstep(invLerp(58.9, 61.4, t));
        setPowerHud(ui, true, lerp(9, 2, ratio), lerp(2, 8, ratio));
      }

      const f = smoothstep(invLerp(57.6, 63.2, t));
      _camPos.set(lerp(-1.2, -2.2, f), lerp(3.4, 3.0, f), lerp(11.4, 10.3, f));
      _camTarget.set(-3.4, 2.65, 5.5);
    }
  }

  // ==================== PART 4: BEDROOM SWITCH -> KITCHEN OVERLOAD -> MCB (63.8..78.8s) ====================
  else if (t >= 63.8 && t < 78.8) {
    setPowerHud(ui, false, 0, 0);
    bedroom.root.add(hero.root);
    hero.root.visible = true;
    bedroom.bulbGlassMat.emissive.setHex(0xffd260);
    bedroom.filamentMat.color.setHex(0xfff5be);
    bedroom.windowSkyMat.color.setHex(0x8dc9ec);
    bedroom.roomHemi.intensity = 0.82;
    bedroom.roomFrontFill.intensity = 0.92;
    bedroom.sunPatchMat.opacity = 0.16;

    if (t < 69.4) {
      const swOn = t < 67.5 ? true : t >= 68.4;
      bedroom.bulbGlassMat.emissiveIntensity = swOn ? 3.5 : 0.0;
      bedroom.bulbPointLight.color.setHex(0xffd260);
      bedroom.bulbPointLight.intensity = swOn ? 7.5 : 0.15;

      bedroom.wallWireBridge.visible = t < 65.8;
      const boxSlide = smoothstep(invLerp(66.0, 66.9, t));
      bedroom.rockerSwitchBox.visible = t >= 65.9;
      bedroom.rockerSwitchBox.position.x = lerp(-0.65, -0.22, boxSlide);
      bedroom.rockerPaddle.rotation.z = swOn ? -0.32 : 0.32;

      if (t < 65.5) {
        hero.root.position.set(-2.48, 0.08, -1.85);
        hero.hip.rotation.x = Math.PI / 2;
        hero.leftArm.shoulder.rotation.set(-1.35, 0, 0.35);
        hero.rightArm.shoulder.rotation.set(-1.35, 0, -0.35);
        hero.leftArm.forearm.rotation.x = -1.2;
        hero.rightArm.forearm.rotation.x = -1.2;
        hero.setMood("tired", false);
        _camPos.set(-0.2, 2.35, 2.65);
        _camTarget.set(-2.38, 1.15, -1.35);
      } else {
        hero.root.position.set(2.05, 0, 0.35);
        hero.root.rotation.y = Math.PI / 2;
        hero.rightArm.shoulder.rotation.set(-1.3, 0, t >= 67.1 && t < 68.1 ? -0.25 : 0.05);
        hero.setMood("happy", false);
        const f = smoothstep(invLerp(65.5, 67.8, t));
        _camPos.set(lerp(0.2, 0.45, f), lerp(1.9, 1.85, f), lerp(3.1, 2.75, f));
        _camTarget.set(2.55, 1.82, 0.35);
      }
    } else {
      // Kitchen Overload -> Flames (74.6s) -> MCB Breaker Trip (77.2s)!
      bedroom.bulbPointLight.intensity = 6.8;
      bedroom.bulbGlassMat.emissiveIntensity = 3.0;
      const tripped = t >= 77.2;
      const overloaded = t >= 72.8 && !tripped;
      const burning = t >= 74.6 && !tripped;

      const heatGlow = overloaded ? smoothstep(invLerp(72.8, 74.6, t)) : 0;
      bedroom.overloadWireMat.emissive.setHex(0xff2b0a);
      bedroom.overloadWireMat.emissiveIntensity = heatGlow * 3.6;

      bedroom.flameGroup.visible = burning;
      if (burning) {
        for (let i = 0; i < bedroom.flames.length; i++) {
          bedroom.flames[i].scale.y = 0.8 + Math.sin(t * 24 + i * 1.3) * 0.35;
        }
      }

      hero.root.position.set(3.95, 0, -0.95);
      hero.root.rotation.y = 0.42;
      hero.setMood(burning ? "shock" : tripped ? "happy" : "neutral", false);
      hero.leftArm.shoulder.rotation.set(burning ? -2.0 : -0.3, 0, 0.25);
      hero.rightArm.shoulder.rotation.set(burning ? -2.0 : -0.3, 0, -0.25);

      const sw4 = bedroom.breakerToggles[4];
      sw4.toggle.rotation.x = tripped ? 0.58 : -0.35;
      sw4.toggleMat.color.setHex(tripped ? 0xe0322b : 0xf5b82e);
      bedroom.breakerLedMats[4].color.setHex(tripped ? 0xff2f28 : 0x38dc76);

      if (t < 75.5) {
        const f = smoothstep(invLerp(69.4, 75.0, t));
        _camPos.set(lerp(5.2, 5.4, f), lerp(2.1, 2.05, f), lerp(3.15, 2.25, f));
        _camTarget.set(lerp(5.8, 5.7, f), 1.55, -2.25);
      } else {
        const f = smoothstep(invLerp(75.5, 76.9, t));
        _camPos.set(lerp(5.4, 7.75, f), lerp(2.05, 2.55, f), lerp(2.25, -0.6, f));
        _camTarget.set(7.75, 2.55, -2.78);
      }
    }
  }

  // ==================== PART 5: EVENING DUSK -> DAM SHUTTER -> FIREWORKS -> LOOP WHIP (78.8..104.0s) ====================
  else {
    setPowerHud(ui, false, 0, 0);
    hero.root.visible = false;

    if (t < 101.6) {
      const dusk = smoothstep(invLerp(78.8, 91.0, t));
      valley.skyUniforms.uTop.value.lerpColors(_twilightTop, _duskTop, dusk);
      valley.skyUniforms.uHorizon.value.lerpColors(_twilightHorizon, _duskHorizon, dusk);
      valley.cloudMat.color.lerpColors(new THREE.Color(0xc2cee8), new THREE.Color(0x4b5c8a), dusk);
      valley.sunLight.color.setHex(0x9ab8f5);
      valley.sunLight.intensity = lerp(1.15, 0.56, dusk);
      valley.skyHemi.intensity = lerp(0.72, 0.42, dusk);

      for (const c of valley.cottages) c.userData.winMat.color.setHex(0xffd05b);

      valley.damWire.visible = true;
      valley.hvLowA.visible = false;
      valley.hvLowB.visible = false;
      valley.hvHighA.visible = true;
      valley.hvHighB.visible = true;
      valley.dropServiceWire.visible = true;
      valley.damWire.userData.updatePulse(t, 0.55, 0);
      valley.hvHighA.userData.updatePulse(t, 0.8);
      valley.hvHighB.userData.updatePulse(t, 0.8);
      valley.dropServiceWire.userData.updatePulse(t, 0.55);

      // Dam shutter opens cleanly around t = 83.6..86.4s -> faster rushing water + fast spinning turbine!
      const gateOpen = t < 83.6 ? 0 : smoothstep(invLerp(83.6, 86.4, t));
      valley.gateValve.rotation.z = gateOpen * Math.PI * 3.0;
      const jetWidth = lerp(0.65, 1.55, gateOpen);
      valley.waterJet.scale.set(jetWidth, 1, jetWidth);

      const angleBefore = Math.min(t, 83.6) * 1.3;
      const angleAfter = t > 83.6 ? (t - 83.6) * lerp(1.3, 8.4, gateOpen) : 0;
      valley.damWheelPivot.rotation.z = angleBefore + angleAfter;

      if ((t >= 79.0 && t <= 82.2) || (t >= 90.2 && t <= 98.6)) {
        showRoomPin = true;
      }

      // Firework bursts (91.4s, 92.8s, 94.1s matching audio!)
      for (const fg of valley.fireworkBursts) {
        const dt = t - fg.userData.tStart;
        if (dt >= 0 && dt < 3.0) {
          fg.visible = true;
          const ease = 1 - Math.exp(-dt * 2.8);
          for (const orb of fg.userData.sparks) {
            const d = orb.userData.dir;
            orb.position.set(d.x * ease * 7.4, d.y * ease * 7.4 - dt * dt * 1.05, d.z * ease * 7.4);
            orb.scale.setScalar(Math.max(0.1, (1 - dt / 3.0) * 1.7));
          }
        } else {
          fg.visible = false;
        }
      }

      if (t < 82.4) {
        const f = smoothstep(invLerp(78.8, 82.2, t));
        _camPos.set(lerp(0.6, 2.2, f), lerp(10.0, 6.2, f), lerp(19.5, -10.5, f));
        _camTarget.set(-1.5, 3.4, -21.5);
      } else if (t < 83.8) {
        _camPos.set(2.4, 5.2, -13.2);
        _camTarget.set(-0.2, 3.6, -21.5);
      } else if (t < 90.0) {
        const f = smoothstep(invLerp(83.8, 89.2, t));
        _camPos.set(lerp(2.2, 1.4, f), lerp(6.6, 5.8, f), lerp(-13.8, -11.5, f));
        _camTarget.set(0.4, lerp(5.6, 4.2, f), -21.4);
      } else if (t < 98.8) {
        const f = smoothstep(invLerp(90.0, 98.4, t));
        _camPos.set(lerp(1.2, -1.4, f), lerp(9.0, 6.8, f), lerp(21.0, 17.5, f));
        _camTarget.set(lerp(-1.2, -3.0, f), lerp(6.8, 4.4, f), lerp(-18.0, 2.0, f));
      } else {
        const f = smoothstep(invLerp(98.8, 101.6, t));
        _camPos.set(lerp(-1.4, -3.9, f), lerp(6.8, 1.85, f), lerp(17.5, 12.6, f));
        _camTarget.set(-4.6, 1.15, 9.2);
      }
    } else {
      // 101.6..104.0s: Seamless whip back inside bedroom onto exact t=0.00s frame!
      bedroom.root.add(hero.root);
      hero.root.visible = true;
      bedroom.windowSkyMat.color.setHex(0x284785);
      bedroom.roomHemi.intensity = 0.72;
      bedroom.roomFrontFill.intensity = 0.88;
      bedroom.windowSunLight.intensity = 0.85;
      bedroom.bulbGlassMat.emissiveIntensity = 0;
      bedroom.filamentMat.color.setHex(0x776238);
      bedroom.bulbPointLight.intensity = 0;
      for (const m of bedroom.wheelMagnets) m.visible = false;
      bedroom.singleCoilStand.visible = false;
      bedroom.statorRingGroup.visible = false;

      const f = smoothstep(invLerp(101.6, 104.0, t));
      const wheelEnd = -10.6 * 2 * Math.PI;
      const wheelAngle = wheelEnd - (1 - f) * 2 * Math.PI * 1.4;
      bedroom.wheelPivot.rotation.z = wheelAngle;
      hero.root.position.set(-0.5, 0, 0.35);
      hero.root.rotation.y = 0.42;
      setHeroCrankPose(hero, wheelAngle);
      hero.setMood("effort", false);

      _camPos.set(lerp(-2.2, 0.0, f), lerp(2.0, 1.42, f), lerp(6.8, 5.45, f));
      _camTarget.set(lerp(-0.5, 0.05, f), lerp(1.6, 1.24, f), lerp(-1.2, 0.1, f));
    }
  }

  _camPos.z -= beatKick * 0.022;
  camera.position.copy(_camPos);
  camera.lookAt(_camTarget);
  camera.updateMatrixWorld();

  if (showRoomPin) {
    _proj.set(-4.6, 2.95, 9.2).project(camera);
    if (_proj.z < 1 && _proj.y > -0.8 && _proj.y < 0.78) {
      ui.roomPin.style.display = "flex";
      ui.roomPin.style.left = `${((_proj.x * 0.5 + 0.5) * width).toFixed(1)}px`;
      ui.roomPin.style.top = `${((-_proj.y * 0.5 + 0.5) * height).toFixed(1)}px`;
    }
  }

  updateOverlayStamps(t, ui);
  updateSubtitles(t, ui.subtitleEl);
}
