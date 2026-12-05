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
