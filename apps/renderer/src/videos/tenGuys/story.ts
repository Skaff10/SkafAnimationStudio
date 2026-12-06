import {
  DOF_PRESETS,
  clamp01,
  frameSubjects9x16,
  glide,
  handheldDrift,
  traumaShake,
  type V3,
  type WordTimingItem,
  type ArmGesture3D,
  type Expression3DId,
  type FaceFXId,
  type SitVariant3D,
} from "../../studio";
import {
  EPISODE_TIMINGS,
  WORD_TIMINGS,
} from "../../../../../channels/bobsaysso/episodes/episode-017/audio/audioData";

export const FPS = 30;

type TimingLine = (typeof EPISODE_TIMINGS)["lines"][number];
const LINES: readonly TimingLine[] = EPISODE_TIMINGS.lines;

function line(id: string): TimingLine {
  const found = LINES.find((l) => l.id === id);
  if (!found) throw new Error(`Missing episode-017 line: ${id}`);
  return found;
}

const s = (id: string) => line(id).startFrame;
const e = (id: string) => line(id).endFrame;

export const EV = {
  S1_TOM_VO_START: s("s1_01_tom_vo"),
  S1_TOM_VO_END: e("s1_01_tom_vo"),
  S3_TOM_TEN_START: s("s3_02_tom_ten"),
  S3_TOM_TEN_END: e("s3_02_tom_ten"),
  S4_BOB_NAME_START: s("s4_03_bob_name"),
  S4_BOB_NAME_END: e("s4_03_bob_name"),
  S5_TOM_WHAT_START: s("s5_04_tom_what"),
  S5_TOM_WHAT_END: e("s5_04_tom_what"),
  S6_JACK_NAME_START: s("s6_05_jack_name"),
  S6_JACK_NAME_END: e("s6_05_jack_name"),
  S7_TOM_NAMES_START: s("s7_06_tom_names"),
  S7_TOM_NAMES_END: e("s7_06_tom_names"),
  S8_JACK_FF_START: s("s8_07_jack_ff"),
  S8_JACK_FF_END: e("s8_07_jack_ff"),
  S9_BOB_WATCHED_START: s("s9_08_bob_watched"),
  S9_BOB_WATCHED_END: e("s9_08_bob_watched"),
  S10_JACK_WHEEZE_START: s("s10_09_jack_wheeze"),
  S10_JACK_WHEEZE_END: e("s10_09_jack_wheeze"),
  S11_BOB_HAIRCUT_START: s("s11_10_bob_haircut"),
  S11_BOB_HAIRCUT_END: e("s11_10_bob_haircut"),
  S13_JACK_LAUGH_START: s("s13_11_jack_laugh"),
  S13_JACK_LAUGH_END: e("s13_11_jack_laugh"),
  S14_BOB_DINNER_START: s("s14_12_bob_dinner"),
  S14_BOB_DINNER_END: e("s14_12_bob_dinner"),
  S15_JACK_DONE_START: s("s15_13_jack_done"),
  S15_JACK_DONE_END: e("s15_13_jack_done"),
  S16_TOM_NEVER_START: s("s16_14_tom_never"),
  S16_TOM_NEVER_END: e("s16_14_tom_never"),
  S18_BOB_ONCE_START: s("s18_15_bob_once"),
  S18_BOB_ONCE_END: e("s18_15_bob_once"),
  S19_TOM_LET_START: s("s19_16_tom_let"),
  S19_TOM_LET_END: e("s19_16_tom_let"),
  S20_BOB_CRIED_START: s("s20_17_bob_cried"),
  S20_BOB_CRIED_END: e("s20_17_bob_cried"),
  S21_JACK_CRIED_START: s("s21_18_jack_cried"),
  S21_JACK_CRIED_END: e("s21_18_jack_cried"),
  S22_BOB_CRIED_TOM_START: s("s22_19_bob_cried_tom"),
  S22_BOB_CRIED_TOM_END: e("s22_19_bob_cried_tom"),
  S24_TOM_FORGET_START: s("s24_20_tom_forget"),
  S24_TOM_FORGET_END: e("s24_20_tom_forget"),
  S26_JACK_TWELVE_START: s("s26_21_jack_twelve"),
  S26_JACK_TWELVE_END: e("s26_21_jack_twelve"),
} as const;

// Silent beat boundaries carved cleanly from pre_pause windows
export const SHOT_STARTS = {
  S1_OPEN: 0,
  S3_TOM_BRAG: EV.S3_TOM_TEN_START - 2,
  S4_BOB_NAME: EV.S4_BOB_NAME_START - 2,
  S5_TOM_WHAT: EV.S5_TOM_WHAT_START - 2,
  S6_JACK_NAME: EV.S6_JACK_NAME_START - 2,
  S7_TOM_NAMES: EV.S7_TOM_NAMES_START - 2,
  S8_TWO_SNORT: EV.S8_JACK_FF_START - 2,
  S9_BOB_WATCHED: EV.S9_BOB_WATCHED_START - 4,
  S10_JACK_WHEEZE: EV.S10_JACK_WHEEZE_START - 2,
  S11_BOB_HAIRCUT: EV.S11_BOB_HAIRCUT_START - 2,
  S12_TOM_FLICKER: EV.S11_BOB_HAIRCUT_END + 1,
  S13_JACK_SLAP: EV.S13_JACK_LAUGH_START - 2,
  S14_BOB_DINNER: EV.S14_BOB_DINNER_START - 2,
  S15_TWO_WHIP: EV.S15_JACK_DONE_START - 2,
  S16_TOM_SERIOUS: EV.S16_TOM_NEVER_START - 3,
  S17_BOB_SILENCE: EV.S16_TOM_NEVER_END + 2,
  S18_BOB_ONCE: EV.S18_BOB_ONCE_START - 2,
  S19_TOM_LET: EV.S19_TOM_LET_START - 2,
  S20_BOB_CRIED: EV.S20_BOB_CRIED_START - 2,
  S21_JACK_CRIED: EV.S21_JACK_CRIED_START - 2,
  S22_BOB_CRIED_TOM: EV.S22_BOB_CRIED_TOM_START - 2,
  S23_TOM_TEAR_STAND: EV.S22_BOB_CRIED_TOM_END + 2,
  S24_TOM_FORGET: EV.S24_TOM_FORGET_START - 3,
  S25_DOOR_SLAM: EV.S24_TOM_FORGET_END + 2,
  S26_FINAL_LAUGH: EV.S26_JACK_TWELVE_START - 2,
} as const;

export const TEN_GUYS_FRAMES = Math.max(
  120,
  Math.ceil(EPISODE_TIMINGS.total_duration_sec * FPS)
);

export const SPEAKER_COLORS: Record<string, string> = {
  bob: "#60A5FA",
  jack: "#FBBF24",
  tom: "#2DD4BF",
};

/**
 * Strictly lowercase, zero punctuation, 1-word-at-a-time captions.
 * Excludes non-spoken wheeze beat s10_09_jack_wheeze.
 */
export const CAPTION_WORDS: WordTimingItem[] = WORD_TIMINGS.filter(
  (w) => w.line_id !== "s10_09_jack_wheeze"
)
  .map((w) => ({
    ...w,
    word: w.word.toLowerCase().replace(/[^a-z0-9]/g, ""),
  }))
  .filter((w) => w.word.length > 0);

// World seat coordinates (matching nightCafeEnv.ts)
export const SEAT_POS = {
  bob: [-0.54, 0.0, -0.58] as V3,
  jack: [0.54, 0.0, -0.58] as V3,
  tom: [0.0, 0.0, 0.60] as V3,
};

export type ShotId = keyof typeof SHOT_STARTS;

const SHOT_ENTRIES = Object.entries(SHOT_STARTS) as Array<[ShotId, number]>;

export function activeShot(f: number): { id: ShotId; localF: number; durF: number } {
  for (let i = SHOT_ENTRIES.length - 1; i >= 0; i--) {
    const [id, startF] = SHOT_ENTRIES[i];
    if (f >= startF) {
      const nextF = i < SHOT_ENTRIES.length - 1 ? SHOT_ENTRIES[i + 1][1] : TEN_GUYS_FRAMES;
      return { id, localF: f - startF, durF: Math.max(1, nextF - startF) };
    }
  }
  return { id: "S1_OPEN", localF: f, durF: Math.max(1, SHOT_STARTS.S3_TOM_BRAG) };
}

function isSpeakerActive(f: number, speaker: "bob" | "jack" | "tom"): boolean {
  for (const w of CAPTION_WORDS) {
    if (w.speaker === speaker && f >= w.startFrame && f <= w.endFrame) {
      return true;
    }
  }
  return false;
}

export interface CameraPlan {
  pos: V3;
  look: V3;
  fov: number;
  focusPoint: V3;
  cInf: number;
}

export function evaluateCamera(f: number): CameraPlan {
  const { id, localF, durF } = activeShot(f);
  const p = clamp01(localF / durF);
  const smoothP = glide(p);

  const bobHead: V3 = [-0.54, 1.24, -0.58];
  const jackHead: V3 = [0.54, 1.24, -0.58];
  const tomHead: V3 = [0.0, 1.12, 0.60];

  switch (id) {
    case "S1_OPEN": {
      return {
        pos: [0.0, 1.56, 2.65],
        look: [0.0, 1.04, -0.25],
        fov: 40,
        focusPoint: [0.0, 1.08, 0.2],
        cInf: DOF_PRESETS.MEDIUM,
      };
    }

    case "S3_TOM_BRAG": {
      const z = -1.85 + smoothP * 0.25;
      return {
        pos: [0.04, 1.32, z],
        look: [0.0, 0.98, 0.60],
        fov: 36,
        focusPoint: tomHead,
        cInf: DOF_PRESETS.CLOSEUP,
      };
    }

    case "S4_BOB_NAME":
    case "S9_BOB_WATCHED":
    case "S14_BOB_DINNER":
    case "S17_BOB_SILENCE":
    case "S20_BOB_CRIED":
    case "S22_BOB_CRIED_TOM": {
      return {
        pos: [-0.54, 1.38, 1.85],
        look: [-0.54, 1.06, -0.58],
        fov: 36,
        focusPoint: bobHead,
        cInf: DOF_PRESETS.CLOSEUP,
      };
    }

    case "S11_BOB_HAIRCUT":
    case "S18_BOB_ONCE": {
      const push = smoothP * 0.22;
      return {
        pos: [-0.54, 1.38, 1.92 - push],
        look: [-0.54, 1.06, -0.58],
        fov: 36,
        focusPoint: bobHead,
        cInf: DOF_PRESETS.CLOSEUP,
      };
    }

    case "S5_TOM_WHAT":
    case "S12_TOM_FLICKER":
    case "S19_TOM_LET": {
      return {
        pos: [0.04, 1.32, -1.75],
        look: [0.0, 0.98, 0.60],
        fov: 36,
        focusPoint: tomHead,
        cInf: DOF_PRESETS.CLOSEUP,
      };
    }

    case "S16_TOM_SERIOUS": {
      return {
        pos: [0.04, 1.30, -1.55],
        look: [0.0, 0.98, 0.60],
        fov: 34,
        focusPoint: tomHead,
        cInf: DOF_PRESETS.CLOSEUP,
      };
    }

    case "S7_TOM_NAMES": {
      const drift = handheldDrift(f / FPS, 0.02, 0.008, 17);
      return {
        pos: [0.04 + drift.posOffset[0], 1.32 + drift.posOffset[1], -1.75 + drift.posOffset[2]],
        look: [0.0 + drift.lookOffset[0], 0.98 + drift.lookOffset[1], 0.60],
        fov: 36,
        focusPoint: tomHead,
        cInf: DOF_PRESETS.CLOSEUP,
      };
    }

    case "S23_TOM_TEAR_STAND": {
      const standP = glide(clamp01((localF - 24) / Math.max(12, durF - 24)));
      const z = -1.82 + smoothP * 0.22;
      const y = 1.32 + standP * 0.14;
      return {
        pos: [0.04, y, z],
        look: [0.0, 0.98 + standP * 0.14, 0.60],
        fov: 36,
        focusPoint: [0.0, 1.12 + standP * 0.14, 0.60],
        cInf: DOF_PRESETS.CLOSEUP,
      };
    }

    case "S24_TOM_FORGET": {
      return {
        pos: [0.04, 1.44, -1.70],
        look: [0.0, 1.10, 0.60],
        fov: 36,
        focusPoint: [0.0, 1.24, 0.60],
        cInf: DOF_PRESETS.CLOSEUP,
      };
    }

    case "S6_JACK_NAME": {
      const snap = glide(clamp01(localF / 5));
      return {
        pos: [0.54, 1.38, 2.05 - snap * 0.28],
        look: [0.54, 1.06, -0.58],
        fov: 36,
        focusPoint: jackHead,
        cInf: DOF_PRESETS.CLOSEUP,
      };
    }

    case "S10_JACK_WHEEZE": {
      return {
        pos: [0.54, 1.38, 1.85],
        look: [0.54, 1.06, -0.58],
        fov: 36,
        focusPoint: jackHead,
        cInf: DOF_PRESETS.CLOSEUP,
      };
    }

    case "S13_JACK_SLAP":
    case "S21_JACK_CRIED": {
      const shake = traumaShake(f / FPS, localF < 16 ? 0.65 : 0.35, 0.045);
      return {
        pos: [0.54 + shake.posOffset[0], 1.44 + shake.posOffset[1], 2.25],
        look: [0.54 + shake.posOffset[0] * 0.4, 1.04 + shake.posOffset[1] * 0.4, -0.58],
        fov: 38,
        focusPoint: jackHead,
        cInf: DOF_PRESETS.MEDIUM,
      };
    }

    case "S8_TWO_SNORT": {
      return {
        pos: [-1.15, 1.46, 1.95],
        look: [0.15, 1.06, -0.58],
        fov: 38,
        focusPoint: jackHead,
        cInf: DOF_PRESETS.MEDIUM,
      };
    }

    case "S15_TWO_WHIP": {
      const whip = glide(clamp01(localF / 7));
      const lx = -0.25 + whip * 0.79;
      return {
        pos: [0.0 + whip * 0.45, 1.46, 2.35],
        look: [lx, 1.06, -0.58],
        fov: 38,
        focusPoint: [lx, 1.18, -0.58],
        cInf: DOF_PRESETS.MEDIUM,
      };
    }

    case "S25_DOOR_SLAM": {
      const shake =
        p >= 0.76 && p <= 0.88
          ? traumaShake(f / FPS, 0.55, 0.038)
          : { posOffset: [0, 0, 0] as V3 };
      return {
        pos: [1.25 + shake.posOffset[0], 1.52 + shake.posOffset[1], -0.35],
        look: [2.65, 1.10, -3.20],
        fov: 38,
        focusPoint: [2.85, 1.15, -3.40],
        cInf: DOF_PRESETS.MEDIUM,
      };
    }

    case "S26_FINAL_LAUGH": {
      const fr = frameSubjects9x16(
        [
          { pos: [-0.54, 0.52, -0.58], radius: 0.45, height: 1.25 },
          { pos: [0.54, 0.52, -0.58], radius: 0.45, height: 1.25 },
        ],
        { fov: 40, horizontalFill: 0.80, verticalCenter: 0.43, elevationDeg: 10 }
      );
      return { pos: fr.pos, look: fr.look, fov: fr.fov, focusPoint: [0, 1.18, -0.58], cInf: DOF_PRESETS.MEDIUM };
    }
  }
}

export interface ActorPlan3D {
  visible: boolean;
  pos: V3;
  rotY: number;
  state: "IDLE" | "SIT" | "WALK";
  sitVariant: SitVariant3D;
  standToSitProgress: number;
  gesture: ArmGesture3D;
  pointTargetLocal?: V3;
  expression: Expression3DId;
  fx: FaceFXId;
  isSpeaking: boolean;
  isBlinking?: boolean;
  lookX: number;
  headBeatTimeSec?: number;
  squashImpulseTimeSec?: number;
}

export function evaluateActors(f: number): Record<"bob" | "jack" | "tom", ActorPlan3D> {
  const { id, localF, durF } = activeShot(f);
  const t = f / FPS;

  const bobSpeaking = isSpeakerActive(f, "bob");
  const jackSpeaking = isSpeakerActive(f, "jack");
  const tomSpeaking = isSpeakerActive(f, "tom");

  const bob: ActorPlan3D = {
    visible: true,
    pos: SEAT_POS.bob,
    rotY: 0,
    state: "SIT",
    sitVariant: "chair",
    standToSitProgress: 1,
    gesture: "none",
    expression: "deadpan",
    fx: "none",
    isSpeaking: bobSpeaking,
    lookX: 0,
  };

  const jack: ActorPlan3D = {
    visible: true,
    pos: SEAT_POS.jack,
    rotY: 0,
    state: "SIT",
    sitVariant: "chair",
    standToSitProgress: 1,
    gesture: "none",
    expression: "deadpan",
    fx: "none",
    isSpeaking: jackSpeaking,
    lookX: 0,
  };

  const tom: ActorPlan3D = {
    visible: true,
    pos: [SEAT_POS.tom[0], 0.22, SEAT_POS.tom[2]],
    rotY: Math.PI,
    state: "SIT",
    sitVariant: "chair",
    standToSitProgress: 1,
    gesture: "none",
    expression: "smug",
    fx: "none",
    isSpeaking: tomSpeaking,
    lookX: 0,
  };

  if (id === "S1_OPEN") {
    bob.isSpeaking = false;
    jack.isSpeaking = false;
    bob.expression = "deadpan";
    jack.expression = "deadpan";
    tom.gesture = "shrug";
    tom.expression = "grin";
  } else if (id === "S3_TOM_BRAG") {
    tom.gesture = "shrug";
    tom.expression = "grin";
    tom.headBeatTimeSec = (f - SHOT_STARTS.S3_TOM_BRAG) / FPS;
  } else if (id === "S4_BOB_NAME") {
    bob.expression = "deadpan";
  } else if (id === "S5_TOM_WHAT") {
    tom.expression = "shock";
  } else if (id === "S6_JACK_NAME") {
    jack.gesture = "point";
    jack.pointTargetLocal = [0.0, 1.15, 0.9];
    jack.expression = "smug";
    jack.headBeatTimeSec = localF / FPS;
  } else if (id === "S7_TOM_NAMES") {
    tom.expression = "nervous";
    tom.lookX = -0.78;
    tom.fx = "sweat";
  } else if (id === "S8_TWO_SNORT") {
    jack.expression = "grin";
    jack.fx = "head_shake";
    bob.expression = "deadpan";
  } else if (id === "S9_BOB_WATCHED") {
    bob.expression = "deadpan";
  } else if (id === "S10_JACK_WHEEZE") {
    jack.expression = "wince";
    jack.fx = "sweat";
    jack.gesture = "facepalm";
  } else if (id === "S11_BOB_HAIRCUT") {
    bob.expression = "deadpan";
  } else if (id === "S12_TOM_FLICKER") {
    tom.expression = localF < Math.floor(durF * 0.45) ? "smug" : "worried";
  } else if (id === "S13_JACK_SLAP") {
    jack.expression = "grin";
    jack.gesture = "clap";
    jack.fx = "head_shake";
    jack.squashImpulseTimeSec = localF / FPS;
  } else if (id === "S14_BOB_DINNER") {
    bob.expression = "deadpan";
  } else if (id === "S15_TWO_WHIP") {
    jack.expression = "grin";
    jack.sitVariant = "slumped";
    jack.fx = "head_shake";
    bob.expression = "deadpan";
  } else if (id === "S16_TOM_SERIOUS") {
    tom.expression = "angry";
  } else if (id === "S17_BOB_SILENCE") {
    bob.expression = "deadpan";
    bob.isBlinking = false;
  } else if (id === "S18_BOB_ONCE") {
    bob.expression = "deadpan";
  } else if (id === "S19_TOM_LET") {
    tom.expression = "smug";
  } else if (id === "S20_BOB_CRIED") {
    bob.expression = "deadpan";
  } else if (id === "S21_JACK_CRIED") {
    jack.expression = "grin";
    jack.gesture = "point";
    jack.pointTargetLocal = [-0.3, 1.1, 0.9];
    jack.squashImpulseTimeSec = localF / FPS;
  } else if (id === "S22_BOB_CRIED_TOM") {
    bob.expression = "deadpan";
  } else if (id === "S23_TOM_TEAR_STAND") {
    const standP = glide(clamp01((localF - 24) / Math.max(12, durF - 24)));
    tom.expression = "worried";
    tom.standToSitProgress = 1 - standP;
    tom.pos = [SEAT_POS.tom[0], 0.22 * (1 - standP), SEAT_POS.tom[2]];
    tom.state = standP > 0.95 ? "IDLE" : "SIT";
  } else if (id === "S24_TOM_FORGET") {
    tom.expression = "wince";
    tom.pos = [SEAT_POS.tom[0], 0.0, SEAT_POS.tom[2]];
    tom.state = "IDLE";
    tom.standToSitProgress = 0;
  } else if (id === "S25_DOOR_SLAM") {
    const p = clamp01(localF / durF);
    tom.visible = p < 0.72;
    tom.state = "WALK";
    tom.standToSitProgress = 0;
    tom.expression = "worried";
    if (p < 0.45) {
      const u = glide(p / 0.45);
      tom.pos = [1.65 + (2.82 - 1.65) * u, 0.0, -1.75 + (-3.05 - -1.75) * u];
      tom.rotY = Math.PI - 0.35;
    } else {
      const u = glide(clamp01((p - 0.45) / 0.30));
      tom.pos = [2.82 + (2.92 - 2.82) * u, 0.0, -3.05 + (-4.05 - -3.05) * u];
      tom.rotY = Math.PI;
    }
    if (p >= 0.26 && p <= 0.44) {
      tom.gesture = "point";
      tom.pointTargetLocal = [0.1, 0.95, 0.6];
    }
  } else if (id === "S26_FINAL_LAUGH") {
    tom.visible = false;
    jack.expression = "grin";
    jack.gesture = "point";
    jack.pointTargetLocal = [1.4, 1.15, -1.2];
    jack.fx = "head_shake";
    bob.expression = "grin";
    bob.fx = "head_shake";
  }

  return { bob, jack, tom };
}

export interface WorldState {
  isBlack: boolean;
  cutleryRattle: number;
  tomChairSlide: number;
  tomTearProgress: number;
  doorOpenAngle: number;
}

export function evaluateWorld(f: number): WorldState {
  const { id, localF, durF } = activeShot(f);

  const isBlack = f >= TEN_GUYS_FRAMES - 2;

  let cutleryRattle = 0;
  if (id === "S13_JACK_SLAP" || id === "S15_TWO_WHIP") {
    cutleryRattle = Math.max(0, 1 - localF / 18);
  }

  let tomChairSlide = 0;
  if (id === "S23_TOM_TEAR_STAND") {
    tomChairSlide = glide(clamp01((localF - 20) / Math.max(12, durF - 20)));
  } else if (id === "S24_TOM_FORGET" || id === "S25_DOOR_SLAM" || id === "S26_FINAL_LAUGH") {
    tomChairSlide = 1;
  }

  let tomTearProgress = 0;
  if (id === "S23_TOM_TEAR_STAND") {
    tomTearProgress = clamp01((localF - 8) / 30);
  } else if (id === "S24_TOM_FORGET") {
    tomTearProgress = 1;
  }

  let doorOpenAngle = 0;
  if (id === "S25_DOOR_SLAM") {
    const p = clamp01(localF / durF);
    if (p < 0.28) {
      doorOpenAngle = 0;
    } else if (p < 0.48) {
      doorOpenAngle = glide((p - 0.28) / 0.20) * 1.25;
    } else if (p < 0.68) {
      doorOpenAngle = 1.25;
    } else if (p < 0.79) {
      doorOpenAngle = (1 - glide((p - 0.68) / 0.11)) * 1.25;
    }
  }

  return {
    isBlack,
    cutleryRattle,
    tomChairSlide,
    tomTearProgress,
    doorOpenAngle,
  };
}
