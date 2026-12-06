import type { HandShape } from "./StudioHands";

/**
 * P1+ procedural body motions for the main cast (Bob, Jack, Cal).
 *
 * Every motion is authored once as a view-independent "3D-ish" description
 * (shoulder swing / abduction / elbow bend, foot reach + lift, hip drop,
 * pitch / roll, head pitch / turn) and projected by the cast drawer into BOTH
 * the front view and the side view, so a motion always works from either
 * camera angle.
 *
 * Angles are degrees. Distances are fractions of head height (HH).
 *   sag  : arm swing forward (+) / back (-)
 *   abd  : arm abduction away from the body (0 = hanging, 90 = out, 170 = overhead)
 *   bend : elbow flexion
 */

export type MotionId =
  | "run"
  | "sneak"
  | "jump"
  | "clap"
  | "shrug"
  | "facepalm"
  | "cheer"
  | "laugh"
  | "bow"
  | "nod"
  | "shake"
  | "dance"
  | "throw"
  | "stumble";

export interface ArmAng {
  sag: number;
  abd: number;
  bend: number;
  grip?: HandShape;
  wristBend?: number;
  /** draw this arm on top of the head (facepalm, covering face) */
  top?: boolean;
  /** draw in front of the torso */
  front?: boolean;
}

export interface LegAng {
  /** foot reach forward (+) / back (-), fraction of HH (side view) */
  fwd: number;
  /** foot lift, fraction of HH */
  lift: number;
  /** foot lateral spread, fraction of HH (front view) */
  out: number;
}

export interface MotionFrame {
  armL: ArmAng;
  armR: ArmAng;
  legL: LegAng;
  legR: LegAng;
  hipDrop: number;
  pitch: number;
  roll: number;
  headPitch: number;
  headRoll: number;
  /** -1..1 head yaw (front: features slide; side: small shift) */
  headTurn: number;
  headDrop: number;
  squash: number;
  /** body rise, fraction of HH */
  bounce: number;
  expr?: "neutral" | "smile" | "grin" | "laugh" | "shock" | "stern" | "worried" | "deadpan";
  mouth?: "closed" | "mid" | "open" | "o";
}

export interface MotionInfo {
  id: MotionId;
  cyclic: boolean;
  /** suggested frames for one full cycle / one-shot at 30 fps */
  frames: number;
  description: string;
}

export const MOTION_INFO: Record<MotionId, MotionInfo> = {
  run: { id: "run", cyclic: true, frames: 18, description: "Full run cycle: flight phase, bent pumping arms, forward lean." },
  sneak: { id: "sneak", cyclic: true, frames: 44, description: "Low crouched tiptoe, close arms, scanning head." },
  jump: { id: "jump", cyclic: false, frames: 34, description: "Crouch, launch stretch, tucked air, landing squash, recover." },
  clap: { id: "clap", cyclic: true, frames: 14, description: "Two quick claps per cycle with a happy nod." },
  shrug: { id: "shrug", cyclic: false, frames: 30, description: "Shoulders up, palms open, head tilt: I don't know." },
  facepalm: { id: "facepalm", cyclic: false, frames: 40, description: "Hand slaps onto face, head drops, slow exhale." },
  cheer: { id: "cheer", cyclic: true, frames: 20, description: "Victory hops with both fists overhead." },
  laugh: { id: "laugh", cyclic: true, frames: 12, description: "Doubled over, hand on belly, shaking shoulders." },
  bow: { id: "bow", cyclic: false, frames: 42, description: "Polite bow from the hips with a held pause." },
  nod: { id: "nod", cyclic: true, frames: 20, description: "Two agreeing head nods." },
  shake: { id: "shake", cyclic: true, frames: 24, description: "Head shake no, with a small body counter-sway." },
  dance: { id: "dance", cyclic: true, frames: 24, description: "Groove: bounce, hip sway, alternating raised arms." },
  throw: { id: "throw", cyclic: false, frames: 28, description: "Wind-up, stride, whip release, follow-through." },
  stumble: { id: "stumble", cyclic: false, frames: 36, description: "Trip forward, flailing arms, catch balance." },
};

export const MOTION_IDS = Object.keys(MOTION_INFO) as MotionId[];

const TAU = Math.PI * 2;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};

const arm = (sag = 0, abd = 6, bend = 18, extra: Partial<ArmAng> = {}): ArmAng => ({ sag, abd, bend, ...extra });
const leg = (fwd = 0, lift = 0, out = 0): LegAng => ({ fwd, lift, out });

const neutral = (): MotionFrame => ({
  armL: arm(),
  armR: arm(),
  legL: leg(),
  legR: leg(),
  hipDrop: 0,
  pitch: 0,
  roll: 0,
  headPitch: 0,
  headRoll: 0,
  headTurn: 0,
  headDrop: 0,
  squash: 0,
  bounce: 0,
});

type Num = number | undefined;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixArm = (a: ArmAng, b: ArmAng, t: number): ArmAng => ({
  sag: mix(a.sag, b.sag, t),
  abd: mix(a.abd, b.abd, t),
  bend: mix(a.bend, b.bend, t),
  wristBend: mix(a.wristBend ?? 0, b.wristBend ?? 0, t),
  grip: t < 0.5 ? a.grip : b.grip,
  top: t < 0.5 ? a.top : b.top,
  front: t < 0.5 ? a.front : b.front,
});
const mixLeg = (a: LegAng, b: LegAng, t: number): LegAng => ({
  fwd: mix(a.fwd, b.fwd, t),
  lift: mix(a.lift, b.lift, t),
  out: mix(a.out, b.out, t),
});
const mixFrame = (a: MotionFrame, b: MotionFrame, t: number): MotionFrame => ({
  armL: mixArm(a.armL, b.armL, t),
  armR: mixArm(a.armR, b.armR, t),
  legL: mixLeg(a.legL, b.legL, t),
  legR: mixLeg(a.legR, b.legR, t),
  hipDrop: mix(a.hipDrop, b.hipDrop, t),
  pitch: mix(a.pitch, b.pitch, t),
  roll: mix(a.roll, b.roll, t),
  headPitch: mix(a.headPitch, b.headPitch, t),
  headRoll: mix(a.headRoll, b.headRoll, t),
  headTurn: mix(a.headTurn, b.headTurn, t),
  headDrop: mix(a.headDrop, b.headDrop, t),
  squash: mix(a.squash, b.squash, t),
  bounce: mix(a.bounce, b.bounce, t),
  expr: t < 0.5 ? a.expr : b.expr,
  mouth: t < 0.5 ? a.mouth : b.mouth,
});

interface KF {
  p: number;
  f: Partial<MotionFrame>;
  /** easing power: 1 = smooth, <1 = snappier arrival */
  snap?: number;
}

const keyed = (p: number, kfs: KF[]): MotionFrame => {
  const frames = kfs.map((k) => ({ p: k.p, snap: k.snap ?? 1, f: { ...neutral(), ...k.f } as MotionFrame }));
  const x = clamp01(p);
  if (x <= frames[0].p) return frames[0].f;
  for (let i = 1; i < frames.length; i++) {
    if (x <= frames[i].p) {
      const a = frames[i - 1];
      const b = frames[i];
      const u = (x - a.p) / Math.max(1e-6, b.p - a.p);
      return mixFrame(a.f, b.f, Math.pow(ease(u), b.snap));
    }
  }
  return frames[frames.length - 1].f;
};

// --------------------------- cyclic motions ---------------------------

const runFrame = (p: number): MotionFrame => {
  const f = neutral();
  const th = (ph: number) => TAU * (p + ph);
  const stride = 0.42;
  for (const [key, ph] of [["legL", 0], ["legR", 0.5]] as const) {
    const t = th(ph);
    f[key] = leg(Math.sin(t) * stride, Math.max(0, Math.cos(t) + 0.2) * 0.34, 0.03);
  }
  const swing = (ph: number) => Math.sin(th(ph));
  f.armL = arm(-62 * swing(0), 12, 92 + 10 * swing(0), { grip: "fist", front: false });
  f.armR = arm(62 * swing(0), 12, 92 - 10 * swing(0), { grip: "fist", front: true });
  f.pitch = 14;
  f.roll = 4 * Math.sin(th(0));
  f.bounce = 0.075 * Math.abs(Math.sin(th(0.25)));
  f.squash = 0.03 * Math.cos(TAU * 2 * p);
  f.headPitch = -6;
  f.headRoll = -3 * Math.sin(th(0));
  f.expr = "grin";
  f.mouth = "open";
  return f;
};

const sneakFrame = (p: number): MotionFrame => {
  const f = neutral();
  const th = (ph: number) => TAU * (p + ph);
  for (const [key, ph] of [["legL", 0], ["legR", 0.5]] as const) {
    const t = th(ph);
    f[key] = leg(Math.sin(t) * 0.16, Math.max(0, Math.cos(t)) * 0.15, 0.02);
  }
  f.hipDrop = 0.15 + 0.012 * Math.sin(TAU * 2 * p);
  f.pitch = 18;
  f.roll = 2.5 * Math.sin(th(0));
  f.armL = arm(30, 16, 78, { grip: "relaxed" });
  f.armR = arm(34, 16, 78, { grip: "relaxed", front: true });
  f.headPitch = -12;
  f.headTurn = Math.sin(TAU * p) * 0.85;
  f.headRoll = 2;
  f.expr = "worried";
  f.mouth = "closed";
  return f;
};

const clapFrame = (p: number): MotionFrame => {
  const f = neutral();
  const beat = Math.pow(Math.max(0, Math.cos(TAU * 2 * p)), 2); // 1 = hands together
  const open = 1 - beat;
  const a = (extra: Partial<ArmAng>) => arm(66, 7 + 28 * open, 84 - 6 * open, { grip: "flat", front: true, ...extra });
  f.armL = a({ wristBend: 8 * open });
  f.armR = a({ wristBend: -8 * open });
  f.pitch = 3 + 2 * beat;
  f.headPitch = 4 * beat;
  f.bounce = 0.012 * beat;
  f.squash = -0.01 * beat;
  f.expr = "grin";
  f.mouth = "open";
  return f;
};

const cheerFrame = (p: number): MotionFrame => {
  const f = neutral();
  const hop = Math.abs(Math.sin(TAU * p));
  const air = Math.sin(TAU * p) > 0 ? 1 : 0.4;
  f.bounce = 0.13 * hop * air;
  f.hipDrop = 0.07 * (1 - hop);
  f.squash = 0.05 * (1 - hop) - 0.04 * hop;
  const pump = Math.sin(TAU * p * 2);
  f.armL = arm(0, 150 + 10 * pump, 30 - 10 * pump, { grip: "fist", front: false });
  f.armR = arm(0, 150 - 10 * pump, 30 + 10 * pump, { grip: "fist", front: true });
  f.legL = leg(0.02, 0.22 * hop, 0.05 * hop);
  f.legR = leg(-0.02, 0.2 * hop, 0.05 * hop);
  f.roll = 3 * Math.sin(TAU * p);
  f.headPitch = -10 * hop;
  f.expr = "laugh";
  f.mouth = "open";
  return f;
};

const laughFrame = (p: number): MotionFrame => {
  const f = neutral();
  const shake = Math.sin(TAU * p * 2);
  f.pitch = 22 + 3 * shake;
  f.squash = 0.07 + 0.015 * shake;
  f.headDrop = 0.05;
  f.headRoll = 7 * Math.sin(TAU * p);
  f.headPitch = -12 + 3 * shake;
  f.bounce = 0.01 * Math.abs(shake);
  f.hipDrop = 0.04;
  f.armR = arm(55, 8, 105, { grip: "flat", front: true });
  f.armL = arm(20, 36, 70, { grip: "open" });
  f.roll = 2.5 * shake;
  f.expr = "laugh";
  f.mouth = Math.sin(TAU * p * 4) > 0 ? "open" : "mid";
  return f;
};

const nodFrame = (p: number): MotionFrame => {
  const f = neutral();
  const n = Math.sin(TAU * p * 2) * Math.sin(Math.PI * p) ** 0.6;
  f.headPitch = 16 * n;
  f.headDrop = 0.05 * Math.max(0, n);
  f.squash = 0.012 * Math.max(0, n);
  f.pitch = 3 * n;
  f.expr = "smile";
  f.mouth = "closed";
  f.armL = arm(0, 8, 20);
  f.armR = arm(0, 8, 20);
  return f;
};

const shakeFrame = (p: number): MotionFrame => {
  const f = neutral();
  const env = Math.sin(Math.PI * p) ** 0.5;
  const s = Math.sin(TAU * p * 2) * env;
  f.headTurn = 0.95 * s;
  f.headRoll = 4 * s;
  f.roll = -1.5 * s;
  f.expr = "stern";
  f.mouth = "closed";
  f.armL = arm(0, 10, 24);
  f.armR = arm(0, 10, 24);
  return f;
};

const danceFrame = (p: number): MotionFrame => {
  const f = neutral();
  const b = Math.sin(TAU * p * 2);
  const sway = Math.sin(TAU * p);
  f.bounce = 0.05 * Math.abs(b);
  f.hipDrop = 0.05 * (1 - Math.abs(b));
  f.roll = 7 * sway;
  f.pitch = 5 * b;
  f.squash = 0.03 * (1 - Math.abs(b));
  const up = sway > 0;
  f.armL = arm(up ? 0 : 12, up ? 125 : 32, up ? 40 : 70, { grip: up ? "open" : "relaxed", front: false });
  f.armR = arm(up ? 12 : 0, up ? 32 : 125, up ? 70 : 40, { grip: up ? "relaxed" : "open", front: true });
  f.legL = leg(0.02, Math.max(0, sway) * 0.14, 0.05 + 0.04 * Math.max(0, -sway));
  f.legR = leg(0.02, Math.max(0, -sway) * 0.14, 0.05 + 0.04 * Math.max(0, sway));
  f.headRoll = -5 * sway;
  f.headPitch = 5 * b;
  f.expr = "grin";
  f.mouth = "open";
  return f;
};

// --------------------------- one-shot motions ---------------------------

const jumpFrame = (p: number): MotionFrame =>
  keyed(p, [
    { p: 0, f: {} },
    {
      p: 0.2,
      f: { hipDrop: 0.17, pitch: 14, squash: 0.07, armL: arm(-45, 14, 50), armR: arm(-45, 14, 50, { front: true }), legL: leg(0, 0, 0.06), legR: leg(0, 0, 0.06), headPitch: 8, expr: "worried" },
      snap: 1.4,
    },
    {
      p: 0.32,
      f: { bounce: 0.04, squash: -0.1, pitch: -4, armL: arm(10, 160, 12, { grip: "spread" }), armR: arm(10, 160, 12, { grip: "spread", front: true }), headPitch: -10, expr: "grin", mouth: "open" },
      snap: 0.6,
    },
    {
      p: 0.52,
      f: { bounce: 0.34, squash: -0.04, pitch: 2, armL: arm(0, 150, 20, { grip: "open" }), armR: arm(0, 150, 20, { grip: "open", front: true }), legL: leg(0.1, 0.2, 0.05), legR: leg(-0.05, 0.26, 0.05), expr: "laugh", mouth: "open" },
    },
    {
      p: 0.7,
      f: { bounce: 0.06, squash: -0.03, pitch: 6, armL: arm(15, 60, 30), armR: arm(15, 60, 30, { front: true }), legL: leg(0.05, 0.08, 0.04), legR: leg(0, 0.1, 0.04), expr: "smile" },
      snap: 1.4,
    },
    {
      p: 0.8,
      f: { hipDrop: 0.18, pitch: 16, squash: 0.09, armL: arm(25, 40, 55), armR: arm(25, 40, 55, { front: true }), legL: leg(0, 0, 0.07), legR: leg(0, 0, 0.07), headPitch: 8, expr: "smile", mouth: "closed" },
      snap: 0.5,
    },
    { p: 1, f: {} },
  ]);

const shrugFrame = (p: number): MotionFrame =>
  keyed(p, [
    { p: 0, f: {} },
    {
      p: 0.3,
      f: {
        armL: arm(10, 34, 96, { grip: "open", wristBend: 14, front: false }),
        armR: arm(10, 34, 96, { grip: "open", wristBend: -14, front: true }),
        squash: -0.045,
        headRoll: 9,
        headDrop: 0.03,
        roll: -2,
        expr: "deadpan",
        mouth: "closed",
      },
      snap: 0.6,
    },
    {
      p: 0.72,
      f: {
        armL: arm(10, 36, 98, { grip: "open", wristBend: 16, front: false }),
        armR: arm(10, 36, 98, { grip: "open", wristBend: -16, front: true }),
        squash: -0.04,
        headRoll: 10,
        headDrop: 0.03,
        roll: -2,
        expr: "deadpan",
        mouth: "o",
      },
    },
    { p: 1, f: {} },
  ]);

const facepalmFrame = (p: number): MotionFrame => {
  const hit = {
    armR: arm(78, 28, 126, { grip: "flat", top: true, front: true, wristBend: 6 }),
    armL: arm(6, 10, 22),
  };
  return keyed(p, [
    { p: 0, f: {} },
    { p: 0.22, f: { armR: arm(40, 40, 70, { grip: "flat", front: true }), pitch: -3, headPitch: -6, expr: "shock", mouth: "o" }, snap: 1.2 },
    {
      p: 0.34,
      f: { ...hit, pitch: 6, headPitch: 10, headDrop: 0.05, squash: 0.03, expr: "worried", mouth: "closed" },
      snap: 0.4,
    },
    {
      p: 0.8,
      f: { ...hit, pitch: 10, headPitch: 14, headDrop: 0.08, squash: 0.05, headRoll: -4, expr: "deadpan", mouth: "mid" },
    },
    { p: 1, f: {} },
  ]);
};

const bowFrame = (p: number): MotionFrame =>
  keyed(p, [
    { p: 0, f: {} },
    { p: 0.12, f: { pitch: -4, squash: -0.02, armL: arm(10, 8, 30), armR: arm(10, 8, 30, { front: true }) } },
    {
      p: 0.4,
      f: {
        pitch: 52,
        squash: 0.08,
        headDrop: 0.1,
        headPitch: 8,
        armL: arm(-18, 6, 14),
        armR: arm(30, 14, 40, { front: true, grip: "flat" }),
        legL: leg(-0.03, 0, 0),
        legR: leg(0.02, 0, 0),
        expr: "smile",
        mouth: "closed",
      },
    },
    {
      p: 0.66,
      f: {
        pitch: 54,
        squash: 0.08,
        headDrop: 0.1,
        headPitch: 8,
        armL: arm(-18, 6, 14),
        armR: arm(30, 14, 40, { front: true, grip: "flat" }),
        expr: "smile",
      },
    },
    { p: 1, f: { expr: "smile" } },
  ]);

const throwFrame = (p: number): MotionFrame =>
  keyed(p, [
    { p: 0, f: { armR: arm(0, 8, 18, { grip: "grip", front: true }), expr: "stern" } },
    {
      p: 0.32,
      f: {
        pitch: -10,
        roll: -3,
        armR: arm(-78, 40, 72, { grip: "grip", front: false }),
        armL: arm(70, 20, 30, { grip: "point" }),
        legL: leg(0.2, 0.0, 0.03),
        legR: leg(-0.16, 0.02, 0.03),
        headPitch: -4,
        expr: "stern",
      },
      snap: 1.2,
    },
    {
      p: 0.5,
      f: {
        pitch: 22,
        roll: 3,
        armR: arm(150, 10, 8, { grip: "open", wristBend: -20, front: true }),
        armL: arm(-20, 40, 40, { grip: "fist" }),
        legL: leg(0.3, 0, 0.03),
        legR: leg(-0.28, 0.0, 0.03),
        headPitch: 6,
        expr: "grin",
        mouth: "open",
      },
      snap: 0.35,
    },
    {
      p: 0.78,
      f: {
        pitch: 28,
        armR: arm(70, 12, 28, { grip: "spread", wristBend: -10, front: true }),
        armL: arm(-14, 20, 30),
        legL: leg(0.26, 0, 0.03),
        legR: leg(-0.22, 0.05, 0.03),
        expr: "smile",
      },
    },
    { p: 1, f: {} },
  ]);

const stumbleFrame = (p: number): MotionFrame =>
  keyed(p, [
    { p: 0, f: {} },
    {
      p: 0.16,
      f: { pitch: 14, legR: leg(0.34, 0.14, 0.02), legL: leg(-0.06, 0, 0.02), armL: arm(-30, 40, 40), armR: arm(50, 40, 40, { front: true }), expr: "shock", mouth: "o" },
      snap: 0.5,
    },
    {
      p: 0.4,
      f: {
        pitch: 34,
        hipDrop: 0.06,
        squash: 0.04,
        legR: leg(0.4, 0.04, 0.02),
        legL: leg(-0.3, 0.12, 0.02),
        armL: arm(-50, 105, 20, { grip: "spread" }),
        armR: arm(70, 110, 20, { grip: "spread", front: true }),
        headPitch: -14,
        expr: "shock",
        mouth: "open",
      },
    },
    {
      p: 0.62,
      f: {
        pitch: 18,
        hipDrop: 0.09,
        legR: leg(0.22, 0, 0.05),
        legL: leg(-0.1, 0, 0.05),
        armL: arm(-10, 80, 30, { grip: "spread" }),
        armR: arm(30, 80, 30, { grip: "spread", front: true }),
        expr: "worried",
        mouth: "mid",
      },
    },
    { p: 0.82, f: { pitch: 4, roll: 3, armL: arm(0, 30, 30), armR: arm(0, 30, 30, { front: true }), headRoll: 5, expr: "worried", mouth: "closed" } },
    { p: 1, f: {} },
  ]);

/**
 * Evaluate a motion.
 * @param id  motion id
 * @param p   cyclic motions: any number (fractional part = phase);
 *            one-shots: progress 0..1 (clamped)
 */
export function evalMotion(id: MotionId, p: number): MotionFrame {
  const info = MOTION_INFO[id];
  const x = info.cyclic ? p - Math.floor(p) : clamp01(p);
  switch (id) {
    case "run":
      return runFrame(x);
    case "sneak":
      return sneakFrame(x);
    case "jump":
      return jumpFrame(x);
    case "clap":
      return clapFrame(x);
    case "shrug":
      return shrugFrame(x);
    case "facepalm":
      return facepalmFrame(x);
    case "cheer":
      return cheerFrame(x);
    case "laugh":
      return laughFrame(x);
    case "bow":
      return bowFrame(x);
    case "nod":
      return nodFrame(x);
    case "shake":
      return shakeFrame(x);
    case "dance":
      return danceFrame(x);
    case "throw":
      return throwFrame(x);
    case "stumble":
      return stumbleFrame(x);
  }
}

/** Progress helper for a motion starting at frame f0 (cyclic -> phase, one-shot -> 0..1). */
export function motionProgress(id: MotionId, f: number, f0 = 0, speed = 1): number {
  const info = MOTION_INFO[id];
  const t = ((f - f0) / info.frames) * speed;
  return info.cyclic ? t : clamp01(t);
}

/** Quantised cache-key fragment so actor canvases only redraw when the pose visibly changes. */
export function motionKey(id: MotionId | undefined, p: number, steps = 48): string {
  if (!id) return "";
  const info = MOTION_INFO[id];
  const x = info.cyclic ? p - Math.floor(p) : clamp01(p);
  return `${id}@${Math.round(x * steps)}`;
}

export type { Num as _Num };
