import * as THREE from "three";
import cueMap from "./cue_map.json";
import {
  createStickman,
  createHandsaw,
  createHammer,
  createWalkingCane,
  createTeacup,
  createNewspaper,
  createAllAboardSign,
} from "./stickman.js";
import { animateLocomotive } from "./world.js";

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(a, b, x) {
  const t = clamp01((x - a) / Math.max(1e-5, b - a));
  return t * t * (3 - 2 * t);
}

function easeOutBack(x) {
  const t = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function createTimeline(scene, world, lights) {
  const hero = createStickman({ role: "hero", scale: 1.0 });
  const boss = createStickman({ role: "boss", scale: 1.05 });
  const baron = createStickman({ role: "baron", scale: 1.08 });
  const workerA = createStickman({ role: "worker", vestColor: "#2d6a99", scale: 0.96 });
  const workerB = createStickman({ role: "worker", vestColor: "#3a7d5c", scale: 0.96 });
  const workerC = createStickman({ role: "worker", vestColor: "#b85c2e", scale: 0.96 });

  const crowdActors = [];
  const crowdColors = ["#d9533b", "#2a85a8", "#d69e2e", "#4e8a4a", "#7c4ea3"];
  for (let i = 0; i < 5; i++) {
    const c = createStickman({ role: "crowd", vestColor: crowdColors[i], scale: 0.92 });
    scene.add(c.root);
    crowdActors.push(c);
  }

  for (const a of [hero, boss, baron, workerA, workerB, workerC]) {
    scene.add(a.root);
  }

  // Hand & Trackside Props
  const handsaw = createHandsaw();
  hero.handSocketR.add(handsaw);

  const hammer = createHammer();
  workerA.handSocketR.add(hammer);

  const cane = createWalkingCane();
  boss.handSocketR.add(cane);

  const teacup = createTeacup();
  baron.handSocketR.add(teacup);

  const newspaper = createNewspaper();
  boss.handSocketL.add(newspaper);
  newspaper.position.set(0.36, -0.04, 0.42);

  const allAboardSign = createAllAboardSign();
  allAboardSign.position.set(-2.8, 0.82, 140 + 0.8);
  allAboardSign.rotation.y = 0.2;
  allAboardSign.visible = false;
  scene.add(allAboardSign);

  const tmpVec = new THREE.Vector3();
  const camTarget = new THREE.Vector3();

  function hideAllActors() {
    for (const a of [hero, boss, baron, workerA, workerB, workerC, ...crowdActors]) {
      a.root.visible = false;
    }
    handsaw.visible = false;
    hammer.visible = false;
    cane.visible = false;
    teacup.visible = false;
    newspaper.visible = false;
    world.coinMesh.visible = false;
    world.paperMesh.visible = false;
    allAboardSign.visible = false;
  }

  function getActiveSubtitle(t) {
    for (const sub of cueMap.subtitles) {
      if (t >= sub.t0 && t <= sub.t1) return sub.text;
    }
    return "";
  }

  function getActiveStamp(t) {
    const st = cueMap.stamps;
    const defs = [
      { key: "gap", t0: st.gap, dur: 1.75, kicker: "the", word: "EXPANSION\nGAP", ml: "വിടവ്", danger: false },
      { key: "clickety", t0: st.clickety, dur: 2.25, kicker: "the", word: "CLICKETY\nCLACK", ml: "കടക്-മടക്", danger: false },
      { key: "expansion", t0: st.expansion, dur: 2.35, kicker: "THERMAL", word: "EXPANSION", ml: "താപ വികാസം", danger: false },
      { key: "sunkink", t0: st.sunkink, dur: 2.8, kicker: "RAILWAY", word: "SUN KINK!", ml: "പാളം വളഞ്ഞു!", danger: true },
    ];
    for (const d of defs) {
      if (t >= d.t0 && t <= d.t0 + d.dur) {
        const local = (t - d.t0) / 0.24;
        const pop = t - d.t0 < 0.24 ? easeOutBack(local) : 1.0;
        const fade = t > d.t0 + d.dur - 0.25 ? clamp01((d.t0 + d.dur - t) / 0.25) : 1.0;
        return { ...d, scale: 0.72 + pop * 0.28, opacity: fade };
      }
    }
    return null;
  }

  function getActiveBadge(t) {
    if (t >= 43.4 && t < 51.4) return "☀️ വേനൽക്കാലം • MAY 36°C";
    if (t >= 51.4 && t < 59.4) return "🔥 കൊടുംചൂട് • JULY 46°C";
    if (t >= 60.0 && t < 66.6) return "⚠️ വിടവില്ലാത്ത പാളം • HIGH TENSION";
    if (t >= 9.6 && t < 11.8) return "🏆 GRAND CONTRACT";
    return "";
  }

  function update(t, camera, ui) {
    hideAllActors();
    world.zoneGorge.visible = false;
    world.zoneStation.visible = false;
    world.zoneCoaches.visible = false;
    world.locoHook.visible = false;
    world.locoDerail.visible = false;
    world.gantryGroup.visible = false;

    const showToolbox = t >= 43.0 && t < 72.2;
    world.toolbox.visible = showToolbox;
    world.fishplateGroup.visible = t >= 43.0 && t < 72.2;

    const blink = (t * 0.65) % 4.1 > 3.96;
    let heatSky = 0;
    let sunsetMix = 0;

    // ------------------------------------------------------------------------
    // SHOT 1: HOOK (0.0 .. 4.6s) — Hero sawing rail gap over pebbled track
    // ------------------------------------------------------------------------
    if (t < 4.6) {
      world.zoneGorge.visible = true;
      world.updateHeroGap(0.32, 0);

      hero.root.visible = true;
      hero.root.position.set(34.0, 0.14, 2.05);
      hero.root.rotation.y = Math.PI;
      hero.setPose("kneelSaw", t);
      hero.setExpression("focused", 0, blink);
      handsaw.visible = true;
      handsaw.rotation.set(0.3, 0, Math.sin(t * 16) * 0.12);

      world.locoHook.visible = true;
      const locoX = 56.0 - smoothstep(1.2, 4.55, t) * 18.2;
      world.locoHook.position.set(locoX, 0.4, 0);
      animateLocomotive(world.locoHook, t, 1.5);

      const camPush = smoothstep(0, 4.5, t);
      const shake = t > 2.3 ? Math.sin(t * 42) * 0.04 * smoothstep(2.3, 4.4, t) : 0;
      camera.position.set(31.2 - camPush * 0.8 + shake, 2.25 - camPush * 0.15, 5.4 - camPush * 0.7);
      camTarget.set(34.8 + camPush * 1.2, 0.8, 0.3);

    // ------------------------------------------------------------------------
    // SHOT 2A: RACE OVER OPEN LATTICE GORGE VIADUCT (4.6 .. 9.5s)
    // ------------------------------------------------------------------------
    } else if (t < 9.5) {
      world.zoneGorge.visible = true;
      world.updateBridgeThermal(0, 0, t);

      workerA.root.visible = true;
      workerA.root.position.set(-1.2, 0.18, 0.55);
      workerA.root.rotation.y = 0.2;
      workerA.setPose("hammer", t);
      workerA.setExpression("focused", 0, blink);
      hammer.visible = true;

      workerB.root.visible = true;
      workerB.root.position.set(3.4, 0.18, -0.4);
      workerB.root.rotation.y = -0.3;
      workerB.setPose("idle", t + 1.1);
      workerB.setExpression("calm", 0, blink);

      const fly = smoothstep(4.6, 9.4, t);
      camera.position.set(-4.5 + fly * 10.5, 2.4 + fly * 5.2, 6.4 + fly * 17.5);
      camTarget.set(0.2, 0.6 - fly * 4.5, 0);

    // ------------------------------------------------------------------------
    // SHOT 2B: VAULTED KERALA JUNCTION PRIZE REVEAL (9.5 .. 11.8s)
    // ------------------------------------------------------------------------
    } else if (t < 11.8) {
      world.zoneStation.visible = true;
      baron.root.visible = true;
      baron.root.position.set(0.1, 0.8, 140 - 0.2);
      baron.root.rotation.y = 0.05;
      baron.setPose("cheer", t);
      baron.setExpression("smug", 0, blink);

      const pull = smoothstep(9.5, 11.8, t);
      camera.position.set(-0.3 + pull * 0.5, 3.2 + pull * 0.4, 140 + 15.2 - pull * 0.8);
      camTarget.set(0.1, 2.85, 140 - 0.6);

    // ------------------------------------------------------------------------
    // SHOT 3A: 4 ENGINEERS ON JUTTING BEAM OVER GORGE (11.8 .. 16.2s)
    // ------------------------------------------------------------------------
    } else if (t < 16.2) {
      world.zoneGorge.visible = true;
      world.updateBridgeThermal(0, 0, t);

      const lineActors = [workerA, workerB, workerC, hero];
      const xs = [-3.0, -1.1, 0.8, 2.8];
      for (let i = 0; i < 4; i++) {
        const act = lineActors[i];
        act.root.visible = true;
        act.root.position.set(xs[i], -0.05, 2.72);
        act.root.rotation.y = 0;
        act.setPose("sitDangle", t + i * 0.7);
        act.setExpression(i === 3 ? "focused" : "calm", 0, blink);
      }

      const push = smoothstep(11.8, 16.0, t);
      camera.position.set(-0.2 + push * 2.1, 2.2 - push * 0.3, 12.8 - push * 5.2);
      camTarget.set(0.0 + push * 2.4, 0.35, 2.4);

    // ------------------------------------------------------------------------
    // SHOT 3B: BOSS CROUCHES AT GAP -> STANDS & TURNS PURPLE (16.2 .. 26.2s)
    // ------------------------------------------------------------------------
    } else if (t < 26.2) {
      world.zoneGorge.visible = true;
      world.updateHeroGap(0.32, 0);

      hero.root.visible = true;
      hero.root.position.set(35.0, 0.14, 1.45);
      hero.root.rotation.y = -0.75;
      hero.setPose("idle", t);
      hero.setExpression("calm", 0, blink);

      const furyP = smoothstep(18.1, 19.2, t);
      boss.root.visible = true;
      boss.root.position.set(33.1, 0.14, 1.45);
      boss.root.rotation.y = 0.72;
      cane.visible = true;
      if (t < 18.1) {
        boss.setPose("crouchInspect", t);
        boss.setExpression("focused", 0, blink);
        cane.visible = false;
        camera.position.set(33.7, 1.55, 6.2);
        camTarget.set(33.75, 0.85, 0.9);
      } else {
        boss.setPose("bossFurious", t);
        boss.setExpression("furious", furyP, false);
        const zoomBoss = smoothstep(18.1, 23.5, t);
        const qShake = furyP > 0.3 ? Math.sin(t * 36) * 0.03 * furyP : 0;
        camera.position.set(34.0 - zoomBoss * 0.15 + qShake, 2.15 + zoomBoss * 0.1, 8.6 - zoomBoss * 0.5);
        camTarget.set(34.0 - zoomBoss * 0.15, 1.3 + zoomBoss * 0.2, 0.5);
      }

    // ------------------------------------------------------------------------
    // SHOT 4A: YELLOW LATTICE GANTRY CRANE DROPS RAILS (26.2 .. 29.8s)
    // ------------------------------------------------------------------------
    } else if (t < 29.8) {
      world.zoneStation.visible = true;
      world.gantryGroup.visible = true;
      const drop = smoothstep(26.5, 27.3, t);
      const ry = THREE.MathUtils.lerp(4.0, 0.85, drop);
      world.hoistedRail.position.y = ry;
      const cableH = Math.max(0.3, 5.4 - ry);
      world.hoistCableL.scale.y = cableH / 3.2;
      world.hoistCableL.position.y = ry + cableH * 0.5;
      world.hoistCableR.scale.y = cableH / 3.2;
      world.hoistCableR.position.y = ry + cableH * 0.5;

      baron.root.visible = true;
      baron.root.position.set(0.2, 0.8, 140 + 0.2);
      baron.root.rotation.y = 0;
      baron.setPose("cheer", t);
      baron.setExpression("smug", 0, blink);

      for (let i = 0; i < 3; i++) {
        const w = [workerA, workerB, workerC][i];
        w.root.visible = true;
        w.root.position.set(-2.6 + i * 2.6, 0.15, 140 + 2.4);
        w.setPose("cheer", t + i);
        w.setExpression("thrilled", 0, blink);
      }

      const dropBounce = t > 27.1 && t < 27.6 ? Math.sin((t - 27.1) * 28) * 0.08 : 0;
      camera.position.set(0.3, 3.6 + dropBounce, 140 + 13.8);
      camTarget.set(0.1, 2.5, 140 + 1.5);

    // ------------------------------------------------------------------------
    // SHOT 4B: VANDERGOLD LUXURY EXPRESS CABIN WITH LAMPS & TEA (29.8 .. 33.4s)
    // ------------------------------------------------------------------------
    } else if (t < 33.4) {
      world.zoneCoaches.visible = true;
      world.rivalCoach.position.y = 0.85;
      for (let i = 0; i < world.coachBgPalms.length; i++) {
        const px = ((-36 + i * 8 - (t - 29.8) * 14) % 80 + 80) % 80 - 40;
        world.coachBgPalms[i].position.x = px;
      }

      baron.root.visible = true;
      baron.root.position.set(-0.45, 1.92, 280 - 0.15);
      baron.root.rotation.y = 0.2;
      baron.setPose("sipTea", t);
      baron.setExpression("smug", 0, blink);
      teacup.visible = true;

      camera.position.set(0.05, 3.25, 280 + 6.4);
      camTarget.set(0.0, 3.0, 280 + 0.1);

    // ------------------------------------------------------------------------
    // SHOT 4C1: BOSS RATTLING IN TEAK WINDOW BAY (33.4 .. 36.6s)
    // ------------------------------------------------------------------------
    } else if (t < 36.6) {
      world.zoneCoaches.visible = true;
      const rattleY = Math.sin(t * 28) * 0.14 + Math.cos(t * 11) * 0.08;
      world.bossCoach.position.y = 0.85 + rattleY;
      for (let i = 0; i < world.coachBgPalms.length; i++) {
        const px = ((-36 + i * 8 - (t - 33.4) * 14) % 80 + 80) % 80 - 40;
        world.coachBgPalms[i].position.x = px + 22;
      }

      boss.root.visible = true;
      boss.root.position.set(22.0, 1.56 + rattleY, 280 + 0.35);
      boss.root.rotation.y = 0.08;
      boss.setPose("idle", t);
      boss.setExpression("furious", 0.2, false);

      const shakeX = Math.sin(t * 36) * 0.1;
      const shakeY = Math.cos(t * 29) * 0.1;
      camera.position.set(22.0 + shakeX, 3.25 + shakeY, 280 + 7.4);
      camTarget.set(22.0, 3.2, 280 + 0.3);

    // ------------------------------------------------------------------------
    // SHOT 4C2: BOSS HOLDING NEWSPAPER ON VAULTED STATION BOARDWALK (36.6 .. 39.5s)
    // ------------------------------------------------------------------------
    } else if (t < 39.5) {
      world.zoneStation.visible = true;
      boss.root.visible = true;
      boss.root.position.set(0.0, 0.82, 140 - 0.5);
      boss.root.rotation.y = 0.05;
      boss.setPose("leanPaper", t);
      boss.setExpression("furious", 0.3, false);
      newspaper.visible = true;

      camera.position.set(0.0, 2.35, 140 + 4.4);
      camTarget.set(0.0, 1.75, 140 - 0.4);

    // ------------------------------------------------------------------------
    // SHOT 4D: CROWD RUSHES PAST "ALL ABOARD!" SIGN TO RIVAL TRAIN (39.5 .. 43.0s)
    // ------------------------------------------------------------------------
    } else if (t < 43.0) {
      world.zoneStation.visible = true;
      allAboardSign.visible = true;

      for (let i = 0; i < crowdActors.length; i++) {
        const ca = crowdActors[i];
        ca.root.visible = true;
        const progress = (t - 39.5) * 2.6;
        ca.root.position.set(-4.5 + i * 1.8 + progress, 0.82, 140 + 0.4 + (i % 2) * 1.1);
        ca.root.rotation.y = Math.PI * 0.45;
        ca.setPose("run", t + i * 0.5);
        ca.setExpression("thrilled", 0, blink);
      }

      camera.position.set(0.8, 3.1, 140 + 10.8);
      camTarget.set(1.2, 1.85, 140 + 0.5);

    // ------------------------------------------------------------------------
    // SHOT 5: TOOLBOX CALENDAR/THERMOMETER + COIN & PAPER IN BOLTED GAP (43.0 .. 59.4s)
    // ------------------------------------------------------------------------
    } else if (t < 59.4) {
      world.zoneGorge.visible = true;
      heatSky = smoothstep(43.2, 56.0, t);

      const isJuly = t >= 51.4;
      world.calBoard.material.map = isJuly ? world.calTexJuly : world.calTexMay;
      world.calBoard.material.needsUpdate = true;

      const mercH = 0.42 + heatSky * 0.58;
      world.mercuryCol.scale.y = mercH;
      world.mercuryCol.position.y = -0.5 + mercH * 0.42;

      let gapW = 0.28;
      if (t < 48.0) {
        gapW = 0.28 - smoothstep(44.5, 48.0, t) * 0.14;
      } else if (t < 51.4) {
        gapW = 0.14;
      } else {
        gapW = 0.14 - smoothstep(51.4, 53.0, t) * 0.105;
      }
      world.updateHeroGap(gapW, heatSky * 0.78);

      if (t >= 48.3 && t < 51.4) {
        world.coinMesh.visible = true;
        const drop = smoothstep(48.3, 48.85, t);
        world.coinMesh.position.set(0, THREE.MathUtils.lerp(1.55, 0.58, drop), 0.92);
      }
      if (t >= 51.7 && t < 55.2) {
        world.paperMesh.visible = true;
        const slide = smoothstep(51.7, 52.3, t);
        world.paperMesh.position.set(0, THREE.MathUtils.lerp(1.55, 0.68, slide), 0.92);
      }

      hero.root.visible = true;
      hero.root.position.set(32.15, 0.14, -1.45);
      hero.root.rotation.y = 0.3;
      hero.setPose("pointGap", t);
      hero.setExpression("calm", 0, blink);

      if (t >= 54.6) {
        boss.root.visible = true;
        boss.root.position.set(35.45, 0.14, -1.35);
        boss.root.rotation.y = -0.35;
        boss.setPose("bossThrilled", t);
        boss.setExpression("thrilled", 0, blink);
        cane.visible = true;
      }

      const zoomOut = smoothstep(54.5, 57.5, t);
      camera.position.set(33.9, 2.25 + zoomOut * 0.65, 5.4 + zoomOut * 5.0);
      camTarget.set(33.9, 0.8 + zoomOut * 0.5, -0.3 - zoomOut * 0.6);

    // ------------------------------------------------------------------------
    // SHOT 6: RIVAL GAPLESS RAILS GROAN ON OPEN LATTICE BRIDGE (59.4 .. 66.6s)
    // ------------------------------------------------------------------------
    } else if (t < 66.6) {
      world.zoneGorge.visible = true;
      heatSky = 0.95;
      const heat = 0.4 + smoothstep(59.8, 66.0, t) * 0.55;
      world.updateBridgeThermal(heat, 0, t);

      baron.root.visible = true;
      baron.root.position.set(-22.5, 0.35, 4.4);
      baron.root.rotation.y = 0.6;
      baron.setPose("lounge", t);
      baron.setExpression("smug", 0, blink);

      hero.root.visible = true;
      hero.root.position.set(19.5, 0.14, 1.8);
      hero.root.rotation.y = -Math.PI * 0.5;
      hero.setPose("idle", t);
      hero.setExpression("shocked", 0, false);

      const groanPan = smoothstep(59.4, 66.4, t);
      const buzz = Math.sin(t * 48) * 0.025 * heat;
      camera.position.set(-16.0 + groanPan * 28.0 + buzz, 4.2 - groanPan * 0.6, 15.0 - groanPan * 2.0);
      camTarget.set(-3.5 + groanPan * 7.5, 0.2, 0.4);

    // ------------------------------------------------------------------------
    // SHOT 7A: HERO'S EXTRUDED RAIL GAPS CLOSE FLUSH STRAIGHT (66.6 .. 72.2s)
    // ------------------------------------------------------------------------
    } else if (t < 72.2) {
      world.zoneGorge.visible = true;
      heatSky = 1.0;
      const closeGap = smoothstep(68.2, 70.2, t);
      const gapNow = 0.12 * (1 - closeGap);
      world.updateHeroGap(gapNow, 0.92);

      camera.position.set(30.4, 1.45, 2.25 - closeGap * 0.45);
      camTarget.set(34.5, 0.34, 0.45);

    // ------------------------------------------------------------------------
    // SHOT 7B: SUNSET SUN-KINK SNAKE & LOCOMOTIVE DERAILMENT (72.2 .. 80.0s)
    // ------------------------------------------------------------------------
    } else {
      world.zoneGorge.visible = true;
      heatSky = 1.0;
      sunsetMix = smoothstep(72.2, 74.5, t);
      const kink = easeOutBack(clamp01((t - 74.1) / 0.9));
      world.updateBridgeThermal(1.0, kink, t);

      world.locoDerail.visible = true;
      const travel = smoothstep(73.2, 77.2, t);
      const lx = THREE.MathUtils.lerp(-22.0, -0.8, travel);
      const crashP = smoothstep(76.6, 79.8, t);
      const ly = 0.4 + Math.sin(crashP * Math.PI * 0.45) * 0.95 - Math.pow(crashP, 1.8) * 10.5;
      const lz = Math.pow(crashP, 1.3) * 5.4;
      world.locoDerail.position.set(lx, ly, lz);
      world.locoDerail.rotation.set(crashP * 1.18, -crashP * 0.44, -crashP * 0.34);
      animateLocomotive(world.locoDerail, t, 2.3);

      const shakeAmt = t > 76.6 ? 0.2 * (1 - smoothstep(78.8, 80.0, t)) : 0;
      const sx = Math.sin(t * 44) * shakeAmt;
      const sy = Math.cos(t * 37) * shakeAmt;

      const camPull = smoothstep(72.2, 79.5, t);
      camera.position.set(-9.5 + camPull * 8.0 + sx, 4.8 + camPull * 2.2 + sy, 14.8 + camPull * 5.5);
      camTarget.set(-2.5 + camPull * 2.0, 0.2 - crashP * 3.8, lz * 0.5);
    }

    // Dynamic Sky & Golden Sunset Climax
    const skyCool = new THREE.Color(0x7cc4f5);
    const skyHot = new THREE.Color(0xffb56b);
    const skySunset = new THREE.Color(0xd96846);
    const activeSky = skyCool.clone().lerp(skyHot, heatSky).lerp(skySunset, sunsetMix);
    scene.background = activeSky;
    scene.fog.color.copy(activeSky);

    world.sunSphere.position.set(16 - sunsetMix * 20, 26 - sunsetMix * 14, -54);
    world.sunSphere.scale.setScalar(1.0 + heatSky * 0.85 + sunsetMix * 0.65);
    world.sunSphere.material.color
      .setHex(0xffe484)
      .lerp(new THREE.Color(0xff9b24), heatSky)
      .lerp(new THREE.Color(0xff5a26), sunsetMix);
    lights.sun.color
      .setHex(0xfff4d6)
      .lerp(new THREE.Color(0xffad52), heatSky * 0.75)
      .lerp(new THREE.Color(0xff6b38), sunsetMix * 0.7);
    lights.sun.intensity = 2.0 + heatSky * 0.85 - sunsetMix * 0.25;

    // Gentle cloud drift
    world.cloudsGroup.position.x = -t * 0.12;

    lights.sun.position.set(camTarget.x + 14, camTarget.y + 24, camTarget.z + 12);
    lights.sun.target.position.copy(camTarget);
    lights.sun.target.updateMatrixWorld();

    for (const a of [hero, boss, baron, workerA, workerB, workerC, ...crowdActors]) {
      if (a.root.visible) {
        a.head.getWorldPosition(tmpVec);
        const dx = camera.position.x - tmpVec.x;
        const dz = camera.position.z - tmpVec.z;
        if (Math.hypot(dx, dz) > 0.1) {
          a.head.lookAt(camera.position.x, tmpVec.y + 0.05, camera.position.z);
        }
      }
    }

    camera.lookAt(camTarget);

    ui.subtitle.textContent = getActiveSubtitle(t);

    const badgeText = getActiveBadge(t);
    if (badgeText) {
      ui.badgeTop.style.display = "flex";
      ui.badgeTop.textContent = badgeText;
    } else {
      ui.badgeTop.style.display = "none";
    }

    const st = getActiveStamp(t);
    if (st) {
      ui.stampWrap.style.opacity = String(st.opacity);
      ui.stampWrap.style.transform = `scale(${st.scale.toFixed(3)})`;
      ui.stampKicker.textContent = st.kicker;
      ui.stampWord.textContent = st.word;
      ui.stampWord.className = st.danger ? "stamp-main danger" : "stamp-main";
      ui.stampMl.textContent = st.ml;
    } else {
      ui.stampWrap.style.opacity = "0";
    }
  }

  return { update, dur: cueMap.dur || 80.0 };
}
