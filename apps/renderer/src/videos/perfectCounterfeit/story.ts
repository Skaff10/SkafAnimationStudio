import {
  DOF_PRESETS,
  dolly,
  glide,
  pushK,
  springStep,
  blinkOnBeats,
  lipSyncFromWords,
  frameSubjects9x16,
  type Pen,
  type StudioActorPlacement,
  type StudioMood,
  type V3,
  type WordTimingItem,
} from "../../studio";
import { MAIN_CAST_SCALES, type MainCastOpts } from "../../../../../channels/bobsaysso/characters/mainCast";
import { EPISODE_TIMINGS, WORD_TIMINGS } from "../../../../../channels/bobsaysso/episodes/video-demo-1/audio/audioData";
import type { CounterfeitUpdateParams } from "./perfectCounterfeitEnv";

export const TOTAL_FRAMES = EPISODE_TIMINGS.total_frames;

type TimingLine = { id: string; startFrame: number; endFrame: number };
const LINES = EPISODE_TIMINGS.lines as readonly TimingLine[];
const lineOf = (id: string) => LINES.find((l) => l.id === id) ?? LINES[LINES.length - 1];
const endOf = (id: string) => lineOf(id).endFrame;
const startOf = (id: string) => lineOf(id).startFrame;

const B1 = endOf("02_hook_its_me") + 10;
const B2 = endOf("04_angle_printing_problem") + 8;
const B3 = endOf("06_skeptic_only_man") + 8;
const B4 = endOf("08_exposure_consistency") + 8;
const B5 = endOf("09_metaphor_seat_numbers") + 8;
const B6 = endOf("13_hubris_never_forget") + 8;
const B7 = endOf("16_hubris_consultant") + 4;
const B8 = Math.max(B7 + 34, startOf("17_twist_audit_tracer") - 2);
const B9 = endOf("17_twist_audit_tracer") + 6;

export const SHOTS = {
  hook: [0, B1],
  inspect: [B1, B2],
  banter: [B2, B3],
  serial: [B3, B4],
  metaphor: [B4, B5],
  vault: [B5, B6],
  hire: [B6, B7],
  skip: [B7, B8],
  audit: [B8, B9],
  bookend: [B9, TOTAL_FRAMES],
} as const;

export interface CounterfeitCallout {
  text: string;
  visible: boolean;
  accentColor?: string;
  variant?: "stamp" | "tag" | "pill";
}

export interface CounterfeitFrameState {
  camPos: V3;
  camLook: V3;
  fov: number;
  roll: number;
  focusPoint: V3;
  cInf: number;
  lightMood: StudioMood;
  sunAngles: { az: number; el: number };
  worldParams: CounterfeitUpdateParams;
  actors: StudioActorPlacement[];
  callout: CounterfeitCallout | null;
}

type CastDraw = (pen: Pen, opts: MainCastOpts) => void;
export interface CounterfeitCast {
  bob: CastDraw;
  jack: CastDraw;
  cal: CastDraw;
}

const q = (v: number, step: number) => Math.round(v / step) * step;

const keyOf = (id: string, shot: number, o: MainCastOpts): string =>
  [
    id,
    shot,
    o.pose ?? "stand",
    o.expr ?? "neutral",
    o.mouthOverride ?? "-",
    q(Number(o.blink) || 0, 0.5),
    q(o.look ?? 0, 0.1),
    q(o.headTilt ?? 0, 0.5),
    q(o.lean ?? 0, 1),
    o.facing ?? 0,
    o.reaction ?? "none",
    q(o.reactionPhase ?? 0, 0.05),
    o.armL?.angle ?? "-",
    o.armR?.angle ?? "-",
  ].join("|");

const addActor = (
  out: StudioActorPlacement[],
  id: "bob" | "jack" | "cal",
  shot: number,
  x: number,
  z: number,
  scale: number,
  opts: MainCastOpts,
  draw: CastDraw
) => {
  out.push({
    key: keyOf(id, shot, opts),
    x,
    y: 0.18,
    z,
    scale,
    draw: (pen, light) => draw(pen, { ...opts, light }),
  });
};

const lip = (f: number, speaker: string, timings: readonly WordTimingItem[]) =>
  lipSyncFromWords(f, timings, speaker);

const mouthOf = (speaking: boolean, mouth: "closed" | "mid" | "open" | "o") =>
  speaking ? mouth : undefined;

export function evaluateCounterfeitFrame(
  f: number,
  cast: CounterfeitCast,
  timings: readonly WordTimingItem[] = WORD_TIMINGS
): CounterfeitFrameState {
  const t = f / 30;
  const bobLip = lip(f, "bob", timings);
  const jackLip = lip(f, "jack", timings);
  const calLip = lip(f, "cal", timings);
  const bobBlink = blinkOnBeats(f, [42, 260, 520, 900, B9 + 24], 98, 11);
  const jackBlink = blinkOnBeats(f, [70, 310, 470, 760, 1080], 92, 37);
  const calBlink = blinkOnBeats(f, [120, 390, 640, 980, 1180], 104, 19);

  const worldParams: CounterfeitUpdateParams = {
    pressWheel: t * 0.9,
    paperCount: 0.9,
    billLift: 0,
    lampGlow: 1,
    vaultOpen: 0,
    nightBlend: 0,
    stampPress: 0,
    timeSec: t,
  };

  let camPos: V3 = [-0.35, 1.55, 1.45];
  let camLook: V3 = [-0.35, 1.42, -0.55];
  let fov = 36;
  let roll = 0;
  let focusPoint: V3 = [-0.38, 1.1, 0.35];
  let cInf: number = DOF_PRESETS.CLOSEUP;
  let lightMood: StudioMood = "interior";
  let sunAngles = { az: 46, el: 50 };
  let callout: CounterfeitCallout | null = null;

  const actors: StudioActorPlacement[] = [];
  const shot = (n: number) => n;

  // Actor base positions behind the desk.
  const JX = -1.28;
  const BX = -0.36;
  const CX = 0.56;
  const AZ = 1.0;

  const jackBase = (o: Partial<MainCastOpts> = {}): MainCastOpts => ({
    view: "front",
    pose: "stand",
    expr: "neutral",
    facing: 1,
    look: 0.25,
    blink: jackBlink,
    ...o,
  });
  const bobBase = (o: Partial<MainCastOpts> = {}): MainCastOpts => ({
    view: "front",
    pose: "stand",
    expr: "neutral",
    facing: -1,
    look: -0.25,
    blink: bobBlink,
    ...o,
  });
  const calBase = (o: Partial<MainCastOpts> = {}): MainCastOpts => ({
    view: "front",
    pose: "stand",
    expr: "deadpan",
    facing: -1,
    look: -0.2,
    blink: calBlink,
    ...o,
  });

  // =========================================================================
  // SHOT 1 — Hook: Bob on the phone confessing
  // =========================================================================
  if (f < SHOTS.hook[1]) {
    const k = pushK(f, 0, 0.003);
    const c = dolly([-0.12, 1.7, 3.05], [-0.36, 1.5, 1.0], k, { fov: 36, roll: -0.008 });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 36;
    roll = c.roll ?? 0;
    focusPoint = [-0.36, 1.55, 1.0];
    cInf = DOF_PRESETS.CLOSEUP;
    lightMood = "interior";
    worldParams.lampGlow = 1;
    worldParams.paperCount = 0.95;

    addActor(actors, "bob", shot(1), BX, AZ, MAIN_CAST_SCALES.bob, bobBase({
      pose: "hold",
      expr: f < 42 ? "smile" : "talking",
      mouthOverride: mouthOf(bobLip.speaking, bobLip.mouth),
      look: 0.1,
      headTilt: -5 + bobLip.headBob,
      armR: { angle: 62, bend: 64, front: true },
    }), cast.bob);

    callout = { text: "COUNTERFEITER: ME", visible: true, accentColor: "#FACC15", variant: "tag" };
  }
  // =========================================================================
  // SHOT 2 — Jack inspects the perfect hundred
  // =========================================================================
  else if (f < SHOTS.inspect[1]) {
    const fr = frameSubjects9x16(
      [
        { pos: [JX, 0.18, AZ], radius: 0.62, height: 2.25 },
        { pos: [BX, 0.18, AZ], radius: 0.62, height: 2.25 },
      ],
      { fov: 38, horizontalFill: 0.98, verticalCenter: 0.46, elevationDeg: 4, pad: 0.06 }
    );
    const c = dolly(fr.pos, [-0.82, 1.32, 1.0], pushK(f, SHOTS.inspect[0], 0.0012), { fov: fr.fov });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 38;
    focusPoint = [-0.85, 1.05, -0.3];
    cInf = DOF_PRESETS.MEDIUM;
    worldParams.billLift = 0.12;

    addActor(actors, "jack", shot(2), JX, AZ, MAIN_CAST_SCALES.jack, jackBase({
      pose: "hold",
      expr: jackLip.speaking ? "talking" : "stern",
      mouthOverride: mouthOf(jackLip.speaking, jackLip.mouth),
      look: 0.35,
      headTilt: -6 + jackLip.headBob,
      armR: { angle: 46, bend: 52, front: true },
      armL: { angle: 28 },
    }), cast.jack);

    addActor(actors, "bob", shot(2), BX, AZ, MAIN_CAST_SCALES.bob, bobBase({
      expr: bobLip.speaking ? "talking" : "smile",
      mouthOverride: mouthOf(bobLip.speaking, bobLip.mouth),
      look: -0.45,
      headTilt: 4 + bobLip.headBob,
      lean: 4,
      reaction: "sparkle",
      reactionPhase: 0.3,
    }), cast.bob);

    callout = { text: "PERFECT", visible: f > SHOTS.inspect[0] + 20, accentColor: "#86EFAC", variant: "stamp" };
  }
  // =========================================================================
  // SHOT 3 — Cal voices the viewer's disbelief
  // =========================================================================
  else if (f < SHOTS.banter[1]) {
    const fr = frameSubjects9x16(
      [
        { pos: [JX, 0.18, AZ], radius: 0.62, height: 2.25 },
        { pos: [BX, 0.18, AZ], radius: 0.62, height: 2.25 },
        { pos: [CX, 0.18, AZ], radius: 0.66, height: 2.45 },
      ],
      { fov: 40, horizontalFill: 0.98, verticalCenter: 0.46, elevationDeg: 4, azimuthDeg: -2, pad: 0.06 }
    );
    const c = dolly(fr.pos, [-0.36, 1.35, 1.0], pushK(f, SHOTS.banter[0], 0.0011), { fov: fr.fov });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 40;
    focusPoint = [CX, 1.55, -0.55];
    cInf = DOF_PRESETS.MEDIUM;

    addActor(actors, "jack", shot(3), JX, AZ, MAIN_CAST_SCALES.jack, jackBase({
      expr: jackLip.speaking ? "talking" : "neutral",
      mouthOverride: mouthOf(jackLip.speaking, jackLip.mouth),
      look: 0.5,
      armR: { angle: 30, bend: 20 },
    }), cast.jack);

    addActor(actors, "bob", shot(3), BX, AZ, MAIN_CAST_SCALES.bob, bobBase({
      expr: bobLip.speaking ? "talking" : "grin",
      mouthOverride: mouthOf(bobLip.speaking, bobLip.mouth),
      look: 0.4,
      headTilt: 3 + bobLip.headBob,
      pose: "point",
      reaction: "sparkle",
      reactionPhase: 0.6,
    }), cast.bob);

    addActor(actors, "cal", shot(3), CX, AZ, MAIN_CAST_SCALES.cal, calBase({
      expr: calLip.speaking ? "talking" : "deadpan",
      mouthOverride: mouthOf(calLip.speaking, calLip.mouth),
      look: -0.4,
      lean: -3 + springStep(f, SHOTS.banter[0] + 8, 14, 0.08),
      headTilt: -4 + calLip.headBob,
      armL: { angle: 18 },
      armR: { angle: 22, bend: 18 },
    }), cast.cal);
  }
  // =========================================================================
  // SHOT 4 — Macro: both bills carry the same serial
  // =========================================================================
  else if (f < SHOTS.serial[1]) {
    const k = pushK(f, SHOTS.serial[0], 0.0036);
    const c = dolly([-0.4, 1.62, 1.05], [-0.4, 1.0, 0.2], k, { fov: 30, roll: 0.006 });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 30;
    roll = c.roll ?? 0;
    focusPoint = [-0.4, 1.02, 0.17];
    cInf = DOF_PRESETS.EXTREME;
    worldParams.billLift = 0.08;
    worldParams.paperCount = 0.7;

    callout = { text: "SAME SERIAL", visible: true, accentColor: "#38BDF8", variant: "stamp" };
  }
  // =========================================================================
  // SHOT 5 — Ticket-seat metaphor
  // =========================================================================
  else if (f < SHOTS.metaphor[1]) {
    const fr = frameSubjects9x16(
      [
        { pos: [JX, 0.18, AZ], radius: 0.62, height: 2.25 },
        { pos: [BX, 0.18, AZ], radius: 0.62, height: 2.3 },
        { pos: [CX, 0.18, AZ], radius: 0.66, height: 2.5 },
      ],
      { fov: 38, horizontalFill: 0.98, verticalCenter: 0.46, elevationDeg: 6, pad: 0.06 }
    );
    const c = dolly(fr.pos, [-0.36, 1.5, 1.0], pushK(f, SHOTS.metaphor[0], 0.0012), { fov: fr.fov });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 38;
    focusPoint = [-0.4, 1.02, 0.14];
    cInf = DOF_PRESETS.MEDIUM;
    worldParams.paperCount = 0.55;

    addActor(actors, "jack", shot(5), JX, AZ, MAIN_CAST_SCALES.jack, jackBase({
      pose: "point",
      expr: jackLip.speaking ? "talking" : "stern",
      mouthOverride: mouthOf(jackLip.speaking, jackLip.mouth),
      look: 0.6,
      headTilt: -4 + jackLip.headBob,
    }), cast.jack);

    addActor(actors, "bob", shot(5), BX, AZ, MAIN_CAST_SCALES.bob, bobBase({
      expr: bobLip.speaking ? "talking" : "smile",
      mouthOverride: mouthOf(bobLip.speaking, bobLip.mouth),
      look: -0.1,
      headTilt: 6 + bobLip.headBob,
    }), cast.bob);

    addActor(actors, "cal", shot(5), CX, AZ, MAIN_CAST_SCALES.cal, calBase({
      expr: calLip.speaking ? "talking" : "deadpan",
      mouthOverride: mouthOf(calLip.speaking, calLip.mouth),
      look: -0.3,
      headTilt: -6 + calLip.headBob,
      armL: { angle: 34, bend: 40, front: true },
    }), cast.cal);

    callout = { text: "SAME SEAT = SAME BILL", visible: true, accentColor: "#FACC15", variant: "tag" };
  }
  // =========================================================================
  // SHOT 6 — Denver vault reveal
  // =========================================================================
  else if (f < SHOTS.vault[1]) {
    const fr = frameSubjects9x16(
      [
        { pos: [JX, 0.18, AZ], radius: 0.62, height: 2.25 },
        { pos: [BX, 0.18, AZ], radius: 0.62, height: 2.25 },
        { pos: [CX, 0.18, AZ], radius: 0.66, height: 2.45 },
        { pos: [1.9, 0.4, -4.5], radius: 0.9, height: 2.5 },
      ],
      { fov: 42, horizontalFill: 0.98, verticalCenter: 0.46, elevationDeg: 5, azimuthDeg: 4, pad: 0.05 }
    );
    const c = dolly(fr.pos, [-0.25, 1.5, 0.4], pushK(f, SHOTS.vault[0], 0.0011), { fov: fr.fov });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 42;
    focusPoint = [1.9, 1.4, -4.2];
    cInf = DOF_PRESETS.MEDIUM;
    worldParams.vaultOpen = 0.2 + 0.25 * springStep(f, SHOTS.vault[0] + 10, 26, 0.05);
    worldParams.paperCount = 0.5;

    addActor(actors, "jack", shot(6), JX, AZ, MAIN_CAST_SCALES.jack, jackBase({
      pose: "point",
      expr: jackLip.speaking ? "talking" : "stern",
      mouthOverride: mouthOf(jackLip.speaking, jackLip.mouth),
      look: 0.55,
      headTilt: -3 + jackLip.headBob,
      armR: { angle: 96, bend: 6, front: true },
    }), cast.jack);

    addActor(actors, "bob", shot(6), BX, AZ, MAIN_CAST_SCALES.bob, bobBase({
      expr: bobLip.speaking ? "talking" : "smile",
      mouthOverride: mouthOf(bobLip.speaking, bobLip.mouth),
      look: 0.25,
      headTilt: 4 + bobLip.headBob,
      lean: 3,
    }), cast.bob);

    addActor(actors, "cal", shot(6), CX, AZ, MAIN_CAST_SCALES.cal, calBase({
      expr: calLip.speaking ? "talking" : "deadpan",
      mouthOverride: mouthOf(calLip.speaking, calLip.mouth),
      look: -0.2,
      headTilt: -2 + calLip.headBob,
    }), cast.cal);

    callout = { text: "DENVER VAULT", visible: true, accentColor: "#93C5FD", variant: "pill" };
  }
  // =========================================================================
  // SHOT 7 — Hired
  // =========================================================================
  else if (f < SHOTS.hire[1]) {
    const fr = frameSubjects9x16(
      [
        { pos: [JX, 0.18, AZ], radius: 0.62, height: 2.25 },
        { pos: [BX, 0.18, AZ], radius: 0.62, height: 2.25 },
        { pos: [CX, 0.18, AZ], radius: 0.66, height: 2.45 },
      ],
      { fov: 40, horizontalFill: 0.98, verticalCenter: 0.46, elevationDeg: 4, azimuthDeg: -2, pad: 0.06 }
    );
    const c = dolly(fr.pos, [-0.36, 1.35, 1.0], pushK(f, SHOTS.hire[0], 0.0013), { fov: fr.fov });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 40;
    focusPoint = [BX, 1.5, -0.55];
    cInf = DOF_PRESETS.MILD;
    worldParams.paperCount = 0.5;
    worldParams.vaultOpen = 0.45;
    const bounce = springStep(f, SHOTS.hire[0] + 12, 16, 0.12);

    addActor(actors, "jack", shot(7), JX, AZ, MAIN_CAST_SCALES.jack, jackBase({
      pose: "point",
      expr: jackLip.speaking ? "talking" : "stern",
      mouthOverride: mouthOf(jackLip.speaking, jackLip.mouth),
      look: 0.5,
      headTilt: -2 + jackLip.headBob,
      armR: { angle: 92, bend: 10, front: true },
    }), cast.jack);

    addActor(actors, "bob", shot(7), BX, AZ, MAIN_CAST_SCALES.bob, bobBase({
      expr: bobLip.speaking ? "talking" : "laugh",
      mouthOverride: mouthOf(bobLip.speaking, bobLip.mouth),
      look: 0,
      headTilt: -2 + bobLip.headBob,
      squash: -bounce * 0.08,
      bounce: bounce * 0.12,
      armL: { angle: 34, bend: 30, front: true },
      armR: { angle: 40, bend: 34, front: true },
      reaction: "sparkle",
      reactionPhase: 0.5,
    }), cast.bob);

    addActor(actors, "cal", shot(7), CX, AZ, MAIN_CAST_SCALES.cal, calBase({
      expr: calLip.speaking ? "talking" : "worried",
      mouthOverride: mouthOf(calLip.speaking, calLip.mouth),
      look: -0.45,
      headTilt: -8 + calLip.headBob,
      reaction: "anger",
      reactionPhase: 0.3,
    }), cast.cal);

    callout = { text: "HIRED", visible: f > SHOTS.hire[0] + 30, accentColor: "#4ADE80", variant: "stamp" };
  }
  // =========================================================================
  // SHOT 8 — Three months later (diegetic stamp)
  // =========================================================================
  else if (f < SHOTS.skip[1]) {
    const u = Math.min(1, (f - SHOTS.skip[0]) / 26);
    const k = pushK(f, SHOTS.skip[0], 0.002);
    const c = dolly([0.12, 1.8, 2.95], [-0.02, 1.06, 0.5], k, { fov: 34, roll: -0.004 });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 34;
    roll = c.roll ?? 0;
    focusPoint = [-0.02, 1.08, 0.55];
    cInf = DOF_PRESETS.CLOSEUP;
    lightMood = "night";
    worldParams.nightBlend = u;
    worldParams.lampGlow = 0.45;
    worldParams.paperCount = 0.35;
    worldParams.stampPress = 0.55 + 0.45 * springStep(f, SHOTS.skip[0] + 6, 18, 0.15);
    worldParams.vaultOpen = 0.45;

    callout = {
      text: "3 MONTHS LATER",
      visible: u > 0.35,
      accentColor: "#B91C1C",
      variant: "stamp",
    };
  }
  // =========================================================================
  // SHOT 9 — Audit / tracer
  // =========================================================================
  else if (f < SHOTS.audit[1]) {
    const k = pushK(f, SHOTS.audit[0], 0.0024);
    const c = dolly([0.62, 1.72, 4.3], [0.62, 1.58, 1.0], k, { fov: 34, roll: 0.006 });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 34;
    roll = c.roll ?? 0;
    focusPoint = [0.35, 1.1, 0.4];
    cInf = DOF_PRESETS.CLOSEUP;
    lightMood = "night";
    worldParams.nightBlend = 1;
    worldParams.lampGlow = 0.7;
    worldParams.paperCount = 0.3;
    worldParams.stampPress = 1;
    worldParams.vaultOpen = 0.5;

    addActor(actors, "cal", shot(9), CX, AZ, MAIN_CAST_SCALES.cal, calBase({
      expr: calLip.speaking ? "talking" : "stern",
      mouthOverride: mouthOf(calLip.speaking, calLip.mouth),
      look: -0.15,
      headTilt: 3 + calLip.headBob,
      pose: "hold",
      armR: { angle: 52, bend: 50, front: true },
      reaction: "sweat",
      reactionPhase: 0.7,
    }), cast.cal);

    addActor(actors, "bob", shot(9), BX, AZ, MAIN_CAST_SCALES.bob, bobBase({
      expr: "worried",
      look: 0.3,
      headTilt: 8,
      reaction: "sweat",
      reactionPhase: 0.4,
      lean: -4,
    }), cast.bob);

    callout = null;
  }
  // =========================================================================
  // SHOT 10 — Phone bookend
  // =========================================================================
  else {
    const k = pushK(f, SHOTS.bookend[0], 0.0022);
    const c = dolly([-0.12, 1.74, 3.5], [-0.36, 1.62, 1.0], k, { fov: 31, roll: -0.004 });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 31;
    roll = c.roll ?? 0;
    focusPoint = [-0.36, 1.58, 1.0];
    cInf = DOF_PRESETS.EXTREME;
    lightMood = "night";
    worldParams.nightBlend = 1;
    worldParams.lampGlow = 0.55;
    worldParams.stampPress = 1;
    worldParams.vaultOpen = 0.5;

    addActor(actors, "bob", shot(10), BX, AZ, MAIN_CAST_SCALES.bob, bobBase({
      pose: "hold",
      expr: bobLip.speaking ? "talking" : "deadpan",
      mouthOverride: mouthOf(bobLip.speaking, bobLip.mouth),
      look: 0.05,
      headTilt: -6 + bobLip.headBob,
      armR: { angle: 66, bend: 62, front: true },
      armL: { angle: 20 },
    }), cast.bob);

    callout = null;
  }

  return {
    camPos,
    camLook,
    fov,
    roll,
    focusPoint,
    cInf,
    lightMood,
    sunAngles,
    worldParams,
    actors,
    callout,
  };
}

/** Smooth mood interpolation for the night time-skip. */
export function moodFor(state: CounterfeitFrameState): { a: StudioMood; b: StudioMood; t: number } {
  if (state.lightMood === "night") return { a: "interior", b: "night", t: state.worldParams.nightBlend };
  return { a: "interior", b: "interior", t: 0 };
}
