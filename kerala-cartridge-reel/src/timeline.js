import * as THREE from 'three';
import cueMap from './cue_map.json';
import subtitles from '../subtitles.json';

export const DURATION = cueMap.duration; // 102.4s

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(x) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(x) {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBack(x) {
  const t = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function smoothWindow(t, a, b, fade = 0.25) {
  if (t < a || t > b) return 0;
  const inF = clamp01((t - a) / fade);
  const outF = clamp01((b - t) / fade);
  return Math.min(inF, outF);
}

function nearestBeatPulse(t, beats) {
  let minD = 99;
  for (let i = 0; i < beats.length; i++) {
    const d = Math.abs(t - beats[i]);
    if (d < minD) minD = d;
  }
  return Math.max(0, 1 - minD / 0.14);
}

const dummy = new THREE.Object3D();
const colDark = new THREE.Color(0x2e343c);
const colAmber = new THREE.Color(0xff9b24);
const colHot = new THREE.Color(0xfff07a);

export function applyTimeline(tRaw, world, camera, ui) {
  const t = ((tRaw % DURATION) + DURATION) % DURATION;
  const ev = cueMap.EVENTS;
  const st = cueMap.STAMPS;
  const beatPulse = nearestBeatPulse(t, cueMap.beats);

  // Reset visibilities cleanly each deterministic frame
  world.heroGroup.visible = false;
  world.solidCartridge.visible = false;
  world.cutGroup.visible = false;
  world.caliperGroup.visible = false;
  world.rulerMesh.visible = false;
  world.burnDemoGroup.visible = false;
  world.breechGroup.visible = false;
  world.arrowForward.visible = false;
  world.arrowBackward.visible = false;
  world.obturSleeve.visible = false;
  world.gasGlowMesh.visible = false;
  world.gasBubblesCore.visible = false;
  world.gasBubblesHull.visible = false;
  world.sparkGroup.visible = false;
  world.impactTicks.visible = false;
  world.shockwaveMesh.visible = false;
  world.helixGroup.visible = false;
  world.footballGroup.visible = false;
  world.eyePairGroup.visible = false;
  world.corkBottleGroup.visible = false;
  world.pistolGroup.visible = false;
  for (const oa of world.obturArrows) oa.visible = false;
  for (const ca of world.chamberArrows) ca.visible = false;

  // Reset UI layers
  ui.badgeTop.style.opacity = t > 0.3 && t < 101.6 ? '1' : '0';
  ui.crossX.style.opacity = '0';
  ui.counterFloat.style.opacity = '0';
  ui.hudChip.style.opacity = '0';
  ui.calloutTag.style.opacity = '0';
  ui.stampMain.style.opacity = '0';
  ui.stampSub.style.opacity = '0';
  ui.stampMain.className = 'stamp';
  ui.stampSub.className = 'stamp sub-ml';

  // Camera default targets
  const camPos = new THREE.Vector3(0, 3.2, 10.0);
  const camLook = new THREE.Vector3(0, 1.3, 0);

  // Reset cartridge parts
  world.heroGroup.position.set(0, 0.49, 0);
  world.heroGroup.rotation.set(0, 0, 0);
  world.heroGroup.scale.setScalar(1);
  world.solidCartridge.position.set(0, 0, 0);
  world.solidCartridge.rotation.set(0, 0, 0);
  world.casingSolid.position.set(0, 0, 0);
  world.bulletSolid.position.set(0, 1.60, 0);
  world.bulletSolid.rotation.set(0, 0, 0);
  world.cutBullet.position.set(0, 1.60, 0);
  world.cutBullet.rotation.set(0, 0, 0);
  world.primerGroup.position.set(0, 0.14, 0);
  world.cutWallL.scale.set(1, 1, 1);
  world.cutWallR.scale.set(1, 1, 1);

  // Helper for kinetic stamp
  const showStamp = (key, title, mlText, colorCls = '', compact = false) => {
    const start = st[key];
    if (start === undefined) return false;
    const end = start + 2.6;
    if (t >= start && t <= end) {
      const p = clamp01((t - start) / 0.24);
      const fade = clamp01((end - t) / 0.25);
      const scl = 0.65 + 0.35 * easeOutBack(p) + beatPulse * 0.035;
      ui.stampMain.textContent = title;
      ui.stampSub.textContent = mlText;
      ui.stampMain.className = `stamp ${colorCls} ${compact ? 'compact' : ''}`.trim();
      ui.stampMain.style.opacity = String(fade);
      ui.stampMain.style.transform = `scale(${scl.toFixed(3)})`;
      if (mlText) {
        ui.stampSub.style.opacity = String(fade);
        ui.stampSub.style.transform = `scale(${scl.toFixed(3)})`;
      }
      return true;
    }
    return false;
  };

  // =========================================================================
  // ACT 1 (0.00 .. 16.35): ANATOMY, BULLET vs CARTRIDGE, 9x19 MEASUREMENT
  // =========================================================================
  if (t < 16.35) {
    world.heroGroup.visible = true;
    world.solidCartridge.visible = true;

    if (t < ev.cartridge_flip) {
      // Lying horizontally along X centered neatly around x = 0 on floor (0..4.4s)
      const introDrop = easeOutCubic(t / 0.35);
      world.heroGroup.position.set(-1.48, 0.50 + (1 - introDrop) * 1.4, 0);
      world.heroGroup.rotation.set(0, 0.05 * Math.sin(t * 1.2), -Math.PI / 2);
      camPos.set(0, 2.4, 9.2);
      camLook.set(0, 0.55, 0);

      if (t >= ev.cross_x && t < ev.cartridge_flip) {
        // Show BULLET with red X, then slide bullet nose out slightly
        ui.stampMain.textContent = 'BULLET';
        ui.stampSub.textContent = 'ബുള്ളറ്റ് മാത്രം?';
        ui.stampMain.style.opacity = '1';
        ui.stampMain.style.transform = 'scale(1)';
        ui.stampSub.style.opacity = '1';
        ui.stampSub.style.transform = 'scale(1)';

        const xPop = easeOutBack((t - ev.cross_x) / 0.25);
        ui.crossX.style.opacity = t < ev.cross_x + 1.0 ? '1' : '0';
        ui.crossX.style.transform = `translateX(-50%) scale(${xPop.toFixed(3)})`;

        if (t >= ev.cross_x + 0.95) {
          const splitP = easeOutCubic((t - (ev.cross_x + 0.95)) / 0.35);
          world.bulletSolid.position.y = 1.60 + splitP * 0.68;
          ui.calloutTag.style.opacity = String(splitP);
          ui.calloutLabel.textContent = 'BULLET (ബുള്ളറ്റ്)';
          ui.calloutArrow.textContent = '↓';
          ui.calloutTag.style.top = '540px';
        }
      }
    } else if (t < 8.05) {
      // Flip upright into CARTRIDGE stamp
      const flipP = easeOutBack((t - ev.cartridge_flip) / 0.55);
      world.heroGroup.rotation.set(0, flipP * Math.PI * 0.04, -Math.PI / 2 * (1 - flipP));
      world.heroGroup.position.set(0, 0.02 + Math.sin(flipP * Math.PI) * 1.15, 0);
      camPos.set(0, 2.2, 8.5);
      camLook.set(0, 1.35, 0);
      showStamp('cartridge', 'CARTRIDGE', 'കാർട്രിഡ്ജ്');
    } else {
      // M02: 9 mm Caliper + 19 mm Ruler + CASING + 9x19
      world.heroGroup.position.set(0, 0.02, 0);
      camPos.set(0, 2.25, 8.8);
      camLook.set(0, 1.50, 0);

      if (t < ev.ruler_in) {
        const calP = easeOutCubic((t - ev.caliper_in) / 0.32);
        const outP = t > ev.ruler_in - 0.35 ? 1 - easeOutCubic((t - (ev.ruler_in - 0.35)) / 0.35) : 1;
        world.caliperGroup.visible = true;
        world.caliperGroup.position.set(0.18 + (1 - calP) * 2.8, 2.38, 0.30);
        world.caliperGroup.scale.setScalar(outP);
        // Clamp jaws snugly onto 9mm bullet width
        const clamp = easeInOutCubic((t - ev.caliper_in - 0.15) / 0.4);
        world.calJawL.position.x = -0.78 + clamp * 0.30;
        world.calJawR.position.x = 0.78 - clamp * 0.30;

        ui.counterFloat.style.opacity = String(clamp * outP);
        ui.counterMain.textContent = '9 mm';
        ui.counterSub.textContent = '0.35 in വീതി';
      } else if (t < st.nine_by_19) {
        // Bullet lifts slightly; yellow vertical ruler sits cleanly left of 19mm brass casing
        const lift = Math.sin(clamp01((t - ev.ruler_in) / 2.2) * Math.PI);
        world.bulletSolid.position.y = 1.60 + lift * 0.95;
        world.rulerMesh.visible = true;
        const rIn = easeOutBack((t - ev.ruler_in) / 0.3);
        world.rulerMesh.position.set(-0.98, 0.96, 0.25);
        world.rulerMesh.scale.setScalar(rIn);

        ui.counterFloat.style.opacity = String(rIn);
        ui.counterMain.textContent = '19 mm';
        ui.counterSub.textContent = 'ബ്രാസ് കേസിങ് നീളം';
      } else {
        // Reassemble cleanly with impact stress ticks + CASING stamp then 9x19
        const seatP = clamp01((t - st.nine_by_19) / 0.45);
        world.impactTicks.visible = seatP > 0.1 && seatP < 0.85;
        world.heroGroup.rotation.y = (t - st.nine_by_19) * 0.9;
        showStamp('nine_by_19', '9×19', 'ഒമ്പത് ബൈ പത്തൊമ്പത്');
      }
    }
  }

  // =========================================================================
  // ACT 2 (16.35 .. 26.45): EMPTY CUTAWAY + GUNPOWDER POUR + DEFLAGRATION
  // =========================================================================
  else if (t < 26.45) {
    world.heroGroup.visible = true;
    world.cutGroup.visible = true;
    world.heroGroup.position.set(0, 0.02, 0);
    camPos.set(0, 2.15, 8.6);
    camLook.set(0, 1.45, 0);

    // Update InstancedMesh powder level
    const fillProg = clamp01((t - ev.powder_pour) / 2.1);
    const bulletLift = t < ev.explode_demo
      ? Math.sin(clamp01((t - ev.cutaway_open) / 3.8) * Math.PI) * 1.15
      : 0;
    world.cutBullet.position.y = 1.60 + bulletLift;
    if (bulletLift > 0.2 && t < ev.powder_pour + 1.5) {
      world.cutBullet.rotation.z = -0.32 * bulletLift;
      world.cutBullet.position.x = 0.55 * bulletLift;
    }

    const totalPellets = world.pelletSeeds.length;
    for (let i = 0; i < totalPellets; i++) {
      const p = world.pelletSeeds[i];
      const appearAt = p.layer * 0.85;
      const shown = fillProg >= appearAt ? clamp01((fillProg - appearAt) / 0.18) : 0;
      const fallOffset = (1 - shown) * 1.85;
      dummy.position.set(p.x, p.y + fallOffset, p.z);
      dummy.scale.setScalar(shown > 0.02 ? 1.0 : 0.0001);
      dummy.updateMatrix();
      world.powderInstanced.setMatrixAt(i, dummy.matrix);
      world.powderInstanced.setColorAt(i, colDark);
    }
    world.powderInstanced.instanceMatrix.needsUpdate = true;
    world.powderInstanced.instanceColor.needsUpdate = true;

    if (t < ev.explode_demo) {
      showStamp('gunpowder', 'GUNPOWDER', 'ഗൺപൗഡർ', 'emerald');
    }

    // Explosion vs Fast Deflagration visual on workshop floor beside cartridge
    if (t >= ev.explode_demo) {
      world.heroGroup.position.x = -1.45;
      world.heroGroup.scale.setScalar(0.76);
      world.burnDemoGroup.visible = true;
      world.burnDemoGroup.position.set(1.42, 0.35, 0.1);
      camPos.set(0, 2.35, 11.0);
      camLook.set(0, 1.25, 0);

      if (t < ev.deflagrate_burn) {
        // Chaotic explosion puff with loose scattered powder granules + X
        world.matchGroup.visible = false;
        for (let i = 0; i < world.trailSeeds.length; i++) {
          const ts = world.trailSeeds[i];
          dummy.position.set(ts.ex, ts.ey, ts.ez);
          dummy.scale.setScalar(1.0);
          dummy.updateMatrix();
          world.trailInstanced.setMatrixAt(i, dummy.matrix);
        }
        world.trailInstanced.instanceMatrix.needsUpdate = true;

        const pulse = Math.sin((t - ev.explode_demo) * 14) * 0.18 + 1.0;
        for (let i = 0; i < world.flameClusters.length; i++) {
          const fc = world.flameClusters[i];
          fc.visible = true;
          fc.scale.setScalar(pulse * (0.85 + 0.35 * ((i % 3) / 2)));
        }
        for (let i = 0; i < world.smokePuffs.length; i++) {
          world.smokePuffs[i].visible = false;
        }
        ui.crossX.style.opacity = '1';
        ui.crossX.style.transform = 'translateX(-50%) scale(0.75)';
      } else {
        // Wooden matchstick lighting bumpy loose powder trail + cel flames & smoke!
        const burnX = -1.45 + clamp01((t - ev.deflagrate_burn) / 2.4) * 2.9;
        world.matchGroup.visible = true;
        world.matchGroup.position.set(-1.92, 0.28 + Math.sin(t * 6) * 0.03, 0.12);
        for (let i = 0; i < world.trailSeeds.length; i++) {
          const ts = world.trailSeeds[i];
          dummy.position.set(ts.tx, ts.ty, ts.tz);
          dummy.scale.setScalar(ts.tx >= burnX - 0.12 ? 1.0 : 0.001);
          dummy.updateMatrix();
          world.trailInstanced.setMatrixAt(i, dummy.matrix);
        }
        world.trailInstanced.instanceMatrix.needsUpdate = true;

        for (let i = 0; i < world.flameClusters.length; i++) {
          const fc = world.flameClusters[i];
          fc.visible = i < 6;
          fc.position.set(burnX + Math.sin(i * 1.3 + t * 18) * 0.16, 0.18 + (i % 3) * 0.12, 0.08);
          fc.scale.setScalar(0.76);
        }
        for (let i = 0; i < world.smokePuffs.length; i++) {
          const sp = world.smokePuffs[i];
          sp.visible = true;
          sp.position.set(burnX - 0.25 + i * 0.16, 0.65 + ((t * 1.4 + i * 0.25) % 0.8), 0.1);
        }
        showStamp('deflagration', 'DEFLAGRATION', 'വേഗത്തിലുള്ള ജ്വലനം', 'amber', true);
      }
    }
  }

  // =========================================================================
  // ACT 3 (26.45 .. 60.35): PRIMER -> 34,000 PSI -> RIFLING 90,000 RPM -> <1ms EYES
  // =========================================================================
  else if (t < 60.35) {
    world.heroGroup.visible = true;
    world.cutGroup.visible = true;

    // Horizontal cartridge along +X inside steel chamber
    world.heroGroup.rotation.set(0, 0, -Math.PI / 2);
    world.heroGroup.position.set(-1.35, 1.85, 0);

    // Breech appears cleanly around M04 primer strike onwards
    if (t >= ev.pin_strike - 0.8) {
      world.breechGroup.visible = true;
      world.breechGroup.position.set(0, 1.85, 0);
    }

    // Pop primer cup slightly in M04 before chamber close
    if (t < ev.pin_strike - 0.3) {
      const pPop = smoothWindow(t, ev.primer_pop, ev.pin_strike - 0.35, 0.28);
      world.primerGroup.position.y = 0.14 - pPop * 0.85;
      showStamp('primer', 'PRIMER', 'പ്രൈമർ ക്യാപ്പ്', 'crimson');
      camPos.set(-0.2, 2.2, 9.6);
      camLook.set(-0.2, 1.85, 0);
    } else {
      // Pin travels right, sparks fly!
      const strikeP = easeOutCubic((t - ev.pin_strike) / 0.14);
      const pinX = t < ev.powder_ignite + 0.5 ? -2.95 + strikeP * 1.05 : -2.6;
      world.pinGroup.position.x = pinX;

      if (t >= ev.powder_ignite && t < ev.powder_ignite + 0.9) {
        world.sparkGroup.visible = true;
        const sf = 1.0 - clamp01((t - ev.powder_ignite) / 0.9);
        world.sparkGroup.scale.setScalar(0.85 + Math.sin(t * 48) * 0.35 * sf);
        world.sparkGroup.rotation.z = t * 14.0;
      }
      if (t < ev.psi_surge) {
        camPos.set(0.0, 2.2, 10.6);
        camLook.set(0.0, 1.9, 0);
      }
    }

    // PSI Gauge & Ignition Heat
    const pressureNorm = clamp01((t - ev.psi_surge) / (ev.psi_peak - ev.psi_surge));
    const afterExitDrop = t > 44.0 ? 1.0 - clamp01((t - 44.0) / 1.5) : 1.0;
    const psiRatio = clamp01(pressureNorm * afterExitDrop);

    world.gaugeGroup.visible = t >= ev.psi_surge - 0.5 && t < 45.4;
    // Needle rotates from +2.1 rad (left 0 PSI) clockwise to -1.95 rad (red 34k PSI)
    world.needlePivot.rotation.z = 2.05 - psiRatio * 3.85;

    // Update glowing plasma core & hot cel-outlined expanding gas bubbles!
    const burnIntensity = t >= ev.powder_ignite ? clamp01(0.25 + psiRatio * 0.72) * (t < 46.0 ? 1.0 : 0.15) : 0;
    if (burnIntensity > 0.04) {
      world.gasGlowMesh.visible = true;
      world.gasGlowMat.uniforms.uTime.value = t;
      world.gasGlowMat.uniforms.uIntensity.value = burnIntensity * 0.65;
    }

    if (t >= ev.powder_ignite && t < 45.2) {
      world.gasBubblesCore.visible = true;
      world.gasBubblesHull.visible = true;
      const expandP = clamp01((t - ev.powder_ignite) / 2.8);
      for (let i = 0; i < world.bubbleSeeds.length; i++) {
        const b = world.bubbleSeeds[i];
        const pop = Math.sin(t * 9.5 + b.phase) * 0.18 + 0.95;
        const scl = b.baseScale * (0.35 + expandP * 0.85) * pop;
        dummy.position.set(b.x, b.y + expandP * 0.15, b.z + 0.08);
        dummy.scale.setScalar(scl);
        dummy.updateMatrix();
        world.gasBubblesCore.setMatrixAt(i, dummy.matrix);
        world.gasBubblesHull.setMatrixAt(i, dummy.matrix);
      }
      world.gasBubblesCore.instanceMatrix.needsUpdate = true;
      world.gasBubblesHull.instanceMatrix.needsUpdate = true;
    }

    for (let i = 0; i < world.pelletSeeds.length; i++) {
      const p = world.pelletSeeds[i];
      const jitter = burnIntensity * 0.08;
      dummy.position.set(
        p.x + Math.sin(t * 32 + p.phase) * jitter,
        p.y + Math.cos(t * 27 + p.phase) * jitter,
        p.z,
      );
      dummy.scale.setScalar(1.0 + burnIntensity * 0.30);
      dummy.updateMatrix();
      world.powderInstanced.setMatrixAt(i, dummy.matrix);
      const col = colDark.clone().lerp(burnIntensity > 0.6 ? colHot : colAmber, clamp01(burnIntensity * 1.1));
      world.powderInstanced.setColorAt(i, col);
    }
    world.powderInstanced.instanceMatrix.needsUpdate = true;
    world.powderInstanced.instanceColor.needsUpdate = true;

    // 34,000 PSI counter + Force shove arrow (only #counter-float, cleanly above Gauge!)
    if (t >= ev.psi_surge && t < 45.5) {
      const psiNum = Math.round(psiRatio * 34000 / 200) * 200;
      ui.counterFloat.style.opacity = '1';
      ui.counterMain.textContent = `${psiNum.toLocaleString('en-US')} PSI`;
      ui.counterSub.textContent = 'ഉള്ളിലെ വൻ പ്രഷർ';

      camPos.set(0.4, 3.05, 12.6);
      camLook.set(0.4, 2.75, 0);

      if (t >= ev.bullet_shove) {
        const shove = clamp01((t - ev.bullet_shove) / 1.4);
        world.arrowForward.visible = shove < 0.7;
        world.arrowForward.position.set(0.35 + shove * 1.4, 1.85, 0.35);
        world.cutBullet.position.y = 1.60 + shove * 7.8; // Rides down bore (+X when rotated -PI/2)
      }
    }

    // M06 (45.50 .. 54.35): Football wobble vs clean spiral -> Rewind into Rifling -> 90,000 RPM
    else if (t >= 45.50 && t < 54.35) {
      if (t < ev.rewind_zip) {
        // Exited bullet wobbling slightly beside spinning sports ball
        const fp = clamp01((t - 45.50) / 1.9);
        world.breechGroup.visible = false;
        world.cutCasingHalf.visible = false;
        world.cutWallL.visible = false;
        world.cutWallR.visible = false;
        world.powderInstanced.visible = false;
        world.cutBullet.position.y = 4.6 + fp * 2.0;
        world.cutBullet.rotation.z = Math.sin(t * 14) * 0.25; // Unspun tumble!

        world.footballGroup.visible = true;
        world.footballGroup.position.set(3.2, 3.65, 0);
        world.footballGroup.rotation.x = t * 14.0;
        world.footballGroup.rotation.z = 0.22;

        camPos.set(3.4, 2.7, 11.2);
        camLook.set(3.4, 2.5, 0);
      } else if (t < st.rpm90k - 0.6) {
        // Rewind into visible helical rifling barrel!
        world.cutCasingHalf.visible = true;
        world.cutWallL.visible = true;
        world.cutWallR.visible = true;
        world.powderInstanced.visible = true;
        const rw = 1.0 - easeInOutCubic((t - ev.rewind_zip) / 0.55);
        const travel = clamp01((t - ev.rifling_spin) / 1.9);
        world.cutBullet.position.y = 2.0 + rw * 4.5 + travel * 6.0;
        world.cutBullet.rotation.y = travel * 18.0; // High-speed spin around bore axis!
        camPos.set(3.4, 2.1, 10.6);
        camLook.set(3.4, 1.85, 0);
        if (t < ev.rifling_spin) {
          ui.hudChip.style.opacity = '1';
          ui.hudChipIcon.textContent = '⏪';
          ui.hudChipText.textContent = 'REWIND';
        } else {
          showStamp('rifling', 'RIFLING', 'റൈഫ്ലിങ് വരകൾ', 'sky');
        }
      } else {
        // High-speed 90,000 RPM corkscrew flight! (NO duplicate stamp on top of counter!)
        const sp = clamp01((t - (st.rpm90k - 0.6)) / 2.6);
        world.cutBullet.position.y = 8.4 + sp * 2.0;
        world.cutBullet.rotation.y = t * 42.0;
        world.helixGroup.visible = true;
        const bx = -1.35 + world.cutBullet.position.y;
        for (let i = 0; i < world.helixDots.length; i++) {
          const d = world.helixDots[i];
          const phase = t * 24 - i * 0.35;
          d.position.set(bx - 0.55 - i * 0.16, 1.85 + Math.sin(phase) * 0.38, Math.cos(phase) * 0.38);
        }
        camPos.set(bx - 1.2, 2.2, 9.6);
        camLook.set(bx - 1.0, 1.85, 0);

        const rpmVal = Math.round((15400 + sp * (90000 - 15400)) / 500) * 500;
        ui.counterFloat.style.opacity = '1';
        ui.counterMain.textContent = `${rpmVal.toLocaleString('en-US')} RPM`;
        ui.counterSub.textContent = 'അതിവേഗ റൈഫ്ലിങ് കറക്കം';
      }
    }

    // M07 (54.35 .. 60.35): < 1 ms supersonic exit + wide blinking cartoon eyes!
    else if (t >= 54.35) {
      world.cutCasingHalf.visible = true;
      world.cutWallL.visible = true;
      world.cutWallR.visible = true;
      world.powderInstanced.visible = true;
      const flyP = clamp01((t - ev.exit_crack) / 0.48);
      world.cutBullet.position.y = 7.4 + flyP * 7.5;
      world.cutBullet.rotation.y = t * 55;

      // Shockwave ring at barrel muzzle (x ~ 6.9)
      if (t >= ev.exit_crack && t < ev.exit_crack + 0.55) {
        world.shockwaveMesh.visible = true;
        world.shockwaveMesh.position.set(6.9, 1.85, 0);
        world.shockwaveMat.uniforms.uProgress.value = clamp01((t - ev.exit_crack) / 0.55);
        world.shockwaveMat.uniforms.uOpacity.value = 0.85;
      }

      // Expressive eyes watching & blinking < 1 ms (placed cleanly at y = 3.9, below #hud-chip)
      world.eyePairGroup.visible = true;
      world.eyePairGroup.position.set(3.1, 3.85, 0.2);
      const blinkProg = smoothWindow(t, ev.eye_blink, ev.eye_blink + 0.36, 0.14);
      for (const eye of world.eyes) {
        eye.irisGroup.position.x = -0.22 + flyP * 0.44;
        eye.lid.rotation.x = -1.42 + blinkProg * 1.48;
      }

      ui.hudChip.style.opacity = '1';
      ui.hudChipIcon.textContent = '⏱️';
      ui.hudChipText.textContent = '< 1 ms';

      camPos.set(3.1, 2.8, 15.2);
      camLook.set(3.1, 2.6, 0);
    }
  }

    // =========================================================================
  // ACT 4 (60.35 .. 79.80): GAS BACKWARD + BRASS OBTURATION + CORK POP
  // =========================================================================
  else if (t < 79.80) {
    world.heroGroup.visible = true;
    world.cutGroup.visible = true;
    world.breechGroup.visible = true;
    world.cutBullet.visible = false; // Bullet already fired!
    world.heroGroup.rotation.set(0, 0, -Math.PI / 2);
    world.breechGroup.position.set(0, 1.85, 0);

    // Ensure pellets, glowing plasma & cel-shaded gas bubbles stay active inside chamber
    const coolOff = t > ev.cork_pop ? 1 - easeOutCubic((t - ev.cork_pop) / 1.4) : 1;
    world.gasGlowMesh.visible = coolOff > 0.05;
    world.gasGlowMat.uniforms.uTime.value = t;
    world.gasGlowMat.uniforms.uIntensity.value = 0.45 * coolOff;
    world.gasBubblesCore.visible = coolOff > 0.15;
    world.gasBubblesHull.visible = coolOff > 0.15;
    for (let i = 0; i < world.bubbleSeeds.length; i++) {
      const b = world.bubbleSeeds[i];
      const scl = b.baseScale * (0.75 + coolOff * 0.45) * (0.9 + Math.sin(t * 8 + b.phase) * 0.14);
      dummy.position.set(b.x, b.y, b.z + 0.08);
      dummy.scale.setScalar(coolOff > 0.15 ? scl : 0.001);
      dummy.updateMatrix();
      world.gasBubblesCore.setMatrixAt(i, dummy.matrix);
      world.gasBubblesHull.setMatrixAt(i, dummy.matrix);
    }
    world.gasBubblesCore.instanceMatrix.needsUpdate = true;
    world.gasBubblesHull.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < world.pelletSeeds.length; i++) {
      const p = world.pelletSeeds[i];
      dummy.position.set(p.x + Math.sin(t * 25 + p.phase) * 0.05 * coolOff, p.y, p.z);
      dummy.scale.setScalar(coolOff > 0.1 ? 0.9 : 0.001);
      dummy.updateMatrix();
      world.powderInstanced.setMatrixAt(i, dummy.matrix);
      world.powderInstanced.setColorAt(i, colAmber);
    }
    world.powderInstanced.instanceMatrix.needsUpdate = true;
    world.powderInstanced.instanceColor.needsUpdate = true;

    const showQuestion = t > ev.gas_backward + 1.8 && t < ev.obturation_seal - 0.6;
    world.gaugeGroup.visible = ((t < ev.obturation_seal - 0.6) && !showQuestion) || (t >= ev.cork_pop && t < ev.cork_pop + 0.8);
    world.needlePivot.rotation.z = 2.05 - coolOff * 3.7;

    if (t < ev.obturation_seal - 0.6) {
      // M08a: Multi-directional yellow chamber arrows -> bold red backward arrow + crisp "?" badge
      world.heroGroup.position.set(-1.35, 1.85, 0);
      if (t < ev.gas_backward + 0.9) {
        for (const ca of world.chamberArrows) {
          ca.visible = true;
          ca.scale.setScalar(0.88 + Math.sin(t * 10) * 0.10);
        }
      } else {
        world.arrowBackward.visible = true;
        world.arrowBackward.position.set(-1.35, 1.85, 0.35);
      }
      camPos.set(-0.2, 2.75, 11.8);
      camLook.set(-0.2, 2.4, 0);
      if (showQuestion) {
        ui.stampMain.textContent = '?';
        ui.stampMain.className = 'stamp crimson';
        ui.stampMain.style.opacity = '1';
        ui.stampMain.style.transform = 'scale(1.25)';
      }
    } else if (t < ev.cork_pop) {
      // M08b: Extreme macro zoom onto top brass casing wall flexing outward against chamber!
      const flexP = easeOutCubic((t - (ev.obturation_seal - 0.6)) / 0.8);
      world.heroGroup.position.set(-1.35, 1.85, 0);
      world.obturSleeve.visible = true;
      world.obturSleeve.scale.set(1 + flexP * 0.11, 1, 1 + flexP * 0.11);
      for (const oa of world.obturArrows) {
        oa.visible = true;
        oa.scale.setScalar(0.8 + Math.sin(t * 10) * 0.12);
      }
      camPos.set(-0.2, 2.25, 6.8);
      camLook.set(-0.2, 2.25, 0);
      showStamp('obturation', 'OBTURATION', 'സമ്മർദ്ദ സീലിംഗ്', 'sky', true);
    } else if (t < ev.casing_shrink) {
      // M09a: Green bottle cork pop analogy with fizzy rising bubbles!
      world.heroGroup.position.set(-1.35, 1.85, 0);
      world.corkBottleGroup.visible = true;
      world.corkBottleGroup.position.set(1.85, 0.85, 0.3);
      const popP = easeOutCubic((t - ev.cork_pop) / 0.45);
      world.corkMesh.position.y = 2.38 + popP * 1.35;
      world.corkMesh.rotation.z = popP * 0.35;
      for (let i = 0; i < world.bottleFizz.length; i++) {
        world.bottleFizz[i].position.y = 0.35 + ((t * 1.2 + i * 0.18) % 1.45);
      }
      camPos.set(0.3, 2.65, 11.6);
      camLook.set(0.3, 2.35, 0);
    } else {
      // M09b: Pressure gone -> brass shrinks slightly and slides smoothly backward!
      const slideOut = easeInOutCubic((t - ev.casing_shrink) / 2.2);
      world.obturSleeve.visible = true;
      world.obturSleeve.scale.setScalar(1.04 - slideOut * 0.08);
      world.heroGroup.position.set(-1.35 - slideOut * 2.1, 1.85, 0);
      camPos.set(-0.4, 2.5, 11.4);
      camLook.set(-0.5, 2.2, 0);
    }
  }

  // =========================================================================
  // ACT 5 (79.80 .. 102.40): SEMI-AUTO PISTOL RECOIL CYCLE + LOOP HANDOFF
  // =========================================================================
  else {
    world.pistolGroup.visible = true;
    // Center pistol comfortably at (0.1, 3.2, 0)
    const pFadeOut = t > 100.8 ? clamp01((t - 100.8) / 1.4) : 0;
    world.pistolGroup.position.set(0.1, 3.35 - pFadeOut * 3.8, 0);
    world.pistolGroup.scale.setScalar(1 - pFadeOut * 0.35);

    // Kinematic recoil phase values across M10..M13
    const recoilGo = easeOutCubic((t - ev.slide_back) / 1.4);          // M10: slide + barrel back together
    const barrelUnlock = easeInOutCubic((t - ev.barrel_drop) / 0.8);   // M11: rear barrel drops & unlocks
    const slideBackMore = easeInOutCubic((t - (ev.barrel_drop + 0.5)) / 1.6); // slide continues back alone
    const returnFwd = easeInOutCubic((t - ev.recoil_forward) / 1.8);   // M13: recoil spring slams slide forward

    const slideOffset = -(recoilGo * 0.72 + slideBackMore * 1.15) * (1 - returnFwd);
    const barrelOffset = -(recoilGo * 0.68) * (1 - returnFwd);
    const barrelDropRot = barrelUnlock * 0.075 * (1 - clamp01((returnFwd - 0.55) / 0.45));

    world.slideGroup.position.x = slideOffset;
    world.pistolBarrelGroup.position.set(2.85 + barrelOffset, 0.96 - barrelDropRot * 1.2, 0);
    world.pistolBarrelGroup.rotation.z = barrelDropRot;

    // Recoil spring compresses proportionally to slideOffset!
    const springCompress = 1.0 + slideOffset / 2.6;
    world.recoilSpringMesh.scale.x = Math.max(0.28, springCompress);

    // Magazine follower & live rounds rise by one pitch as next round feeds up in M13!
    const feedStep = easeInOutCubic((t - ev.recoil_forward) / 1.1);
    world.magFollower.position.y = -0.02 + feedStep * 0.34;
    for (let i = 0; i < world.magRounds.length; i++) {
      world.magRounds[i].position.y = 0.16 + i * 0.34 + feedStep * 0.34;
      world.magRounds[i].visible = !(i === world.magRounds.length - 1 && feedStep > 0.35);
    }

    // Active spent casing lifecycle: stays chambered -> pulled by extractor -> flung by ejector -> rests on floor
    if (t < ev.ejector_kick) {
      const pullP = t >= ev.extractor_pull ? easeOutCubic((t - ev.extractor_pull) / 1.1) : 0;
      world.pistolSpentCasing.visible = true;
      world.pistolSpentCasing.position.set(0.32 + slideOffset * 0.85 - pullP * 0.35, 1.04, 0.22);
      world.pistolSpentCasing.rotation.set(0, 0, -Math.PI / 2);
    } else {
      const ejP = clamp01((t - ev.ejector_kick) / 1.8);
      world.pistolSpentCasing.visible = true;
      // Parabolic arc kicking upward/back and bouncing lightly on tabletop floor
      const arcX = -1.2 - ejP * 2.8;
      const arcY = ejP < 0.65
        ? 1.15 + Math.sin((ejP / 0.65) * Math.PI) * 2.2 - ejP * 4.4
        : -3.20 + Math.abs(Math.sin((ejP - 0.65) * Math.PI * 2.8)) * 0.28 * (1 - ejP);
      world.pistolSpentCasing.position.set(arcX, arcY, 0.35);
      world.pistolSpentCasing.rotation.z = -Math.PI / 2 - ejP * 8.5;
    }

    // Fresh next round stepping out of magazine into chamber in M13!
    if (t >= ev.recoil_forward) {
      const loadP = easeInOutCubic((t - ev.recoil_forward) / 1.4);
      world.pistolNextRound.visible = true;
      world.pistolNextRound.position.set(
        -1.15 + loadP * 1.48,
        0.52 + Math.sin(loadP * Math.PI * 0.7) * 0.55,
        0.22,
      );
      world.pistolNextRound.rotation.z = -Math.PI / 2 + (1 - loadP) * 0.22;
    } else {
      world.pistolNextRound.visible = false;
    }

    // Camera choreography across Pistol Act + seamless Frame 0 loop handoff
    if (t < 86.80) {
      camPos.set(0.15, 3.05, 21.8);
      camLook.set(0.15, 2.75, 0);
      showStamp('slide', 'SLIDE', 'തോക്കിന്റെ സ്ലൈഡ്', 'amber', true);
    } else if (t < 96.80) {
      camPos.set(-0.20, 3.55, 18.8);
      camLook.set(-0.20, 3.35, 0);
      showStamp('extractor', 'EXTRACTOR', 'എക്സ്ട്രാക്ടർ കൊളുത്ത്', 'amber', true);
      showStamp('ejector', 'EJECTOR', 'ഇജക്ടർ', 'sky', true);
    } else if (t < 100.8) {
      camPos.set(0.25, 3.45, 18.8);
      camLook.set(0.25, 3.25, 0);
      showStamp('recoil_spring', 'RECOIL SPRING', 'റീകോയിൽ സ്പ്രിങ്', 'crimson', true);
    } else {
      // Seamless loop bridge: pistol exits downward while Hero Cartridge lands into exact t=0 horizontal pose!
      const bridge = easeInOutCubic((t - 100.8) / 1.6);
      world.heroGroup.visible = true;
      world.solidCartridge.visible = true;
      world.heroGroup.position.set(-1.48, 0.50 + (1 - bridge) * 2.8, 0);
      world.heroGroup.rotation.set(0, (1 - bridge) * 0.45, -Math.PI / 2);
      camPos.set(0, 2.4 + (1 - bridge) * 0.8, 9.2 + (1 - bridge) * 5.0);
      camLook.set(0, 0.55 + (1 - bridge) * 1.4, 0);
    }
  }

  // Smooth camera & look-at update
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  // Sync crisp Malayalam kinetic subtitles from subtitles.json
  let activeSub = null;
  for (let i = 0; i < subtitles.length; i++) {
    const s = subtitles[i];
    if (t >= s.t0 && t <= s.t1) {
      activeSub = s;
      break;
    }
  }
  if (activeSub) {
    ui.subtitlePill.textContent = activeSub.text;
    ui.subtitlePill.style.opacity = '1';
  } else {
    ui.subtitlePill.style.opacity = '0';
  }
}
