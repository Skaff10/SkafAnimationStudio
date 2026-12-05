import type { WordTimingItem } from "./StudioCaptionsOverlay";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/**
 * Deterministic pose transition curve (0 -> 1) with slight anticipation/overshoot
 * so continuous arm angles, head tilts, and leans snap and settle naturally.
 */
export function springStep(
  f: number,
  f0: number,
  dur = 12,
  overshoot = 0.12
): number {
  const u = clamp01((f - f0) / Math.max(1, dur));
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const decay = Math.exp(-5.4 * u);
  const osc = Math.cos(u * Math.PI * 2.1);
  return 1 - decay * (1 - overshoot * (1 - osc));
}

/**
 * Short damped squash-and-stretch impulse triggered at impact/reaction frames.
 * Returns a signed squash value (positive = squash down, negative = stretch up).
 */
export function squashImpulse(
  f: number,
  f0: number,
  peak = 0.12,
  dur = 14
): number {
  const u = clamp01((f - f0) / Math.max(1, dur));
  if (u <= 0 || u >= 1) return 0;
  return peak * Math.sin(u * Math.PI * 2.2) * Math.exp(-3.2 * u);
}

/**
 * Fires crisp 4-frame blinks (0 -> 0.5 -> 1 -> 0.5 -> 0) on acting beat frames,
 * plus natural irregular idle blinks so characters never blink like metronomes.
 */
export function blinkOnBeats(
  f: number,
  beatFrames: readonly number[],
  idlePeriod = 96,
  offset = 0
): number {
  const env = (d: number) => {
    if (d < 0 || d > 3) return 0;
    if (d === 0 || d === 3) return 0.5;
    return 1;
  };

  for (const bf of beatFrames) {
    const e = env(f - bf);
    if (e > 0) return e;
  }

  // Irregular idle blink using prime-jittered cycle
  const cycle = Math.floor((f + offset) / idlePeriod);
  const jitter = ((cycle * 37 + offset * 13) % 19) - 9;
  const local = (f + offset) % idlePeriod;
  const trigger = Math.max(8, idlePeriod - 14 + jitter);
  return env(local - trigger);
}

export type MouthShape = "closed" | "mid" | "open" | "o";

/**
 * Deterministic word-timing-driven viseme evaluator for spoken dialogue lines.
 */
export function lipSyncFromWords(
  f: number,
  wordTimings: readonly WordTimingItem[],
  speaker: string
): { mouth: MouthShape; speaking: boolean; headBob: number } {
  const active = wordTimings.find(
    (w) => w.speaker === speaker && f >= w.startFrame && f <= w.endFrame
  );
  if (!active) {
    return { mouth: "closed", speaking: false, headBob: 0 };
  }

  const span = Math.max(1, active.endFrame - active.startFrame + 1);
  const u = clamp01((f - active.startFrame) / span);
  const clean = active.word.toLowerCase().replace(/[^a-z]/g, "");

  let mouth: MouthShape = "mid";
  if (u > 0.85) {
    mouth = "closed";
  } else if (/[ou]/.test(clean) && u > 0.25 && u < 0.65) {
    mouth = "o";
  } else if (/[aei]/.test(clean) && u > 0.15 && u < 0.78) {
    mouth = span > 4 && Math.floor(f / 2) % 2 === 0 ? "open" : "mid";
  } else {
    mouth = Math.floor(f / 2) % 2 === 0 ? "mid" : "open";
  }

  const headBob = Math.sin(u * Math.PI) * 1.6;
  return { mouth, speaking: true, headBob };
}

// ---------------------------------------------------------------------------
// Arm / hand acting (P1+): keyframed arms with anticipation, overshoot,
// wrist drag, finger flutter and dialogue-driven gesturing.
// ---------------------------------------------------------------------------

export interface ArmKey {
  /** frame the arm ARRIVES at this key */
  f: number;
  /** degrees from straight down (0 = down, 90 = out, 145 = raised) */
  angle: number;
  /** elbow bend in degrees */
  bend?: number;
  grip?: import("./StudioHands").HandShape;
  /** frames to travel from the previous key (default 14) */
  dur?: number;
  /** springStep overshoot for this move (default 0.14) */
  overshoot?: number;
}

export interface ArmActing {
  angle: number;
  bend: number;
  wristBend: number;
  flutter: number;
  grip?: import("./StudioHands").HandShape;
  front?: boolean;
}

const sampleKeys = (f: number, keys: readonly ArmKey[]) => {
  let a = keys[0].angle;
  let b = keys[0].bend ?? 20;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const prev = keys[i - 1];
    const dur = k.dur ?? 14;
    const start = k.f - dur;
    const pa = prev.angle;
    const pb = prev.bend ?? 20;
    const ka = k.angle;
    const kb = k.bend ?? 20;
    if (f < start - 5) break;
    // Anticipation: a small wind-up opposite to the move before it launches.
    const wind = Math.sin(clamp01((f - (start - 5)) / 5) * Math.PI) * 0.1;
    const antic = f < start ? wind : 0;
    const t = springStep(f, start, dur, k.overshoot ?? 0.14);
    a = pa + (ka - pa) * t - (ka - pa) * antic;
    b = pb + (kb - pb) * t;
  }
  return { a, b };
};

/**
 * Evaluate an arm through keyframes. Returns a BobArmPose-compatible object
 * (spread it into armL / armR). The wrist lags behind the forearm and the
 * fingers settle after a move, giving believable follow-through.
 * Values are rounded so the cast-stage cache key stays stable per frame.
 */
export function animateArm(
  f: number,
  keys: readonly ArmKey[],
  opts: { lag?: number; side?: 1 | -1; breath?: boolean; seed?: number } = {}
): ArmActing {
  const lag = opts.lag ?? 4;
  const seed = opts.seed ?? 0;
  const now = sampleKeys(f, keys);
  const earlier = sampleKeys(f - lag, keys);
  const vel = now.a - earlier.a;
  const idle = opts.breath === false ? 0 : Math.sin((f + seed * 17) / 28) * 1.6;
  let grip = keys[0].grip;
  for (const k of keys) if (f >= k.f - (k.dur ?? 14) * 0.5) grip = k.grip ?? grip;
  const settle = Math.abs(vel) > 0.6 ? 0.9 : 0.25;
  const r = (x: number) => Math.round(x * 2) / 2;
  return {
    angle: r(now.a + idle),
    bend: r(now.b + idle * 0.6),
    wristBend: r(Math.max(-32, Math.min(32, -vel * 1.4)) + Math.sin((f + seed * 9) / 11) * 2),
    flutter: Math.round(Math.sin((f + seed * 5) / 3.4) * settle * 8) / 8,
    grip,
  };
}

/** Quiet, never-frozen idle arm: breathing shoulder drift + tiny elbow float. */
export function idleArm(f: number, side: 1 | -1, seed = 0): ArmActing {
  const s = Math.sin((f + seed * 23) / 31 + (side > 0 ? 0.9 : 0));
  const c = Math.cos((f + seed * 11) / 47 + (side > 0 ? 0.3 : 1.7));
  return {
    angle: Math.round((11 + 2.4 * s) * 2) / 2,
    bend: Math.round((18 + 3.2 * c) * 2) / 2,
    wristBend: Math.round(c * 3 * 2) / 2,
    flutter: 0,
    grip: "relaxed",
  };
}

/**
 * Dialogue-driven hand gestures: each spoken word lifts the arm with an
 * emphasis hit; long / stressed words get a bigger beat and alternate hands.
 * Returns the pose for the requested hand plus a lean impulse for the torso.
 */
export function gestureFromWords(
  f: number,
  wordTimings: readonly WordTimingItem[],
  speaker: string,
  side: 1 | -1,
  seed = 0
): ArmActing & { leanKick: number; active: boolean } {
  const base = idleArm(f, side, seed);
  let idx = -1;
  for (let i = 0; i < wordTimings.length; i++) {
    const w = wordTimings[i];
    if (w.speaker === speaker && f >= w.startFrame) idx = i;
    if (w.startFrame > f) break;
  }
  if (idx < 0) return { ...base, leanKick: 0, active: false };
  const w = wordTimings[idx];
  const sinceEnd = f - w.endFrame;
  if (sinceEnd > 40) return { ...base, leanKick: 0, active: false };
  const clean = w.word.replace(/[^a-zA-Z]/g, "");
  const strength = Math.min(1, 0.35 + clean.length * 0.09) * (/[!?]/.test(w.word) ? 1.25 : 1);
  const mine = ((idx + seed) % 2 === 0 ? 1 : -1) === side || strength > 0.85;
  const hit = springStep(f, w.startFrame - 2, 9, 0.22);
  const decay = sinceEnd > 0 ? Math.max(0, 1 - sinceEnd / 40) : 1;
  const amp = (mine ? 1 : 0.35) * strength * hit * decay;
  const lift = 44 * amp;
  const wob = Math.sin((f - w.startFrame) / 2.6) * 0.5 * amp;
  const grips: import("./StudioHands").HandShape[] = ["open", "flat", "pinch", "point", "fist", "spread"];
  const grip = amp > 0.35 ? grips[(idx * 5 + seed) % grips.length] : "relaxed";
  const r = (x: number) => Math.round(x * 2) / 2;
  return {
    angle: r(base.angle + lift),
    bend: r(base.bend + 26 * amp),
    wristBend: r(-lift * 0.28 * (1 - hit * 0.6) + wob * 10),
    flutter: Math.round(wob * 8) / 8,
    grip,
    leanKick: Math.round(amp * (side > 0 ? 2.4 : -2.4) * 4) / 4,
    active: true,
    front: amp > 0.4,
  };
}
