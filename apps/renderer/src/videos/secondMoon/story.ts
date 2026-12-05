import * as THREE from "three";
import type { Pen } from "../../studio/rendering";
import type { StudioCalloutItem } from "../../studio/StudioCaptionsOverlay";
import type { GarageLabEnv, GarageMood } from "../../../../../channels/bobsaysso/environments/garageLab";
import type { SpaceOrbitEnv, SpaceWorldMood } from "../../../../../channels/bobsaysso/environments/spaceOrbit";
import type {
  GravityMachineHandle,
  FloatingToolsHandle,
  ElectricArcsHandle,
} from "../../../../../channels/bobsaysso/props/moonProps";
import {
  drawInventor,
  drawAstronomer,
  drawNewsAnchor,
  drawSkyWatcher,
  drawLightningBurst,
  drawShockLines,
} from "../../../../../channels/bobsaysso/characters/moonCast";
import {
  EPISODE_TIMINGS,
  WORD_TIMINGS,
} from "../../../../../channels/bobsaysso/episodes/episode-004/audio/audioData";

export const TOTAL_FRAMES = EPISODE_TIMINGS.total_frames;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const v3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

export interface ActorPlace {
  key: string;
  x: number;
  y: number;
  z: number;
  scale?: number;
  mirror?: boolean;
  roll?: number;
  size?: [number, number, number];
  draw: (p: Pen) => void;
}

export interface FxPlace {
  key: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  cw: number;
  ch: number;
  soft?: boolean;
  flat?: boolean;
  rot?: number;
  draw: (p: Pen) => void;
}

export interface FramePose {
  camPos: [number, number, number];
  camTarget: [number, number, number];
  fov: number;
  envMode: "garage" | "space";
  garageMood: GarageMood;
  spaceMood: SpaceWorldMood;
  surgeGlow: number;
  gradeMode: "day" | "golden";
  bloomIntensity: number;
  enableInk: boolean;
  cInf: number;
  places: ActorPlace[];
  fx: FxPlace[];
  callouts: StudioCalloutItem[];
}

export interface SceneRefs {
  garage: GarageLabEnv;
  space: SpaceOrbitEnv;
  machine: GravityMachineHandle;
  tools: FloatingToolsHandle;
  arcs: ElectricArcsHandle;
}

const mouthForSpeaker = (speaker: string, f: number): number => {
  for (const w of WORD_TIMINGS) {
    if (w.speaker === speaker && f >= w.startFrame && f <= w.endFrame) {
      const span = Math.max(1, w.endFrame - w.startFrame);
      const u = (f - w.startFrame) / span;
      return 0.35 + 0.6 * Math.sin(u * Math.PI);
    }
  }
  return 0;
};

export function evaluateFrame(f: number, refs: SceneRefs): FramePose {
  const { garage, space, machine, tools, arcs } = refs;
  const places: ActorPlace[] = [];
  const fx: FxPlace[] = [];
  const callouts: StudioCalloutItem[] = [];

  const blink = (seed: number) => (Math.sin(f * 0.09 + seed) > 0.965 ? 1 : 0);
  const breath = Math.sin(f * 0.11);
  const breathBucket = Math.round(breath * 3);

  // Default visibility
  garage.root.visible = false;
  space.root.visible = false;
  space.spaceGroup.visible = false;
  space.observatoryGroup.visible = false;
  space.coastGroup.visible = false;

  // ---------------- SHOT 1 (0..282): Cluttered Garage & The Machine ----------------
  if (f < 283) {
    garage.root.visible = true;
    machine.root.position.set(0.15, 0, -0.25);
    machine.setPower(0.32 + Math.sin(f * 0.08) * 0.05, f, false);
    tools.updateTools(0, 0, f);
    arcs.updateArcs(0, f);
    garage.setOscilloscope(f, 0.15);
    garage.setTvNews(f, false);

    const isBeat1B = f >= 115;
    const t = isBeat1B ? smooth((f - 115) / 167) : smooth(f / 114);

    places.push({
      key: `inv_s1_${breathBucket}_${blink(1)}`,
      x: -0.78,
      y: 0,
      z: 0.35,
      scale: 0.88,
      draw: (p) =>
        drawInventor(p, {
          pose: "proud",
          breath,
          blink: blink(1),
        }),
    });

    const camPos: [number, number, number] = isBeat1B
      ? v3([1.15, 1.35, 3.05], [-0.45, 1.72, 2.85], t)
      : v3([-0.22, 1.68, 4.45], [-0.12, 1.54, 3.35], t);
    const camTarget: [number, number, number] = isBeat1B
      ? v3([0.10, 1.35, -0.25], [-0.20, 1.25, 0.0], t)
      : [-0.28, 1.15, 0.0];

    return {
      camPos,
      camTarget,
      fov: isBeat1B ? 44 : 42,
      envMode: "garage",
      garageMood: "garageWarm",
      spaceMood: "space",
      surgeGlow: 0.15,
      gradeMode: "day",
      bloomIntensity: 0.55,
      enableInk: true,
      cInf: 0.85,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 2 (283..591): First Test & Gravity Surge ----------------
  if (f < 592) {
    garage.root.visible = true;
    machine.root.position.set(0.15, 0, -0.25);

    const switchFlipFrame = 345;
    const surgeFrame = 430;
    const leverOn = f >= switchFlipFrame;
    const inSurge = f >= surgeFrame;

    const surgeT = inSurge ? smooth((f - surgeFrame) / 55) : 0;
    const powerLevel = inSurge ? lerp(0.55, 1.45, surgeT) : leverOn ? 0.55 : 0.25;
    const floatAmt = inSurge ? smooth((f - surgeFrame - 12) / 60) : 0;
    const shakeAmt = inSurge ? 1.0 : leverOn ? 0.25 : 0;

    machine.setPower(powerLevel, f, leverOn);
    tools.updateTools(floatAmt, shakeAmt, f);
    arcs.updateArcs(inSurge ? 0.85 + Math.sin(f * 0.7) * 0.2 : 0, f);
    garage.setOscilloscope(f, inSurge ? 1.0 : 0.35);
    garage.setTvNews(f, false);

    // Camera shake during surge
    const shk = inSurge ? Math.sin(f * 1.9) * 0.065 : 0;
    const shkY = inSurge ? Math.cos(f * 2.3) * 0.055 : 0;

    if (!inSurge) {
      // 2A: Focus on workbench bolt + inventor pulling goggles down & flipping switch
      const t2a = smooth((f - 283) / 146);
      places.push({
        key: `inv_s2a_${leverOn ? "flip" : "reach"}_${breathBucket}_${blink(2)}`,
        x: 0.65,
        y: 0,
        z: 0.45,
        scale: 0.86,
        mirror: true,
        draw: (p) =>
          drawInventor(p, {
            pose: "reach_switch",
            gogglesDown: f >= 320,
            breath,
            blink: blink(2),
          }),
      });

      return {
        camPos: v3([-1.05, 1.38, 2.25], [0.25, 1.45, 2.75], t2a),
        camTarget: v3([-1.08, 0.92, 0.65], [0.25, 1.15, 0.15], t2a),
        fov: 40,
        envMode: "garage",
        garageMood: "garageWarm",
        spaceMood: "space",
        surgeGlow: leverOn ? 0.45 : 0.12,
        gradeMode: "day",
        bloomIntensity: 0.65,
        enableInk: true,
        cInf: 0.85,
        places,
        fx,
        callouts,
      };
    }

    // 2B: Full Gravity Surge Chaos
    const wind = 0.65 + 0.35 * Math.sin(f * 0.6);
    const windBucket = Math.round(wind * 3);
    places.push({
      key: `inv_s2b_${windBucket}_${breathBucket}`,
      x: -0.78 + Math.sin(f * 1.4) * 0.02,
      y: 0,
      z: 0.55,
      scale: 0.88,
      roll: -0.06,
      draw: (p) =>
        drawInventor(p, {
          pose: "brace_surge",
          gogglesDown: true,
          wind,
          breath,
          sweat: true,
        }),
    });

    fx.push({
      key: `bolt_fx_${f % 4}`,
      x: 0.15,
      y: 1.42,
      z: 0.05,
      w: 1.65,
      h: 1.65,
      cw: 512,
      ch: 512,
      draw: (p) => drawLightningBurst(p, f % 4),
    });

    callouts.push({ text: "GRAVITY SURGE!", topPercent: 12, visible: f >= 455, accentColor: "#38BDF8" });

    const t2b = smooth((f - surgeFrame) / 160);
    const baseCam = v3([-0.15, 1.55, 3.85], [-0.20, 1.50, 4.25], t2b);
    return {
      camPos: [baseCam[0] + shk, baseCam[1] + shkY, baseCam[2]],
      camTarget: [-0.15 + shk * 0.5, 1.22 + shkY * 0.5, -0.10],
      fov: 48,
      envMode: "garage",
      garageMood: "garageSurge",
      spaceMood: "space",
      surgeGlow: 1.25,
      gradeMode: "day",
      bloomIntensity: 0.95,
      enableInk: true,
      cInf: 0.78,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 3 (592..731): Cinematic Space Orbit ----------------
  if (f < 732) {
    space.root.visible = true;
    space.spaceGroup.visible = true;

    const t3 = smooth((f - 592) / 138);
    space.earthGroup.position.set(0, -0.85, 0);
    space.earthGroup.rotation.y = f * 0.008;
    space.familiarMoon.position.set(-1.55, 2.45, -0.8);
    // Second moon gets yanked in from upper-right outer space into Earth orbit!
    space.secondMoon.position.set(
      lerp(3.2, 1.35, t3),
      lerp(4.4, 2.55, t3),
      lerp(-2.2, -0.25, t3)
    );
    space.secondMoon.rotation.set(f * 0.015, f * 0.022, 0);
    space.gravityBeam.visible = t3 < 0.88;
    space.gravityBeam.position.set(0.7, 1.25, -0.1);
    space.gravityBeam.rotation.z = -0.45;
    space.gravityBeam.scale.set(1, 1, 1);

    callouts.push({ text: "NEW ORBIT LOCKED", topPercent: 12, visible: f >= 665, accentColor: "#FB923C" });

    return {
      camPos: v3([0.35, 1.45, 10.6], [-0.25, 1.65, 9.4], t3),
      camTarget: [0.0, 1.15, -0.4],
      fov: 45,
      envMode: "space",
      garageMood: "garageWarm",
      spaceMood: "space",
      surgeGlow: 0,
      gradeMode: "day",
      bloomIntensity: 0.75,
      enableInk: false,
      cInf: 0.25,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 4 (732..1061): Observatory & Global Panic ----------------
  if (f < 1062) {
    space.root.visible = true;

    if (f < 875) {
      // 4A: Observatory Dome + Shocked Astronomer
      space.observatoryGroup.visible = true;
      const astMouth = mouthForSpeaker("astronomer", f);
      const astBucket = Math.round(astMouth * 4);
      places.push({
        key: `ast_s4a_${astBucket}_${breathBucket}_${blink(4)}`,
        x: -0.25,
        y: 0,
        z: 0.35,
        scale: 0.9,
        draw: (p) =>
          drawAstronomer(p, {
            mouthOpen: astMouth,
            blink: blink(4),
            breath,
          }),
      });

      if (f >= 793) {
        fx.push({
          key: "shock_s4a",
          x: -0.25,
          y: 1.42,
          z: 0.32,
          w: 1.15,
          h: 1.15,
          cw: 512,
          ch: 512,
          draw: (p) => drawShockLines(p),
        });
      }

      const t4a = smooth((f - 732) / 142);
      return {
        camPos: v3([0.25, 1.65, 3.65], [-0.15, 1.52, 3.05], t4a),
        camTarget: [-0.15, 1.25, -0.4],
        fov: 44,
        envMode: "space",
        garageMood: "garageWarm",
        spaceMood: "observatoryAlert",
        surgeGlow: 0,
        gradeMode: "day",
        bloomIntensity: 0.65,
        enableInk: true,
        cInf: 0.8,
        places,
        fx,
        callouts,
      };
    }

    // 4B: Coastal Night Sky + Surging Ocean Waves + Twin Moons
    space.coastGroup.visible = true;
    space.oceanWaves.forEach((w, idx) => {
      w.position.y = 0.22 + Math.sin(f * 0.16 + idx * 1.3) * 0.32;
    });

    const armWave = Math.sin(f * 0.2) * 14;
    places.push({
      key: `watcher1_${Math.round(armWave)}`,
      x: -0.62,
      y: 0,
      z: 0.45,
      scale: 0.85,
      draw: (p) => drawSkyWatcher(p, armWave),
    });
    places.push({
      key: `watcher2_${Math.round(-armWave)}`,
      x: 0.58,
      y: 0,
      z: 0.55,
      scale: 0.82,
      mirror: true,
      draw: (p) => drawSkyWatcher(p, -armWave),
    });

    callouts.push({ text: "TIDES GOING HAYWIRE", topPercent: 12, visible: f >= 925, accentColor: "#38BDF8" });

    const t4b = smooth((f - 875) / 186);
    return {
      camPos: v3([0.0, 1.15, 3.4], [0.0, 1.05, 2.75], t4b),
      camTarget: [0.0, 2.35, -4.5],
      fov: 50,
      envMode: "space",
      garageMood: "garageWarm",
      spaceMood: "nightSky",
      surgeGlow: 0,
      gradeMode: "day",
      bloomIntensity: 0.65,
      enableInk: true,
      cInf: 0.75,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 5 (1062..1406): Live TV News & Power Down ----------------
  if (f < 1407) {
    garage.root.visible = true;
    machine.root.position.set(-0.35, 0, -0.35);
    tools.updateTools(0, 0, f);
    arcs.updateArcs(0, f);
    garage.setTvNews(f, true);

    if (f < 1285) {
      // 5A: Watching Live News Broadcast on CRT TV
      machine.setPower(0.32, f, true);
      garage.setOscilloscope(f, 0.25);

      places.push({
        key: `inv_s5a_${breathBucket}_${blink(5)}`,
        x: -0.05,
        y: 0,
        z: 0.45,
        scale: 0.86,
        draw: (p) =>
          drawInventor(p, {
            pose: "hold_mug",
            breath,
            blink: blink(5),
            sweat: true,
          }),
      });

      const anchorMouth = mouthForSpeaker("news_anchor", f);
      if (f >= 1164) {
        places.push({
          key: `anchor_s5a_${Math.round(anchorMouth * 4)}_${blink(6)}`,
          x: 1.48,
          y: 0.78,
          z: 0.82,
          scale: 0.36,
          mirror: true,
          draw: (p) => drawNewsAnchor(p, { mouthOpen: anchorMouth, blink: blink(6) }),
        });
      }

      callouts.push({ text: "LIVE: 2ND MOON", topPercent: 12, visible: f >= 1150, accentColor: "#EF4444" });

      const t5a = smooth((f - 1062) / 222);
      return {
        camPos: v3([0.2, 1.58, 4.25], [0.55, 1.52, 3.75], t5a),
        camTarget: [0.62, 1.12, 0.35],
        fov: 44,
        envMode: "garage",
        garageMood: "garageTV",
        spaceMood: "space",
        surgeGlow: 0.12,
        gradeMode: "day",
        bloomIntensity: 0.55,
        enableInk: true,
        cInf: 0.82,
        places,
        fx,
        callouts,
      };
    }

    // 5B: Walking back & flipping machine OFF
    const offFrame = 1350;
    const isOff = f >= offFrame;
    const t5b = smooth((f - 1285) / 121);
    const power = isOff ? Math.max(0, 0.32 * (1 - smooth((f - offFrame) / 35))) : 0.32;
    machine.setPower(power, f, !isOff);
    garage.setOscilloscope(f, isOff ? 0 : 0.25);

    places.push({
      key: `inv_s5b_${isOff ? "off" : "reach"}_${breathBucket}_${blink(7)}`,
      x: 0.22,
      y: 0,
      z: 0.35,
      scale: 0.88,
      mirror: true,
      draw: (p) =>
        drawInventor(p, {
          pose: isOff ? "switch_off" : "reach_switch",
          breath,
          blink: blink(7),
        }),
    });

    return {
      camPos: v3([0.85, 1.55, 3.25], [0.35, 1.42, 2.75], t5b),
      camTarget: [0.25, 1.15, 0.0],
      fov: 42,
      envMode: "garage",
      garageMood: isOff ? "garageMoonlight" : "garageWarm",
      spaceMood: "space",
      surgeGlow: power * 0.4,
      gradeMode: "day",
      bloomIntensity: 0.45,
      enableInk: true,
      cInf: 0.85,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 6 (1407..1567): Final Window Payoff ----------------
  garage.root.visible = true;
  machine.root.position.set(-0.48, 0, -0.55);
  machine.setPower(0, f, false);
  tools.updateTools(0, 0, f);
  arcs.updateArcs(0, f);
  garage.setOscilloscope(f, 0);
  garage.setTvNews(f, false);

  places.push({
    key: `inv_s6_${breathBucket}`,
    x: 0.88,
    y: 0,
    z: -0.85,
    scale: 0.88,
    draw: (p) =>
      drawInventor(p, {
        pose: "watch_window",
        backView: true,
        breath,
      }),
  });

  callouts.push({ text: "MOON #2: NAMED AFTER HIM", topPercent: 12, visible: f >= 1475, accentColor: "#FACC15" });

  const t6 = smooth((f - 1407) / 159);
  return {
    camPos: v3([0.55, 1.62, 3.65], [0.65, 1.60, 3.05], t6),
    camTarget: [0.38, 1.48, -1.65],
    fov: 43,
    envMode: "garage",
    garageMood: "garageMoonlight",
    spaceMood: "space",
    surgeGlow: 0,
    gradeMode: "golden",
    bloomIntensity: 0.5,
    enableInk: true,
    cInf: 0.85,
    places,
    fx,
    callouts,
  };
}
