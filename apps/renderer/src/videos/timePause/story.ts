// Timeline & shot choreography for Bob Says So Episode 006 ("A Scientist Discovered a Way to Pause Time").
import {
  EPISODE_TIMINGS,
  WORD_TIMINGS,
} from "../../../../../channels/bobsaysso/episodes/episode-006/audio/audioData";
import {
  drawScientist,
  drawFrozenCommuter,
  drawFrozenCafePatron,
  drawFrozenCourier,
  type Viseme,
} from "../../../../../channels/bobsaysso/characters/timeCast";
import {
  type TimeLabEnv,
  type TimeLabMood,
} from "../../../../../channels/bobsaysso/environments/timeLab";
import {
  type FrozenStreetEnv,
  type FrozenStreetMood,
} from "../../../../../channels/bobsaysso/environments/frozenStreet";
import {
  type TimeMachineHandle,
  type FrozenRainHandle,
  type FrozenBirdsHandle,
  type MachineDisplayMode,
} from "../../../../../channels/bobsaysso/props/timeMachineProps";
import type { StudioCalloutItem } from "../../studio";
import type { Pen } from "../bridge/toon";

export const TOTAL_FRAMES = EPISODE_TIMINGS.total_frames;

export interface ActorPlacement {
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

export interface TimeScenePose {
  envMode: "lab" | "street";
  labMood: TimeLabMood;
  streetMood: FrozenStreetMood;
  gradeMode: "day" | "golden";
  bloomIntensity: number;
  enableInk: boolean;
  cInf: number;
  coreIntensity: number;
  camPos: [number, number, number];
  camTarget: [number, number, number];
  fov: number;
  places: ActorPlacement[];
  callouts: StudioCalloutItem[];
}

export interface TimeSceneRefs {
  lab: TimeLabEnv;
  street: FrozenStreetEnv;
  machine: TimeMachineHandle;
  rain: FrozenRainHandle;
  birds: FrozenBirdsHandle;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp01(t);
const ease = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const lerp3 = (
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const lidAt = (f: number, period = 105, offset = 0): number => {
  const m = (f + offset) % period;
  return m < 4 ? 1 : 0;
};

function mouthForSpeaker(f: number, speaker: string): Viseme {
  const active = WORD_TIMINGS.find(
    (w) => w.speaker === speaker && f >= w.startFrame && f <= w.endFrame
  );
  if (!active) return "closed";
  const phase = (f - active.startFrame) % 6;
  if (phase < 2) return "open";
  if (phase < 4) return "mid";
  return "o";
}

function lineSpan(id: string): { start: number; end: number } {
  const found = EPISODE_TIMINGS.lines.find((l) => l.id === id);
  if (!found) return { start: 0, end: 1 };
  return { start: found.start, end: found.end };
}

export function evaluateFrame(f: number, refs: TimeSceneRefs): TimeScenePose {
  const tSec = f / 30;
  const breath = Math.sin(tSec * 2.2) * 0.5 + 0.5;
  const blink = lidAt(f, 98, 12);

  const l1 = lineSpan("01_narrator_hook");
  const l2 = lineSpan("02_narrator_frozen");
  const l3 = lineSpan("03_narrator_wonder");
  const l4 = lineSpan("04_narrator_problem");
  const l5 = lineSpan("05_narrator_timer");
  const l6 = lineSpan("06_scientist_panic");
  const l7 = lineSpan("07_narrator_controls");
  const l8 = lineSpan("08_narrator_wiring");
  const l9 = lineSpan("09_narrator_zero");
  const l10 = lineSpan("10_narrator_ending");

  let envMode: "lab" | "street" = "lab";
  let labMood: TimeLabMood = "labNormal";
  let streetMood: FrozenStreetMood = "frozenOvercast";
  const gradeMode: "day" | "golden" = "day";
  let bloomIntensity = 0.55;
  const enableInk = true;
  const cInf = 1.0;
  let coreIntensity = 1.0;

  let camPos: [number, number, number] = [0.6, 1.55, 3.3];
  let camTarget: [number, number, number] = [0.1, 1.15, -0.3];
  let fov = 42;

  const places: ActorPlacement[] = [];
  const callouts: StudioCalloutItem[] = [];

  // Default machine state
  let mode: MachineDisplayMode = "ready";
  let countdownSec = 0;
  let instability = 0;
  let buttonPressed = false;
  let wiringOpen = false;
  let dead = false;

  // =========================================================================
  // SHOT 1: Private Lab — Button Press & World Freeze
  // =========================================================================
  if (tSec < l2.start) {
    envMode = "lab";
    const freezeT = l1.start + 3.05;
    const isFrozen = tSec >= freezeT;
    const isFlash = tSec >= freezeT && tSec < freezeT + 0.42;

    labMood = isFlash ? "labFreezeFlash" : isFrozen ? "labFrozen" : "labNormal";
    bloomIntensity = isFlash ? 1.25 : 0.58;
    coreIntensity = isFlash ? 1.8 : 1.0;
    mode = isFrozen ? "paused" : "ready";
    buttonPressed = tSec >= freezeT - 0.15;

    refs.lab.setLabState(tSec, isFrozen, 0);

    const p = ease((tSec - l1.start) / Math.max(0.5, l2.start - l1.start));
    camPos = lerp3([1.85, 1.65, 3.15], [0.55, 1.50, 2.95], p);
    camTarget = lerp3([0.15, 1.15, -0.35], [-0.15, 1.18, -0.55], p);

    const pose = isFrozen ? "amazed" : "press_button";
    const mood = isFrozen ? "delighted" : "curious";
    places.push({
      key: `sci_s1_${pose}_${mood}_${blink}_${Math.round(breath * 3)}`,
      x: 0.45,
      y: 0,
      z: 0.85,
      scale: 1.0,
      draw: (g) => drawScientist(g, { pose, mood, breath, blink }),
    });
  }
  // =========================================================================
  // SHOT 2: Frozen Street — Raindrops, Birds, Coffee Steam, Commuter
  // =========================================================================
  else if (tSec < l3.start) {
    envMode = "street";
    streetMood = "frozenOvercast";
    const p = ease((tSec - l2.start) / Math.max(0.5, l3.start - l2.start));
    refs.rain.update(tSec, true);

    camPos = lerp3([2.25, 1.58, 2.65], [1.45, 1.50, 1.95], p);
    camTarget = lerp3([2.15, 1.15, -0.65], [1.75, 1.15, -1.15], p);

    const walkX = lerp(1.35, 1.15, p);
    const walkZ = lerp(1.05, -0.15, p);
    places.push(
      {
        key: `sci_s2_${blink}_${Math.round(p * 12)}`,
        x: walkX,
        y: 0,
        z: walkZ,
        scale: 1.0,
        draw: (g) =>
          drawScientist(g, {
            pose: "amazed",
            mood: "delighted",
            breath,
            blink,
            walkPhase: p * Math.PI * 3,
          }),
      },
      {
        key: "frozen_patron",
        x: 2.95,
        y: 0.16,
        z: -0.45,
        scale: 1.0,
        draw: (g) => drawFrozenCafePatron(g),
      },
      {
        key: "frozen_commuter",
        x: 2.15,
        y: 0.16,
        z: -2.25,
        scale: 1.0,
        draw: (g) => drawFrozenCommuter(g),
      }
    );
  }
  // =========================================================================
  // SHOT 3: Frozen Street — Exploring & Touching Suspended Raindrop
  // =========================================================================
  else if (tSec < l4.start) {
    envMode = "street";
    streetMood = "frozenWonder";
    const p = ease((tSec - l3.start) / Math.max(0.5, l4.start - l3.start));
    refs.rain.update(tSec, true);

    camPos = lerp3([1.45, 1.45, 2.35], [-0.45, 1.50, 2.45], p);
    camTarget = lerp3([0.1, 1.25, -0.6], [-0.65, 1.18, -1.4], p);

    places.push(
      {
        key: `sci_s3_${blink}_${Math.round(breath * 3)}`,
        x: lerp(0.35, -0.15, p),
        y: 0,
        z: lerp(0.35, -0.1, p),
        scale: 1.0,
        draw: (g) =>
          drawScientist(g, {
            pose: "explore_touch",
            mood: "delighted",
            breath,
            blink,
            walkPhase: p * Math.PI * 1.5,
          }),
      },
      {
        key: "frozen_courier",
        x: 0.95,
        y: 0,
        z: -1.65,
        scale: 1.0,
        draw: (g) => drawFrozenCourier(g),
      },
      {
        key: "frozen_commuter",
        x: 2.15,
        y: 0.16,
        z: -2.25,
        scale: 1.0,
        draw: (g) => drawFrozenCommuter(g),
      }
    );
  }
  // =========================================================================
  // SHOT 4: Return to Lab — Red Countdown Discovered
  // =========================================================================
  else if (tSec < l6.start) {
    envMode = "lab";
    const dur = Math.max(0.5, l6.start - l4.start);
    const p = ease((tSec - l4.start) / dur);
    const showRed = tSec >= l5.start - 0.15;

    labMood = showRed ? "labPanicRed" : "labFrozen";
    mode = "countdown";
    countdownSec = lerp(9.5, 6.2, p);
    instability = lerp(0.15, 0.35, p);
    bloomIntensity = showRed ? 0.72 : 0.55;
    refs.lab.setLabState(tSec, true, showRed ? 0.65 : 0.1);

    // Push in toward the sloped red countdown display on console (world pos 0.90, 1.02, 0.30)
    camPos = lerp3([1.85, 1.55, 2.55], [1.40, 1.52, 1.34], p);
    camTarget = lerp3([0.65, 1.05, 0.35], [0.88, 1.02, 0.28], p);
    fov = lerp(42, 38, p);

    places.push({
      key: `sci_s4_${blink}_${Math.round(breath * 3)}`,
      x: 0.32,
      y: 0,
      z: 0.92,
      scale: 1.0,
      draw: (g) =>
        drawScientist(g, {
          pose: "notice_timer",
          mood: "shocked",
          breath,
          blink,
        }),
    });
  }
  // =========================================================================
  // SHOT 5: Controls Frozen — Scientist Panics & Slams Switches
  // =========================================================================
  else if (tSec < l8.start) {
    envMode = "lab";
    labMood = "labPanicRed";
    const dur = Math.max(0.5, l8.start - l6.start);
    const p = ease((tSec - l6.start) / dur);
    mode = "countdown";
    countdownSec = lerp(6.2, 3.8, p);
    instability = lerp(0.45, 0.72, p);
    bloomIntensity = 0.78;
    refs.lab.setLabState(tSec, true, 0.85);

    const shakeX = Math.sin(f * 1.4) * 0.015;
    const shakeY = Math.cos(f * 1.7) * 0.012;
    camPos = [1.54 + shakeX, 1.48 + shakeY, 2.34];
    camTarget = [0.48, 1.12, 0.45];
    fov = 40;

    const mouth = mouthForSpeaker(f, "scientist");
    places.push({
      key: `sci_s5_${mouth}_${blink}_${f % 4}`,
      x: 0.42,
      y: 0,
      z: 0.88,
      scale: 1.0,
      draw: (g) =>
        drawScientist(g, {
          pose: "panic_controls",
          mood: "panicked",
          mouth,
          breath,
          blink,
          sweat: true,
        }),
    });
  }
  // =========================================================================
  // SHOT 6: Wiring Panel Ripped Open — Manual Override Fails
  // =========================================================================
  else if (tSec < l9.start) {
    envMode = "lab";
    labMood = "labPanicRed";
    const dur = Math.max(0.5, l9.start - l8.start);
    const p = ease((tSec - l8.start) / dur);
    mode = "countdown";
    countdownSec = lerp(3.8, 1.1, p);
    instability = lerp(0.75, 0.98, p);
    wiringOpen = true;
    bloomIntensity = 0.84;
    refs.lab.setLabState(tSec, true, 1.0);

    const shakeX = Math.sin(f * 1.8) * 0.02;
    const shakeY = Math.cos(f * 2.1) * 0.015;
    camPos = lerp3([1.58 + shakeX, 1.18 + shakeY, 2.08], [1.32 + shakeX, 1.02 + shakeY, 1.86], p);
    camTarget = [0.62, 0.72, 0.45];
    fov = 42;

    places.push({
      key: `sci_s6_${blink}_${f % 3}`,
      x: 0.28,
      y: 0,
      z: 0.78,
      scale: 1.0,
      draw: (g) =>
        drawScientist(g, {
          pose: "inspect_wiring",
          mood: "panicked",
          breath,
          blink,
          sweat: true,
        }),
    });
  }
  // =========================================================================
  // SHOT 7: Countdown Reaches Zero — Power Down
  // =========================================================================
  else if (tSec < l10.start) {
    envMode = "lab";
    const dur = Math.max(0.5, l10.start - l9.start);
    const p = clamp01((tSec - l9.start) / dur);
    const hitZero = p >= 0.42;
    const isFlash = p >= 0.42 && p < 0.58;

    mode = hitZero ? "zero" : "countdown";
    countdownSec = hitZero ? 0 : lerp(1.1, 0.0, p / 0.42);
    instability = hitZero ? 0 : 1.0;
    dead = p >= 0.58;
    labMood = dead ? "labDeadCold" : "labPanicRed";
    bloomIntensity = isFlash ? 1.45 : dead ? 0.35 : 0.85;
    coreIntensity = dead ? 0.1 : 1.3;
    refs.lab.setLabState(tSec, true, dead ? 0 : 1.0);

    // Macro push-in onto the red countdown display
    camPos = lerp3([1.38, 1.50, 1.38], [1.26, 1.44, 1.18], ease(p));
    camTarget = [0.90, 1.02, 0.28];
    fov = lerp(36, 34, ease(p));
  }
  // =========================================================================
  // SHOT 8: Ending — Standing Alone in a Perfectly Frozen World
  // =========================================================================
  else {
    envMode = "street";
    streetMood = "frozenDesolate";
    const dur = Math.max(0.5, EPISODE_TIMINGS.total_duration_sec - l10.start);
    const p = ease((tSec - l10.start) / dur);
    refs.rain.update(tSec, true);
    bloomIntensity = 0.42;

    camPos = lerp3([0.45, 1.55, 2.85], [1.15, 2.35, 5.45], p);
    camTarget = lerp3([0.0, 1.15, 0.2], [0.0, 1.25, -0.8], p);
    fov = lerp(42, 46, p);

    places.push(
      {
        key: `sci_s8_${blink}_${Math.round(breath * 2)}`,
        x: 0.0,
        y: 0,
        z: 0.45,
        scale: 1.0,
        draw: (g) =>
          drawScientist(g, {
            pose: "despair_alone",
            mood: "despair",
            breath,
            blink,
          }),
      },
      {
        key: "frozen_patron",
        x: 2.95,
        y: 0.16,
        z: -0.45,
        scale: 1.0,
        draw: (g) => drawFrozenCafePatron(g),
      },
      {
        key: "frozen_commuter",
        x: 2.15,
        y: 0.16,
        z: -2.25,
        scale: 1.0,
        draw: (g) => drawFrozenCommuter(g),
      },
      {
        key: "frozen_courier",
        x: -1.05,
        y: 0,
        z: -1.35,
        scale: 1.0,
        draw: (g) => drawFrozenCourier(g),
      }
    );
  }

  refs.machine.setMachineState({
    mode,
    countdownSec,
    instability,
    buttonPressed,
    wiringOpen,
    dead,
    frame: f,
  });

  return {
    envMode,
    labMood,
    streetMood,
    gradeMode,
    bloomIntensity,
    enableInk,
    cInf,
    coreIntensity,
    camPos,
    camTarget,
    fov,
    places,
    callouts,
  };
}
