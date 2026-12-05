// Timeline & shot choreography for Bob Says So Episode 007 ("A Man Discovered a Secret 25th Hour").
import {
  EPISODE_TIMINGS,
  WORD_TIMINGS,
} from "../../../../../channels/bobsaysso/episodes/episode-007/audio/audioData";
import {
  drawNightGuard,
  drawFrozenUmbrellaWoman,
  drawWatcherFigure,
  type Viseme,
} from "../../../../../channels/bobsaysso/characters/nightGuardCast";
import {
  drawFrozenCommuter,
  drawFrozenCafePatron,
} from "../../../../../channels/bobsaysso/characters/timeCast";
import {
  type ResearchFacilityEnv,
  type FacilityMood,
} from "../../../../../channels/bobsaysso/environments/researchFacility";
import {
  type FrozenStreetEnv,
  type FrozenStreetMood,
} from "../../../../../channels/bobsaysso/environments/frozenStreet";
import {
  type FrozenRainHandle,
  type FrozenBirdsHandle,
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

export interface Secret25ScenePose {
  envMode: "facility" | "street";
  facilityMood: FacilityMood;
  streetMood: FrozenStreetMood;
  gradeMode: "day" | "golden";
  bloomIntensity: number;
  enableInk: boolean;
  cInf: number;
  camPos: [number, number, number];
  camTarget: [number, number, number];
  fov: number;
  places: ActorPlacement[];
  callouts: StudioCalloutItem[];
}

export interface Secret25SceneRefs {
  facility: ResearchFacilityEnv;
  street: FrozenStreetEnv;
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

export function evaluateFrame(f: number, refs: Secret25SceneRefs): Secret25ScenePose {
  const tSec = f / 30;
  const breath = Math.sin(tSec * 2.1) * 0.5 + 0.5;
  const blink = lidAt(f, 96, 10);

  const l1 = lineSpan("01_narrator_hook");
  const l2 = lineSpan("02_narrator_count");
  const l3 = lineSpan("03_guard_skeptic");
  const l4 = lineSpan("04_narrator_25");
  const l5 = lineSpan("05_narrator_frozen");
  const l6 = lineSpan("06_narrator_people");
  const l7 = lineSpan("07_narrator_door");
  const l8 = lineSpan("08_narrator_mirror");
  const l9 = lineSpan("09_narrator_signs");
  const l10 = lineSpan("10_narrator_figure");
  const l11 = lineSpan("11_watcher_line");

  let envMode: "facility" | "street" = "facility";
  let facilityMood: FacilityMood = "abandonedDim";
  let streetMood: FrozenStreetMood = "frozenOvercast";
  const gradeMode: "day" | "golden" = "day";
  let bloomIntensity = 0.52;
  const enableInk = true;
  const cInf = 1.0;

  let camPos: [number, number, number] = [0.25, 1.55, 1.85];
  let camTarget: [number, number, number] = [0.0, 1.35, -3.5];
  let fov = 42;

  let clockHour = 12.0;
  let doorOpen = 0.0;
  let flicker = true;
  let mirrorMode = false;

  const places: ActorPlacement[] = [];
  const callouts: StudioCalloutItem[] = [];

  // =========================================================================
  // SHOT 1: Abandoned Facility Corridor & Night-Shift Guard (0.00 - 5.94 s)
  // =========================================================================
  if (tSec < l2.start) {
    envMode = "facility";
    facilityMood = "abandonedDim";
    const p = ease((tSec - l1.start) / Math.max(0.5, l2.start - l1.start));
    clockHour = tSec < 3.8 ? 12.0 : lerp(12.0, 12.6, (tSec - 3.8) / 2.2);
    flicker = true;

    camPos = lerp3([0.85, 1.56, 2.35], [0.45, 1.54, 1.05], p);
    camTarget = lerp3([-0.55, 1.24, -1.65], [0.35, 1.44, -3.55], p);
    fov = 44;

    places.push({
      key: `guard_s1_${blink}_${Math.round(breath * 3)}`,
      x: 0.35,
      y: 0,
      z: -1.45,
      scale: 1.0,
      draw: (g) =>
        drawNightGuard(g, {
          pose: tSec > 3.2 ? "look_clock" : "hold_flashlight",
          mood: "tired",
          breath,
          blink,
        }),
    });
  }
  // =========================================================================
  // SHOT 2: Clock Counts 13 -> 14 -> 15 & Guard Skeptic Line (5.94 - 10.23 s)
  // =========================================================================
  else if (tSec < l4.start) {
    envMode = "facility";
    facilityMood = "clockAnomaly";
    flicker = true;

    if (tSec < l3.start - 0.1) {
      // Close-up on the wall clock counting 13 -> 14 -> 15
      const cp = clamp01((tSec - l2.start) / Math.max(0.4, l3.start - l2.start));
      if (cp < 0.35) clockHour = 13.0;
      else if (cp < 0.7) clockHour = 14.0;
      else clockHour = 15.0;

      camPos = [1.22, 2.15, -2.55];
      camTarget = [1.22, 2.22, -4.06];
      fov = 38;
      bloomIntensity = 0.62;
    } else {
      // Cut to tired skeptic guard speaking: "Great. Even the clock's broken."
      clockHour = 15.0;
      camPos = [0.65, 1.50, -0.35];
      camTarget = [0.25, 1.22, -2.15];
      fov = 40;
      const mouth = mouthForSpeaker(f, "guard");
      places.push({
        key: `guard_s2_${mouth}_${blink}`,
        x: 0.25,
        y: 0,
        z: -2.15,
        scale: 1.0,
        draw: (g) =>
          drawNightGuard(g, {
            pose: "look_clock",
            mood: "skeptic",
            mouth,
            breath,
            blink,
          }),
      });
    }
  }
  // =========================================================================
  // SHOT 3: Clock Hits 25:00 & World Outside Stops (10.23 - 13.31 s)
  // =========================================================================
  else if (tSec < l5.start) {
    const p = clamp01((tSec - l4.start) / Math.max(0.4, l5.start - l4.start));
    if (p < 0.62) {
      envMode = "facility";
      facilityMood = "doorTwentyFive";
      clockHour = p < 0.25 ? lerp(23.0, 25.0, p / 0.25) : 25.0;
      flicker = false;
      bloomIntensity = 0.85;

      camPos = lerp3([1.22, 2.18, -2.35], [1.22, 2.22, -2.75], ease(p / 0.62));
      camTarget = [1.22, 2.22, -4.06];
      fov = 36;
    } else {
      // Snap outside to frozen street as world stops
      envMode = "street";
      streetMood = "frozenOvercast";
      refs.rain.update(tSec, true);
      camPos = [1.45, 1.55, 2.85];
      camTarget = [0.2, 1.15, -1.5];
      fov = 44;
    }
  }
  // =========================================================================
  // SHOT 4: Frozen Street — Cars, Birds & Floating Raindrops (13.31 - 18.45 s)
  // =========================================================================
  else if (tSec < l6.start) {
    envMode = "street";
    streetMood = "frozenWonder";
    const p = ease((tSec - l5.start) / Math.max(0.5, l6.start - l5.start));
    refs.rain.update(tSec, true);

    camPos = lerp3([0.35, 1.48, 2.65], [1.65, 1.52, 2.45], p);
    camTarget = lerp3([-0.85, 1.15, -1.85], [1.85, 1.32, 0.25], p);
    fov = 44;

    places.push({
      key: `guard_s4_${blink}_${Math.round(breath * 3)}`,
      x: 2.35,
      y: 0.16,
      z: 0.75,
      scale: 1.0,
      draw: (g) =>
        drawNightGuard(g, {
          pose: "reach_raindrop",
          mood: "shocked",
          breath,
          blink,
        }),
    });
  }
  // =========================================================================
  // SHOT 5: Frozen Umbrella Woman & City Paused (18.45 - 24.36 s)
  // =========================================================================
  else if (tSec < l7.start) {
    envMode = "street";
    streetMood = "frozenDesolate";
    const p = ease((tSec - l6.start) / Math.max(0.5, l7.start - l6.start));
    refs.rain.update(tSec, true);

    camPos = lerp3([0.15, 1.52, 2.45], [0.85, 1.75, 3.85], p);
    camTarget = lerp3([0.35, 1.15, -0.35], [0.95, 1.18, -1.15], p);
    fov = lerp(42, 46, p);

    places.push(
      {
        key: "frozen_umbrella_woman",
        x: 0.35,
        y: 0,
        z: -0.35,
        scale: 1.0,
        draw: (g) => drawFrozenUmbrellaWoman(g),
      },
      {
        key: "frozen_commuter_s5",
        x: 2.25,
        y: 0.16,
        z: -2.45,
        scale: 1.0,
        draw: (g) => drawFrozenCommuter(g),
      },
      {
        key: "frozen_patron_s5",
        x: 2.95,
        y: 0.16,
        z: -0.45,
        scale: 1.0,
        draw: (g) => drawFrozenCafePatron(g),
      },
      {
        key: `guard_s5_${blink}`,
        x: -1.15,
        y: 0,
        z: 1.15,
        scale: 1.0,
        draw: (g) =>
          drawNightGuard(g, {
            pose: "stand_patrol",
            mood: "shocked",
            breath,
            blink,
          }),
      }
    );
  }
  // =========================================================================
  // SHOT 6: Back Inside — Door Marked "25" Swings Open (24.36 - 28.68 s)
  // =========================================================================
  else if (tSec < l8.start) {
    envMode = "facility";
    facilityMood = "doorTwentyFive";
    clockHour = 25.0;
    flicker = true;
    const p = ease((tSec - l7.start) / Math.max(0.5, l8.start - l7.start));
    doorOpen = p > 0.58 ? ease((p - 0.58) / 0.42) * 0.88 : 0;
    bloomIntensity = 0.72;

    camPos = lerp3([0.55, 1.54, -0.45], [0.15, 1.52, -1.35], p);
    camTarget = lerp3([0.05, 1.30, -3.6], [-0.15, 1.32, -4.15], p);
    fov = 44;

    places.push({
      key: `guard_s6_${p > 0.45 ? "open" : "walk"}_${blink}_${Math.round(p * 10)}`,
      x: 0.48,
      y: 0,
      z: lerp(-2.45, -3.15, p),
      scale: 1.0,
      draw: (g) =>
        drawNightGuard(g, {
          pose: p > 0.45 ? "open_door" : "hold_flashlight",
          mood: "curious",
          breath,
          blink,
          walkPhase: p * Math.PI * 2,
        }),
    });
  }
  // =========================================================================
  // SHOT 7: Alternate / Mirror Facility Corridor (28.68 - 35.20 s)
  // =========================================================================
  else if (tSec < l9.start) {
    envMode = "facility";
    facilityMood = "mirrorCold";
    clockHour = 25.0;
    doorOpen = 0.92;
    flicker = false;
    mirrorMode = true;
    bloomIntensity = 0.68;

    const p = ease((tSec - l8.start) / Math.max(0.5, l9.start - l8.start));
    camPos = lerp3([-0.15, 1.54, -4.45], [0.25, 1.52, -5.25], p);
    camTarget = lerp3([0.25, 1.28, -7.8], [0.35, 1.28, -8.8], p);
    fov = 45;

    places.push({
      key: `guard_s7_${blink}_${Math.round(p * 12)}`,
      x: 0.42,
      y: 0,
      z: lerp(-6.35, -7.35, p),
      scale: 1.0,
      draw: (g) =>
        drawNightGuard(g, {
          pose: "hold_flashlight",
          mood: "tense",
          breath,
          blink,
          walkPhase: p * Math.PI * 2.5,
        }),
    });
  }
  // =========================================================================
  // SHOT 8: Fresh Coffee & Signed Security Log on Mirror Desk (35.20 - 38.58 s)
  // =========================================================================
  else if (tSec < l10.start) {
    envMode = "facility";
    facilityMood = "mirrorCold";
    clockHour = 25.0;
    doorOpen = 0.92;
    flicker = false;
    mirrorMode = true;
    bloomIntensity = 0.64;

    const p = ease((tSec - l9.start) / Math.max(0.5, l10.start - l9.start));
    // Clean angle onto desk at (-1.45, 0, -6.55) with guard standing cleanly to its right (-0.25)
    camPos = lerp3([-0.55, 1.48, -5.05], [-0.85, 1.38, -5.35], p);
    camTarget = lerp3([-1.15, 1.02, -6.55], [-1.35, 0.96, -6.52], p);
    fov = 40;

    places.push({
      key: `guard_s8_${blink}_${Math.round(breath * 2)}`,
      x: -0.22,
      y: 0,
      z: -6.55,
      scale: 1.0,
      draw: (g) =>
        drawNightGuard(g, {
          pose: "look_desk",
          mood: "shocked",
          breath,
          blink,
          sweat: true,
        }),
    });
  }
  // =========================================================================
  // SHOT 9: One Chair at End of Hall — Someone Waiting (38.58 - 42.29 s)
  // =========================================================================
  else if (tSec < l11.start) {
    envMode = "facility";
    facilityMood = "watcherShadow";
    clockHour = 25.0;
    doorOpen = 0.92;
    flicker = false;
    mirrorMode = true;
    bloomIntensity = 0.72;

    const p = ease((tSec - l10.start) / Math.max(0.5, l11.start - l10.start));
    camPos = lerp3([0.15, 1.54, -6.45], [0.05, 1.48, -7.55], p);
    camTarget = [0.0, 1.24, -10.1];
    fov = 40;

    places.push(
      {
        key: `guard_s9_back_${blink}`,
        x: -0.78,
        y: 0,
        z: -7.95,
        scale: 0.96,
        draw: (g) =>
          drawNightGuard(g, {
            pose: "face_watcher",
            mood: "tense",
            backView: true,
            breath,
            blink,
          }),
      },
      {
        key: `watcher_s9_${blink}`,
        x: 0.0,
        y: 0.14,
        z: -9.85,
        scale: 0.96,
        draw: (g) => drawWatcherFigure(g, { mouth: "closed", breath, blink }),
      }
    );
  }
  // =========================================================================
  // SHOT 10: Watcher Final Line — "You're late. Your shift started an hour ago."
  // =========================================================================
  else {
    envMode = "facility";
    facilityMood = "watcherShadow";
    clockHour = 25.0;
    doorOpen = 0.92;
    flicker = false;
    mirrorMode = true;
    bloomIntensity = 0.78;

    const dur = Math.max(0.5, EPISODE_TIMINGS.total_duration_sec - l11.start);
    const p = ease((tSec - l11.start) / dur);

    camPos = lerp3([0.05, 1.42, -7.75], [0.02, 1.38, -8.35], p);
    camTarget = [0.0, 1.22, -10.05];
    fov = lerp(38, 35, p);

    const mouth = mouthForSpeaker(f, "watcher");
    places.push({
      key: `watcher_s10_${mouth}_${blink}`,
      x: 0.0,
      y: 0.14,
      z: -9.85,
      scale: 0.98,
      draw: (g) => drawWatcherFigure(g, { mouth, breath, blink }),
    });
  }

  refs.facility.setFacilityState({
    tSec,
    clockHour,
    doorOpen,
    flicker,
    mirrorMode,
  });

  return {
    envMode,
    facilityMood,
    streetMood,
    gradeMode,
    bloomIntensity,
    enableInk,
    cInf,
    camPos,
    camTarget,
    fov,
    places,
    callouts,
  };
}
