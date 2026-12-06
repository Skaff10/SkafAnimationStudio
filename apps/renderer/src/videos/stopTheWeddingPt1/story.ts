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
  type SittingClipId,
} from "../../../../../channels/bobsaysso/characters/bob-anim";
import { MAIN_CAST_SCALES } from "../../../../../channels/bobsaysso/characters/mainCast";
import { WORD_TIMINGS } from "../../../../../channels/bobsaysso/episodes/episode-015/audio/audioData";
import { BOB_ROOM_ACTOR, TERRACE_ACTORS } from "./stopTheWeddingPt1Env";

export const FPS = 30;
export const STOP_THE_WEDDING_FRAMES = 1626; // 52.39s audio + ~1.8s CUT TO BLACK / END OF PART 1 stamp

export const EV = {
  CAL_MARRIED: 14,
  JACK_FORREAL: 100,
  CAL_PARENTS: 164,
  JACK_GREAT: 372,
  CAL_SERIOUS: 488,
  JACK_WHATDO: 646,
  CAL_STOPIT: 682,
  JACK_CALLBOB: 841,
  PHONE_DIAL: 874,
  BOB_WHATSUP: 921,
  JACK_CALSMARRIED: 974,
  BOB_WHOIDIOT: 1022,
  CAL_COMEON: 1118,
  JACK_PLAN: 1160,
  BOB_IMIN: 1303,
  CAL_HELPME: 1346,
  BOB_THINK: 1378,
  BOB_LOOK_AWAY: 1460,
  BOB_IDEA: 1525,
  CUT_TO_BLACK: 1567,
} as const;

export const SPEAKER_COLORS: Record<string, string> = {
  bob: "#7DD3FC",
  jack: "#FDE047",
  cal: "#A7F3D0",
};

const SCRIPT_CORRECTIONS: Record<string, string> = {
  s1_01_cal_married: "Bro, I'm getting married.",
  s1_02_jack_forreal: "Wait, for real? How did that happen?",
  s1_03_cal_parents:
    "My parents decided it's time I got married. They found someone, and now I'm getting married in two months.",
  s2_04_jack_great: "Bro, that's great! I've been waiting to eat at a wedding for ages!",
  s2_05_cal_serious: "JACK, ARE YOU SERIOUS?! I DON'T EVEN WANT TO GET MARRIED!",
  s3_06_jack_whatdo: "Then what are you going to do?",
  s3_07_cal_stopit: "I don't know! I need to do something to stop this marriage!",
  s3_08_jack_callbob: "Wait. Let's call Bob.",
  s4_09_bob_whatsup: "Hey! What's up dogs?",
  s4_10_jack_calsmarried: "Bro, Cal's getting married!",
  s4_11_bob_whoidiot: "WHAT?! HAHAHA! WHO's gonna marry this idiot?",
  s5_12_cal_comeon: "OH, COME ON!",
  s5_13_jack_plan:
    "No, bro, he doesn't want to get married. We need to come up with a plan to stop this wedding.",
  s6_14_bob_imin: "I'm in!",
  s6_15_cal_helpme: "Help Me!",
  s6_16_bob_think: "Okay, okay. Let me think...",
  s7_17_bob_idea: "I got an idea!",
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
    const totalChars = tokens.reduce((s, t) => s + Math.max(1, t.replace(/[^a-zA-Z0-9]/g, "").length), 0);
    let cursor = t0;
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const wChars = Math.max(1, tok.replace(/[^a-zA-Z0-9]/g, "").length);
      const dur = ((t1 - t0) * wChars) / totalChars;
      const start = Number(cursor.toFixed(3));
      const end = Number(Math.min(t1, cursor + dur).toFixed(3));
      out.push({
        word: tok,
        start,
        end,
        startFrame: Math.round(start * FPS),
        endFrame: Math.max(Math.round(start * FPS) + 1, Math.round(end * FPS)),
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

export type SceneMode = "terrace" | "bob_call" | "blackout";

export function activeScene(f: number): SceneMode {
  if (f >= EV.CUT_TO_BLACK) return "blackout";
  if (
    (f >= EV.BOB_WHATSUP && f < EV.CAL_COMEON) ||
    (f >= EV.BOB_IMIN && f < EV.CAL_HELPME) ||
    f >= EV.BOB_THINK
  ) {
    return "bob_call";
  }
  return "terrace";
}

export interface CameraPlan {
  pos: V3;
  look: V3;
  fov: number;
  focusPoint: V3;
  cInf: number;
  mode: SceneMode;
}

export function evaluateCamera(f: number): CameraPlan {
  const mode = activeScene(f);

  // Video Call POV (Bob's Living Room at x = BOB_ROOM_ACTOR.bob.x)
  if (mode === "bob_call" || mode === "blackout") {
    const bx = BOB_ROOM_ACTOR.bob.x;
    const bz = BOB_ROOM_ACTOR.bob.z;
    const target: V3 = [bx, 1.02, bz];

    let basePos: V3 = [bx, 1.12, 2.35];
    let fov = 36;
    let cInf: number = DOF_PRESETS.MEDIUM;

    if (f >= EV.BOB_WHOIDIOT && f < EV.CAL_COMEON) {
      // Slight punch-in on Bob's roast
      const p = springPush(f, EV.BOB_WHOIDIOT, 16);
      basePos = [bx, 1.10, 2.35 - 0.25 * p];
      fov = 35;
      cInf = DOF_PRESETS.MEDIUM;
    } else if (f >= EV.BOB_IMIN && f < EV.CAL_HELPME) {
      basePos = [bx, 1.08, 2.12];
      fov = 34;
      cInf = DOF_PRESETS.CLOSEUP;
    } else if (f >= EV.BOB_THINK) {
      // Slow dramatic push from "Let me think..." through the yell "I got an idea!"
      const p1 = glide((f - EV.BOB_THINK) / 68);
      const p2 = f >= EV.BOB_IDEA ? springPush(f, EV.BOB_IDEA, 12) : 0;
      const k = f >= EV.BOB_IDEA ? kickAt(f / FPS, [[EV.BOB_IDEA / FPS, 1.0]], FPS) : 0;
      basePos = [bx, 1.12 + 0.04 * p1, 2.24 - 0.22 * p1 - 0.12 * p2 - 0.10 * k];
      fov = 36 - 1.5 * p1 - 1.0 * p2;
      cInf = f >= EV.BOB_IDEA ? DOF_PRESETS.EXTREME : DOF_PRESETS.CLOSEUP;
    }

    const drift = handheldDrift(f / FPS, 0.012, 0.014);
    const pos: V3 = [
      basePos[0] + drift.posOffset[0],
      basePos[1] + drift.posOffset[1],
      basePos[2] + drift.posOffset[2],
    ];
    return { pos, look: target, fov, focusPoint: target, cInf, mode };
  }

  // Sunlit Terrace shots (Cal at x = -0.68, Jack at x = +0.68)
  const twoShot = frameSubjects9x16(
    [
      { pos: [TERRACE_ACTORS.cal.x, 0.96, TERRACE_ACTORS.cal.z], height: 1.45, radius: 0.45 },
      { pos: [TERRACE_ACTORS.jack.x, 0.96, TERRACE_ACTORS.jack.z], height: 1.45, radius: 0.45 },
    ],
    {
      fov: 40,
      horizontalFill: 0.72,
      verticalCenter: 0.44,
      elevationDeg: 7,
      pad: 0.25,
    }
  );

  // S1: Terrace Establish (Lines 1-3)
  if (f < EV.JACK_GREAT) {
    const push = springPush(f, 0, 120) * 0.18;
    const drift = handheldDrift(f / FPS, 0.005, 0.006);
    const pos: V3 = [
      twoShot.pos[0] + drift.posOffset[0],
      twoShot.pos[1] + drift.posOffset[1],
      twoShot.pos[2] - push,
    ];
    return {
      pos,
      look: twoShot.look,
      fov: twoShot.fov ?? 40,
      focusPoint: [0, 1.05, TERRACE_ACTORS.cal.z],
      cInf: DOF_PRESETS.MILD,
      mode,
    };
  }

  // S2: Jack's "eat at a wedding for ages!" punch-in
  if (f < EV.CAL_SERIOUS) {
    const k = kickAt(f / FPS, [[EV.JACK_GREAT / FPS, 1]], FPS);
    const jx = TERRACE_ACTORS.jack.x;
    const jz = TERRACE_ACTORS.jack.z;
    return {
      pos: [jx + 0.08, 1.18, 2.08 - 0.18 * k],
      look: [jx - 0.02, 1.08, jz],
      fov: 35,
      focusPoint: [jx, 1.1, jz],
      cInf: DOF_PRESETS.MEDIUM,
      mode,
    };
  }

  // S3: Cal's "JACK, ARE YOU SERIOUS?!" outburst
  if (f < EV.JACK_WHATDO) {
    const k = kickAt(f / FPS, [[EV.CAL_SERIOUS / FPS, 1]], FPS);
    const shake =
      f < EV.CAL_SERIOUS + 14
        ? handheldDrift((f * 3) / FPS, 0.024, 0.02).posOffset
        : ([0, 0, 0] as V3);
    const cx = TERRACE_ACTORS.cal.x;
    const cz = TERRACE_ACTORS.cal.z;
    return {
      pos: [cx - 0.04 + shake[0], 1.14 + shake[1], 2.24 - 0.14 * k],
      look: [cx + 0.02, 1.06, cz],
      fov: 36,
      focusPoint: [cx, 1.08, cz],
      cInf: DOF_PRESETS.CLOSEUP,
      mode,
    };
  }

  // S4: Two-shot through "Wait. Let's call Bob." + phone dial
  if (f < EV.BOB_WHATSUP) {
    const p = f >= EV.JACK_CALLBOB ? glide((f - EV.JACK_CALLBOB) / 18) : 0;
    const pos: V3 = [
      twoShot.pos[0] + 0.25 * p,
      twoShot.pos[1] - 0.04 * p,
      twoShot.pos[2] - 0.22 * p,
    ];
    const look: V3 = [twoShot.look[0] + 0.18 * p, twoShot.look[1], twoShot.look[2]];
    return {
      pos,
      look,
      fov: (twoShot.fov ?? 40) - 2 * p,
      focusPoint: [0.15 * p, 1.05, TERRACE_ACTORS.jack.z],
      cInf: DOF_PRESETS.MILD,
      mode,
    };
  }

  // S6: Terrace reaction ("OH, COME ON!" + Jack's plan explanation)
  if (f < EV.BOB_IMIN) {
    const k = kickAt(f / FPS, [[EV.CAL_COMEON / FPS, 1]], FPS);
    return {
      pos: [twoShot.pos[0], twoShot.pos[1] - 0.04, twoShot.pos[2] - 0.18 - 0.12 * k],
      look: twoShot.look,
      fov: 38,
      focusPoint: [0, 1.05, TERRACE_ACTORS.cal.z],
      cInf: DOF_PRESETS.MILD,
      mode,
    };
  }

  // S7b: Cal's quick "Help Me!" close-up
  const cx = TERRACE_ACTORS.cal.x;
  const cz = TERRACE_ACTORS.cal.z;
  const k = kickAt(f / FPS, [[EV.CAL_HELPME / FPS, 1]], FPS);
  return {
    pos: [cx - 0.04, 1.16, 1.82 - 0.12 * k],
    look: [cx + 0.02, 1.08, cz],
    fov: 34,
    focusPoint: [cx, 1.1, cz],
    cInf: DOF_PRESETS.CLOSEUP,
    mode,
  };
}

export interface ActorPlan {
  x: number;
  y: number;
  z: number;
  scale: number;
  grounded: boolean;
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

function gestureWeight(f: number, start: number, end: number, ramp = 5): number {
  if (f < start || f > end) return 0;
  const inW = glide((f - start) / ramp);
  const outW = glide((end - f) / ramp);
  return Math.min(inW, outW);
}

export function evaluateActors(f: number): {
  cal: ActorPlan;
  jack: ActorPlan;
  bob: ActorPlan;
} {
  const calLip = lipSyncFromWords(f, CAPTION_WORDS, "cal");
  const jackLip = lipSyncFromWords(f, CAPTION_WORDS, "jack");
  const bobLip = lipSyncFromWords(f, CAPTION_WORDS, "bob");

  const calBlink = blinkOnBeats(f, [45, 130, 240, 390, 560, 740, 1140, 1360]);
  const jackBlink = blinkOnBeats(f, [32, 115, 290, 440, 650, 835, 1210]);
  const bobBlink = blinkOnBeats(f, [940, 1060, 1320, 1410, 1485]);

  // =========================================================================
  // CAL (Terrace Left — 1.13x)
  // =========================================================================
  const calExpr = exprBlend(f, [
    { start: 0, clip: "sad" },
    { start: EV.CAL_PARENTS, clip: "worried" },
    { start: EV.JACK_GREAT + 35, clip: "disgusted" },
    { start: EV.CAL_SERIOUS, clip: "angry", blendFrames: 4 },
    { start: EV.JACK_WHATDO, clip: "worried" },
    { start: EV.JACK_CALLBOB, clip: "surprised" },
    { start: EV.CAL_COMEON, clip: "angry", blendFrames: 4 },
    { start: EV.JACK_PLAN, clip: "worried" },
    { start: EV.CAL_HELPME, clip: "scared", blendFrames: 4 },
  ]);

  let calSit: SittingClipId = "sit_chair";
  if (f < EV.JACK_FORREAL || (f >= EV.CAL_SERIOUS && f < EV.JACK_WHATDO) || f >= EV.CAL_HELPME) {
    calSit = "sit_lean_forward";
  }

  let calGest: GestureClipId = "none";
  let calGestW = 0;
  if (f >= EV.CAL_PARENTS && f < EV.JACK_GREAT) {
    calGest = "frustrated_hands";
    calGestW = gestureWeight(f, EV.CAL_PARENTS, EV.JACK_GREAT);
  } else if (f >= EV.CAL_SERIOUS && f < EV.JACK_WHATDO) {
    calGest = "raise_both_hands";
    calGestW = gestureWeight(f, EV.CAL_SERIOUS, EV.JACK_WHATDO, 4);
  } else if (f >= EV.CAL_STOPIT && f < EV.JACK_CALLBOB) {
    calGest = f < EV.CAL_STOPIT + 65 ? "panic_flail" : "facepalm";
    calGestW = gestureWeight(f, EV.CAL_STOPIT, EV.JACK_CALLBOB, 5);
  } else if (f >= EV.CAL_COMEON && f < EV.JACK_PLAN) {
    calGest = "raise_both_hands";
    calGestW = gestureWeight(f, EV.CAL_COMEON, EV.JACK_PLAN, 4);
  } else if (f >= EV.CAL_HELPME && f < EV.BOB_THINK) {
    calGest = "raise_both_hands";
    calGestW = gestureWeight(f, EV.CAL_HELPME, EV.BOB_THINK, 4);
  }

  let calReaction: BobReaction = "none";
  let calReactionPhase = 0;
  if (f >= EV.CAL_SERIOUS && f < EV.CAL_SERIOUS + 48) {
    calReaction = f < EV.CAL_SERIOUS + 18 ? "shockLines" : "anger";
    calReactionPhase = clamp01((f - EV.CAL_SERIOUS) / 48);
  } else if (f >= EV.CAL_STOPIT + 20 && f < EV.CAL_STOPIT + 68) {
    calReaction = "sweat";
    calReactionPhase = clamp01((f - (EV.CAL_STOPIT + 20)) / 48);
  } else if (f >= EV.CAL_HELPME && f < EV.CAL_HELPME + 35) {
    calReaction = "sweat";
    calReactionPhase = clamp01((f - EV.CAL_HELPME) / 35);
  }

  const calLookX = f >= EV.JACK_GREAT + 20 && f < EV.JACK_WHATDO ? 0.65 : 0.25;

  // =========================================================================
  // JACK (Terrace Right — 1.0x)
  // =========================================================================
  const jackExpr = exprBlend(f, [
    { start: 0, clip: "neutral" },
    { start: EV.JACK_FORREAL, clip: "surprised", blendFrames: 4 },
    { start: EV.CAL_PARENTS, clip: "confused" },
    { start: EV.JACK_GREAT, clip: "excited", blendFrames: 4 },
    { start: EV.CAL_SERIOUS, clip: "scared", blendFrames: 3 },
    { start: EV.JACK_WHATDO, clip: "worried" },
    { start: EV.CAL_STOPIT + 55, clip: "thinking" },
    { start: EV.JACK_CALLBOB, clip: "smiling", blendFrames: 4 },
    { start: EV.CAL_COMEON, clip: "smirking" },
    { start: EV.JACK_PLAN, clip: "worried", blendFrames: 5 },
  ]);

  let jackSit: SittingClipId = "sit_chair";
  if (f >= EV.JACK_FORREAL && f < EV.CAL_PARENTS) jackSit = "sit_lean_forward";
  else if (f >= EV.CAL_SERIOUS && f < EV.JACK_WHATDO) jackSit = "sit_lean_back";
  else if (f >= EV.JACK_PLAN) jackSit = "sit_lean_forward";

  let jackGest: GestureClipId = "none";
  let jackGestW = 0;
  if (f >= EV.JACK_FORREAL && f < EV.CAL_PARENTS) {
    jackGest = "talk_gestures";
    jackGestW = gestureWeight(f, EV.JACK_FORREAL, EV.CAL_PARENTS);
  } else if (f >= EV.JACK_GREAT && f < EV.CAL_SERIOUS) {
    jackGest = "excited_hands";
    jackGestW = gestureWeight(f, EV.JACK_GREAT, EV.CAL_SERIOUS, 4);
  } else if (f >= EV.CAL_SERIOUS && f < EV.JACK_WHATDO) {
    jackGest = "freeze_shock";
    jackGestW = gestureWeight(f, EV.CAL_SERIOUS, EV.JACK_WHATDO, 3);
  } else if (f >= EV.JACK_WHATDO && f < EV.CAL_STOPIT) {
    jackGest = "shrug";
    jackGestW = gestureWeight(f, EV.JACK_WHATDO, EV.CAL_STOPIT, 4);
  } else if (f >= EV.CAL_STOPIT + 45 && f < EV.JACK_CALLBOB) {
    jackGest = "scratch_head";
    jackGestW = gestureWeight(f, EV.CAL_STOPIT + 45, EV.JACK_CALLBOB, 5);
  } else if (f >= EV.JACK_CALLBOB && f < EV.BOB_WHATSUP) {
    jackGest = f < EV.PHONE_DIAL ? "point" : "use_phone";
    jackGestW = gestureWeight(f, EV.JACK_CALLBOB, EV.BOB_WHATSUP, 4);
  } else if (f >= EV.CAL_COMEON && f < EV.BOB_IMIN) {
    jackGest = "use_phone";
    jackGestW = gestureWeight(f, EV.CAL_COMEON, EV.BOB_IMIN, 4);
  }

  let jackReaction: BobReaction = "none";
  let jackReactionPhase = 0;
  if (f >= EV.JACK_GREAT + 8 && f < EV.JACK_GREAT + 52) {
    jackReaction = "sparkle";
    jackReactionPhase = clamp01((f - (EV.JACK_GREAT + 8)) / 44);
  } else if (f >= EV.JACK_CALLBOB - 6 && f < EV.JACK_CALLBOB + 36) {
    jackReaction = "idea";
    jackReactionPhase = clamp01((f - (EV.JACK_CALLBOB - 6)) / 42);
  }

  // =========================================================================
  // BOB (Living Room Sofa — Video Call Front View, 1.0x)
  // =========================================================================
  const bobExpr = exprBlend(f, [
    { start: EV.BOB_WHATSUP, clip: "smiling" },
    { start: EV.JACK_CALSMARRIED + 12, clip: "surprised", blendFrames: 4 },
    { start: EV.BOB_WHOIDIOT, clip: "laughing", blendFrames: 4 },
    { start: EV.BOB_IMIN, clip: "excited", blendFrames: 4 },
    { start: EV.BOB_THINK, clip: "thinking", blendFrames: 5 },
    { start: EV.BOB_IDEA, clip: "excited", blendFrames: 3 },
  ]);

  let bobSit: SittingClipId = "sit_sofa";
  if (f >= EV.BOB_IMIN && f < EV.BOB_THINK) bobSit = "sit_lean_forward";
  if (f >= EV.BOB_IDEA) bobSit = "sit_lean_forward";

  let bobGest: GestureClipId = "none";
  let bobGestW = 0;
  let bobGestStart: number = EV.BOB_WHATSUP;
  if (f >= EV.BOB_WHATSUP && f < EV.JACK_CALSMARRIED) {
    bobGest = "wave";
    bobGestStart = EV.BOB_WHATSUP;
    bobGestW = gestureWeight(f, EV.BOB_WHATSUP, EV.JACK_CALSMARRIED, 4);
  } else if (f >= EV.BOB_WHOIDIOT && f < EV.CAL_COMEON) {
    bobGest = "point";
    bobGestStart = EV.BOB_WHOIDIOT;
    bobGestW = gestureWeight(f, EV.BOB_WHOIDIOT, EV.CAL_COMEON, 4);
  } else if (f >= EV.BOB_IMIN && f < EV.CAL_HELPME) {
    bobGest = "thumbs_up";
    bobGestStart = EV.BOB_IMIN;
    bobGestW = gestureWeight(f, EV.BOB_IMIN, EV.CAL_HELPME, 4);
  } else if (f >= EV.BOB_THINK && f < EV.BOB_IDEA) {
    bobGest = "scratch_head";
    bobGestStart = EV.BOB_THINK + 12;
    bobGestW = gestureWeight(f, EV.BOB_THINK + 12, EV.BOB_IDEA, 6);
  } else if (f >= EV.BOB_IDEA) {
    bobGest = "excited_hands";
    bobGestStart = EV.BOB_IDEA;
    bobGestW = gestureWeight(f, EV.BOB_IDEA, EV.CUT_TO_BLACK + 10, 3);
  }

  // Bob looks away from the camera while thinking, then snaps eyes back to yell "I got an idea!"
  let bobLookX = 0;
  if (f >= EV.BOB_LOOK_AWAY - 10 && f < EV.BOB_IDEA) {
    bobLookX = 0.85 * glide((f - (EV.BOB_LOOK_AWAY - 10)) / 10);
  } else if (f >= EV.BOB_IDEA && f < EV.BOB_IDEA + 4) {
    bobLookX = 0.85 * (1 - glide((f - EV.BOB_IDEA) / 3));
  }

  let bobReaction: BobReaction = "none";
  let bobReactionPhase = 0;
  if (f >= EV.BOB_IDEA && f < EV.CUT_TO_BLACK) {
    bobReaction = "idea";
    bobReactionPhase = clamp01((f - EV.BOB_IDEA) / 36);
  }

  return {
    cal: {
      x: TERRACE_ACTORS.cal.x,
      y: TERRACE_ACTORS.cal.y,
      z: TERRACE_ACTORS.cal.z,
      scale: MAIN_CAST_SCALES.cal,
      grounded: false,
      req: {
        frame: f,
        view: "front",
        sitting: {
          clip: calSit,
          furniture: FURNITURE_PRESETS.chair,
          furnitureType: "chair",
          view: "front",
          startFrame: 0,
        },
        gesture: {
          clip: calGest,
          hand: "both",
          startFrame: 0,
          weight: calGestW,
        },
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
      x: TERRACE_ACTORS.jack.x,
      y: TERRACE_ACTORS.jack.y,
      z: TERRACE_ACTORS.jack.z,
      scale: MAIN_CAST_SCALES.jack,
      grounded: false,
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
        gesture: {
          clip: jackGest,
          hand: "right",
          startFrame: 0,
          weight: jackGestW,
        },
        expression: {
          clip: jackExpr.clip,
          blendFrom: jackExpr.blendFrom,
          blendT: jackExpr.blendT,
          blink: jackBlink,
          lookX: -0.35,
          reaction: jackReaction,
          reactionPhase: jackReactionPhase,
        },
        lipSync: jackLip,
      },
    },
    bob: {
      x: BOB_ROOM_ACTOR.bob.x,
      y: BOB_ROOM_ACTOR.bob.y,
      z: BOB_ROOM_ACTOR.bob.z,
      scale: MAIN_CAST_SCALES.bob,
      grounded: false,
      req: {
        frame: f,
        view: "front",
        sitting: {
          clip: bobSit,
          furniture: FURNITURE_PRESETS.sofa,
          furnitureType: "sofa",
          view: "front",
          startFrame: EV.BOB_WHATSUP,
        },
        gesture: {
          clip: bobGest,
          hand: "right",
          startFrame: bobGestStart,
          weight: bobGestW,
        },
        expression: {
          clip: bobExpr.clip,
          blendFrom: bobExpr.blendFrom,
          blendT: bobExpr.blendT,
          blink: bobBlink,
          lookX: bobLookX,
          reaction: bobReaction,
          reactionPhase: bobReactionPhase,
        },
        lipSync: bobLip,
      },
    },
  };
}

export function evaluateWorld(f: number): {
  phoneVisible: boolean;
} {
  const show = (f >= EV.PHONE_DIAL && f < EV.BOB_WHATSUP) || (f >= EV.CAL_COMEON && f < EV.BOB_IMIN);
  return { phoneVisible: show };
}
