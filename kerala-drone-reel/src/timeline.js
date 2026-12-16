import * as THREE from "three";
import cueMap from "./cue_map.json";
import { clamp, easeOutBack, invLerp, lerp, smoothstep } from "./toon.js";

export const DURATION = cueMap.dur || 104.0;

const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();

function setCam(camera, px, py, pz, lx, ly, lz) {
  _camPos.set(px, py, pz);
  _camLook.set(lx, ly, lz);
  camera.position.copy(_camPos);
  camera.lookAt(_camLook);
}

const STAMP_META = [
  { key: "frame", the: "the", word: "FRAME", ml: "ഫ്രെയിം", dur: 1.35 },
  { key: "esc", the: "the", word: "ESC", ml: "സ്പീഡ് കൺട്രോളർ", dur: 1.35 },
  { key: "brain", the: "the", word: "BRAIN", ml: "ഫ്ലൈറ്റ് കൺട്രോളർ", dur: 1.45 },
  { key: "gyro", the: "the", word: "GYROSCOPE", ml: "ജൈറോസ്കോപ്പ്", dur: 1.55 },
  { key: "gps", the: "the", word: "GPS", ml: "ജി.പി.എസ്", dur: 1.35 },
];

export function applyTimeline(t, { camera, courtyard, livingRoom, mems, memsLights, drone, ui }) {
  const { shots, events, stamps, subtitles } = cueMap;

  // =========================================================================
  // 1. DEFAULT VISIBILITY & NEUTRAL STATE RESET
  // =========================================================================
  const isMemsMacro = t >= 73.2 && t < 77.5;
  const isIndoor = t >= shots.indoor && t < shots.shell;

  courtyard.root.visible = !isMemsMacro && !isIndoor;
  livingRoom.root.visible = !isMemsMacro && isIndoor;
  mems.root.visible = isMemsMacro;
  memsLights.visible = isMemsMacro;
  drone.root.visible = !isMemsMacro;

  // Ambient palm sway & drifting clouds in courtyard (exact periodic phase over DURATION!)
  const loopPhase = (t / DURATION) * Math.PI * 2;
  for (let i = 0; i < courtyard.palms.length; i++) {
    courtyard.palms[i].crown.rotation.z = Math.sin(loopPhase * 19 + i * 1.9) * 0.045;
  }
  for (let i = 0; i < courtyard.clouds.length; i++) {
    courtyard.clouds[i].cg.position.x = courtyard.clouds[i].baseX + Math.sin(loopPhase * 2 + i * 2.1) * 0.85;
  }

  // Interactive courtyard prop defaults
  courtyard.controllerGroup.visible = t < shots.gyro || t >= 103.4;
  courtyard.controllerGroup.scale.setScalar(t >= 103.4 ? easeOutBack(invLerp(103.4, DURATION, t)) : 1);
  courtyard.handGroup.visible = false;
  courtyard.boingArc.visible = false;
  for (const r of courtyard.radioRings) r.visible = false;
  courtyard.stickRPivot.rotation.set(0, 0, 0);

  courtyard.mirrorGroup.visible = false;
  courtyard.gpsGroup.visible = false;
  courtyard.windGroup.visible = false;

  livingRoom.driftArrows.visible = false;
  livingRoom.greenArrow.visible = false;

  // Reset drone rig sub-components
  drone.root.position.set(0, 0.025, 0);
  drone.root.rotation.set(0, 0, 0);
  drone.bodyTilt.position.set(0, 0, 0);
  drone.bodyTilt.rotation.set(0, 0, 0);

  drone.plankGroup.visible = t < 8.5 || t >= 103.5;
  drone.fullBoard.visible = t < events.wood_cut || t >= 103.5;
  drone.cutGuideGroup.visible = false;
  drone.blockedAirGroup.visible = false;
  drone.xFrameGroup.visible = t >= events.wood_cut && t < 103.5;
  drone.qBadge.visible = false;
  drone.bodyTorqueRing.visible = false;

  // Show ESC phase wires from motor closeup onward (13.4s..103.4s)
  const wiresVis = t >= 13.4 && t < 103.4;
  for (const w of drone.xFrameGroup.userData.wires || []) w.visible = wiresVis;

  drone.batteryGroup.visible = t >= events.battery_snap && t < 103.5;
  drone.escGroup.visible = t >= events.esc_drop && t < 103.5;
  drone.brainGroup.visible = t >= events.brain_drop && t < 103.5;
  drone.flowCamGroup.visible = isIndoor;
  drone.scanCone.visible = t >= events.flow_cam && t < shots.shell;
  drone.shellGroup.visible = t >= events.shell_snap && t < 103.65;

  // Reset plank wedges cleanly (only spawned when cutting at wood_cut!)
  for (const c of drone.cutChunks) {
    c.group.visible = t >= events.wood_cut && t < 8.5;
    c.group.position.copy(c.basePos);
    c.group.rotation.set(0, c.group.rotation.y, 0);
    c.group.scale.setScalar(1);
  }

  // Reset motorbells & props
  for (let i = 0; i < 4; i++) {
    const m = drone.motors[i];
    const p = drone.props[i];
    m.group.visible = t >= events.motors_snap && t < 103.5;
    m.group.position.y = m.baseY;
    m.rotorBell.position.y = 0.046;
    m.bellShell.visible = true;
    m.bellBand.visible = true;
    m.bellTopLid.visible = true;
    m.noBrushGroup.visible = false;
    for (const cm of m.coils) {
      cm.emissive.setHex(0x000000);
      cm.emissiveIntensity = 0;
    }

    p.group.visible = t >= events.props_attach && t < 103.5;
    p.group.position.y = m.group.visible ? p.baseY : 0.044;
    p.spinner.rotation.set(0, 0, 0);
    p.blurMat.opacity = 0;
    p.spinCw.visible = false;
    p.spinCcw.visible = false;
    p.airDown.visible = false;
    p.airUp.visible = false;
    p.thrustArrow.visible = false;

    // Reset blade twist & color (b2 is rotated PI around Y so both share identical pitch sign!)
    const mirrored = t >= events.prop_mirror && p.diag === 1 && !(t >= 47.0 && t < 49.0 && i === 1);
    const twist = mirrored ? -0.24 : 0.24;
    p.b1.rotation.x = twist;
    p.b2.rotation.x = twist;
    const isDarkAeroBlade = t >= events.shell_snap + 0.45 && t < 103.5;
    const bladeHex = isDarkAeroBlade ? 0x2c3342 : t >= 47.0 && t < 48.8 && i === 1 ? 0xef4e3c : 0xd8a86b;
    p.b1.material.color.setHex(bladeHex);
    p.b2.material.color.setHex(bladeHex);
  }

  // =========================================================================
  // 2. CONTINUOUS SPIN PHYSICS & VISUAL PROPELLER DIRECTION
  // =========================================================================
  let baseRpm = 0;
  let timeScale = 1.0;

  if (t >= 14.2 && t < 18.8) {
    baseRpm = 6.5; // motor_whir closeup rotation
  } else if (t >= 18.8 && t < 21.8) {
    baseRpm = 0; // direct battery fails! handled with slight twitch below
  } else if (t >= 21.8 && t < 24.3) {
    baseRpm = 7.2; // sequential coils spin magnet ring
  } else if (t >= 24.3 && t < 26.6) {
    baseRpm = 22.0; // ESC powers up all 4 props smoothly
  } else if (t >= shots.spintorque && t < shots.shell) {
    if (t >= events.slowmo_on && t < events.torque_balance) {
      timeScale = 0.22;
    }
    baseRpm = 34.0 * timeScale;
  } else if (t >= shots.shell && t < 103.5) {
    baseRpm = 30.0;
  }

  for (let i = 0; i < 4; i++) {
    const p = drone.props[i];
    const m = drone.motors[i];
    // Before torque_balance (35.1s), all 4 motors spin CW (+1). After 35.1s, diag=1 reverses (-1).
    const dir = t >= events.torque_balance && p.diag === 1 ? -1 : 1;

    if (t >= 19.8 && t < 21.8) {
      // Unsuccessful twitch when wired straight to LiPo battery
      p.spinner.rotation.y = Math.sin(t * 28.0 + i) * 0.14;
      m.rotorBell.rotation.y = p.spinner.rotation.y;
    } else if (baseRpm > 0) {
      const ang = t * baseRpm * dir + i * 0.7;
      p.spinner.rotation.y = ang;
      m.rotorBell.rotation.y = ang;
      p.blurMat.opacity = clamp((baseRpm - 10) / 30, 0, 0.36);
    }
  }

  // =========================================================================
  // 3. SHOT-BY-SHOT CHOREOGRAPHY (0.00s -> 104.00s)
  // =========================================================================

  // --- SHOT 1: FRAME (0.0s .. 11.0s) ---
  if (t < shots.motors) {
    if (t < 3.2) {
      // Wide-medium tabletop view showing entire picnic table + veranda chairs + Kerala cottage!
      const u = smoothstep(invLerp(0.0, 3.2, t));
      setCam(camera, lerp(1.95, 1.55, u), lerp(1.95, 2.25, u), lerp(2.85, 2.45, u), 0, 0.04, -0.1);
      for (let i = 0; i < 4; i++) {
        const dropStart = events.props_attach + i * 0.18;
        if (t < dropStart) {
          drone.props[i].group.visible = false;
        } else {
          const dt = easeOutBack(invLerp(dropStart, dropStart + 0.32, t));
          drone.props[i].group.position.y = lerp(0.55, 0.044, dt);
        }
      }
    } else if (t < 5.5) {
      // Rising overhead view: air blocked against solid square plank
      setCam(camera, 0.65, 2.75, 2.05, 0, 0.04, 0);
      drone.blockedAirGroup.visible = true;
      drone.blockedAirGroup.position.y = Math.sin(t * 10.0) * 0.035;
    } else if (t < 9.5) {
      // Top-down fast-forward X-frame wood carving!
      const u = smoothstep(invLerp(5.5, 6.2, t));
      setCam(camera, lerp(0.65, 0.08, u), lerp(2.75, 3.15, u), lerp(2.05, 0.85, u), 0, 0.04, 0);
      drone.cutGuideGroup.visible = t < 6.4;
      if (t >= events.wood_cut) {
        const fly = smoothstep(invLerp(events.wood_cut, events.wood_cut + 1.15, t));
        for (let i = 0; i < 4; i++) {
          const ch = drone.cutChunks[i];
          ch.group.position.copy(ch.basePos).addScaledVector(ch.dir, fly * 1.45);
          ch.group.position.y -= fly * fly * 0.9;
          ch.group.rotation.x = fly * 2.2 * (i % 2 === 0 ? 1 : -1);
          ch.group.scale.setScalar(Math.max(0.001, 1 - fly));
          if (fly > 0.96) ch.group.visible = false;
        }
      }
    } else {
      // Reveal entire sleek X-Frame cleanly inside frame + FRAME stacked stamp
      drone.plankGroup.visible = false;
      const u = smoothstep(invLerp(9.5, 10.8, t));
      setCam(camera, lerp(0.08, 1.45, u), lerp(3.15, 2.05, u), lerp(0.85, 2.55, u), 0, 0.05, 0);
    }
  }

  // --- SHOT 2: BRUSHLESS MOTORS (11.0s .. 18.8s) ---
  else if (t < shots.esc) {
    if (t < 13.8) {
      setCam(camera, 1.45, 1.85, 2.65, 0, 0.08, 0);
      drone.qBadge.visible = t >= 11.3 && t < 12.45;
      drone.qBadge.rotation.y = t * 2.5;
      for (let i = 0; i < 4; i++) {
        const s0 = events.motors_snap + i * 0.12;
        if (t < s0) {
          drone.motors[i].group.visible = false;
          drone.props[i].group.position.y = 0.044;
        } else {
          const pop = easeOutBack(invLerp(s0, s0 + 0.32, t));
          drone.motors[i].group.scale.setScalar(pop);
          drone.props[i].group.position.y = lerp(0.044, drone.props[i].baseY, pop);
        }
      }
    } else {
      // Macro Cutaway Close-Up on Motor RR: bell wall hides so bright Red/Blue magnets spin around stationary copper coils!
      const u = smoothstep(invLerp(13.8, 14.7, t));
      setCam(
        camera,
        lerp(1.45, 0.78, u),
        lerp(1.85, 0.56, u),
        lerp(2.65, 1.02, u),
        lerp(0, 0.44, u),
        lerp(0.08, 0.10, u),
        lerp(0, 0.44, u)
      );
      const heroMotor = drone.motors[3];
      heroMotor.bellTopLid.visible = false;
      heroMotor.bellShell.visible = false;
      heroMotor.bellBand.visible = false;
      drone.props[3].group.position.y = 0.38;
      if (t >= 17.15) {
        heroMotor.noBrushGroup.visible = true;
        const pulse = 0.85 + Math.sin(t * 14.0) * 0.15;
        heroMotor.noBrushGroup.scale.setScalar(pulse);
      }
    }
  }

  // --- SHOT 3: BATTERY & ESC (18.8s .. 26.6s) ---
  else if (t < shots.spintorque) {
    drone.root.position.y = 0.16;
    if (t < 21.8) {
      setCam(camera, 1.85, 1.15, 2.75, 0, 0.14, 0);
      if (t >= events.battery_snap) {
        const bPop = easeOutBack(invLerp(events.battery_snap, events.battery_snap + 0.42, t));
        drone.batteryGroup.position.set(0, -0.072, lerp(0.65, 0, bPop));
      }
    } else if (t < 24.2) {
      // Coil Firing Closeup on motor RR + 3 phase wires!
      setCam(camera, 0.78, 0.56, 1.02, 0.44, 0.16, 0.44);
      const hm = drone.motors[3];
      hm.bellTopLid.visible = false;
      hm.bellShell.visible = false;
      hm.bellBand.visible = false;
      drone.props[3].group.position.y = 0.38;
      const activePhase = Math.floor(t * 10.0) % 3;
      for (let k = 0; k < 12; k++) {
        if (k % 3 === activePhase) {
          hm.coils[k].emissive.setHex(0xff9c24);
          hm.coils[k].emissiveIntensity = 1.65;
        }
      }
    } else {
      // Full-frame drone with ESC PCB dropping cleanly + ESC Stamp!
      const u = smoothstep(invLerp(24.2, 24.9, t));
      setCam(camera, lerp(0.78, 1.45, u), lerp(0.56, 1.75, u), lerp(1.02, 2.75, u), 0, 0.18, 0);
      if (t >= events.esc_drop) {
        const dPop = easeOutBack(invLerp(events.esc_drop, events.esc_drop + 0.45, t));
        drone.escGroup.position.y = lerp(0.65, 0.046, dPop);
      }
    }
  }

  // --- SHOT 4: SPIN & COUNTER-TORQUE (26.6s .. 38.7s) ---
  else if (t < shots.mirrored) {
    if (t < events.slowmo_on) {
      // Low backyard hero shot framing entire hovering quad + Kerala house behind!
      setCam(camera, 0.42, 0.78, 3.35, 0, 0.55, 0);
      const lift = smoothstep(invLerp(26.6, 28.0, t));
      drone.root.position.y = lerp(0.16, 0.62, lift);
      if (t >= events.takeoff_spin) {
        drone.bodyTilt.rotation.y = -(t - events.takeoff_spin) * 9.5;
      }
    } else if (t < events.torque_balance) {
      // Overhead SLOW MOTION breakdown: all 4 cyan prop rings + huge RED counter-torque ring framed cleanly!
      const u = smoothstep(invLerp(events.slowmo_on, events.slowmo_on + 0.7, t));
      setCam(camera, lerp(0.42, 0.0, u), lerp(0.78, 2.85, u), lerp(3.35, 2.05, u), 0, 0.60, 0);
      drone.root.position.y = 0.62;
      drone.bodyTilt.rotation.y = -(t - events.slowmo_on) * 1.45;
      drone.bodyTorqueRing.visible = true;
      drone.bodyTorqueRing.rotation.y = -t * 2.2;
      for (const p of drone.props) {
        p.spinCw.visible = true;
        p.spinCw.rotation.y = t * 2.4;
      }
    } else {
      // Opposite corners flip spin -> torque cancels -> rock-solid calm hover!
      setCam(camera, 0.0, 2.75, 2.15, 0, 0.60, 0);
      drone.root.position.y = 0.62 + Math.sin(t * 2.5) * 0.02;
      const settle = smoothstep(invLerp(events.torque_balance, events.torque_balance + 0.85, t));
      drone.bodyTilt.rotation.y = lerp(-0.8, 0, settle);
      for (const p of drone.props) {
        if (p.diag === 0) {
          p.spinCw.visible = true;
          p.spinCw.rotation.y = t * 4.5;
        } else {
          p.spinCcw.visible = true;
          p.spinCcw.rotation.y = -t * 4.5;
        }
      }
    }
  }

  // --- SHOT 5: MIRRORED PROPS & FLIP CRASH (38.7s .. 49.0s) ---
  else if (t < shots.controller) {
    if (t < events.prop_mirror) {
      // Low backyard shot: 2 down cyan arrows, 2 UP orange arrows across whole quad!
      setCam(camera, 0.45, 0.78, 3.25, 0, 0.28, 0);
      drone.root.position.y = 0.18 + Math.sin(t * 26.0) * 0.015;
      for (const p of drone.props) {
        if (p.diag === 0) p.airDown.visible = true;
        else p.airUp.visible = true;
      }
    } else if (t < 46.8) {
      // Mirror glass stand visible next to quadcopter + rotating mirrored blades lifting cleanly!
      courtyard.mirrorGroup.visible = true;
      courtyard.refProp.rotation.z = t * 5.2;
      const popM = easeOutBack(invLerp(events.prop_mirror, events.prop_mirror + 0.45, t));
      courtyard.mirrorGroup.scale.setScalar(popM);
      setCam(camera, 1.35, 1.15, 2.68, 0.20, 0.28, 0);
      const lift = smoothstep(invLerp(43.4, 45.2, t));
      drone.root.position.y = lerp(0.18, 0.56, lift);
      for (const p of drone.props) {
        p.airDown.visible = t >= 43.2;
      }
    } else {
      // Wrong prop installed backwards -> flips sideways crashing onto table!
      setCam(camera, 0.85, 0.92, 3.10, 0, 0.28, 0);
      const crashP = invLerp(events.flip_crash, events.flip_crash + 0.9, t);
      if (t < events.flip_crash) {
        drone.root.position.y = 0.48;
      } else {
        const cEase = smoothstep(crashP);
        drone.root.position.y = lerp(0.48, 0.14, cEase);
        drone.bodyTilt.rotation.z = lerp(0, Math.PI * 0.92, Math.sin(cEase * Math.PI * 0.5));
        drone.bodyTilt.rotation.x = lerp(0, 0.35, cEase);
      }
    }
  }

  // --- SHOT 6: RC CONTROLLER & BRAIN FLIGHT CONTROLLER (49.0s .. 59.2s) ---
  else if (t < shots.maneuvers) {
    drone.root.position.set(0.10, 0.62 + Math.sin(t * 2.2) * 0.02, -0.25);
    if (t < 55.8) {
      // Frames BOTH full RC transmitter + Kerala hand in foreground AND full hovering drone behind!
      setCam(camera, 0.12, 1.18, 3.15, -0.05, 0.36, 0.05);
      if (t >= 51.6) {
        courtyard.handGroup.visible = true;
        const reach = smoothstep(invLerp(51.6, 52.6, t));
        courtyard.handGroup.position.set(lerp(0.62, 0.24, reach), lerp(0.28, 0.12, reach), lerp(0.40, 0.12, reach));
      }
      if (t >= events.stick_boing) {
        const bT = t - events.stick_boing;
        courtyard.stickRPivot.rotation.x = -0.36 * Math.exp(-bT * 2.5) * Math.cos(bT * 18.0);
        courtyard.boingArc.visible = bT < 1.8;
        for (let r = 0; r < 3; r++) {
          const rm = courtyard.radioRings[r];
          rm.visible = bT < 1.6;
          rm.position.y = 0.16 + ((bT * 1.4 + r * 0.28) % 0.85) * 0.45;
        }
      }
    } else {
      // Zoom nicely onto quad showing green Flight Controller ("THE BRAIN") snapping onto center!
      const u = smoothstep(invLerp(55.8, 56.6, t));
      setCam(
        camera,
        lerp(0.12, 1.12, u),
        lerp(1.18, 1.48, u),
        lerp(3.15, 1.82, u),
        lerp(-0.05, 0.10, u),
        lerp(0.36, 0.66, u),
        lerp(0.05, -0.25, u)
      );
      const bPop = easeOutBack(invLerp(events.brain_drop, events.brain_drop + 0.55, t));
      drone.brainGroup.position.y = lerp(0.58, 0.105, bPop);
    }
  }

  // --- SHOT 7: FLIGHT MANEUVERS + WIND INSTABILITY (59.2s .. 71.0s) ---
  else if (t < shots.gyro) {
    if (t < events.yaw_turn) {
      // Rear motors surge -> entire quad pitches forward & flies across yard!
      setCam(camera, 0.22, 1.12, 3.45, 0, 0.52, -0.15);
      const fwd = smoothstep(invLerp(events.pitch_fwd, events.pitch_fwd + 2.4, t));
      drone.root.position.set(0, 0.60, lerp(0.25, -0.65, fwd));
      drone.bodyTilt.rotation.x = -0.34 * Math.sin(clamp(invLerp(events.pitch_fwd, events.pitch_fwd + 2.8, t)) * Math.PI * 0.8);
      if (t >= events.pitch_fwd) {
        drone.props[2].thrustArrow.visible = true;
        drone.props[3].thrustArrow.visible = true;
      }
    } else if (t < 67.8) {
      // Overhead yaw spin showing diagonal thrust arrows clearly across whole quad!
      setCam(camera, 0.0, 3.15, 1.25, 0, 0.55, 0);
      drone.root.position.set(0, 0.58, 0);
      drone.bodyTilt.rotation.y = (t - events.yaw_turn) * 1.45;
      drone.props[0].thrustArrow.visible = true;
      drone.props[3].thrustArrow.visible = true;
    } else {
      // Sudden wind gust tips & pushes whole quad!
      setCam(camera, 0.35, 1.05, 3.45, 0, 0.58, 0);
      courtyard.windGroup.visible = true;
      const g = smoothstep(invLerp(events.wind_tilt, events.wind_tilt + 1.8, t));
      courtyard.windGroup.position.x = lerp(-1.2, 1.4, g);
      drone.root.position.set(lerp(0, 0.45, g), 0.58 - g * 0.08, 0);
      drone.bodyTilt.rotation.z = lerp(0, -0.58, g);
      drone.bodyTilt.rotation.x = lerp(0, 0.18, g);
    }
  }

  // --- SHOT 8: GYROSCOPE & 8,000 TIMES/SEC MEMS RESONATOR (71.0s .. 82.5s) ---
  else if (t < shots.gps) {
    if (t < 73.2) {
      // Dive cleanly into Flight Controller & golden GYROSCOPE IC
      const u = smoothstep(invLerp(71.0, 72.2, t));
      setCam(camera, lerp(0.35, -0.22, u), lerp(1.05, 1.04, u), lerp(3.45, 0.25, u), -0.075, 0.68, -0.075);
      drone.root.position.set(0, 0.58, 0);
    } else if (t < events.gyro_counter) {
      // Macro MEMS Cutaway PCB!
      const u = smoothstep(invLerp(73.2, 76.2, t));
      setCam(camera, lerp(0.65, -0.40, u), lerp(1.65, 1.38, u), lerp(1.55, 1.28, u), 0.14, 0.18, -0.12);
      const lidOpen = smoothstep(invLerp(73.4, 74.3, t));
      mems.lid.position.y = lerp(0.23, 0.95, lidOpen);
      mems.lid.material.opacity = 1 - lidOpen;
      mems.lid.visible = lidOpen < 0.98;
      if (t >= events.gyro_mems) {
        mems.proofMass.position.x = Math.sin(t * 58.0) * 0.032;
        mems.proofMass.position.z = Math.cos(t * 46.0) * 0.024;
        mems.memsRig.rotation.z = Math.sin(t * 9.0) * 0.055;
      } else {
        mems.proofMass.position.set(0, 0, 0);
        mems.memsRig.rotation.set(0, 0, 0);
      }
    } else {
      // Back to courtyard: whole quad steady vs wind + 8,000 TIMES/SEC counter & HUD!
      setCam(camera, 0.30, 1.02, 3.55, 0, 0.62, 0);
      courtyard.windGroup.visible = true;
      const wg = ((t - events.gyro_counter) * 0.65) % 1;
      courtyard.windGroup.position.x = lerp(-1.2, 1.4, wg);
      drone.root.position.set(0, 0.58 + Math.sin(t * 14.0) * 0.012, 0);
      drone.bodyTilt.rotation.z = Math.sin(t * 24.0) * 0.045;
    }
  }

  // --- SHOT 9: OUTDOOR GPS POSITION HOLD (82.5s .. 89.6s) ---
  else if (t < shots.indoor) {
    if (t < 86.2) {
      setCam(camera, 0.0, 1.05, 3.75, 0, 0.64, 0);
      courtyard.windGroup.visible = true;
      const dg = smoothstep(invLerp(events.wind_drift, 86.1, t));
      courtyard.windGroup.position.x = lerp(-1.2, 1.3, dg);
      drone.root.position.set(lerp(-0.22, 0.42, dg), 0.62, 0);
    } else {
      // Wide-tall sky framing ALL 3 Solar GPS Satellites + beam cones + quad below!
      const u = smoothstep(invLerp(86.2, 87.0, t));
      setCam(camera, 0.0, lerp(1.05, 1.35, u), lerp(3.75, 4.35, u), 0, lerp(0.64, 1.15, u), -0.15);
      courtyard.gpsGroup.visible = true;
      const satPop = easeOutBack(invLerp(86.2, 86.85, t));
      courtyard.gpsGroup.scale.setScalar(satPop);
      for (let i = 0; i < courtyard.satellites.length; i++) {
        const s = courtyard.satellites[i];
        s.sg.position.y = s.basePos.y + Math.sin(t * 2.2 + i) * 0.05;
        s.beamMat.opacity = t >= events.gps_beam ? 0.22 + Math.sin(t * 12.0 + i) * 0.08 : 0.0;
      }
      const lock = smoothstep(invLerp(events.gps_beam, events.gps_beam + 1.2, t));
      drone.root.position.set(lerp(0.42, 0.0, lock), 0.66, 0);
    }
  }

  // --- SHOT 10: INDOOR OPTICAL FLOW CAMERA OVER HEX RUG (89.6s .. 98.8s) ---
  else if (t < shots.shell) {
    // Full living room view: whole drone, green Kerala sofa, cyan scan beam, hex rug & drift arrows!
    const camZoom = smoothstep(invLerp(92.4, 93.6, t));
    setCam(camera, 0.0, lerp(2.25, 1.95, camZoom), lerp(3.45, 2.85, camZoom), 0, 0.45, 0.08);

    let xOff = 0;
    if (t >= events.drift_fix && t < 97.1) {
      xOff = -0.24 * Math.sin(invLerp(events.drift_fix, 97.1, t) * Math.PI);
      livingRoom.driftArrows.visible = true;
      livingRoom.greenArrow.visible = t >= 96.2;
    } else if (t >= 97.1) {
      livingRoom.driftArrows.visible = true;
      livingRoom.redArrows.visible = false;
      livingRoom.greenArrow.visible = true;
    } else {
      livingRoom.redArrows.visible = true;
    }

    drone.root.position.set(xOff, 0.94 + Math.sin(t * 2.5) * 0.02, 0.15);
    drone.scanCone.material.opacity = 0.20 + Math.sin(t * 8.0) * 0.04;
  }

  // --- SHOT 11: SLEEK WHITE SHELL FINALE & SEAMLESS LOOP CLOSURE (98.8s .. 104.0s) ---
  else {
    if (t < 102.6) {
      const u = smoothstep(invLerp(98.8, 102.2, t));
      setCam(camera, lerp(1.65, -1.42, u), lerp(1.48, 1.62, u), lerp(3.38, 3.28, u), 0, 0.56, 0);
      drone.root.position.set(0, 0.56 + Math.sin(t * 2.2) * 0.02, 0);
      if (t >= events.shell_snap) {
        const sPop = easeOutBack(invLerp(events.shell_snap, events.shell_snap + 0.55, t));
        drone.shellGroup.position.y = lerp(0.68, 0, sPop);
      }
    } else {
      // Smooth glide back to exact starting frame (104.00s === 0.00s square board pose!)
      const l = smoothstep(invLerp(102.6, DURATION, t));
      setCam(camera, lerp(-1.42, 1.95, l), lerp(1.62, 1.95, l), lerp(3.28, 2.85, l), 0, lerp(0.56, 0.04, l), lerp(0, -0.1, l));
      drone.root.position.set(0, lerp(0.56, 0.025, l), 0);
      drone.shellGroup.position.y = lerp(0, 0.95, l);
      if (t >= 103.5) {
        const pFade = smoothstep(invLerp(103.5, DURATION, t));
        drone.fullBoard.scale.setScalar(pFade);
      }
    }
  }

  // =========================================================================
  // 4. OVERLAYS: STACKED STAMPS, SLOW-MO / COUNTER BADGES, TELEMETRY HUD, SUBTITLES
  // =========================================================================

  // A. Stacked Stamps ("the / FRAME", "the / ESC", "the / BRAIN", "the / GYROSCOPE", "the / GPS")
  let activeStamp = null;
  for (const sm of STAMP_META) {
    const t0 = stamps[sm.key];
    if (t0 !== undefined && t >= t0 && t <= t0 + sm.dur) {
      activeStamp = { ...sm, elapsed: t - t0 };
      break;
    }
  }
  if (activeStamp) {
    const enter = easeOutBack(invLerp(0, 0.22, activeStamp.elapsed));
    const exit = 1 - smoothstep(invLerp(activeStamp.dur - 0.22, activeStamp.dur, activeStamp.elapsed));
    ui.stampThe.textContent = activeStamp.the;
    ui.stampWord.textContent = activeStamp.word;
    ui.stampWord.classList.toggle("compact", activeStamp.word.length >= 9);
    ui.stampMl.textContent = activeStamp.ml;
    ui.stampWrap.style.opacity = String(clamp(enter * exit, 0, 1));
    ui.stampWrap.style.transform = `scale(${lerp(0.72, 1.0, enter).toFixed(3)})`;
  } else {
    ui.stampWrap.style.opacity = "0";
  }

  // B. Top Badges (">> FAST FORWARD" during wood trim, "⏱ SLOW MOTION" during spintorque)
  if (t >= 5.6 && t < 8.4) {
    ui.badgeTop.style.display = "flex";
    ui.badgeTop.textContent = ">>  FAST TRIM";
  } else if (t >= events.slowmo_on && t < events.torque_balance) {
    ui.badgeTop.style.display = "flex";
    ui.badgeTop.textContent = "⏱  SLOW MOTION";
  } else {
    ui.badgeTop.style.display = "none";
  }

  // C. Floating 8,000 TIMES/SEC Counter + 2-Row Telemetry Meter HUD (M08 gyro_counter)
  if (t >= events.gyro_counter && t < shots.gps) {
    const cProg = smoothstep(invLerp(events.gyro_counter, events.gyro_counter + 1.35, t));
    const countVal = Math.round(lerp(5200, 8000, cProg));
    ui.counterFloat.style.display = "flex";
    ui.counterNum.textContent = countVal.toLocaleString("en-US");

    ui.powerHud.style.display = "flex";
    const pushCount = Math.round(lerp(6, 10, cProg));
    const flowCount = 7 + Math.round(Math.sin(t * 22.0) * 1.5 + 1.5);
    for (let i = 0; i < 10; i++) {
      ui.pushCells[i].className = i < pushCount ? "hud-cell active-push" : "hud-cell";
      ui.flowCells[i].className = i < flowCount ? "hud-cell active-flow" : "hud-cell";
    }
  } else {
    ui.counterFloat.style.display = "none";
    ui.powerHud.style.display = "none";
  }

  // D. Subtitles (exact word-group synced from cue_map.json!)
  let subText = "";
  for (const s of subtitles) {
    if (t >= s.t0 && t < s.t1) {
      subText = s.text;
      break;
    }
  }
  ui.subtitleEl.textContent = subText;
}
