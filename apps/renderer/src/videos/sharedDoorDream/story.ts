// Timeline & shot choreography for Bob Says So Episode 008 ("Every Human Suddenly Started Sharing the Same Dream").
import {
  EPISODE_TIMINGS,
} from "../../../../../channels/bobsaysso/episodes/episode-008/audio/audioData";
import {
  drawSleeper,
  drawDreamer,
  drawPhoneReactor,
} from "../../../../../channels/bobsaysso/characters/dreamCast";
import { drawScientist } from "../../../../../channels/bobsaysso/characters/timeCast";
import { drawNightGuard } from "../../../../../channels/bobsaysso/characters/nightGuardCast";
import {
  drawBreakingAnchor,
  drawCrowdCitizen,
} from "../../../../../channels/bobsaysso/characters/futureCast";
import type { DreamFieldEnv, DreamFieldMood } from "../../../../../channels/bobsaysso/environments/dreamField";
import type { ParkingGarageEnv, GarageSceneMood } from "../../../../../channels/bobsaysso/environments/parkingGarage";
import type { NightApartmentEnv, ApartmentMood } from "../../../../../channels/bobsaysso/environments/nightApartment";
import type { ModernCityEnv, CityMood } from "../../../../../channels/bobsaysso/environments/modernCity";
import type { ResearchFacilityEnv, FacilityMood } from "../../../../../channels/bobsaysso/environments/researchFacility";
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

export type SharedDreamEnvMode = "apartment" | "dream" | "city" | "lab" | "garage";

export interface SharedDreamScenePose {
  envMode: SharedDreamEnvMode;
  apartmentMood: ApartmentMood;
  dreamMood: DreamFieldMood;
  cityMood: CityMood;
  facilityMood: FacilityMood;
  garageMood: GarageSceneMood;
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

export interface SharedDreamSceneRefs {
  apartment: NightApartmentEnv;
  dream: DreamFieldEnv;
  city: ModernCityEnv;
  facility: ResearchFacilityEnv;
  garage: ParkingGarageEnv;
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

function lineSpan(id: string): { start: number; end: number } {
  const found = EPISODE_TIMINGS.lines.find((l) => l.id === id);
  if (!found) return { start: 0, end: 1 };
  return { start: found.startFrame, end: found.endFrame };
}

export function evaluateFrame(f: number, refs: SharedDreamSceneRefs): SharedDreamScenePose {
  const tSec = f / 30;
  const breath = Math.sin(tSec * 2.0) * 0.5 + 0.5;
  const blink = lidAt(f, 96, 12);

  const l1 = lineSpan("01_narrator_sleep");
  const l2 = lineSpan("02_narrator_field");
  const l3 = lineSpan("03_narrator_morning");
  const l4 = lineSpan("04_narrator_lab");
  const l5 = lineSpan("05_narrator_night2");
  const l6 = lineSpan("06_narrator_night3");
  const l7 = lineSpan("07_narrator_message");
  const l8 = lineSpan("08_narrator_open");
  const l9 = lineSpan("09_narrator_midnight");

  let envMode: SharedDreamEnvMode = "apartment";
  let apartmentMood: ApartmentMood = "isolated";
  let dreamMood: DreamFieldMood = "night1";
  let cityMood: CityMood = "midday";
  let facilityMood: FacilityMood = "abandonedDim";
  const garageMood: GarageSceneMood = "fluorescentMidnight";
  const gradeMode: "day" | "golden" = "day";
  let bloomIntensity = 0.22;
  const enableInk = true;
  let cInf = 1.0;

  let camPos: [number, number, number] = [0, 1.5, 4.8];
  let camTarget: [number, number, number] = [0, 1.0, 0];
  let fov = 42;
  const places: ActorPlacement[] = [];
  const callouts: StudioCalloutItem[] = [];

  // Shot 01: People around the world falling asleep (Scene 1 Part A)
  if (f < l2.start) {
    const t = ease((f - l1.start) / Math.max(1, l2.start - l1.start));
    envMode = "apartment";
    apartmentMood = "isolated";
    refs.apartment.setScreenState("idle", f);
    camPos = lerp3([-0.4, 1.65, 5.2], [0.2, 1.55, 3.8], t);
    camTarget = [0, 1.05, 0];
    fov = 44;

    places.push(
      {
        key: `slp0|${Math.round(breath * 3)}`,
        x: -1.15,
        y: 0,
        z: 0.4,
        scale: 0.92,
        draw: (p) => drawSleeper(p, { variant: 0, state: "sleeping", breath }),
      },
      {
        key: `slp1|${Math.round(breath * 3)}`,
        x: 0.1,
        y: 0,
        z: -0.3,
        scale: 0.9,
        draw: (p) => drawSleeper(p, { variant: 1, state: "sleeping", breath }),
      },
      {
        key: `slp2|${Math.round(breath * 3)}`,
        x: 1.25,
        y: 0,
        z: 0.35,
        scale: 0.92,
        draw: (p) => drawSleeper(p, { variant: 3, state: "sleeping", breath }),
      }
    );
    callouts.push({
      text: "11:42 PM — GLOBAL",
      topPercent: 14,
      visible: true,
      accentColor: "#94a3b8",
    });
  }
  // Shot 02: Night 1 — Endless Empty Field & Single White Door (Scene 1 Part B)
  else if (f < l3.start) {
    const t = ease((f - l2.start) / Math.max(1, l3.start - l2.start));
    envMode = "dream";
    dreamMood = "night1";
    bloomIntensity = 0.42;
    cInf = 0.5;
    refs.dream.setState({
      doorOpenAngle: 0,
      figureVisible: false,
      figureShift: 0,
      hasHandle: false,
    });

    // Huge negative space, slow push-in toward the glowing white door
    camPos = lerp3([0.3, 2.35, 13.5], [0.0, 1.65, 8.2], t);
    camTarget = [0, 1.25, 0];
    fov = 46;

    places.push(
      {
        key: `drm1a|${blink}|${Math.round(breath * 2)}`,
        x: -2.1,
        y: 0,
        z: 5.4,
        scale: 0.84,
        draw: (p) => drawDreamer(p, { variant: 0, pose: "gaze", blink, breath }),
      },
      {
        key: `drm1b|${blink}|${Math.round(breath * 2)}`,
        x: 1.9,
        y: 0,
        z: 4.9,
        scale: 0.84,
        mirror: true,
        draw: (p) => drawDreamer(p, { variant: 1, pose: "gaze", blink, breath }),
      },
      {
        key: `drm1c|${blink}|${Math.round(breath * 2)}`,
        x: -0.8,
        y: 0,
        z: 6.4 - t * 0.8,
        scale: 0.82,
        draw: (p) => drawDreamer(p, { variant: 2, pose: "gaze", blink, breath }),
      }
    );
  }
  // Shot 03: Next Morning — Social Media & Identical Drawings (Scene 2)
  else if (f < l4.start) {
    const t = ease((f - l3.start) / Math.max(1, l4.start - l3.start));
    envMode = "city";
    cityMood = "midday";
    refs.city.setZone("street");
    refs.city.setBillboardMode("ads", f);
    camPos = lerp3([-1.2, 1.65, 5.8], [1.0, 1.6, 5.2], t);
    camTarget = [0, 1.25, 0];
    fov = 42;

    places.push(
      {
        key: `phn0|${blink}|${Math.round(breath * 2)}`,
        x: -1.1,
        y: 0,
        z: 1.2,
        scale: 1.0,
        draw: (p) => drawPhoneReactor(p, { variant: 0, prop: "phone", mood: "confused", blink, breath }),
      },
      {
        key: `skt1|${blink}|${Math.round(breath * 2)}`,
        x: 0.15,
        y: 0,
        z: 0.7,
        scale: 0.98,
        draw: (p) => drawPhoneReactor(p, { variant: 1, prop: "sketch", mood: "disbelief", blink, breath }),
      },
      {
        key: `phn2|${blink}|${Math.round(breath * 2)}`,
        x: 1.35,
        y: 0,
        z: 1.3,
        scale: 0.98,
        mirror: true,
        draw: (p) => drawPhoneReactor(p, { variant: 2, prop: "phone", mood: "disbelief", blink, breath }),
      }
    );
    callouts.push({
      text: "4.2M POSTS: #WHITEDOOR",
      topPercent: 14,
      visible: true,
      accentColor: "#38BDF8",
    });
  }
  // Shot 04: Sleep Scientists Investigate (Scene 3 Part A)
  else if (f < l5.start) {
    const t = ease((f - l4.start) / Math.max(1, l5.start - l4.start));
    envMode = "lab";
    facilityMood = "clockAnomaly";
    camPos = lerp3([-1.4, 1.65, 5.4], [0.6, 1.6, 4.4], t);
    camTarget = [0, 1.2, 0];
    fov = 40;

    places.push(
      {
        key: `sci0|${blink}|${Math.round(breath * 2)}`,
        x: -0.85,
        y: 0,
        z: 1.0,
        scale: 1.0,
        draw: (p) => drawScientist(p, { pose: "inspect_wiring", mood: "shocked", blink, breath }),
      },
      {
        key: `sci1|${blink}|${Math.round(breath * 2)}`,
        x: 0.95,
        y: 0,
        z: 0.6,
        scale: 0.96,
        mirror: true,
        draw: (p) => drawScientist(p, { pose: "notice_timer", mood: "panicked", blink, breath }),
      }
    );
    callouts.push({
      text: "BRAINWAVE SYNC: 100%",
      topPercent: 14,
      visible: true,
      accentColor: "#FDE047",
    });
  }
  // Shot 05: Night 2 — The Door Cracked Open (Scene 3 Part B)
  else if (f < l6.start) {
    const t = ease((f - l5.start) / Math.max(1, l6.start - l5.start));
    envMode = "dream";
    dreamMood = "night2";
    bloomIntensity = 0.38;
    cInf = 0.45;
    refs.dream.setState({
      doorOpenAngle: 0.32,
      figureVisible: false,
      figureShift: 0,
      hasHandle: true,
    });

    camPos = lerp3([0.4, 1.55, 7.2], [0.1, 1.45, 4.6], t);
    camTarget = [0, 1.25, 0];
    fov = 40;

    places.push(
      {
        key: `drm2a|${blink}|${Math.round(breath * 2)}`,
        x: -1.55 - t * 0.35,
        y: 0,
        z: 2.8 + t * 0.4,
        scale: 0.92,
        draw: (p) => drawDreamer(p, { variant: 0, pose: "step_back", blink, breath }),
      },
      {
        key: `drm2b|${blink}|${Math.round(breath * 2)}`,
        x: 1.45 + t * 0.3,
        y: 0,
        z: 2.6 + t * 0.3,
        scale: 0.92,
        mirror: true,
        draw: (p) => drawDreamer(p, { variant: 3, pose: "step_back", blink, breath }),
      }
    );
  }
  // Shot 06: Night 3 — Featureless Black Silhouette Behind the Door (Scene 4)
  else if (f < l7.start) {
    const t = ease((f - l6.start) / Math.max(1, l7.start - l6.start));
    const shiftT = ease((f - (l6.start + 130)) / 36);
    envMode = "dream";
    dreamMood = "night3";
    bloomIntensity = 0.35;
    cInf = 0.4;
    refs.dream.setState({
      doorOpenAngle: 0.44,
      figureVisible: true,
      figureShift: shiftT,
      hasHandle: true,
    });

    camPos = lerp3([0.15, 1.45, 5.2], [0.06, 1.42, 3.1], t);
    camTarget = [0.05, 1.32, 0];
    fov = 38;

    places.push(
      {
        key: `drm3app|${blink}|${Math.round(breath * 2)}`,
        x: -0.95 + t * 0.25,
        y: 0,
        z: 2.1 - t * 0.4,
        scale: 0.92,
        draw: (p) => drawDreamer(p, { variant: 1, pose: "approach", blink, breath }),
      },
      {
        key: `drm3flee|${blink}|${Math.round(breath * 2)}`,
        x: 1.6 + t * 0.5,
        y: 0,
        z: 3.1 + t * 0.6,
        scale: 0.88,
        mirror: true,
        draw: (p) => drawDreamer(p, { variant: 2, pose: "flee", blink, breath }),
      }
    );
  }
  // Shot 07: Morning — Waking Up Gasping With the Message (Scene 5 Part A)
  else if (f < l8.start) {
    const t = ease((f - l7.start) / Math.max(1, l8.start - l7.start));
    envMode = "apartment";
    apartmentMood = "redWarning";
    refs.apartment.setScreenState("alert", f);
    camPos = lerp3([0, 1.55, 4.4], [0, 1.48, 3.4], t);
    camTarget = [0, 1.1, 0];
    fov = 42;

    places.push(
      {
        key: `wake0|${Math.round(breath * 2)}`,
        x: -0.85,
        y: 0,
        z: 0.4,
        scale: 0.96,
        draw: (p) => drawSleeper(p, { variant: 0, state: "waking_terrified", breath }),
      },
      {
        key: `wake1|${Math.round(breath * 2)}`,
        x: 0.9,
        y: 0,
        z: 0.4,
        scale: 0.96,
        mirror: true,
        draw: (p) => drawSleeper(p, { variant: 2, state: "waking_terrified", breath }),
      }
    );
  }
  // Shot 08: "Open the door" Across Languages & Screens (Scene 5 Part B)
  else if (f < l9.start) {
    const t = ease((f - l8.start) / Math.max(1, l9.start - l8.start));
    envMode = "city";
    cityMood = "panicChaos";
    refs.city.setZone("street");
    refs.city.setBillboardMode("emergency", f);
    camPos = lerp3([0.8, 1.65, 5.4], [-0.4, 1.6, 4.5], t);
    camTarget = [0, 1.25, 0];
    fov = 42;

    places.push(
      {
        key: `anc|${blink}`,
        x: -1.15,
        y: 0,
        z: 0.8,
        scale: 0.98,
        draw: (p) => drawBreakingAnchor(p.g, { mouth: "open", blink }),
      },
      {
        key: `note0|${blink}|${Math.round(breath * 2)}`,
        x: 0.35,
        y: 0,
        z: 1.0,
        scale: 1.02,
        draw: (p) => drawPhoneReactor(p, { variant: 1, prop: "note_open_door", mood: "terrified", blink, breath }),
      },
      {
        key: `cit0|${blink}`,
        x: 1.45,
        y: 0,
        z: 0.5,
        scale: 0.94,
        mirror: true,
        draw: (p) => drawCrowdCitizen(p.g, { variant: 2, mood: "shocked", blink }),
      }
    );
    callouts.push(
      { text: "OPEN THE DOOR", topPercent: 12, visible: true, accentColor: "#EF4444" },
      { text: "ABRE LA PUERTA  •  OUVREZ LA PORTE", topPercent: 19, visible: true, accentColor: "#F8FAFC" }
    );
  }
  // Shot 09 & 10: Midnight in Concrete Garage — The Door Appears (Scene 6)
  // DO NOT open the door. DO NOT reveal what is behind it. End right there.
  else {
    const l10Start = EPISODE_TIMINGS.lines[9].startFrame;
    const isFinalHold = f >= l10Start;
    envMode = "garage";
    bloomIntensity = 0.16;
    cInf = 0.75;
    refs.garage.door.setOpenAngle(0);
    refs.garage.setClockText(f < l9.start + 45 ? "11:59 PM" : "12:00 AM");

    if (!isFinalHold) {
      const t = ease((f - l9.start) / Math.max(1, l10Start - l9.start));
      camPos = lerp3([-1.6, 1.55, 4.2], [0.85, 1.55, 4.6], t);
      camTarget = lerp3([-1.4, 1.6, -4.5], [-0.2, 1.15, -2.2], t);
      fov = 44;

      places.push({
        key: `grd0|${blink}|${Math.round(breath * 2)}`,
        x: -1.1,
        y: 0,
        z: -0.4,
        scale: 1.0,
        draw: (p) => drawNightGuard(p, { pose: "hold_flashlight", mood: "shocked", blink, breath }),
      });
    } else {
      const t = ease((f - l10Start) / Math.max(1, TOTAL_FRAMES - l10Start));
      camPos = lerp3([0.85, 1.55, 4.6], [0.55, 1.48, 3.6], t);
      camTarget = [-0.22, 1.12, -2.1];
      fov = 44;

      places.push({
        key: `grd1|${blink}|${Math.round(breath * 2)}`,
        x: -0.95,
        y: 0,
        z: -0.9,
        scale: 0.96,
        draw: (p) => drawNightGuard(p, { pose: "face_watcher", mood: "tense", blink, breath }),
      });
    }
  }

  return {
    envMode,
    apartmentMood,
    dreamMood,
    cityMood,
    facilityMood,
    garageMood,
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
