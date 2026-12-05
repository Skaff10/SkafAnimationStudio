import {
  DOF_PRESETS,
  clamp01,
  lipSyncFromWords,
  springStep,
  type BobCharOpts,
  type BobOutfit,
  type BobReaction,
  type Pen,
  type V3,
  type WordTimingItem,
} from "../../studio";
import {
  type BobRigRequest,
  type ExpressionClipId,
  type GestureClipId,
} from "../../../../../channels/bobsaysso/characters/bob-anim";
import { MAIN_CAST_SCALES } from "../../../../../channels/bobsaysso/characters/mainCast";
import { FF_ANCHORS } from "../../../../../channels/bobsaysso/environments/fastFoodRestaurant";
import {
  CASHIER_OUTFIT,
  DINER_OUTFITS,
} from "../../../../../channels/bobsaysso/characters/fastFoodCast";
import { WORD_TIMINGS } from "../../../../../channels/bobsaysso/episodes/episode-014/audio/audioData";

export const FPS = 30;
export const FAST_FOOD_FRAMES = 1886; // 60.5s audio + 2.3s freeze/stamp tail

export const EV = {
  BOB_WHISPER: 16,
  JACK_NORMAL: 60,
  BOB_WALK: 103,
  CASHIER_GREET: 248,
  GREET_HOLD: 300,
  JACK_ORDER: 329,
  BOB_WHYME: 357,
  JACK_BECAUSE: 385,
  CASHIER_GUYS: 437,
  BOB_BURGERS: 457,
  CASHIER_KIND: 551,
  BOB_KINDOFWHAT: 581,
  CASHIER_BURGER: 627,
  BOB_KINDS: 656,
  MENU_INSERT: 721,
  JACK_PICK: 748,
  CASHIER_COMBO: 799,
  JACK_AWHAT: 846,
  BOB_FOOD: 874,
  CASHIER_DRINK: 932,
  JACK_WATER: 963,
  BOB_WATER: 986,
  CASHIER_ELSE: 1072,
  BOB_NO: 1102,
  CASHIER_NAME: 1159,
  DUO_HOLD: 1205,
  JACK_NAMES: 1239,
  BOB_FUCKED: 1297,
  CASHIER_JUSTORDER: 1379,
  JACK_BATMAN: 1420,
  REGISTER: 1440,
  CASHIER_CALL: 1473,
  DUO_TURN: 1539,
  DINER_INSERT: 1549,
  BOB_DONTMOVE: 1562,
  CASHIER_ORDER: 1696,
  BOB_NOTUS: 1732,
  JACK_WEBATMAN: 1769,
  FREEZE: 1810,
  STAMP: 1816,
} as const;

export const SPEAKER_COLORS: Record<string, string> = {
  bob: "#7DD3FC",
  jack: "#FDE047",
  cashier: "#FF9F68",
};

// ---------------------------------------------------------------------------
// Captions — ASR mishears several lines, so every locked line is re-timed.
// ---------------------------------------------------------------------------
const SCRIPT_CORRECTIONS: Record<string, string> = {
  s1_01_bob_whisper: "Bro, act normal.",
  s1_02_jack_normal: "I AM acting normal!",
  s1_03_bob_walk: "You're walking like you've never been outside.",
  s2_04_cashier_greet: "Hey! What can I get for you?",
  s2_05_jack_order: "You order.",
  s2_06_bob_whyme: "Why me?",
  s2_07_jack_because: "Because you know what to say!",
  s2_08_cashier_guys: "Guys?",
  s2_09_bob_burgers: "YES! Sorry. Two burgers.",
  s2_10_cashier_kind: "What kind?",
  s2_11_bob_kindofwhat: "What kind of what?",
  s2_12_cashier_burger: "Burger.",
  s2_13_bob_kinds: "Bro, there are different kinds?",
  s2_14_jack_pick: "JUST PICK ONE!",
  s2_15_cashier_combo: "Would you like to make that a combo?",
  s3_16_jack_awhat: "A WHAT?!",
  s3_17_bob_food: "No! We're just buying food!",
  s3_18_cashier_drink: "Anything to drink?",
  s3_19_jack_water: "Water.",
  s3_20_bob_water: "Same. Water. Two waters.",
  s3_21_cashier_else: "Anything else?",
  s3_22_bob_no: "No. That's it.",
  s3_23_cashier_name: "Can I get a name for the order?",
  s4_24_jack_names: "Why does he need our names?",
  s4_25_bob_fucked: "Bro... I think we're fucked.",
  s4_26_cashier_justorder: "It's just for the order.",
  s4_27_jack_batman: "Just put Batman.",
  s4_28_cashier_call: "BATMAN! TWO BURGERS!",
  s4_29_bob_dontmove: "Bro... don't move. They're looking at us.",
  s5_30_cashier_orderbatman: "Order for Batman?",
  s5_31_bob_notus: "That's not us.",
  s5_32_jack_webatman: "...We're Batman.",
};

function buildCaptionTimings(): WordTimingItem[] {
  const byLine = new Map<string, WordTimingItem[]>();
  for (const w of WORD_TIMINGS as readonly WordTimingItem[]) {
    const arr = byLine.get(w.line_id);
    if (arr) arr.push(w);
    else byLine.set(w.line_id, [w]);
  }

  const out: WordTimingItem[] = [];
  for (const [lineId, group] of byLine) {
    const text = SCRIPT_CORRECTIONS[lineId];
    if (!text || group.length === 0) {
      out.push(...group);
      continue;
    }
    const words = text.split(/\s+/).filter(Boolean);
    const t0 = group[0].start;
    const t1 = group[group.length - 1].end;
    const weights = words.map((w) => Math.max(2, w.replace(/[^A-Za-z0-9']/g, "").length));
    const total = weights.reduce((a, b) => a + b, 0);
    let cursor = t0;
    const template = group[0];
    words.forEach((word, i) => {
      const dur = ((t1 - t0) * weights[i]) / total;
      const start = cursor;
      const end = i === words.length - 1 ? t1 : cursor + dur;
      cursor = end;
      out.push({
        line_id: lineId,
        shot_id: template.shot_id,
        speaker: template.speaker,
        word,
        start,
        end,
        startFrame: Math.round(start * FPS),
        endFrame: Math.max(Math.round(start * FPS) + 1, Math.round(end * FPS)),
      });
    });
  }
  out.sort((a, b) => a.start - b.start);
  return out;
}

export const CAPTION_WORDS = buildCaptionTimings();

// ---------------------------------------------------------------------------
// Acting plans
// ---------------------------------------------------------------------------
type CastId = "bob" | "jack";

interface Beat {
  expr: ExpressionClipId;
  gest: GestureClipId;
  lookX: number;
  reaction?: BobReaction;
}

export interface ActorPlan {
  id: CastId;
  x: number;
  y: number;
  z: number;
  scale: number;
  grounded: boolean;
  req: BobRigRequest;
}

const BONE = {
  bob: { blinkPhase: 4, reactPhase: 0.11 },
  jack: { blinkPhase: 39, reactPhase: 0.47 },
} as const;

/** Heavy-lidded baked blink: lids sit at 0.5, full close every ~104 frames. */
function bakedBlink(f: number, phase: number, period = 104, length = 7): number {
  const local = (((f + phase) % period) + period) % period;
  if (local < length) return 1;
  return 0.5;
}

function beatFor(id: CastId, f: number): Beat {
  if (id === "bob") {
    if (f < EV.BOB_WALK) return { expr: "baked", gest: "none", lookX: 0.35 };
    if (f < EV.CASHIER_GREET) return { expr: "smirking", gest: "none", lookX: 0.42 };
    if (f < EV.GREET_HOLD) return { expr: "baked", gest: "none", lookX: 0.7, reaction: "sweat" };
    if (f < EV.JACK_ORDER) return { expr: "worried", gest: "none", lookX: 0.55, reaction: "sweat" };
    if (f < EV.BOB_WHYME) return { expr: "worried", gest: "none", lookX: 0.9 };
    if (f < EV.JACK_BECAUSE) return { expr: "worried", gest: "point", lookX: 0.8 };
    if (f < EV.CASHIER_GUYS) return { expr: "scared", gest: "none", lookX: 0.55 };
    if (f < EV.BOB_BURGERS) return { expr: "scared", gest: "none", lookX: 0.7 };
    if (f < EV.CASHIER_KIND) return { expr: "shocked", gest: "raise_both_hands", lookX: 0.8 };
    if (f < EV.BOB_KINDOFWHAT) return { expr: "worried", gest: "none", lookX: 0.8 };
    if (f < EV.CASHIER_BURGER) return { expr: "confused", gest: "shrug", lookX: 0.7 };
    if (f < EV.BOB_KINDS) return { expr: "confused", gest: "none", lookX: 0.8 };
    if (f < EV.JACK_PICK) return { expr: "shocked", gest: "none", lookX: 0.9 };
    if (f < EV.CASHIER_COMBO) return { expr: "scared", gest: "none", lookX: 0.55 };
    if (f < EV.JACK_AWHAT) return { expr: "worried", gest: "none", lookX: 0.7 };
    if (f < EV.BOB_FOOD) return { expr: "shocked", gest: "none", lookX: 0.7 };
    if (f < EV.CASHIER_DRINK) return { expr: "scared", gest: "raise_both_hands", lookX: 0.8 };
    if (f < EV.JACK_WATER) return { expr: "worried", gest: "none", lookX: 0.8 };
    if (f < EV.BOB_WATER) return { expr: "worried", gest: "none", lookX: 0.6 };
    if (f < EV.CASHIER_ELSE) return { expr: "worried", gest: "talk_gestures", lookX: 0.7 };
    if (f < EV.BOB_NO) return { expr: "worried", gest: "none", lookX: 0.7 };
    if (f < EV.CASHIER_NAME) return { expr: "worried", gest: "none", lookX: 0.7 };
    if (f < EV.DUO_HOLD) return { expr: "confused", gest: "none", lookX: 0.8 };
    if (f < EV.JACK_NAMES) return { expr: "scared", gest: "none", lookX: 0.55, reaction: "sweat" };
    if (f < EV.BOB_FUCKED) return { expr: "scared", gest: "none", lookX: 0.35 };
    if (f < EV.CASHIER_JUSTORDER) return { expr: "scared", gest: "freeze_shock", lookX: 0.45, reaction: "sweat" };
    if (f < EV.JACK_BATMAN) return { expr: "scared", gest: "none", lookX: 0.6 };
    if (f < EV.REGISTER) return { expr: "scared", gest: "none", lookX: 0.55 };
    if (f < EV.CASHIER_CALL) return { expr: "worried", gest: "none", lookX: 0.5 };
    if (f < EV.DUO_TURN) return { expr: "shocked", gest: "none", lookX: 0.8, reaction: "shockLines" };
    if (f < EV.BOB_DONTMOVE) return { expr: "shocked", gest: "none", lookX: 0.8, reaction: "shockLines" };
    if (f < EV.CASHIER_ORDER) return { expr: "scared", gest: "none", lookX: 0.65, reaction: "sweat" };
    if (f < EV.BOB_NOTUS) return { expr: "scared", gest: "none", lookX: 0.8 };
    return { expr: "scared", gest: "none", lookX: 0.6 };
  }

  if (f < EV.BOB_WALK) return { expr: f < EV.JACK_NORMAL ? "baked" : "worried", gest: f < EV.JACK_NORMAL ? "none" : "talk_gestures", lookX: 0.4 };
  if (f < EV.CASHIER_GREET) return { expr: "worried", gest: "none", lookX: 0.5 };
  if (f < EV.GREET_HOLD) return { expr: "baked", gest: "none", lookX: 0.8, reaction: "sweat" };
  if (f < EV.JACK_ORDER) return { expr: "worried", gest: "none", lookX: 0.7 };
  if (f < EV.BOB_WHYME) return { expr: "worried", gest: "point", lookX: -0.6 };
  if (f < EV.JACK_BECAUSE) return { expr: "worried", gest: "none", lookX: -0.2 };
  if (f < EV.CASHIER_GUYS) return { expr: "angry", gest: "frustrated_hands", lookX: 0.3 };
  if (f < EV.BOB_BURGERS) return { expr: "worried", gest: "none", lookX: 0.7 };
  if (f < EV.CASHIER_KIND) return { expr: "worried", gest: "none", lookX: 0.7 };
  if (f < EV.BOB_KINDOFWHAT) return { expr: "worried", gest: "none", lookX: 0.7 };
  if (f < EV.CASHIER_BURGER) return { expr: "confused", gest: "none", lookX: 0.6 };
  if (f < EV.BOB_KINDS) return { expr: "worried", gest: "none", lookX: 0.7 };
  if (f < EV.JACK_PICK) return { expr: "confused", gest: "none", lookX: 0.4 };
  if (f < EV.CASHIER_COMBO) return { expr: "angry", gest: "panic_flail", lookX: 0.3 };
  if (f < EV.JACK_AWHAT) return { expr: "worried", gest: "none", lookX: 0.7 };
  if (f < EV.BOB_FOOD) return { expr: "shocked", gest: "panic_flail", lookX: 0.8 };
  if (f < EV.CASHIER_DRINK) return { expr: "scared", gest: "none", lookX: 0.6 };
  if (f < EV.JACK_WATER) return { expr: "scared", gest: "none", lookX: 0.8 };
  if (f < EV.BOB_WATER) return { expr: "scared", gest: "none", lookX: 0.8 };
  if (f < EV.CASHIER_ELSE) return { expr: "worried", gest: "none", lookX: 0.5 };
  if (f < EV.BOB_NO) return { expr: "worried", gest: "none", lookX: 0.7 };
  if (f < EV.CASHIER_NAME) return { expr: "worried", gest: "none", lookX: 0.6 };
  if (f < EV.DUO_HOLD) return { expr: "scared", gest: "none", lookX: 0.8 };
  if (f < EV.JACK_NAMES) return { expr: "scared", gest: "none", lookX: 0.6, reaction: "sweat" };
  if (f < EV.BOB_FUCKED) return { expr: "scared", gest: "scratch_head", lookX: -0.5 };
  if (f < EV.CASHIER_JUSTORDER) return { expr: "scared", gest: "none", lookX: 0.2 };
  if (f < EV.JACK_BATMAN) return { expr: "scared", gest: "none", lookX: 0.6 };
  if (f < EV.REGISTER) return { expr: "scared", gest: "none", lookX: 0.5 };
  if (f < EV.CASHIER_CALL) return { expr: "worried", gest: "none", lookX: 0.6 };
  if (f < EV.DUO_TURN) return { expr: "shocked", gest: "none", lookX: 0.8, reaction: "shockLines" };
  if (f < EV.BOB_DONTMOVE) return { expr: "shocked", gest: "none", lookX: 0.8, reaction: "shockLines" };
  if (f < EV.CASHIER_ORDER) return { expr: "scared", gest: "none", lookX: 0.5 };
  if (f < EV.BOB_NOTUS) return { expr: "scared", gest: "none", lookX: 0.8 };
  return { expr: "scared", gest: "none", lookX: 0.6 };
}

const BEAT_BOUNDS = Object.values(EV).filter((v) => typeof v === "number").sort((a, b) => a - b);

function gestureStart(id: CastId, f: number, gest: GestureClipId): number {
  let start = 0;
  for (const bnd of BEAT_BOUNDS) {
    if (bnd > f) break;
    const g = beatFor(id, bnd).gest;
    if (g === gest) start = bnd;
  }
  return start;
}

function expressionBlend(id: CastId, f: number): { blendFrom?: ExpressionClipId; blendT?: number } {
  for (const bnd of BEAT_BOUNDS) {
    if (f >= bnd && f < bnd + 8) {
      const prev = beatFor(id, bnd - 1).expr;
      const cur = beatFor(id, bnd).expr;
      if (prev !== cur) return { blendFrom: prev, blendT: (f - bnd) / 8 };
    }
  }
  return {};
}

export function evaluateActors(f: number): Record<CastId, ActorPlan> {
  const build = (id: CastId): ActorPlan => {
    const b = beatFor(id, f);
    const seat = id === "bob" ? FF_ANCHORS.bob : FF_ANCHORS.jack;
    const lip = lipSyncFromWords(f, CAPTION_WORDS, id);
    const whisperBeat =
      (id === "bob" &&
        ((f >= EV.JACK_NAMES && f < EV.CASHIER_JUSTORDER) ||
          (f >= EV.BOB_DONTMOVE && f < EV.CASHIER_ORDER))) ||
      (id === "jack" &&
        ((f >= EV.JACK_ORDER && f < EV.BOB_WHYME) ||
          (f >= EV.JACK_NAMES && f < EV.BOB_FUCKED) ||
          (f >= EV.JACK_BATMAN && f < EV.REGISTER)));
    const lipOut = whisperBeat && lip.speaking ? { ...lip, mouth: "o" as const } : lip;
    const alert = f >= EV.CASHIER_CALL && f < EV.BOB_DONTMOVE;
    const req: BobRigRequest = {
      castId: id,
      frame: f,
      fps: FPS,
      view: "threeQuarter",
      mirror: false,
      scale: MAIN_CAST_SCALES[id],
      locomotion: {
        clip: "stand_idle",
        startFrame: 0,
        speed: id === "jack" ? 0.82 : 0.7,
      },
      ...(b.gest !== "none"
        ? {
            gesture: {
              clip: b.gest,
              hand: "both" as const,
              startFrame: gestureStart(id, f, b.gest),
              speed: id === "jack" ? 0.9 : 0.75,
              weight: 1,
            },
          }
        : {}),
      expression: {
        clip: b.expr,
        ...expressionBlend(id, f),
        blink: alert ? 0 : bakedBlink(f, BONE[id].blinkPhase),
        lookX: b.lookX,
        lookY: 0,
        ...(b.reaction !== undefined
          ? { reaction: b.reaction, reactionPhase: (f / 30) * 1.2 + BONE[id].reactPhase }
          : {}),
      },
      lipSync: lipOut,
    };
    return {
      id,
      x: seat[0],
      y: 0,
      z: seat[2],
      scale: MAIN_CAST_SCALES[id],
      grounded: true,
      req,
    };
  };
  return { bob: build("bob"), jack: build("jack") };
}

// ---------------------------------------------------------------------------
// Guests
// ---------------------------------------------------------------------------
export type GuestDraw = (pen: Pen, outfit: BobOutfit, opts: BobCharOpts) => void;

export interface GuestPlan {
  key: string;
  x: number;
  y: number;
  z: number;
  scale: number;
  grounded: boolean;
  draw: (pen: Pen, light: number) => void;
}

const quant = (v: number, step: number) => Math.round(v / step) * step;
const ease = (t: number) => t * t * (3 - 2 * t);

function cashierMouth(f: number): "closed" | "mid" | "open" | "o" {
  return lipSyncFromWords(f, CAPTION_WORDS, "cashier").mouth;
}

function cashierExpr(f: number): BobCharOpts["expr"] {
  if (f >= EV.CASHIER_CALL && f < EV.CASHIER_ORDER) return f < EV.DUO_TURN ? "talking" : "shock";
  if (f >= EV.CASHIER_ORDER) return "deadpan";
  if ((f >= EV.CASHIER_BURGER && f < EV.BOB_KINDS) || (f >= EV.REGISTER && f < EV.CASHIER_CALL))
    return "deadpan";
  if (f >= EV.CASHIER_GREET && f < EV.GREET_HOLD) return "smile";
  if (f < EV.CASHIER_GREET) return "neutral";
  return "talking";
}

export function evaluateGuests(f: number, drawGuest: GuestDraw): GuestPlan[] {
  const guests: GuestPlan[] = [];

  // ---- Cashier (always alone in his frames) ----
  const popK = f < EV.CASHIER_GREET - 4 ? 0 : Math.min(1, springStep(f, EV.CASHIER_GREET - 4, 12, 0.06));
  const cy = -0.81 + 0.95 * popK;
  const cMouth = cashierMouth(f);
  const cExpr = cashierExpr(f) ?? "neutral";
  const cBlink = f % 84 < 4 ? 1 : 0;
  const calling = f >= EV.CASHIER_CALL && f < EV.CASHIER_ORDER;
  const greetWave = f >= EV.CASHIER_GREET && f < EV.CASHIER_GREET + 22;
  const cLook = calling ? -0.15 : -0.5;
  const cTilt = calling ? 4 : f >= EV.CASHIER_ORDER ? 6 : -5;
  const cLean = calling ? 3 : -2;
  const cKey = [
    "cashier",
    cExpr,
    cMouth,
    cBlink,
    greetWave ? "wave" : "stand",
    quant(cLook, 0.1),
    quant(cTilt, 2),
    quant(cLean, 2),
    quant(cy, 0.05),
  ].join("|");

  guests.push({
    key: cKey,
    x: FF_ANCHORS.cashier[0],
    y: cy,
    z: FF_ANCHORS.cashier[2],
    scale: 1,
    grounded: false,
    draw: (pen, light) =>
      drawGuest(pen, CASHIER_OUTFIT, {
        view: "front",
        pose: greetWave ? "wave" : calling ? "point" : "hold",
        expr: cExpr,
        mouthOverride: cMouth,
        blink: cBlink,
        look: cLook,
        headTilt: cTilt,
        lean: cLean,
        facing: -1,
        armR: calling
          ? { angle: 118, bend: 26, front: true }
          : { angle: 56, bend: 58, front: true },
        light,
        seed: 5,
      }),
  });

  // ---- Diners: soft background in Bob/Jack frames ----
  FF_ANCHORS.dinerSeats.forEach((seat, i) => {
    const turnStart = EV.CASHIER_CALL + 3 + i * 3;
    const tk = clamp01((f - turnStart) / 13);
    const t = ease(tk);
    const lookStart = i < 2 ? -0.05 : -0.15;
    const lookEnd = i < 2 ? 0.75 : 0.35;
    const look = lookStart + (lookEnd - lookStart) * t;
    const headTilt = -4 + 6 * t;
    const lean = 2 * t;
    const expr = tk <= 0 ? "neutral" : i === 2 ? "laugh" : "shock";
    const blink = (f + i * 23) % 96 < 4 ? 1 : 0;
    const key = [
      "diner",
      i,
      expr,
      blink,
      quant(look, 0.1),
      quant(headTilt, 1),
      quant(lean, 1),
    ].join("|");

    guests.push({
      key,
      x: seat.x,
      y: 0,
      z: seat.z,
      scale: 1,
      grounded: true,
      draw: (pen, light) =>
        drawGuest(pen, DINER_OUTFITS[i], {
          view: "front",
          pose: "sit",
          expr,
          blink,
          look,
          headTilt,
          lean,
          facing: 0,
          armL: { angle: 34, bend: 54, front: true },
          armR: { angle: 39, bend: 58, front: true },
          light,
          seed: 11 + i * 6,
        }),
    });
  });

  return guests;
}

// ---------------------------------------------------------------------------
// Camera
// ---------------------------------------------------------------------------
export interface CameraPlan {
  pos: V3;
  look: V3;
  fov: number;
  focusPoint: V3;
  cInf: number;
}

const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;

function shot(
  f: number,
  a: number,
  b: number,
  pos: V3,
  look: V3,
  fov: number,
  focusPoint: V3,
  cInf: number,
  push = 0.07
): CameraPlan {
  const u = ease(clamp01((f - a) / Math.max(1, b - a)));
  const dx = look[0] - pos[0];
  const dy = look[1] - pos[1];
  const dz = look[2] - pos[2];
  const len = Math.hypot(dx, dy, dz) || 1;
  return {
    pos: [
      pos[0] + (dx / len) * push * u,
      pos[1] + (dy / len) * push * u,
      pos[2] + (dz / len) * push * u,
    ],
    look,
    fov,
    focusPoint,
    cInf,
  };
}

const CAM = FF_ANCHORS.camera;

const DUO_LOOK: V3 = [-0.55, 1.18, -1.15];
const DUO_FOCUS: V3 = [-0.55, 1.22, -1.15];
const BOB_LOOK: V3 = [-1.0, 1.22, -1.15];
const BOB_FOCUS: V3 = [-1.0, 1.24, -1.15];
const JACK_LOOK: V3 = [-0.1, 1.22, -1.15];
const JACK_FOCUS: V3 = [-0.1, 1.24, -1.15];
const CASH_LOOK: V3 = [2.25, 1.52, -3.45];
const CASH_FOCUS: V3 = [2.25, 1.52, -3.45];

export function evaluateCamera(f: number): CameraPlan {
  if (f < EV.CASHIER_GREET) {
    return shot(f, 0, EV.CASHIER_GREET, CAM.duo, DUO_LOOK, 56, DUO_FOCUS, DOF_PRESETS.MEDIUM, 0.1);
  }
  if (f < EV.GREET_HOLD) {
    return shot(f, EV.CASHIER_GREET, EV.GREET_HOLD, CAM.cash, CASH_LOOK, 34, CASH_FOCUS, DOF_PRESETS.CLOSEUP, 0.04);
  }
  if (f < EV.JACK_ORDER) {
    return shot(f, EV.GREET_HOLD, EV.JACK_ORDER, CAM.duo, DUO_LOOK, 54, DUO_FOCUS, DOF_PRESETS.CLOSEUP, 0.04);
  }
  if (f < EV.BOB_WHYME) {
    return shot(f, EV.JACK_ORDER, EV.BOB_WHYME, CAM.duo, DUO_LOOK, 52, DUO_FOCUS, DOF_PRESETS.CLOSEUP, 0.05);
  }
  if (f < EV.JACK_BECAUSE) {
    return shot(f, EV.BOB_WHYME, EV.JACK_BECAUSE, CAM.bob, BOB_LOOK, 34, BOB_FOCUS, DOF_PRESETS.CLOSEUP);
  }
  if (f < EV.CASHIER_GUYS) {
    return shot(f, EV.JACK_BECAUSE, EV.CASHIER_GUYS, CAM.jack, JACK_LOOK, 34, JACK_FOCUS, DOF_PRESETS.CLOSEUP);
  }
  if (f < EV.BOB_BURGERS) {
    return shot(f, EV.CASHIER_GUYS, EV.BOB_BURGERS, CAM.cash, CASH_LOOK, 34, CASH_FOCUS, DOF_PRESETS.CLOSEUP, 0.04);
  }
  if (f < EV.CASHIER_KIND) {
    return shot(f, EV.BOB_BURGERS, EV.CASHIER_KIND, CAM.bob, BOB_LOOK, 34, BOB_FOCUS, DOF_PRESETS.CLOSEUP);
  }
  if (f < EV.BOB_KINDOFWHAT) {
    return shot(f, EV.CASHIER_KIND, EV.BOB_KINDOFWHAT, CAM.cash, CASH_LOOK, 34, CASH_FOCUS, DOF_PRESETS.CLOSEUP, 0.04);
  }
  if (f < EV.CASHIER_BURGER) {
    return shot(f, EV.BOB_KINDOFWHAT, EV.CASHIER_BURGER, CAM.bob, BOB_LOOK, 34, BOB_FOCUS, DOF_PRESETS.CLOSEUP);
  }
  if (f < EV.BOB_KINDS) {
    return shot(f, EV.CASHIER_BURGER, EV.BOB_KINDS, CAM.cash, CASH_LOOK, 34, CASH_FOCUS, DOF_PRESETS.CLOSEUP, 0.04);
  }
  if (f < EV.MENU_INSERT) {
    return shot(f, EV.BOB_KINDS, EV.MENU_INSERT, CAM.bob, BOB_LOOK, 34, BOB_FOCUS, DOF_PRESETS.CLOSEUP);
  }
  if (f < EV.JACK_PICK) {
    return shot(f, EV.MENU_INSERT, EV.JACK_PICK, [0.3, 2.0, -0.6], [-0.3, 2.45, -5.46], 32, [-0.3, 2.45, -5.46], DOF_PRESETS.CLOSEUP, 0.05);
  }
  if (f < EV.CASHIER_COMBO) {
    return shot(f, EV.JACK_PICK, EV.CASHIER_COMBO, CAM.jack, JACK_LOOK, 34, JACK_FOCUS, DOF_PRESETS.CLOSEUP);
  }
  if (f < EV.JACK_AWHAT) {
    return shot(f, EV.CASHIER_COMBO, EV.JACK_AWHAT, CAM.cash, CASH_LOOK, 34, CASH_FOCUS, DOF_PRESETS.CLOSEUP, 0.04);
  }
  if (f < EV.BOB_FOOD) {
    return shot(f, EV.JACK_AWHAT, EV.BOB_FOOD, CAM.jack, JACK_LOOK, 34, JACK_FOCUS, DOF_PRESETS.CLOSEUP);
  }
  if (f < EV.CASHIER_DRINK) {
    return shot(f, EV.BOB_FOOD, EV.CASHIER_DRINK, CAM.bob, BOB_LOOK, 34, BOB_FOCUS, DOF_PRESETS.CLOSEUP);
  }
  if (f < EV.JACK_WATER) {
    return shot(f, EV.CASHIER_DRINK, EV.JACK_WATER, CAM.cash, CASH_LOOK, 34, CASH_FOCUS, DOF_PRESETS.CLOSEUP, 0.04);
  }
  if (f < EV.BOB_WATER) {
    return shot(f, EV.JACK_WATER, EV.BOB_WATER, CAM.jack, JACK_LOOK, 34, JACK_FOCUS, DOF_PRESETS.CLOSEUP);
  }
  if (f < EV.CASHIER_ELSE) {
    return shot(f, EV.BOB_WATER, EV.CASHIER_ELSE, CAM.bob, BOB_LOOK, 34, BOB_FOCUS, DOF_PRESETS.CLOSEUP);
  }
  if (f < EV.BOB_NO) {
    return shot(f, EV.CASHIER_ELSE, EV.BOB_NO, CAM.cash, CASH_LOOK, 34, CASH_FOCUS, DOF_PRESETS.CLOSEUP, 0.04);
  }
  if (f < EV.CASHIER_NAME) {
    return shot(f, EV.BOB_NO, EV.CASHIER_NAME, CAM.bob, BOB_LOOK, 34, BOB_FOCUS, DOF_PRESETS.CLOSEUP);
  }
  if (f < EV.DUO_HOLD) {
    return shot(f, EV.CASHIER_NAME, EV.DUO_HOLD, CAM.cash, CASH_LOOK, 34, CASH_FOCUS, DOF_PRESETS.CLOSEUP, 0.05);
  }
  if (f < EV.JACK_NAMES) {
    return shot(f, EV.DUO_HOLD, EV.JACK_NAMES, CAM.duo, DUO_LOOK, 52, DUO_FOCUS, DOF_PRESETS.CLOSEUP, 0.03);
  }
  if (f < EV.BOB_FUCKED) {
    return shot(f, EV.JACK_NAMES, EV.BOB_FUCKED, CAM.jack, JACK_LOOK, 34, JACK_FOCUS, DOF_PRESETS.CLOSEUP);
  }
  if (f < EV.CASHIER_JUSTORDER) {
    return shot(f, EV.BOB_FUCKED, EV.CASHIER_JUSTORDER, CAM.bob, BOB_LOOK, 34, BOB_FOCUS, DOF_PRESETS.CLOSEUP);
  }
  if (f < EV.JACK_BATMAN) {
    return shot(f, EV.CASHIER_JUSTORDER, EV.JACK_BATMAN, CAM.cash, CASH_LOOK, 34, CASH_FOCUS, DOF_PRESETS.CLOSEUP, 0.04);
  }
  if (f < EV.REGISTER) {
    return shot(f, EV.JACK_BATMAN, EV.REGISTER, CAM.jack, JACK_LOOK, 34, JACK_FOCUS, DOF_PRESETS.CLOSEUP);
  }
  if (f < EV.CASHIER_CALL) {
    return shot(f, EV.REGISTER, EV.CASHIER_CALL, CAM.register, [2.85, 1.5, -2.35], 34, [2.85, 1.5, -2.35], DOF_PRESETS.CLOSEUP, 0.03);
  }
  if (f < EV.DUO_TURN) {
    return shot(f, EV.CASHIER_CALL, EV.DUO_TURN, CAM.cash, CASH_LOOK, 34, CASH_FOCUS, DOF_PRESETS.CLOSEUP, 0.05);
  }
  if (f < EV.DINER_INSERT) {
    return shot(f, EV.DUO_TURN, EV.DINER_INSERT, [2.5, 1.5, 1.5], DUO_LOOK, 60, DUO_FOCUS, DOF_PRESETS.MILD, 0.06);
  }
  if (f < EV.BOB_DONTMOVE) {
    return shot(f, EV.DINER_INSERT, EV.BOB_DONTMOVE, [-3.15, 1.4, 0.9], [-3.15, 1.15, -1.4], 34, [-3.15, 1.2, -1.4], DOF_PRESETS.CLOSEUP, 0.03);
  }
  if (f < EV.CASHIER_ORDER) {
    return shot(f, EV.BOB_DONTMOVE, EV.CASHIER_ORDER, CAM.bob, BOB_LOOK, 34, BOB_FOCUS, DOF_PRESETS.CLOSEUP, 0.08);
  }
  if (f < EV.BOB_NOTUS) {
    return shot(f, EV.CASHIER_ORDER, EV.BOB_NOTUS, CAM.cash, CASH_LOOK, 34, CASH_FOCUS, DOF_PRESETS.CLOSEUP, 0.04);
  }
  return shot(f, EV.BOB_NOTUS, EV.FREEZE, CAM.duo, DUO_LOOK, 58, DUO_FOCUS, DOF_PRESETS.CLOSEUP, 0.06);
}

// ---------------------------------------------------------------------------
// World state and callouts
// ---------------------------------------------------------------------------
export interface WorldState {
  orderName: string;
  trayVisible: boolean;
  trayProgress: number;
  alert: number;
}

export function evaluateWorld(f: number): WorldState {
  const orderName = f >= EV.REGISTER ? "BATMAN" : "";
  const trayProgress = clamp01((f - (EV.CASHIER_ORDER - 8)) / 14);
  return {
    orderName,
    trayVisible: f >= EV.CASHIER_ORDER - 8,
    trayProgress,
    alert: f >= EV.CASHIER_CALL && f < EV.BOB_DONTMOVE ? 1 : 0,
  };
}

export interface Callout {
  text: string;
  visible: boolean;
  topPercent?: number;
  accentColor?: string;
  variant?: "stamp" | "tag" | "pill";
}

export function evaluateCallouts(f: number): Callout[] {
  const out: Callout[] = [];
  if (f >= EV.MENU_INSERT - 8 && f < EV.JACK_PICK + 6) {
    out.push({
      text: "BEEF · CHICKEN · VEGGIE",
      visible: true,
      topPercent: 17,
      accentColor: "#F2C14E",
      variant: "tag",
    });
  }
  if (f >= EV.REGISTER && f < EV.CASHIER_CALL) {
    out.push({
      text: "BATMAN.",
      visible: true,
      topPercent: 19,
      accentColor: "#7DFFC4",
      variant: "stamp",
    });
  }
  return out;
}
