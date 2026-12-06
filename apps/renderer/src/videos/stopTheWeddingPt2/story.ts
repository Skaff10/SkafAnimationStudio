import {
  DOF_PRESETS,
  blinkOnBeats,
  clamp01,
  frameSubjects9x16,
  glide,
  handheldDrift,
  kickAt,
  lipSyncFromWords,
  springPush,
  type BobReaction,
  type V3,
  type WordTimingItem,
} from "../../studio";
import {
  FURNITURE_PRESETS,
  type BobRigRequest,
  type ExpressionClipId,
  type GestureClipId,
  type LocomotionClipId,
  type SittingClipId,
} from "../../../../../channels/bobsaysso/characters/bob-anim";
import { MAIN_CAST_SCALES } from "../../../../../channels/bobsaysso/characters/mainCast";
import { EPISODE_TIMINGS, WORD_TIMINGS } from "../../../../../channels/bobsaysso/episodes/episode-016/audio/audioData";
import { BOB_ARRIVAL, TERRACE_ACTORS } from "./stopTheWeddingPt2Env";

export const FPS = 30;

type TimingLine = (typeof EPISODE_TIMINGS)["lines"][number];
const LINES: readonly TimingLine[] = EPISODE_TIMINGS.lines;

function line(id: string): TimingLine {
  const found = LINES.find((l) => l.id === id);
  if (!found) throw new Error(`Missing episode-016 line: ${id}`);
  return found;
}
const start = (id: string) => line(id).startFrame;
const end = (id: string) => line(id).endFrame;

export const EV = {
  BOB_PLAN: start("s1_01_bob_plan"),
  JACK_WALKED: start("s2_02_jack_walked"),
  BOB_FACE: start("s2_03_bob_face"),
  CAL_PLEASE: start("s2_04_cal_please"),
  BOB_MACHINE: start("s2_05_bob_machine"),
  CAL_OKAY: start("s2_06_cal_okay"),
  JACK_PROFESSIONAL: start("s2_07_jack_professional"),
  BOB_THREE: start("s2_08_bob_three"),
  CAL_HOW: start("s2_09_cal_how"),
  BOB_STEP1: start("s2_10_bob_step1"),
  CAL_WHAT: start("s2_11_cal_what"),
  BOB_FISH: start("s2_12_bob_fish"),
  JACK_TWO: start("s2_13_jack_two"),
  BOB_MESSAGE: start("s2_14_bob_message"),
  CAL_FINE: start("s2_15_cal_fine"),
  BOB_FLOOD: start("s2_16_bob_flood"),
  CAL_HOWFLOOD: start("s2_17_cal_howflood"),
  BOB_GUY: start("s2_18_bob_guy"),
  JACK_NOGUY: start("s2_19_jack_noguy"),
  BOB_GUYGUY: start("s2_20_bob_guyguy"),
  CAL_BRIDE: start("s2_21_cal_bride"),
  BOB_WEDDING: start("s2_22_bob_wedding"),
  BOB_NEVERKNOW: start("s2_23_bob_neverknow"),
  CAL_PHOTO: start("s2_24_cal_photo"),
  BOB_MINE: start("s2_25_bob_mine"),
  CAL_SERIOUS: start("s2_26_cal_serious"),
  CAL_MASTER: start("s2_27_cal_master"),
  BOB_SOMEBODY: start("s2_28_bob_somebody"),
  CAL_IDIOCY: start("s2_29_cal_idiocy"),
  CAL_DAD: start("s3_30_cal_dad"),
  JACK_OFWHAT: start("s3_31_jack_ofwhat"),
  CAL_FIANCE: start("s3_32_cal_fiance"),
  CAL_OH: start("s3_33_cal_oh"),
  CAL_MARRY: start("s3_34_cal_marry"),
  JACK_WAIT: start("s3_35_jack_wait"),
  JACK_WHERE: start("s3_36_jack_where"),
  CAL_HOME: start("s3_37_cal_home"),
  JACK_FISH: start("s4_38_jack_fish"),
  BOB_YEAH: start("s4_39_bob_yeah"),
  JACK_FLOOD: start("s4_40_jack_flood"),
  BOB_GREAT: start("s4_41_bob_great"),
  BOB_NO: start("s4_42_bob_no"),
} as const;

export const STAMP_START = end("s1_01_bob_plan") + 3;
export const STAMP_END = EV.JACK_WALKED - 2;
export const PHOTO_START = end("s3_30_cal_dad") - 5;
export const PHOTO_END = EV.CAL_OH - 3;

export const CAL_STAND = EV.CAL_MARRY + 18;
export const CAL_WALK = CAL_STAND + 26;
export const CAL_EXIT = CAL_WALK + 46;

export const STOP_THE_WEDDING_PT2_FRAMES = end("s4_42_bob_no") + 34;

export const SPEAKER_COLORS: Record<string, string> = {
  bob: "#7DD3FC",
  jack: "#FDE047",
  cal: "#A7F3D0",
};

const SCRIPT_CORRECTIONS: Record<string, string> = {
  s2_15_cal_fine: "Fine. Weird. But the venue—",
  s2_29_cal_idiocy: "THIS IS IDIOCY! THIS IS—",
  s3_32_cal_fiance: "My fiancée.",
};

function buildCaptionTimings(): WordTimingItem[] {
  const byLine = new Map<string, WordTimingItem[]>();
  for (const w of WORD_TIMINGS as readonly WordTimingItem[]) {
    const arr = byLine.get(w.line_id);
    if (arr) arr.push(w);
    else byLine.set(w.line_id, [w]);
  }
  const out: WordTimingItem[] = [];
  for (const [lineId, words] of byLine) {
    const corrected = SCRIPT_CORRECTIONS[lineId];
    if (!corrected) {
      out.push(...words);
      continue;
    }
    const tokens = corrected.split(/\s+/).filter(Boolean);
    const t0 = words[0].start;
    const t1 = words[words.length - 1].end;
    const totalChars = tokens.reduce(
      (s, t) => s + Math.max(1, t.replace(/[^a-zA-Z0-9]/g, "").length),
      0
    );
    let cursor = t0;
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const wChars = Math.max(1, tok.replace(/[^a-zA-Z0-9]/g, "").length);
      const dur = ((t1 - t0) * wChars) / totalChars;
      const s0 = Number(cursor.toFixed(3));
      const s1 = Number(Math.min(t1, cursor + dur).toFixed(3));
      out.push({
        word: tok,
        start: s0,
        end: s1,
        startFrame: Math.round(s0 * FPS),
        endFrame: Math.max(Math.round(s0 * FPS) + 1, Math.round(s1 * FPS)),
        speaker: words[0].speaker,
        line_id: lineId,
        shot_id: words[0].shot_id,
      });
      cursor += dur;
    }
  }
  return out;
}

export const CAPTION_WORDS: WordTimingItem[] = buildCaptionTimings();

export type SceneMode = "black" | "terrace";

export function activeScene(f: number): SceneMode {
  // Episode continues straight from Part 1's terrace scene; black is only the
  // "30 MINUTES LATER" stamp card.
  return f >= STAMP_START && f < STAMP_END ? "black" : "terrace";
}

export interface CameraPlan {
  pos: V3;
  look: V3;
  fov: number;
  focusPoint: V3;
  cInf: number;
  mode: SceneMode;
}

const CAL = TERRACE_ACTORS.cal;
const JACK = TERRACE_ACTORS.jack;
const BOB = BOB_ARRIVAL;

type Shot = "opening" | "cal" | "jack" | "bob" | "wide" | "bobJack" | "calPhone" | "bobClose";

const SHOT_BY_LINE: Record<string, Shot> = {
  s2_02_jack_walked: "wide",
  s2_03_bob_face: "bob",
  s2_04_cal_please: "cal",
  s2_05_bob_machine: "bob",
  s2_06_cal_okay: "cal",
  s2_07_jack_professional: "jack",
  s2_08_bob_three: "bob",
  s2_09_cal_how: "cal",
  s2_10_bob_step1: "bob",
  s2_11_cal_what: "cal",
  s2_12_bob_fish: "bob",
  s2_13_jack_two: "jack",
  s2_14_bob_message: "bob",
  s2_15_cal_fine: "cal",
  s2_16_bob_flood: "bob",
  s2_17_cal_howflood: "cal",
  s2_18_bob_guy: "bob",
  s2_19_jack_noguy: "jack",
  s2_20_bob_guyguy: "bob",
  s2_21_cal_bride: "cal",
  s2_22_bob_wedding: "bob",
  s2_23_bob_neverknow: "bob",
  s2_24_cal_photo: "cal",
  s2_25_bob_mine: "bob",
  s2_26_cal_serious: "cal",
  s2_27_cal_master: "cal",
  s2_28_bob_somebody: "bob",
  s2_29_cal_idiocy: "cal",
  s3_30_cal_dad: "cal",
  s3_31_jack_ofwhat: "jack",
  s3_32_cal_fiance: "calPhone",
  s3_33_cal_oh: "cal",
  s3_34_cal_marry: "cal",
  s3_35_jack_wait: "jack",
  s3_36_jack_where: "jack",
  s3_37_cal_home: "jack",
  s4_38_jack_fish: "jack",
  s4_39_bob_yeah: "bob",
  s4_40_jack_flood: "jack",
  s4_41_bob_great: "bobClose",
  s4_42_bob_no: "bobClose",
};

function currentShot(f: number): Shot {
  if (f < STAMP_START) return "opening";
  let shot: Shot = "wide";
  for (const l of LINES) {
    if (f >= l.startFrame) shot = SHOT_BY_LINE[l.id] ?? shot;
  }
  return shot;
}

function withDrift(f: number, plan: CameraPlan, amp = 0.008): CameraPlan {
  const d = handheldDrift(f / FPS, amp, amp * 1.15);
  return {
    ...plan,
    pos: [
      plan.pos[0] + d.posOffset[0],
      plan.pos[1] + d.posOffset[1],
      plan.pos[2] + d.posOffset[2],
    ],
  };
}

// 9:16 makes automatic multi-subject framing too wide; use hand-tuned group cameras.
const WIDE_CAM = {
  pos: [0.40, 1.22, 4.2] as V3,
  look: [0.40, 1.02, -0.15] as V3,
  fov: 58,
};

const BOB_JACK_CAM = {
  pos: [1.00, 1.16, 3.0] as V3,
  look: [1.00, 1.02, -0.02] as V3,
  fov: 52,
};

// Same framing as Part 1's opening terrace two-shot, for a seamless continuation.
const SEATED_CAM = frameSubjects9x16(
  [
    { pos: [CAL.x, 0.96, CAL.z], height: 1.45, radius: 0.45 },
    { pos: [JACK.x, 0.96, JACK.z], height: 1.45, radius: 0.45 },
  ],
  {
    fov: 40,
    horizontalFill: 0.72,
    verticalCenter: 0.44,
    elevationDeg: 7,
    pad: 0.25,
  }
);

function singleCal(f: number, close = false): CameraPlan {
  const k = kickAt(f / FPS, [[EV.CAL_MASTER / FPS, 1]], FPS);
  const shake =
    f >= EV.CAL_MASTER && f < EV.CAL_MASTER + 18
      ? handheldDrift((f * 3) / FPS, 0.026, 0.022).posOffset
      : ([0, 0, 0] as V3);
  return {
    pos: [CAL.x - 0.05 + shake[0], 1.14 + shake[1], (close ? 2.72 : 3.02) - 0.12 * k],
    look: [CAL.x + 0.01, 1.04, CAL.z],
    fov: close ? 37 : 38,
    focusPoint: [CAL.x, 1.06, CAL.z],
    cInf: close ? DOF_PRESETS.CLOSEUP : DOF_PRESETS.MEDIUM,
    mode: "terrace",
  };
}

function singleJack(f: number): CameraPlan {
  const k = kickAt(f / FPS, [[EV.JACK_FLOOD / FPS, 0.8]], FPS);
  return {
    pos: [JACK.x + 0.05, 1.15, 3.02 - 0.12 * k],
    look: [JACK.x - 0.01, 1.05, JACK.z],
    fov: 36,
    focusPoint: [JACK.x, 1.07, JACK.z],
    cInf: DOF_PRESETS.MEDIUM,
    mode: "terrace",
  };
}

function singleBob(f: number, close = false): CameraPlan {
  const p =
    f >= EV.BOB_GREAT
      ? glide((f - EV.BOB_GREAT) / 34)
      : 0;
  return {
    // Angle from Bob's right so the seated cast stays out of his singles.
    pos: [BOB.x + (close ? 0.95 : 1.05), 1.18 - 0.02 * p, BOB.z + (close ? 3.0 : 3.55) - 0.1 * p],
    look: [BOB.x, 1.01, BOB.z],
    fov: close ? 38 : 40,
    focusPoint: [BOB.x, 1.05, BOB.z],
    cInf: close || p > 0.4 ? DOF_PRESETS.EXTREME : DOF_PRESETS.MEDIUM,
    mode: "terrace",
  };
}

export function evaluateCamera(f: number): CameraPlan {
  const mode = activeScene(f);
  if (mode === "black") {
    return {
      pos: [0, 1.2, 2.2],
      look: [0, 1.1, 0],
      fov: 40,
      focusPoint: [0, 1.1, 0],
      cInf: DOF_PRESETS.MILD,
      mode,
    };
  }

  // Photo reveal plays over the live terrace set, not a black card.
  if (f >= PHOTO_START && f < PHOTO_END) {
    return withDrift(f, {
      pos: WIDE_CAM.pos,
      look: WIDE_CAM.look,
      fov: WIDE_CAM.fov,
      focusPoint: [0.4, 1.04, -0.2],
      cInf: DOF_PRESETS.MILD,
      mode,
    }, 0.004);
  }

  const shot = currentShot(f);
  let plan: CameraPlan;
  if (shot === "opening") {
    return withDrift(f, {
      pos: SEATED_CAM.pos,
      look: SEATED_CAM.look,
      fov: SEATED_CAM.fov ?? 40,
      focusPoint: [0, 1.05, CAL.z],
      cInf: DOF_PRESETS.MILD,
      mode,
    }, 0.004);
  } else if (shot === "cal") plan = singleCal(f);
  else if (shot === "calPhone") plan = singleCal(f, true);
  else if (shot === "jack") plan = singleJack(f);
  else if (shot === "bob") plan = singleBob(f);
  else if (shot === "bobClose") plan = singleBob(f, true);
  else if (shot === "bobJack") {
    plan = {
      pos: BOB_JACK_CAM.pos,
      look: BOB_JACK_CAM.look,
      fov: BOB_JACK_CAM.fov,
      focusPoint: [1.0, 1.06, 0.0],
      cInf: DOF_PRESETS.MEDIUM,
      mode,
    };
  } else {
    const push = springPush(f, STAMP_END, 110) * 0.08;
    plan = {
      pos: [WIDE_CAM.pos[0], WIDE_CAM.pos[1], WIDE_CAM.pos[2] - push],
      look: WIDE_CAM.look,
      fov: WIDE_CAM.fov,
      focusPoint: [0.35, 1.04, -0.2],
      cInf: DOF_PRESETS.MILD,
      mode,
    };
  }
  return withDrift(f, plan, shot === "bobClose" ? 0.003 : 0.0035);
}

export interface ActorPlan {
  x: number;
  y: number;
  z: number;
  scale: number;
  grounded: boolean;
  visible: boolean;
  req: BobRigRequest;
}

function exprBlend(
  f: number,
  stages: Array<{ start: number; clip: ExpressionClipId; blendFrames?: number }>
): { clip: ExpressionClipId; blendFrom: ExpressionClipId; blendT: number } {
  let idx = 0;
  for (let i = 0; i < stages.length; i++) {
    if (f >= stages[i].start) idx = i;
  }
  const cur = stages[idx];
  const prev = idx > 0 ? stages[idx - 1] : cur;
  const dur = cur.blendFrames ?? 6;
  const blendT = idx === 0 ? 1 : glide((f - cur.start) / dur);
  return { clip: cur.clip, blendFrom: prev.clip, blendT };
}

function gestureWeight(f: number, a: number, b: number, ramp = 5): number {
  if (f < a || f > b) return 0;
  return Math.min(glide((f - a) / ramp), glide((b - f) / ramp));
}

export function evaluateActors(f: number): {
  cal: ActorPlan;
  jack: ActorPlan;
  bob: ActorPlan;
} {
  const calLip = lipSyncFromWords(f, CAPTION_WORDS, "cal");
  const jackLip = lipSyncFromWords(f, CAPTION_WORDS, "jack");
  const bobLip = lipSyncFromWords(f, CAPTION_WORDS, "bob");

  const calBlink = blinkOnBeats(f, [30, 130, 250, 390, 520, 700, 880, 1030, 1160, 1320]);
  const jackBlink = blinkOnBeats(f, [26, 120, 280, 420, 590, 760, 930, 1100]);
  const bobBlink = blinkOnBeats(f, [24, 150, 330, 500, 690, 900, 1080, 1240]);

  // =========================================================================
  // CAL
  // =========================================================================
  const calExpr = exprBlend(f, [
    { start: 0, clip: "worried" },
    { start: EV.CAL_PLEASE, clip: "sad" },
    { start: EV.BOB_MACHINE, clip: "surprised", blendFrames: 5 },
    { start: EV.CAL_OKAY, clip: "neutral" },
    { start: EV.JACK_PROFESSIONAL, clip: "smiling" },
    { start: EV.BOB_THREE, clip: "neutral" },
    { start: EV.BOB_STEP1, clip: "confused" },
    { start: EV.JACK_TWO, clip: "disgusted" },
    { start: EV.BOB_MESSAGE, clip: "worried" },
    { start: EV.CAL_FINE, clip: "suspicious" },
    { start: EV.CAL_BRIDE, clip: "angry", blendFrames: 4 },
    { start: EV.BOB_WEDDING, clip: "shocked", blendFrames: 3 },
    { start: EV.CAL_PHOTO, clip: "angry", blendFrames: 3 },
    { start: EV.BOB_MINE, clip: "angry" },
    { start: EV.CAL_MASTER, clip: "angry", blendFrames: 3 },
    { start: EV.CAL_IDIOCY, clip: "angry" },
    { start: EV.CAL_DAD, clip: "surprised", blendFrames: 4 },
    { start: EV.CAL_OH, clip: "neutral", blendFrames: 10 },
    { start: EV.CAL_MARRY, clip: "smiling", blendFrames: 8 },
  ]);

  let calSit: SittingClipId = "sit_chair";
  if (
    (f >= EV.CAL_PLEASE && f < EV.BOB_MACHINE) ||
    (f >= EV.CAL_BRIDE && f < EV.BOB_WEDDING) ||
    f >= EV.CAL_MASTER
  ) {
    calSit = "sit_lean_forward";
  }
  if (f >= CAL_STAND && f < CAL_WALK) calSit = "sit_to_stand_chair";

  let calLocomotion: LocomotionClipId | null = null;
  if (f >= CAL_WALK) calLocomotion = "walk_right";

  let calGest: GestureClipId = "none";
  let calGestW = 0;
  if (f >= EV.CAL_PLEASE && f < EV.BOB_MACHINE) {
    calGest = "frustrated_hands";
    calGestW = gestureWeight(f, EV.CAL_PLEASE, EV.BOB_MACHINE);
  } else if (f >= EV.CAL_OKAY && f < EV.JACK_PROFESSIONAL) {
    calGest = "talk_gestures";
    calGestW = gestureWeight(f, EV.CAL_OKAY, EV.JACK_PROFESSIONAL, 4);
  } else if (f >= EV.CAL_BRIDE && f < EV.BOB_WEDDING) {
    calGest = "raise_both_hands";
    calGestW = gestureWeight(f, EV.CAL_BRIDE, EV.BOB_WEDDING, 4);
  } else if (f >= EV.CAL_MASTER && f < EV.BOB_SOMEBODY) {
    calGest = "raise_both_hands";
    calGestW = gestureWeight(f, EV.CAL_MASTER, EV.BOB_SOMEBODY, 3);
  } else if (f >= EV.CAL_IDIOCY && f < EV.CAL_DAD) {
    calGest = "facepalm";
    calGestW = gestureWeight(f, EV.CAL_IDIOCY, EV.CAL_DAD, 4);
  } else if (f >= EV.CAL_DAD && f < EV.CAL_OH) {
    calGest = "use_phone";
    calGestW = gestureWeight(f, EV.CAL_DAD, EV.CAL_OH, 6);
  }

  let calReaction: BobReaction = "none";
  let calReactionPhase = 0;
  if (f >= EV.CAL_MASTER - 8 && f < EV.CAL_MASTER + 40) {
    calReaction = "anger";
    calReactionPhase = clamp01((f - (EV.CAL_MASTER - 8)) / 48);
  } else if (f >= EV.BOB_MINE - 6 && f < EV.BOB_MINE + 26) {
    calReaction = "shockLines";
    calReactionPhase = clamp01((f - (EV.BOB_MINE - 6)) / 32);
  } else if (f >= EV.CAL_IDIOCY - 10 && f < EV.CAL_DAD) {
    calReaction = "sweat";
    calReactionPhase = clamp01((f - (EV.CAL_IDIOCY - 10)) / 40);
  }

  const calLookX =
    f >= EV.CAL_MARRY ? 0.15 : f >= EV.CAL_BRIDE && f < EV.CAL_DAD ? 0.5 : 0.25;

  // =========================================================================
  // JACK
  // =========================================================================
  const jackExpr = exprBlend(f, [
    { start: 0, clip: "smiling" },
    { start: EV.JACK_WALKED, clip: "smirking", blendFrames: 4 },
    { start: EV.BOB_MACHINE, clip: "excited", blendFrames: 5 },
    { start: EV.JACK_TWO, clip: "confused", blendFrames: 4 },
    { start: EV.BOB_MESSAGE, clip: "neutral" },
    { start: EV.CAL_BRIDE, clip: "scared", blendFrames: 3 },
    { start: EV.CAL_MASTER, clip: "worried" },
    { start: EV.CAL_DAD, clip: "confused" },
    { start: EV.CAL_MARRY, clip: "surprised", blendFrames: 5 },
    { start: EV.JACK_FISH, clip: "sad", blendFrames: 6 },
    { start: EV.JACK_FLOOD, clip: "smirking", blendFrames: 4 },
  ]);

  let jackSit: SittingClipId = "sit_chair";
  if (f >= EV.JACK_WALKED && f < EV.BOB_MACHINE) jackSit = "sit_lean_back";
  else if (f >= EV.CAL_MASTER && f < EV.CAL_DAD) jackSit = "sit_lean_forward";
  else if (f >= EV.JACK_FLOOD) jackSit = "sit_lean_forward";

  let jackGest: GestureClipId = "none";
  let jackGestW = 0;
  if (f >= EV.JACK_WALKED && f < EV.BOB_MACHINE) {
    jackGest = "talk_gestures";
    jackGestW = gestureWeight(f, EV.JACK_WALKED, EV.BOB_MACHINE);
  } else if (f >= EV.JACK_PROFESSIONAL && f < EV.BOB_THREE) {
    jackGest = "thumbs_up";
    jackGestW = gestureWeight(f, EV.JACK_PROFESSIONAL, EV.BOB_THREE, 4);
  } else if (f >= EV.JACK_TWO && f < EV.BOB_MESSAGE) {
    jackGest = "shrug";
    jackGestW = gestureWeight(f, EV.JACK_TWO, EV.BOB_MESSAGE, 4);
  } else if (f >= EV.JACK_FLOOD) {
    jackGest = "excited_hands";
    jackGestW = gestureWeight(f, EV.JACK_FLOOD, EV.JACK_FLOOD + 70, 5);
  }

  let jackReaction: BobReaction = "none";
  let jackReactionPhase = 0;
  if (f >= EV.JACK_FLOOD && f < EV.JACK_FLOOD + 40) {
    jackReaction = "sparkle";
    jackReactionPhase = clamp01((f - EV.JACK_FLOOD) / 40);
  }

  // =========================================================================
  // BOB
  // =========================================================================
  const bobExpr = exprBlend(f, [
    { start: 0, clip: "smiling" },
    { start: EV.BOB_MACHINE, clip: "smirking", blendFrames: 6 },
    { start: EV.BOB_STEP1, clip: "neutral" },
    { start: EV.BOB_FISH, clip: "neutral" },
    { start: EV.BOB_FLOOD, clip: "smirking", blendFrames: 4 },
    { start: EV.BOB_WEDDING, clip: "smiling" },
    { start: EV.BOB_MINE, clip: "smirking", blendFrames: 4 },
    { start: EV.CAL_MASTER, clip: "neutral" },
    { start: EV.BOB_SOMEBODY, clip: "neutral" },
    { start: EV.CAL_DAD, clip: "confused", blendFrames: 6 },
    { start: EV.CAL_MARRY, clip: "sad", blendFrames: 8 },
    { start: EV.JACK_FISH, clip: "sad" },
    { start: EV.BOB_GREAT, clip: "smirking", blendFrames: 5 },
    { start: EV.BOB_NO, clip: "neutral", blendFrames: 3 },
  ]);

  let bobLocomotion: LocomotionClipId = "stand_idle";
  if (f < STAMP_END + 24) bobLocomotion = "stop_walk";

  let bobGest: GestureClipId = "none";
  let bobGestW = 0;
  if (f >= STAMP_END && f < EV.BOB_MACHINE) {
    bobGest = "talk_gestures";
    bobGestW = gestureWeight(f, STAMP_END, EV.BOB_MACHINE, 6);
  } else if (f >= EV.BOB_FACE && f < EV.BOB_FACE + 40) {
    bobGest = "point";
    bobGestW = gestureWeight(f, EV.BOB_FACE, EV.BOB_FACE + 40, 4);
  } else if (f >= EV.BOB_THREE && f < EV.CAL_HOW) {
    bobGest = "show_something";
    bobGestW = gestureWeight(f, EV.BOB_THREE, EV.CAL_HOW, 4);
  } else if (f >= EV.BOB_GUY && f < EV.JACK_NOGUY) {
    bobGest = "hands_on_hips";
    bobGestW = gestureWeight(f, EV.BOB_GUY, EV.JACK_NOGUY, 4);
  } else if (f >= EV.BOB_WEDDING && f < EV.CAL_PHOTO) {
    // Hold still through "I do the wedding. You stay home." — no head bob.
    bobGest = "none";
    bobGestW = 0;
  } else if (f >= EV.BOB_SOMEBODY && f < EV.CAL_IDIOCY) {
    bobGest = "shrug";
    bobGestW = gestureWeight(f, EV.BOB_SOMEBODY, EV.CAL_IDIOCY, 4);
  } else if (f >= EV.BOB_GREAT && f < EV.BOB_NO) {
    bobGest = "hands_on_hips";
    bobGestW = gestureWeight(f, EV.BOB_GREAT, EV.BOB_NO, 4);
  }

  const calVisible = f < CAL_EXIT;

  return {
    cal: {
      x: CAL.x,
      y: CAL.y,
      z: CAL.z,
      scale: MAIN_CAST_SCALES.cal,
      grounded: f >= CAL_WALK,
      visible: calVisible,
      req: {
        frame: f,
        view: "front",
        ...(calLocomotion
          ? { locomotion: { clip: calLocomotion, startFrame: CAL_WALK } }
          : {
              sitting: {
                clip: calSit,
                furniture: FURNITURE_PRESETS.chair,
                furnitureType: "chair",
                view: "front",
                startFrame: f >= CAL_STAND ? CAL_STAND : 0,
              },
            }),
        gesture: { clip: calGest, hand: "both", startFrame: 0, weight: calGestW },
        expression: {
          clip: calExpr.clip,
          blendFrom: calExpr.blendFrom,
          blendT: calExpr.blendT,
          blink: calBlink,
          lookX: calLookX,
          reaction: calReaction,
          reactionPhase: calReactionPhase,
        },
        lipSync: calLip,
      },
    },
    jack: {
      x: JACK.x,
      y: JACK.y,
      z: JACK.z,
      scale: MAIN_CAST_SCALES.jack,
      grounded: false,
      visible: true,
      req: {
        frame: f,
        view: "front",
        sitting: {
          clip: jackSit,
          furniture: FURNITURE_PRESETS.chair,
          furnitureType: "chair",
          view: "front",
          startFrame: 0,
        },
        gesture: { clip: jackGest, hand: "right", startFrame: 0, weight: jackGestW },
        expression: {
          clip: jackExpr.clip,
          blendFrom: jackExpr.blendFrom,
          blendT: jackExpr.blendT,
          blink: jackBlink,
          lookX: -0.3,
          reaction: jackReaction,
          reactionPhase: jackReactionPhase,
        },
        lipSync: jackLip,
      },
    },
    bob: {
      x: BOB.x,
      y: BOB.y,
      z: BOB.z,
      scale: MAIN_CAST_SCALES.bob,
      grounded: true,
      // Bob is still on the call in Part 1's final beat; he only appears after
      // the 30-minute jump.
      visible: f >= STAMP_END,
      req: {
        frame: f,
        view: "front",
        locomotion: { clip: bobLocomotion, startFrame: f < STAMP_END + 24 ? STAMP_END : STAMP_END + 24 },
        gesture: { clip: bobGest, hand: "right", startFrame: 0, weight: bobGestW },
        expression: {
          clip: bobExpr.clip,
          blendFrom: bobExpr.blendFrom,
          blendT: bobExpr.blendT,
          blink: bobBlink,
          lookX: 0,
        },
        lipSync: bobLip,
      },
    },
  };
}

export function evaluateWorld(f: number): {
  phoneVisible: boolean;
  phoneRaiseT: number;
} {
  const show = f >= EV.CAL_DAD - 12 && f < EV.CAL_MARRY + 20;
  const raiseT = f < EV.CAL_DAD ? glide((f - (EV.CAL_DAD - 12)) / 14) : 1;
  return { phoneVisible: show, phoneRaiseT: raiseT };
}
