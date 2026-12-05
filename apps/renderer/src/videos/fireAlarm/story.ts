import {
  DOF_PRESETS,
  clamp01,
  frameSubjects9x16,
  glide,
  handheldDrift,
  applyDrift,
  kickAt,
  applyKick,
  lerp3,
  springPush,
  blinkOnBeats,
  lipSyncFromWords,
  type V3,
} from "../../studio";
import {
  FURNITURE_PRESETS,
  type BobRigRequest,
  type BobView,
  type CastId,
  type ExpressionClipId,
  type GestureClipId,
  type InteractionClipId,
  type LocomotionClipId,
  type SittingClipId,
} from "../../../../../channels/bobsaysso/characters/bob-anim";
import { MAIN_CAST_SCALES } from "../../../../../channels/bobsaysso/characters/mainCast";
import { APARTMENT_ANCHORS } from "../../../../../channels/bobsaysso/environments/modernApartment";
import { WORD_TIMINGS } from "../../../../../channels/bobsaysso/episodes/episode-012/audio/audioData";

export const FPS = 30;
export const FIRE_ALARM_FRAMES = 6594; // 219.8s (3m 39.8s) @ 30fps

/** Exact audio-synced narrative & physical comedy cue frames. */
export const EV = {
  S1_START: 0,
  JACK_STANDS: 720,
  S1_END: 918,
  JACK_WALKS_KITCHEN_END: 1005,
  MW_OPEN: 1010,
  MW_BAG_IN: 1030,
  MW_CLOSE: 1044,
  MW_WRONG_BTN: 1250,
  MW_START: 1265,
  SMOKE_START: 1468,
  ALARM_BLAST: 1698,
  FREEZE_END: 1805,
  S3_START: 1875,
  BOB_CHAIR_START: 2415,
  BOB_CHAIR_PLACE: 2475,
  BOB_ON_CHAIR: 2502,
  BOB_STARE_ALARM: 2692,
  S4_START: 2886,
  CAL_BROOM_GRAB: 2915,
  CAL_BROOM_AIM: 3000,
  BROOM_BANG: 3131,
  BOB_PILLOW_GRAB: 3345,
  PILLOW_THROW: 3392,
  PILLOW_CEIL: 3416,
  PILLOW_BONK: 3440,
  S5_START: 3768,
  JACK_IDEA: 3774,
  JACK_PHONE_UP: 3915,
  JACK_LOOKS_KITCHEN: 4295,
  SOLO_SMOKE_PUFF: 4372,
  S6_START: 4704,
  CAL_KITCHEN_ARRIVE: 4742,
  MW_SWITCH_OFF: 4746,
  WIN_OPEN_START: 4766,
  WIN_OPEN_END: 4800,
  TOWEL_START: 4755,
  ALARM_STOP: 5109,
  BOB_PHONE_OUT: 5736,
  STARE_DOWN: 6120,
  AWKWARD_SILENCE: 6420,
  CAL_MOVING_OUT: 6509,
  CUT_TO_BLACK: 6550,
} as const;

export interface ActorPlan {
  castId: CastId;
  x: number;
  y: number;
  z: number;
  scale: number;
  grounded: boolean;
  req: BobRigRequest;
}

export interface CameraPlan {
  pos: V3;
  look: V3;
  fov: number;
  roll: number;
  focusPoint: V3;
  cInf: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp01(t);

function activeSpeakerAt(f: number): CastId | null {
  const w = WORD_TIMINGS.find((item) => f >= item.startFrame - 2 && f <= item.endFrame + 2);
  if (!w) return null;
  if (w.speaker === "bob" || w.speaker === "cal" || w.speaker === "jack") return w.speaker;
  return null;
}

/**
 * Computes full-body blocking, locomotion, sitting, gestures, expressions, gaze,
 * and audio-synced lip-sync for Bob, Cal, and Jack on frame `f`.
 */
export function evaluateActors(f: number): Record<CastId, ActorPlan> {
  const t = f / FPS;
  const speaker = activeSpeakerAt(f);

  const bobLip = lipSyncFromWords(f, WORD_TIMINGS, "bob");
  const calLip = lipSyncFromWords(f, WORD_TIMINGS, "cal");
  const jackLip = lipSyncFromWords(f, WORD_TIMINGS, "jack");

  const bobBlink = blinkOnBeats(f, [252, 605, 1802, 2770, 3442, 4830, 6290], 98, 7);
  const calBlink = blinkOnBeats(f, [420, 845, 1803, 2292, 3206, 4080, 6502], 106, 29);
  const jackBlink = blinkOnBeats(f, [268, 1316, 1804, 2828, 3466, 4340, 6182], 84, 51);

  const sofaB = APARTMENT_ANCHORS.sofaSeats.bob;
  const sofaC = APARTMENT_ANCHORS.sofaSeats.cal;
  const sofaJ = APARTMENT_ANCHORS.sofaSeats.jack;

  // =========================================================================
  // 1. BOB — Chubby, dramatic, overconfident, absurdly dignified
  // =========================================================================
  let bx = sofaB[0];
  let by = 0;
  let bz = sofaB[2];
  let bGrounded = false;
  let bView: BobView = "front";
  let bMirror = false;
  let bLoc: LocomotionClipId = "stand_idle";
  let bLocStart = 0;
  let bSit: SittingClipId | null = "sit_sofa";
  let bSitStart = 0;
  let bGest: GestureClipId = "none";
  let bGestStart = 0;
  let bInt: InteractionClipId = "none";
  let bIntStart = 0;
  let bIntDur = 36;
  let bExpr: ExpressionClipId = "smiling";
  let bLookX = 0.25;
  let bLookY = 0;

  if (f < EV.ALARM_BLAST) {
    // Scene 1 & 2: Lounging blissfully on sofa
    bSit = f < 250 ? "sit_lean_back" : "sit_sofa";
    if (f < 260) {
      bExpr = "smiling";
      bGest = f >= 72 && f <= 249 ? "talk_gestures" : "none";
    } else if (f < 415) {
      bExpr = f >= 360 ? "smirking" : "neutral";
      bGest = f >= 360 ? "point" : "none";
    } else if (f < 610) {
      bExpr = f >= 498 ? "smirking" : "suspicious";
      bGest = f >= 498 ? "thumbs_up" : "none";
    } else if (f < 920) {
      bExpr = f >= 740 && f <= 835 ? "excited" : "smiling";
      bGest = f >= 740 && f <= 825 ? "shrug" : "none";
    } else if (f < 1260) {
      bExpr = f >= 1095 && f <= 1165 ? "excited" : "smiling";
      bGest = f >= 1095 && f <= 1160 ? "wave" : "none";
      bLookX = 0.7;
    } else if (f < 1530) {
      bExpr = f >= 1395 && f <= 1465 ? "smirking" : "smiling";
      bGest = f >= 1395 && f <= 1460 ? "thumbs_up" : "none";
      bLookX = 0.65;
    } else {
      bExpr = "smirking";
      bGest = f >= 1618 ? "shrug" : "none";
      bLookX = 0.7;
    }
  } else if (f < EV.S3_START) {
    // Alarm Blast! Bob jumps up off sofa & freezes in shock, then deadpans "...That's new."
    bSit = null;
    bGrounded = true;
    bx = -1.48;
    bz = -1.42;
    if (f < EV.FREEZE_END) {
      bExpr = "shocked";
      bGest = "freeze_shock";
      bLookY = -0.6;
    } else {
      bExpr = "sarcastic";
      bGest = "none";
      bLookY = -0.5;
    }
  } else if (f < EV.BOB_CHAIR_START) {
    // Scene 3 part 1: Center living room declaring himself the leader
    bSit = null;
    bGrounded = true;
    const uIn = glide((f - EV.S3_START) / 40);
    bx = lerp(-1.48, -1.55, uIn);
    bz = lerp(-1.42, -1.20, uIn);
    bView = "threeQuarter";
    if (f < 2135) {
      bExpr = "worried";
      bGest = "hands_on_hips";
      bLookX = 0.45;
    } else if (f < 2285) {
      bExpr = "excited";
      bGest = "talk_gestures";
      bGestStart = 2140;
      bLookX = 0.25;
    } else {
      bExpr = "smirking";
      bGest = f >= 2345 ? "shrug" : "hands_on_hips";
      bLookX = 0.35;
    }
  } else if (f < EV.BOB_ON_CHAIR) {
    // Walks to wooden chair, carries it under smoke detector, climbs up
    bSit = null;
    bGrounded = true;
    if (f < EV.BOB_CHAIR_PLACE) {
      const u = glide((f - EV.BOB_CHAIR_START) / (EV.BOB_CHAIR_PLACE - EV.BOB_CHAIR_START));
      bx = lerp(-1.55, -0.45, u);
      bz = lerp(-1.20, -1.45, u);
      bLoc = "walk_fast";
      bLocStart = EV.BOB_CHAIR_START;
      bView = "side";
      bExpr = "excited";
    } else {
      const u = glide((f - EV.BOB_CHAIR_PLACE) / (EV.BOB_ON_CHAIR - EV.BOB_CHAIR_PLACE));
      bx = -0.45;
      bz = -1.45;
      by = lerp(0, 0.46, u);
      bGrounded = false;
      bView = "front";
      bExpr = "excited";
      bGest = "hands_on_hips";
    }
  } else if (f < EV.S4_START) {
    // Standing proudly ON the wooden chair! Reaching up, then clueless staring at alarm
    bSit = null;
    bGrounded = false;
    bx = -0.45;
    by = 0.46;
    bz = -1.45;
    bView = "front";
    if (f < 2635) {
      bExpr = "excited";
      bGest = "reach_ceiling";
      bGestStart = 2535;
      bLookY = -0.75;
    } else if (f < 2765) {
      bExpr = "thinking";
      bGest = "reach_ceiling";
      bLookY = -0.82;
    } else {
      bExpr = "confused";
      bGest = "scratch_head";
      bGestStart = 2776;
      bLookY = -0.75;
    }
  } else if (f < EV.BOB_PILLOW_GRAB) {
    // Steps off chair to the left so Cal can swing the broom
    bSit = null;
    const uStep = glide((f - EV.S4_START) / 28);
    bx = lerp(-0.45, -1.65, uStep);
    by = lerp(0.46, 0, clamp01((f - EV.S4_START) / 14));
    bz = lerp(-1.45, -1.25, uStep);
    bGrounded = by < 0.02;
    bLoc = uStep < 0.95 ? "walk_left" : "stand_idle";
    bView = uStep < 0.95 ? "side" : "threeQuarter";
    bMirror = uStep < 0.95;
    if (f >= EV.BROOM_BANG && f < EV.BROOM_BANG + 45) {
      bExpr = "shocked";
      bGest = "cover_face";
    } else if (f >= 3290) {
      bExpr = "smirking";
      bGest = "point";
    } else {
      bExpr = "suspicious";
      bGest = "arms_crossed";
      bLookX = 0.55;
      bLookY = -0.35;
    }
  } else if (f < EV.S5_START) {
    // Grabs sofa pillow -> winds up & throws -> gets bonked -> wears pillow proudly ("Tactical protection.")
    bSit = null;
    bGrounded = true;
    const uMove = glide((f - EV.BOB_PILLOW_GRAB) / 22);
    bx = lerp(-1.65, -1.15, uMove);
    bz = -1.25;
    if (f < EV.PILLOW_BONK) {
      bView = "side";
      bInt = "interact_throw";
      bIntStart = EV.BOB_PILLOW_GRAB + 16;
      bIntDur = 58;
      bExpr = f < EV.PILLOW_THROW ? "excited" : "surprised";
      bLookY = f >= EV.PILLOW_THROW ? -0.8 : -0.3;
    } else {
      // Pillow lands on Bob's head! He stands dead-serious wearing it!
      bView = "front";
      if (f < EV.PILLOW_BONK + 22) {
        bExpr = "shocked";
        bGest = "freeze_shock";
      } else if (f < 3650) {
        bExpr = "angry";
        bGest = "hands_on_hips";
      } else {
        bExpr = "sarcastic";
        bGest = "arms_crossed";
      }
      bLookX = 0.2;
    }
  } else if (f < EV.S6_START) {
    // Scene 5: Stands near living room center nodding along & defending "fire in that popcorn"
    bSit = null;
    bGrounded = true;
    bx = -1.35;
    bz = -1.22;
    bView = "threeQuarter";
    if (f >= 3970 && f <= 4045) {
      bExpr = "thinking";
      bGest = "thumbs_up";
    } else if (f >= 4435 && f <= 4545) {
      bExpr = "smirking";
      bGest = "point";
    } else if (f >= 4615) {
      bExpr = "excited";
      bGest = "talk_gestures";
      bGestStart = 4615;
    } else {
      bExpr = "neutral";
      bGest = "arms_crossed";
      bLookX = speaker === "jack" ? 0.65 : 0.35;
    }
  } else {
    // Scene 6: Takes credit ("Psychological warfare."), suggests pizza, pulls phone ("...Twenty-three hours.")
    bSit = null;
    bGrounded = true;
    const uSettle = glide((f - EV.ALARM_STOP) / 45);
    bx = f < EV.ALARM_STOP ? -1.35 : lerp(-1.35, -1.65, uSettle);
    bz = f < EV.ALARM_STOP ? -1.22 : lerp(-1.22, -1.28, uSettle);
    bView = f >= EV.BOB_PHONE_OUT ? "front" : "threeQuarter";
    if (f < 4950) {
      bExpr = "smirking";
      bGest = "hands_on_hips";
    } else if (f < 5109) {
      bExpr = f >= 5022 ? "smirking" : "neutral";
      bGest = f >= 5022 ? "shrug" : "arms_crossed";
    } else if (f < 5370) {
      bExpr = "smiling";
      bGest = "none";
    } else if (f < 5580) {
      bExpr = "excited";
      bGest = "talk_gestures";
      bGestStart = 5375;
    } else if (f < EV.BOB_PHONE_OUT) {
      bExpr = f < 5680 ? "sad" : "smiling";
      bGest = f >= 5685 ? "shrug" : "none";
    } else if (f < 6120) {
      bExpr = "smiling";
      bGest = "use_phone";
      bGestStart = EV.BOB_PHONE_OUT;
      bLookY = 0.25;
    } else if (f < 6420) {
      bExpr = f >= 6290 ? "embarrassed" : "neutral";
      bGest = "use_phone";
      bLookX = 0.35;
      bLookY = f >= 6290 ? 0.35 : 0.1;
    } else {
      bExpr = "embarrassed";
      bGest = "shrug";
      bLookX = 0.45;
    }
  }

  // =========================================================================
  // 2. CAL — Slim, tall, logical, dryly sarcastic, slowly losing patience
  // =========================================================================
  let cx = sofaC[0];
  let cy = 0;
  let cz = sofaC[2];
  let cGrounded = false;
  let cView: BobView = "front";
  let cMirror = false;
  let cLoc: LocomotionClipId = "stand_idle";
  let cLocStart = 0;
  let cSit: SittingClipId | null = "sit_sofa";
  let cSitStart = 0;
  let cGest: GestureClipId = "none";
  let cGestStart = 0;
  let cInt: InteractionClipId = "none";
  let cIntStart = 0;
  let cIntDur = 36;
  let cExpr: ExpressionClipId = "sarcastic";
  let cLookX = -0.25;
  let cLookY = 0;

  if (f < EV.SMOKE_START) {
    // Scene 1 & early Scene 2: Sitting calmly on sofa delivering deadpan zingers
    cSit = "sit_sofa";
    if (f < 420) {
      cExpr = "neutral";
      cLookX = speaker === "bob" ? -0.6 : 0.55;
    } else if (f < 500) {
      cExpr = "sarcastic";
      cGest = "point";
      cLookX = -0.65;
    } else if (f < 625) {
      cExpr = "eye_rolling";
      cGest = "facepalm";
    } else if (f < 845) {
      cExpr = "neutral";
      cLookX = speaker === "jack" ? 0.6 : -0.5;
    } else if (f < 935) {
      cExpr = "sarcastic";
      cGest = "talk_gestures";
      cLookX = -0.6;
    } else if (f < 1170) {
      cExpr = "neutral";
      cLookX = 0.65;
    } else if (f < 1260) {
      cExpr = "sarcastic";
      cGest = "shrug";
      cLookX = -0.6;
    } else {
      cExpr = "suspicious";
      cLookX = 0.75;
    }
  } else if (f < EV.ALARM_BLAST) {
    // Spots smoke! Stands up urgently & shouts "JACK! SMOKE!"
    cSit = null;
    cGrounded = true;
    const uUp = glide((f - EV.SMOKE_START) / 24);
    cx = lerp(sofaC[0], -1.05, uUp);
    cz = lerp(sofaC[2], -1.55, uUp);
    cView = "threeQuarter";
    cExpr = f >= 1530 && f <= 1590 ? "angry" : "worried";
    cGest = f >= 1530 && f <= 1610 ? "point" : "frustrated_hands";
    cLookX = 0.75;
  } else if (f < EV.S3_START) {
    // Alarm Blast! Freezes with Bob & Jack, then glares upward
    cSit = null;
    cGrounded = true;
    cx = -0.48;
    cz = -1.42;
    cView = "front";
    cExpr = f < EV.FREEZE_END ? "shocked" : "disgusted";
    cGest = f < EV.FREEZE_END ? "freeze_shock" : "facepalm";
    cLookY = -0.55;
  } else if (f < EV.S4_START) {
    // Scene 3: Logical anchor trying to calm Jack & questioning Bob's "leadership"
    cSit = null;
    cGrounded = true;
    cx = -0.35;
    cz = -0.95;
    if (f >= EV.BOB_CHAIR_PLACE) {
      const uBack = glide((f - EV.BOB_CHAIR_PLACE) / 24);
      cx = lerp(-0.35, 0.35, uBack);
      cz = lerp(-0.95, -1.10, uBack);
    }
    cView = "front";
    if (f >= 1975 && f <= 2080) {
      cExpr = "angry";
      cGest = "talk_gestures";
      cLookX = 0.55;
    } else if (f >= 2290 && f <= 2345) {
      cExpr = "sarcastic";
      cGest = "shrug";
      cLookX = -0.65;
    } else if (f >= 2530) {
      cExpr = "eye_rolling";
      cGest = f >= 2770 ? "facepalm" : "arms_crossed";
      cLookX = -0.55;
      cLookY = -0.35;
    } else {
      cExpr = "sarcastic";
      cGest = "arms_crossed";
    }
  } else if (f < EV.CAL_BROOM_AIM) {
    // Scene 4a: Walks to archway corner, grabs broom, marches under smoke detector!
    cSit = null;
    cGrounded = true;
    if (f < EV.CAL_BROOM_GRAB + 24) {
      const u = glide((f - EV.S4_START) / (EV.CAL_BROOM_GRAB + 24 - EV.S4_START));
      cx = lerp(0.35, 0.92, u);
      cz = lerp(-1.10, -2.15, u);
      cLoc = "walk_fast";
      cLocStart = EV.S4_START;
      cView = "side";
      cExpr = "angry";
    } else {
      const u = glide((f - (EV.CAL_BROOM_GRAB + 24)) / (EV.CAL_BROOM_AIM - (EV.CAL_BROOM_GRAB + 24)));
      cx = lerp(0.92, -0.45, u);
      cz = lerp(-2.15, -1.45, u);
      cLoc = "walk_fast";
      cLocStart = EV.CAL_BROOM_GRAB + 24;
      cView = "side";
      cMirror = true;
      cExpr = "angry";
    }
  } else if (f < EV.BOB_PILLOW_GRAB) {
    // Scene 4b: Stands under alarm swinging broom -> BANG! -> "Okay. That didn't work."
    cSit = null;
    cGrounded = true;
    cx = -0.45;
    cz = -1.45;
    cView = "front";
    if (f < EV.BROOM_BANG + 18) {
      cExpr = f >= 3090 ? "angry" : "thinking";
      cGest = "broom_swing";
      cGestStart = EV.CAL_BROOM_AIM;
      cLookY = -0.78;
    } else if (f < 3275) {
      cExpr = "embarrassed";
      cGest = "shrug";
      cLookY = -0.35;
    } else {
      cExpr = "sarcastic";
      cGest = "arms_crossed";
      cLookX = -0.6;
    }
  } else if (f < EV.S5_START) {
    // Steps aside as Bob throws pillow & gets bonked — Cal facepalms in silence
    cSit = null;
    cGrounded = true;
    const uStep = glide((f - EV.BOB_PILLOW_GRAB) / 22);
    cx = lerp(-0.45, 0.25, uStep);
    cz = lerp(-1.45, -1.25, uStep);
    cView = "threeQuarter";
    cMirror = true;
    cExpr = f >= EV.PILLOW_BONK ? "eye_rolling" : "disgusted";
    cGest = f >= EV.PILLOW_BONK ? "facepalm" : "arms_crossed";
    cLookX = -0.65;
  } else if (f < EV.S6_START) {
    // Scene 5: Stops Jack from calling 911, points straight at kitchen microwave, snaps "There is no fire!"
    cSit = null;
    cGrounded = true;
    cx = -0.15;
    cz = -1.18;
    cView = "front";
    if (f >= 3855 && f <= 3905) {
      cExpr = "worried";
      cGest = "facepalm";
    } else if (f >= 4080 && f <= 4195) {
      cExpr = "angry";
      cGest = "frustrated_hands";
      cLookX = 0.65;
    } else if (f >= 4240 && f <= 4310) {
      cExpr = "angry";
      cGest = "point";
      cLookX = 0.8;
    } else if (f >= 4552 && f <= 4615) {
      cExpr = "angry";
      cGest = "frustrated_hands";
      cLookX = -0.7;
    } else {
      cExpr = "sarcastic";
      cGest = "arms_crossed";
      cLookX = speaker === "bob" ? -0.65 : 0.55;
    }
  } else if (f < EV.ALARM_STOP - 30) {
    // Scene 6a: Takes action! Walks briskly into kitchen, switches off microwave, opens kitchen window!
    cSit = null;
    cGrounded = true;
    if (f < EV.CAL_KITCHEN_ARRIVE) {
      const u = glide((f - EV.S6_START) / (EV.CAL_KITCHEN_ARRIVE - EV.S6_START));
      cx = lerp(-0.15, 2.45, u);
      cz = lerp(-1.18, -1.95, u);
      cLoc = "walk_fast";
      cLocStart = EV.S6_START;
      cView = "side";
      cExpr = "angry";
    } else if (f < EV.WIN_OPEN_START) {
      cx = 2.45;
      cz = -1.95;
      cView = "back";
      cGest = "press_buttons";
      cGestStart = EV.MW_SWITCH_OFF;
      cExpr = "angry";
    } else if (f < EV.WIN_OPEN_END + 25) {
      const uW = glide((f - EV.WIN_OPEN_START) / 20);
      cx = lerp(2.45, 3.82, uW);
      cz = lerp(-1.95, -2.18, uW);
      cView = uW < 0.7 ? "side" : "threeQuarter";
      cLoc = uW < 0.7 ? "walk_fast" : "stand_idle";
      cInt = uW >= 0.7 ? "interact_reach_height" : "none";
      cIntStart = EV.WIN_OPEN_START + 14;
      cIntDur = 36;
      cExpr = "angry";
    } else {
      // Walks back to kitchen archway, glaring deadpan at Bob ("You threw a pillow at the ceiling.")
      const uRet = glide((f - (EV.WIN_OPEN_END + 25)) / 42);
      cx = lerp(3.82, 0.55, uRet);
      cz = lerp(-2.18, -1.25, uRet);
      cLoc = uRet < 0.92 ? "walk_left" : "stand_idle";
      cView = uRet < 0.92 ? "side" : "threeQuarter";
      cMirror = true;
      cExpr = "sarcastic";
      cGest = f >= 4955 && f <= 5020 ? "point" : "arms_crossed";
      cLookX = -0.7;
    }
  } else {
    // Scene 6b: Alarm stops -> exhausted relief -> bans Bob from kitchen -> dead silence -> "I'm moving out."
    cSit = null;
    cGrounded = true;
    const uIn = glide((f - (EV.ALARM_STOP - 30)) / 35);
    cx = lerp(0.55, -0.45, uIn);
    cz = -1.25;
    cView = "front";
    if (f < 5235) {
      cExpr = "neutral";
      cGest = "none";
    } else if (f < 5365) {
      cExpr = "sarcastic";
      cGest = "shrug";
    } else if (f < 5580) {
      cExpr = "suspicious";
      cGest = "arms_crossed";
      cLookX = -0.6;
    } else if (f < 5680) {
      cExpr = "angry";
      cGest = "point";
      cLookX = -0.65;
    } else if (f < 5940) {
      cExpr = "suspicious";
      cGest = "arms_crossed";
      cLookX = -0.65;
    } else if (f < 6120) {
      cExpr = "suspicious";
      cGest = "hands_on_hips";
      cLookX = -0.7;
    } else if (f < 6420) {
      cExpr = "disgusted";
      cGest = "arms_crossed";
      cLookX = -0.75;
    } else {
      // Ultimate deadpan soul-drained finale: "I'm moving out."
      cExpr = f >= EV.CAL_MOVING_OUT ? "sarcastic" : "disgusted";
      cGest = "none";
      cLookX = 0;
    }
  }

  // =========================================================================
  // 3. JACK — Slim, nervous, impulsive, physical-comedy powerhouse
  // =========================================================================
  let jx = sofaJ[0];
  let jy = 0;
  let jz = sofaJ[2];
  let jGrounded = false;
  let jView: BobView = "front";
  let jMirror = false;
  let jLoc: LocomotionClipId = "stand_idle";
  let jLocStart = 0;
  let jSit: SittingClipId | null = "sit_sofa";
  let jSitStart = 0;
  let jGest: GestureClipId = "none";
  let jGestStart = 0;
  let jInt: InteractionClipId = "none";
  let jIntStart = 0;
  let jIntDur = 36;
  let jExpr: ExpressionClipId = "smiling";
  let jLookX = -0.35;
  let jLookY = 0;

  if (f < EV.JACK_STANDS) {
    // Scene 1: Sitting on right side of sofa, joking with Bob, then getting hungry
    jSit = "sit_sofa";
    if (f >= 270 && f <= 355) {
      jExpr = "smirking";
      jGest = "talk_gestures";
      jLookX = -0.6;
    } else if (f >= 630) {
      jExpr = "excited";
      jGest = "raise_both_hands";
      jLookX = -0.4;
    } else {
      jExpr = "smiling";
      jLookX = speaker === "bob" ? -0.65 : -0.3;
    }
  } else if (f < EV.S1_END) {
    // Stands up eagerly right before walking to kitchen
    jSit = null;
    jGrounded = true;
    jx = lerp(sofaJ[0], -0.45, glide((f - EV.JACK_STANDS) / 36));
    jz = lerp(sofaJ[2], -1.45, glide((f - EV.JACK_STANDS) / 36));
    jView = "threeQuarter";
    jExpr = "smiling";
    jLookX = -0.5;
  } else if (f < EV.JACK_WALKS_KITCHEN_END) {
    // Walks naturally through the connected archway into the Modern Kitchen!
    jSit = null;
    jGrounded = true;
    const u = glide((f - EV.S1_END) / (EV.JACK_WALKS_KITCHEN_END - EV.S1_END));
    jx = lerp(-0.45, APARTMENT_ANCHORS.kitchenStandPos[0], u);
    jz = lerp(-1.45, APARTMENT_ANCHORS.kitchenStandPos[2], u);
    jLoc = "walk_right";
    jLocStart = EV.S1_END;
    jView = "side";
    jExpr = "smiling";
  } else if (f < EV.ALARM_BLAST) {
    // Scene 2 in Kitchen: Opens microwave, puts popcorn in, presses buttons -> WRONG button -> smoke -> WHAT?!
    jSit = null;
    jGrounded = true;
    jx = APARTMENT_ANCHORS.kitchenStandPos[0];
    jz = APARTMENT_ANCHORS.kitchenStandPos[2];
    if (f < EV.MW_CLOSE) {
      jView = "threeQuarter";
      jInt = "interact_open_door";
      jIntStart = EV.MW_OPEN;
      jIntDur = 34;
      jExpr = "smiling";
    } else if (f < EV.MW_WRONG_BTN) {
      jView = "threeQuarter";
      jGest = f < 1090 ? "press_buttons" : "thumbs_up";
      jExpr = "smiling";
    } else if (f < 1315) {
      // Presses wrong button!
      jView = "threeQuarter";
      jGest = "press_buttons";
      jGestStart = EV.MW_WRONG_BTN;
      jExpr = "surprised";
    } else if (f < EV.SMOKE_START) {
      jView = "front";
      jExpr = "confused";
      jGest = "scratch_head";
      jLookX = -0.35;
    } else {
      jView = "front";
      jExpr = f >= 1580 ? "shocked" : "worried";
      jGest = f >= 1580 ? "panic_flail" : "nervous_fidget";
    }
  } else if (f < EV.S3_START) {
    // Alarm Blast! Freezes in total shock right beside Cal & Bob
    jSit = null;
    jGrounded = true;
    const uDash = glide((f - EV.ALARM_BLAST) / 14);
    jx = lerp(APARTMENT_ANCHORS.kitchenStandPos[0], 0.52, uDash);
    jz = lerp(APARTMENT_ANCHORS.kitchenStandPos[2], -1.42, uDash);
    jView = "front";
    jExpr = "shocked";
    jGest = "freeze_shock";
    jLookY = -0.5;
  } else if (f < 2145) {
    // Scene 3a: Jack PANICS and runs back and forth flailing ("WE'RE GOING TO DIE!" / "IT'S SCREAMING AT US!")
    jSit = null;
    jGrounded = true;
    const pace = Math.sin(((f - EV.S3_START) / 48) * Math.PI * 2);
    jx = 0.65 + pace * 0.72;
    jz = -1.25 + Math.cos(((f - EV.S3_START) / 48) * Math.PI * 2) * 0.25;
    jLoc = "run";
    jLocStart = EV.S3_START;
    jView = "side";
    jMirror = Math.cos(((f - EV.S3_START) / 48) * Math.PI * 2) < 0;
    jExpr = "scared";
    jGest = "panic_flail";
    jGestStart = EV.S3_START;
  } else if (f < EV.S4_START) {
    // Scene 3b: Nervous fidgeting watching Bob climb chair ("Do you even know how?")
    jSit = null;
    jGrounded = true;
    jx = 0.88;
    jz = -1.18;
    jView = "threeQuarter";
    jMirror = true;
    jExpr = f >= 2635 && f <= 2705 ? "confused" : "worried";
    jGest = f >= 2635 && f <= 2705 ? "shrug" : "nervous_fidget";
    jLookX = -0.55;
    jLookY = f >= EV.BOB_ON_CHAIR ? -0.45 : 0;
  } else if (f < EV.PILLOW_BONK) {
    // Scene 4a: Cringing as Cal swings broom ("Don't hit it!"), then watching Bob throw pillow
    jSit = null;
    jGrounded = true;
    jx = 0.92;
    jz = -1.12;
    jView = "front";
    if (f >= 3060 && f <= 3160) {
      jExpr = f >= EV.BROOM_BANG ? "shocked" : "scared";
      jGest = f >= EV.BROOM_BANG ? "cover_face" : "raise_both_hands";
    } else {
      jExpr = "worried";
      jGest = "nervous_fidget";
      jLookX = -0.6;
      jLookY = -0.35;
    }
  } else if (f < EV.S5_START) {
    // Scene 4b: Bursts out laughing at Bob wearing a pillow! ("HAHAHA!" / "You're wearing a pillow.")
    jSit = null;
    jGrounded = true;
    jx = 0.72;
    jz = -1.18;
    jView = "front";
    jExpr = f >= 3465 && f <= 3540 ? "laughing" : "smiling";
    jGest = f >= 3650 ? "point" : "excited_hands";
    jLookX = -0.65;
  } else if (f < EV.S6_START) {
    // Scene 5: Lightbulb idea! Grabs smartphone frantically -> looks toward kitchen -> "Oh."
    jSit = null;
    jGrounded = true;
    jx = 0.82;
    jz = -1.18;
    if (f < EV.JACK_PHONE_UP) {
      jView = "front";
      jExpr = "excited";
      jGest = "raise_both_hands";
    } else if (f < EV.JACK_LOOKS_KITCHEN) {
      jView = "front";
      jExpr = f >= 4200 ? "confused" : "scared";
      jGest = "use_phone";
      jGestStart = EV.JACK_PHONE_UP;
    } else if (f < 4380) {
      // Turns toward kitchen & sees it's just burnt popcorn ("Oh.")
      jView = "threeQuarter";
      jMirror = false;
      jExpr = f >= 4340 ? "embarrassed" : "surprised";
      jGest = "none";
      jLookX = 0.75;
    } else {
      jView = "front";
      jExpr = "embarrassed";
      jGest = "scratch_head";
      jLookX = -0.45;
    }
  } else if (f < EV.ALARM_STOP) {
    // Scene 6a: Runs into kitchen area waving kitchen towel wildly to clear smoke!
    jSit = null;
    jGrounded = true;
    const uRun = glide((f - EV.S6_START) / 45);
    jx = lerp(0.82, 1.92, uRun);
    jz = lerp(-1.18, -1.62, uRun);
    jView = uRun < 0.85 ? "side" : "front";
    jLoc = uRun < 0.85 ? "walk_fast" : "stand_idle";
    jExpr = "worried";
    jGest = f >= EV.TOWEL_START ? "towel_wave" : "none";
    jGestStart = EV.TOWEL_START;
  } else {
    // Scene 6b: Walks back to living room, relieved ("We survived."), excited for pizza, then stunned ("HOW LONG AGO?!")
    jSit = null;
    jGrounded = true;
    const uRet = glide((f - EV.ALARM_STOP) / 55);
    jx = lerp(1.92, 0.72, uRet);
    jz = lerp(-1.62, -1.25, uRet);
    jLoc = uRet < 0.9 ? "walk_left" : "stand_idle";
    jView = uRet < 0.9 ? "side" : "front";
    jMirror = uRet < 0.9;
    if (f < 5240) {
      jExpr = "smiling";
      jGest = "raise_both_hands";
    } else if (f < 5550) {
      jExpr = f >= 5480 ? "excited" : "smiling";
      jGest = f >= 5480 ? "talk_gestures" : "none";
      jLookX = -0.6;
    } else if (f < 5800) {
      jExpr = "neutral";
      jLookX = -0.65;
    } else if (f < 6120) {
      jExpr = "confused";
      jGest = f >= 5800 && f <= 5895 ? "point" : "scratch_head";
      jLookX = -0.7;
    } else if (f < 6260) {
      jExpr = f >= 6180 ? "shocked" : "suspicious";
      jGest = f >= 6180 ? "raise_both_hands" : "none";
      jLookX = -0.75;
    } else {
      jExpr = "shocked";
      jGest = "cover_face";
      jLookX = -0.65;
    }
  }

  // Add subtle comic reactions on key punctuation beats
  const bobReaction =
    f >= EV.ALARM_BLAST && f < EV.FREEZE_END
      ? "shockLines"
      : f >= 2770 && f < 2880
        ? "question"
        : f >= EV.PILLOW_BONK && f < EV.PILLOW_BONK + 28
          ? "shockLines"
          : f >= 6290 && f < 6440
            ? "sweat"
            : undefined;
  const calReaction =
    f >= EV.ALARM_BLAST && f < EV.FREEZE_END
      ? "shockLines"
      : f >= 4552 && f < 4620
        ? "anger"
        : f >= 3210 && f < 3280
          ? "sweat"
          : undefined;
  const jackReaction =
    f >= EV.ALARM_BLAST && f < EV.FREEZE_END
      ? "shockLines"
      : f >= EV.JACK_IDEA && f < 3850
        ? "idea"
        : f >= 1925 && f < 2145
          ? "sweat"
          : f >= 6180 && f < 6260
            ? "shockLines"
            : undefined;

  const makeReq = (
    castId: CastId,
    view: BobView,
    mirror: boolean,
    sit: SittingClipId | null,
    sitStart: number,
    loc: LocomotionClipId,
    locStart: number,
    gest: GestureClipId,
    gestStart: number,
    inter: InteractionClipId,
    intStart: number,
    intDur: number,
    expr: ExpressionClipId,
    blink: number,
    lookX: number,
    lookY: number,
    lip: ReturnType<typeof lipSyncFromWords>,
    scale: number,
    reaction?: "sweat" | "anger" | "shockLines" | "question" | "sparkle" | "zzz" | "idea"
  ): BobRigRequest => ({
    castId,
    frame: f,
    fps: FPS,
    view,
    mirror,
    scale,
    ...(sit
      ? {
          sitting: {
            clip: sit,
            furniture: FURNITURE_PRESETS.sofa,
            furnitureType: "sofa",
            view,
            mirror,
            startFrame: sitStart,
          },
        }
      : {
          locomotion: {
            clip: loc,
            startFrame: locStart,
            direction: mirror ? "left" : "right",
          },
        }),
    ...(inter !== "none"
      ? {
          interaction: {
            clip: inter,
            startFrame: intStart,
            durationFrames: intDur,
          },
        }
      : gest !== "none"
        ? {
            gesture: {
              clip: gest,
              startFrame: gestStart,
              hand: "both",
            },
          }
        : {}),
    expression: {
      clip: expr,
      blink,
      lookX,
      lookY,
      ...(reaction ? { reaction, reactionPhase: (t * 1.6) % 1 } : {}),
    },
    lipSync: lip,
  });

  return {
    bob: {
      castId: "bob",
      x: bx,
      y: by,
      z: bz,
      scale: MAIN_CAST_SCALES.bob,
      grounded: bGrounded,
      req: makeReq("bob", bView, bMirror, bSit, bSitStart, bLoc, bLocStart, bGest, bGestStart, bInt, bIntStart, bIntDur, bExpr, bobBlink, bLookX, bLookY, bobLip, MAIN_CAST_SCALES.bob, bobReaction),
    },
    cal: {
      castId: "cal",
      x: cx,
      y: cy,
      z: cz,
      scale: MAIN_CAST_SCALES.cal,
      grounded: cGrounded,
      req: makeReq("cal", cView, cMirror, cSit, cSitStart, cLoc, cLocStart, cGest, cGestStart, cInt, cIntStart, cIntDur, cExpr, calBlink, cLookX, cLookY, calLip, MAIN_CAST_SCALES.cal, calReaction),
    },
    jack: {
      castId: "jack",
      x: jx,
      y: jy,
      z: jz,
      scale: MAIN_CAST_SCALES.jack,
      grounded: jGrounded,
      req: makeReq("jack", jView, jMirror, jSit, jSitStart, jLoc, jLocStart, jGest, jGestStart, jInt, jIntStart, jIntDur, jExpr, jackBlink, jLookX, jLookY, jackLip, MAIN_CAST_SCALES.jack, jackReaction),
    },
  };
}

/**
 * Motivated sitcom cinematography across all 6 scenes:
 * Wide establishing, medium 2/3-shots, OTS, reaction close-ups, and comedic prop inserts.
 */
export function evaluateCamera(f: number, actors: Record<CastId, ActorPlan>): CameraPlan {
  const t = f / FPS;
  const B = actors.bob;
  const C = actors.cal;
  const J = actors.jack;

  // Helper for crisp 9:16 single-character reaction close-up
  const cuOn = (a: ActorPlan, yOff = 1.08, h = 1.08, fov = 34, dx = 0): CameraPlan => {
    const fr = frameSubjects9x16(
      [{ pos: [a.x + dx, a.y + yOff, a.z], radius: 0.44, height: h }],
      { fov, horizontalFill: 0.72, verticalCenter: 0.46, elevationDeg: 2 }
    );
    return { pos: fr.pos, look: fr.look, fov: fr.fov, roll: 0, focusPoint: fr.focusPoint, cInf: DOF_PRESETS.CLOSEUP };
  };

  // Helper for crisp 9:16 multi-character framing
  const groupShot = (list: ActorPlan[], fov = 40, fill = 0.78, vCenter = 0.48, elev = 4, cInf: number = DOF_PRESETS.MILD): CameraPlan => {
    const fr = frameSubjects9x16(
      list.map((a) => ({ pos: [a.x, a.y, a.z], radius: 0.48, height: 2.0 * a.scale })),
      { fov, horizontalFill: fill, verticalCenter: vCenter, elevationDeg: elev }
    );
    return { pos: fr.pos, look: fr.look, fov: fr.fov, roll: 0, focusPoint: fr.focusPoint, cInf };
  };

  let cam: CameraPlan;

  // ---- SCENE 1: THE PEACEFUL AFTERNOON (0..918) ----
  if (f < 268) {
    // Gentle sunlit establishing dolly into the 3 friends on the living room sofa
    const u = glide(f / 220);
    const wide = groupShot([B, C, J], 42, 0.80, 0.48, 5, DOF_PRESETS.MILD);
    cam = {
      pos: lerp3([-1.35, 1.85, 3.55], [wide.pos[0], wide.pos[1], Math.min(3.55, wide.pos[2])], u),
      look: lerp3([-1.75, 1.15, -2.1], wide.look, u),
      fov: 42 - 2 * u,
      roll: 0,
      focusPoint: [-1.85, 1.05, -2.18],
      cInf: DOF_PRESETS.MILD,
    };
  } else if (f < 360) {
    // Medium 2-shot on Jack & Cal
    cam = groupShot([C, J], 38, 0.76, 0.46, 3, DOF_PRESETS.MEDIUM);
  } else if (f < 420) {
    // Bob defensive CU ("That was an experiment.")
    cam = cuOn(B, 0.92, 1.05, 34);
  } else if (f < 495) {
    // Cal deadpan CU ("You left the tap running.")
    cam = cuOn(C, 0.98, 1.12, 34);
  } else if (f < 625) {
    // Bob smug CU ("Exactly. Water pressure experiment.")
    cam = cuOn(B, 0.92, 1.05, 33);
  } else if (f < 735) {
    // Medium on Jack standing up ("Anyone want popcorn?")
    cam = cuOn(J, 0.96, 1.28, 36);
  } else if (f < 845) {
    // Bob confident CU ("What could possibly go wrong?")
    cam = cuOn(B, 0.92, 1.05, 34);
  } else if (f < EV.S1_END) {
    // Cal weary glare CU ("Every time you say that, something goes wrong.")
    cam = cuOn(C, 0.98, 1.12, 33);

  // ---- SCENE 2: THE ACCIDENT (918..1875) ----
  } else if (f < 1015) {
    // Wide connected-apartment tracking shot following Jack walking from living room into kitchen!
    const u = glide((f - EV.S1_END) / 95);
    cam = {
      pos: lerp3([-0.2, 1.62, 3.15], [1.95, 1.56, 2.45], u),
      look: lerp3([J.x, 1.15, J.z], [2.45, 1.18, -2.45], u),
      fov: 42,
      roll: 0,
      focusPoint: [J.x, 1.15, J.z],
      cInf: DOF_PRESETS.MILD,
    };
  } else if (f < 1095) {
    // Medium kitchen shot: Jack putting popcorn in microwave ("Two minutes. Perfect.")
    cam = {
      pos: [1.75, 1.48, 0.45],
      look: [2.45, 1.18, -2.55],
      fov: 38,
      roll: 0,
      focusPoint: [2.45, 1.12, -2.65],
      cInf: DOF_PRESETS.MEDIUM,
    };
  } else if (f < 1250) {
    // Cut back to Living Room sofa: Bob shouts "Make mine extra buttery." + Cal deadpan reply
    cam = groupShot([B, C], 38, 0.76, 0.46, 3, DOF_PRESETS.MEDIUM);
  } else if (f < 1318) {
    // Tight Microwave Insert! Wrong button pressed + ominous glow begins!
    const sp = springPush(f, EV.MW_WRONG_BTN, 14, 0.06);
    cam = {
      pos: lerp3([2.65, 1.24, -1.35], [2.52, 1.14, -1.88], sp),
      look: [2.45, 1.08, -2.92],
      fov: 32,
      roll: 0,
      focusPoint: [2.45, 1.08, -2.92],
      cInf: DOF_PRESETS.EXTREME,
    };
  } else if (f < 1392) {
    // Jack squinting at buzzing microwave ("Wait. Why is it making that sound?")
    cam = cuOn(J, 1.05, 1.15, 35, 0.12);
  } else if (f < 1468) {
    // Bob blissfully relaxed on sofa ("That's the sound of deliciousness.")
    cam = cuOn(B, 0.92, 1.05, 34);
  } else if (f < 1530) {
    // Dramatic smoking microwave wide kitchen reveal!
    cam = {
      pos: [1.65, 1.52, 0.65],
      look: [2.45, 1.32, -2.68],
      fov: 40,
      roll: 0,
      focusPoint: [2.45, 1.25, -2.85],
      cInf: DOF_PRESETS.MEDIUM,
    };
  } else if (f < 1580) {
    // Cal jumps up shouting "JACK! SMOKE!"
    cam = cuOn(C, 1.08, 1.18, 35);
  } else if (f < 1615) {
    // Jack startled "WHAT?!"
    cam = cuOn(J, 1.08, 1.08, 33);
  } else if (f < EV.ALARM_BLAST) {
    // Bob overly calm ("Relax. It's probably steam.")
    cam = cuOn(B, 0.92, 1.05, 34);
  } else if (f < 1742) {
    // SNAP INSERT onto Ceiling Smoke Detector flashing bright crimson red!
    const sp = springPush(f, EV.ALARM_BLAST, 10, 0.08);
    cam = {
      pos: lerp3([-0.45, 2.05, 0.65], [-0.45, 2.48, -0.15], sp),
      look: [-0.45, 3.16, -1.45],
      fov: 34,
      roll: 0.02,
      focusPoint: [-0.45, 3.16, -1.45],
      cInf: DOF_PRESETS.CLOSEUP,
    };
  } else if (f < EV.FREEZE_END) {
    // Wide shot of ALL THREE frozen simultaneously in red alarm glow!
    cam = groupShot([B, C, J], 44, 0.86, 0.48, 3, DOF_PRESETS.MILD);
  } else if (f < EV.S3_START) {
    // Tight deadpan CU on Bob: "...That's new."
    cam = cuOn(B, 1.05, 1.05, 32);

  // ---- SCENE 3: THE EMERGENCY MEETING (1875..2886) ----
  } else if (f < 1972) {
    // Wide chaotic living room with flashing red strobe as Jack sprints & screams!
    cam = {
      pos: [-0.45, 1.58, 3.25],
      look: [-0.45, 1.22, -1.25],
      fov: 43,
      roll: 0,
      focusPoint: [-0.45, 1.2, -1.25],
      cInf: DOF_PRESETS.MILD,
    };
  } else if (f < 2080) {
    // Cal firm medium shot ("Nobody's dying. It's just an alarm.")
    cam = cuOn(C, 1.10, 1.18, 35);
  } else if (f < 2135) {
    // Jack frantic CU ("IT'S SCREAMING AT US!")
    cam = cuOn(J, 1.05, 1.12, 34);
  } else if (f < 2290) {
    // Heroic low-angle push on Bob ("Okay, everybody stay calm. I'm the leader here.")
    const u = glide((f - 2135) / 140);
    const base = cuOn(B, 1.02, 1.15, 36);
    cam = { ...base, pos: lerp3([base.pos[0], base.pos[1] - 0.16, base.pos[2] + 0.3], [base.pos[0], base.pos[1] - 0.22, base.pos[2] - 0.15], u) };
  } else if (f < 2340) {
    // Cal skeptical CU ("Since when?")
    cam = cuOn(C, 1.10, 1.14, 34);
  } else if (f < EV.BOB_CHAIR_START) {
    // Bob smug CU ("Since nobody else volunteered.")
    cam = cuOn(B, 1.05, 1.08, 34);
  } else if (f < 2635) {
    // Physical comedy wide shot: Bob puts chair under alarm, climbs up proudly & reaches for ceiling!
    cam = {
      pos: [-0.35, 1.62, 2.75],
      look: [-0.45, 1.72, -1.45],
      fov: 44,
      roll: 0,
      focusPoint: [-0.45, 1.65, -1.45],
      cInf: DOF_PRESETS.MILD,
    };
  } else if (f < EV.BOB_STARE_ALARM) {
    // Jack looking up anxiously ("Do you even know how?")
    cam = cuOn(J, 1.05, 1.14, 35);
  } else if (f < EV.S4_START) {
    // Comedic high-angle / tight reaction on Bob on chair staring blankly up ("...Where's the off button?")
    cam = cuOn(B, 1.18, 1.10, 34);

  // ---- SCENE 4: THREE GENIUSES, ONE ALARM (2886..3768) ----
  } else if (f < 3005) {
    // Cal strides in grabbing the broom ("Move. I'll handle it.")
    cam = {
      pos: [-0.15, 1.56, 2.85],
      look: [C.x * 0.6 - 0.2, 1.35, -1.55],
      fov: 42,
      roll: 0,
      focusPoint: [C.x, 1.25, C.z],
      cInf: DOF_PRESETS.MILD,
    };
  } else if (f < 3088) {
    // Wide ceiling-inclusive shot as Cal aims broom at alarm ("Don't hit it!")
    cam = {
      pos: [-0.35, 1.65, 2.95],
      look: [-0.45, 1.85, -1.45],
      fov: 44,
      roll: 0,
      focusPoint: [-0.45, 1.85, -1.45],
      cInf: DOF_PRESETS.MILD,
    };
  } else if (f < 3205) {
    // Dynamic shot for Cal's "I'm not hitting it." -> BANG! against smoke detector!
    const u = glide((f - 3120) / 20);
    cam = {
      pos: lerp3([-0.25, 1.65, 2.65], [-0.35, 2.05, 1.75], u),
      look: lerp3([-0.45, 1.85, -1.45], [-0.45, 2.85, -1.45], u),
      fov: 42,
      roll: 0,
      focusPoint: [-0.45, 2.55, -1.45],
      cInf: DOF_PRESETS.MEDIUM,
    };
  } else if (f < 3285) {
    // Cal deflated CU ("Okay. That didn't work.")
    cam = cuOn(C, 1.12, 1.14, 34);
  } else if (f < EV.BOB_PILLOW_GRAB) {
    // Bob pompous CU ("Let me try something more intelligent.")
    cam = cuOn(B, 1.06, 1.10, 34);
  } else if (f < 3465) {
    // Full vertical physical-comedy wide shot: Bob throws pillow up -> bounces ceiling -> BONKS Bob's head!
    cam = {
      pos: [-0.65, 1.68, 3.05],
      look: [-0.85, 1.78, -1.35],
      fov: 45,
      roll: 0,
      focusPoint: [B.x, 1.55, B.z],
      cInf: DOF_PRESETS.MILD,
    };
  } else if (f < 3512) {
    // Jack cracking up ("HAHAHA!")
    cam = cuOn(J, 1.08, 1.10, 34);
  } else if (f < 3648) {
    // Dead-serious CU on Bob WITH THE PILLOW ON HIS HEAD ("Nobody laugh. This is a serious operation.")
    cam = cuOn(B, 1.18, 1.18, 35);
  } else if (f < 3704) {
    // Jack pointing & giggling ("You're wearing a pillow.")
    cam = cuOn(J, 1.08, 1.12, 35);
  } else if (f < EV.S5_START) {
    // Heroic stoic CU on Bob still wearing pillow ("Tactical protection.")
    cam = cuOn(B, 1.18, 1.14, 33);

  // ---- SCENE 5: JACK'S BRILLIANT IDEA (3768..4704) ----
  } else if (f < 3855) {
    // Jack lightbulb eureka CU ("I have an idea!")
    cam = cuOn(J, 1.10, 1.15, 35);
  } else if (f < 3910) {
    // Cal exhausted CU ("Please don't.")
    cam = cuOn(C, 1.12, 1.12, 34);
  } else if (f < 3972) {
    // Jack grabs phone ("I'll call the fire department!")
    cam = cuOn(J, 1.06, 1.22, 36);
  } else if (f < 4075) {
    // Bob casually approving CU ("That's actually reasonable.")
    cam = cuOn(B, 1.08, 1.10, 34);
  } else if (f < 4195) {
    // Medium 2-shot: Cal stepping in to stop Jack ("Wait! There's no fire...")
    cam = groupShot([C, J], 38, 0.78, 0.47, 3, DOF_PRESETS.MEDIUM);
  } else if (f < 4242) {
    // Jack skeptical CU ("How do you know?")
    cam = cuOn(J, 1.08, 1.10, 34);
  } else if (f < EV.JACK_LOOKS_KITCHEN) {
    // Cal exasperated pointing toward kitchen ("Because I can see the microwave!")
    cam = cuOn(C, 1.10, 1.18, 35);
  } else if (f < 4368) {
    // OTS / wide sightline past Jack straight into the kitchen microwave ("Oh.")
    cam = {
      pos: [0.25, 1.50, 1.25],
      look: [2.25, 1.18, -2.55],
      fov: 40,
      roll: 0,
      focusPoint: [2.45, 1.15, -2.85],
      cInf: DOF_PRESETS.MEDIUM,
    };
  } else if (f < 4435) {
    // Tight comic shot of the tiny lone puff of smoke drifting out of the kitchen!
    cam = {
      pos: [1.35, 1.48, 0.85],
      look: [2.20, 1.38, -2.45],
      fov: 38,
      roll: 0,
      focusPoint: [2.20, 1.38, -2.45],
      cInf: DOF_PRESETS.CLOSEUP,
    };
  } else if (f < 4552) {
    // Bob philosophical CU ("Well, technically, there is fire somewhere.")
    cam = cuOn(B, 1.08, 1.10, 34);
  } else if (f < 4614) {
    // Cal snapping CU ("There is no fire!")
    cam = cuOn(C, 1.10, 1.12, 33);
  } else if (f < EV.S6_START) {
    // Bob stubbornly insisting CU ("There's definitely a fire in that popcorn.")
    cam = cuOn(B, 1.08, 1.10, 34);

  // ---- SCENE 6: THE SOLUTION & FINALE (4704..6594) ----
  } else if (f < 4832) {
    // Wide kitchen action shot: Cal switches off microwave & slides open kitchen window while Jack waves towel!
    const u = glide((f - EV.S6_START) / 110);
    cam = {
      pos: lerp3([2.45, 1.62, 3.68], [2.88, 1.62, 3.68], u),
      look: lerp3([2.65, 1.32, -2.15], [2.88, 1.42, -2.25], u),
      fov: 45,
      roll: 0,
      focusPoint: [2.85, 1.35, -2.15],
      cInf: DOF_PRESETS.MILD,
    };
  } else if (f < 4952) {
    // Bob proudly taking credit ("See? I told you I had everything under control.")
    cam = cuOn(B, 1.08, 1.12, 35);
  } else if (f < 5022) {
    // Cal ice-cold glare ("You threw a pillow at the ceiling.")
    cam = cuOn(C, 1.10, 1.12, 34);
  } else if (f < 5090) {
    // Bob cool deadpan ("Psychological warfare.")
    cam = cuOn(B, 1.08, 1.08, 33);
  } else if (f < 5185) {
    // Calm shot of ceiling smoke detector LED turning green + smoke vanishing into sweet silence!
    cam = {
      pos: [-0.45, 2.02, 1.15],
      look: [-0.45, 2.85, -1.45],
      fov: 40,
      roll: 0,
      focusPoint: [-0.45, 3.16, -1.45],
      cInf: DOF_PRESETS.MEDIUM,
    };
  } else if (f < 5370) {
    // Warm sunlit medium 3-shot ("We survived." / "We survived making popcorn.")
    cam = groupShot([B, C, J], 40, 0.80, 0.48, 3, DOF_PRESETS.MILD);
  } else if (f < 5580) {
    // Medium 2-shot Bob & Jack ("Gentlemen, I think we deserve a reward." / "Pizza.")
    cam = groupShot([B, C, J], 38, 0.82, 0.48, 3, DOF_PRESETS.MILD);
  } else if (f < 5680) {
    // Cal stern ban CU ("No. You're not allowed near the kitchen anymore.")
    cam = cuOn(C, 1.10, 1.12, 34);
  } else if (f < 5800) {
    // Bob breezy pulling out smartphone ("Fine. I'll order it.")
    cam = cuOn(B, 1.06, 1.16, 35);
  } else if (f < 5902) {
    // Jack squinting suspiciously ("Wait... did you order pizza yesterday?")
    cam = cuOn(J, 1.08, 1.12, 34);
  } else if (f < 5940) {
    // Bob completely casual ("Yes.")
    cam = cuOn(B, 1.08, 1.08, 33);
  } else if (f < 6002) {
    // Cal narrowing eyes ("Where is it?")
    cam = cuOn(C, 1.10, 1.10, 33);
  } else if (f < EV.STARE_DOWN) {
    // Bob serene optimistic ("Still coming.")
    cam = cuOn(B, 1.08, 1.08, 33);
  } else if (f < 6180) {
    // Iconic awkward sitcom 2-shot: Cal & Jack both staring in dead silence at Bob!
    cam = groupShot([C, J], 36, 0.78, 0.47, 2, DOF_PRESETS.MEDIUM);
  } else if (f < 6260) {
    // Jack explosive shock CU ("HOW LONG AGO?!")
    cam = cuOn(J, 1.08, 1.06, 32);
  } else if (f < EV.AWKWARD_SILENCE) {
    // Tight awkward CU on Bob sheepishly checking phone ("...Twenty-three hours.")
    cam = cuOn(B, 1.08, 1.06, 32);
  } else if (f < 6485) {
    // Dead silent 3-shot hold — pure sitcom comedic tension!
    cam = groupShot([B, C, J], 40, 0.80, 0.48, 3, DOF_PRESETS.MILD);
  } else {
    // Ultimate slow push-in deadpan CU on Cal: "I'm moving out." -> CUT TO BLACK!
    const u = glide((f - 6485) / 60);
    const base = cuOn(C, 1.14, 1.02, 32);
    cam = {
      ...base,
      pos: lerp3(base.pos, [base.pos[0], base.pos[1], base.pos[2] - 0.28], u),
      fov: 32 - 2 * u,
      cInf: DOF_PRESETS.CLOSEUP,
    };
  }

  // Subtle natural camera breathing + targeted impact shakes ONLY on big physical comedy moments
  const chaosDrift = f >= EV.ALARM_BLAST && f < EV.ALARM_STOP ? 0.012 : 0.004;
  const drift = handheldDrift(t, chaosDrift, chaosDrift * 0.14, 17);
  const drifted = applyDrift(cam, drift);
  const kick = kickAt(t, [
    [EV.ALARM_BLAST / FPS, 1.35],
    [EV.BROOM_BANG / FPS, 1.65],
    [EV.PILLOW_BONK / FPS, 1.45],
    [4556 / FPS, 0.75],
    [6185 / FPS, 0.85],
  ]);
  const kicked = applyKick(drifted, kick);

  return {
    ...cam,
    pos: kicked.pos,
    look: kicked.look,
    roll: kicked.roll,
  };
}
