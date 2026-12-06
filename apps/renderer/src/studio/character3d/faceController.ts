import type {
  EyePresetId,
  FaceFXId,
  FaceIdentitySpec,
  MouthPresetId,
} from "./blueprints";
import type { FaceRenderState } from "./faceCanvas";

export type Expression3DId =
  | "neutral"
  | "deadpan"
  | "happy"
  | "grin"
  | "smug"
  | "wink"
  | "shock"
  | "panic"
  | "angry"
  | "rage"
  | "worried"
  | "nervous"
  | "wince"
  | "sleep"
  | "hypno"
  | "blowing"
  | "talking";

export interface Expression3DPreset {
  eyes?: EyePresetId;
  mouth?: MouthPresetId;
  browLHeight: number;
  browRHeight: number;
  browLAngle: number;
  browRAngle: number;
  defaultFx?: FaceFXId;
}

export const EXPRESSION_3D_PRESETS: Record<Expression3DId, Expression3DPreset> = {
  neutral: {
    browLHeight: 0,
    browRHeight: 0,
    browLAngle: 0,
    browRAngle: 0,
  },
  deadpan: {
    eyes: "half_lid",
    mouth: "flat",
    browLHeight: 0.15,
    browRHeight: 0.05,
    browLAngle: 0,
    browRAngle: 0,
  },
  happy: {
    eyes: "happy_arc",
    mouth: "smirk",
    browLHeight: -0.35,
    browRHeight: -0.35,
    browLAngle: -6,
    browRAngle: 6,
  },
  grin: {
    eyes: "happy_arc",
    mouth: "grin_teeth",
    browLHeight: -0.45,
    browRHeight: -0.45,
    browLAngle: -8,
    browRAngle: 8,
  },
  smug: {
    eyes: "half_lid",
    mouth: "smirk",
    browLHeight: -0.25,
    browRHeight: 0.1,
    browLAngle: -10,
    browRAngle: 8,
  },
  wink: {
    eyes: "wink",
    mouth: "smirk",
    browLHeight: -0.35,
    browRHeight: 0.05,
    browLAngle: -12,
    browRAngle: 4,
  },
  shock: {
    eyes: "wide_shock",
    mouth: "talk_o",
    browLHeight: -0.85,
    browRHeight: -0.8,
    browLAngle: -12,
    browRAngle: 12,
  },
  panic: {
    eyes: "wide_shock",
    mouth: "shout_open",
    browLHeight: -0.9,
    browRHeight: -0.9,
    browLAngle: -22,
    browRAngle: 22,
    defaultFx: "sweat",
  },
  angry: {
    eyes: "angry_glare",
    mouth: "gritted",
    browLHeight: 0.3,
    browRHeight: 0.3,
    browLAngle: 22,
    browRAngle: -22,
    defaultFx: "anger_sparks",
  },
  rage: {
    eyes: "glow_rage",
    mouth: "shout_open",
    browLHeight: 0.45,
    browRHeight: 0.45,
    browLAngle: 30,
    browRAngle: -30,
    defaultFx: "anger_sparks",
  },
  worried: {
    eyes: "dot_neutral",
    mouth: "frown",
    browLHeight: -0.35,
    browRHeight: -0.35,
    browLAngle: -20,
    browRAngle: 20,
  },
  nervous: {
    eyes: "dot_neutral",
    mouth: "wavy_worry",
    browLHeight: -0.4,
    browRHeight: 0.15,
    browLAngle: -18,
    browRAngle: 14,
    defaultFx: "sweat",
  },
  wince: {
    eyes: "wince_chevron",
    mouth: "gritted",
    browLHeight: 0.25,
    browRHeight: 0.25,
    browLAngle: 18,
    browRAngle: -18,
  },
  sleep: {
    eyes: "closed_sleep",
    mouth: "talk_o",
    browLHeight: 0.1,
    browRHeight: 0.1,
    browLAngle: 0,
    browRAngle: 0,
    defaultFx: "zzz",
  },
  hypno: {
    eyes: "hypno_detail",
    mouth: "talk_o",
    browLHeight: -0.45,
    browRHeight: -0.45,
    browLAngle: -8,
    browRAngle: 8,
  },
  blowing: {
    eyes: "half_lid",
    mouth: "puffed_blow",
    browLHeight: 0.1,
    browRHeight: 0.1,
    browLAngle: 8,
    browRAngle: -8,
  },
  talking: {
    eyes: "dot_neutral",
    mouth: "grin_teeth",
    browLHeight: -0.2,
    browRHeight: -0.2,
    browLAngle: -4,
    browRAngle: 4,
  },
};

const hash01 = (n: number): number => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Deterministic auto-blink: triggers a 0.11s blink every 2.8s - 4.5s.
 */
export function evalAutoBlink(timeSec: number, seed = 1): boolean {
  if (timeSec < 0) return false;
  let t = 0;
  let idx = 0;
  while (idx < 2000) {
    const interval = 2.8 + hash01(seed * 97 + idx) * 1.7;
    t += interval;
    if (timeSec < t) return false;
    if (timeSec < t + 0.11) return true;
    t += 0.11;
    idx++;
  }
  return false;
}

const SPEECH_MOUTH_CYCLE: readonly MouthPresetId[] = [
  "flat",
  "talk_o",
  "grin_teeth",
  "smirk",
];

/**
 * Stepped 7-10 Hz discrete mouth preset cycling during speech (never smoothed).
 */
export function evalSpeechMouth(
  timeSec: number,
  isSpeaking: boolean,
  seed = 1,
  rateHz = 8.5
): MouthPresetId | null {
  if (!isSpeaking) return null;
  const clampedRate = Math.max(7, Math.min(10, rateHz));
  const step = Math.floor(Math.max(0, timeSec) * clampedRate);
  const idx = Math.floor(hash01(seed * 31 + step * 7) * SPEECH_MOUTH_CYCLE.length);
  return SPEECH_MOUTH_CYCLE[idx % SPEECH_MOUTH_CYCLE.length];
}

/**
 * Volume-preserving head micro-bounce (`scaleY: 1.0 -> 1.07 -> 1.0` over `0.15s`)
 * on major expression beats.
 */
export function evalHeadMicroBounce(
  timeSinceBeatSec: number,
  durationSec = 0.15,
  amplitude = 0.07
): { scaleX: number; scaleY: number; scaleZ: number } {
  if (timeSinceBeatSec < 0 || timeSinceBeatSec >= durationSec || durationSec <= 0) {
    return { scaleX: 1, scaleY: 1, scaleZ: 1 };
  }
  const u = timeSinceBeatSec / durationSec;
  const scaleY = 1 + amplitude * Math.sin(u * Math.PI);
  const invSqrt = 1 / Math.sqrt(scaleY);
  return { scaleX: invSqrt, scaleY, scaleZ: invSqrt };
}

export interface ResolveFaceOpts {
  identity: FaceIdentitySpec;
  expression?: Expression3DId;
  eyes?: EyePresetId;
  mouth?: MouthPresetId;
  timeSec?: number;
  seed?: number;
  isSpeaking?: boolean;
  autoBlink?: boolean;
  lookX?: number;
  lookY?: number;
  fx?: FaceFXId;
  fxPhase?: number;
}

const BLINK_EXEMPT_EYES = new Set<EyePresetId>([
  "happy_arc",
  "closed_sleep",
  "wince_chevron",
  "wink",
]);

/**
 * Resolve expression preset, auto-blink, and speech lip-snap into a FaceRenderState.
 */
export function resolveFaceState(opts: ResolveFaceOpts): FaceRenderState {
  const {
    identity,
    expression = "neutral",
    timeSec = 0,
    seed = 1,
    isSpeaking = false,
    autoBlink = true,
    lookX = 0,
    lookY = 0,
    fxPhase = timeSec,
  } = opts;

  const preset = EXPRESSION_3D_PRESETS[expression];
  let eyes: EyePresetId = opts.eyes ?? preset.eyes ?? identity.defaultEyes;
  if (autoBlink && !BLINK_EXEMPT_EYES.has(eyes) && evalAutoBlink(timeSec, seed)) {
    eyes = "closed_sleep";
  }

  const speechMouth = evalSpeechMouth(timeSec, isSpeaking, seed);
  const mouth: MouthPresetId =
    opts.mouth ?? speechMouth ?? preset.mouth ?? identity.defaultMouth;

  const fx: FaceFXId = opts.fx ?? preset.defaultFx ?? "none";

  return {
    eyes,
    mouth,
    browLHeight: preset.browLHeight,
    browRHeight: preset.browRHeight,
    browLAngle: preset.browLAngle,
    browRAngle: preset.browRAngle,
    lookX,
    lookY,
    fx,
    fxPhase,
  };
}
