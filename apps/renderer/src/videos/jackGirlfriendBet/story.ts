import {
  lipSyncFromWords,
  DOF_PRESETS,
  type BobReaction,
  type V3,
  type WordTimingItem,
} from "../../studio";
import {
  FURNITURE_PRESETS,
  type BobRigRequest,
  type CastId,
  type ExpressionClipId,
  type GestureClipId,
  type SittingClipId,
} from "../../../../../channels/bobsaysso/characters/bob-anim";
import { MAIN_CAST_SCALES } from "../../../../../channels/bobsaysso/characters/mainCast";
import { CAL_LIVING_ANCHORS } from "../../../../../channels/bobsaysso/environments/calLivingRoom";
import { WORD_TIMINGS } from "../../../../../channels/bobsaysso/episodes/episode-013/audio/audioData";

export const FPS = 30;
export const EPISODE_FRAMES = 1354; // 45.13s incl. 4.5s tail for the phone button

/**
 * faster-whisper mishears some lines ("Given 100", "Penchard Books").
 * Captions must match the locked script, so corrected lines are re-timed across
 * the ASR group's span, preserving the spoken start/end of every line.
 */
const SCRIPT_CORRECTIONS: Record<string, string> = {
  s1_02_bob_scoff: "HAHA! Bro, you said that last week!",
  s1_04_bob_bet: "Hundred bucks says you got a girlfriend in two months.",
  s1_06_bob_deal: "Deal.",
  s2_07_cal_laugh: "Jack... give him the hundred. You already got a girlfriend.",
  s2_08_jack_what: "WHAT?! Who the fuck are you talking about?",
  s2_10_jack_deny: "I DON'T HAVE A GIRLFRIEND!",
  s2_12_jack_how: "HOW THE FUCK DO I PROVE THAT I DON'T HAVE A GIRLFRIEND?!",
  s3_14_jack_out: "YOU KNOW WHAT? FUCK BOTH OF YOU!",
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

/** Frame markers derived from the locked paced audio (episode-013). */
export const EV = {
  JACK_RANT: 14,
  BOB_SCOFF: 105,
  JACK_SERIOUS: 194,
  BOB_BET: 272,
  JACK_DEAL: 370,
  BOB_DEAL: 430,
  CAL_LAUGH: 511,
  JACK_WHAT: 621,
  CAL_DUMB: 702,
  JACK_DENY: 740,
  CAL_PROVE: 831,
  JACK_HOW: 852,
  BOB_HERO: 977,
  LAUGH_FIT: 1131,
  JACK_OUT: 1150,
  PHONE_BUZZ: 1221,
  STAMP: 1284,
  CUT_BLACK: 1300,
} as const;

const SEATS = CAL_LIVING_ANCHORS.sofaSeats;

export interface ActorPlan {
  id: CastId;
  x: number;
  y: number;
  z: number;
  scale: number;
  grounded: boolean;
  req: BobRigRequest;
}

type Reaction = BobReaction;

interface Beat {
  sit: SittingClipId;
  expr: ExpressionClipId;
  gest: GestureClipId;
  /** vertical look offset (-1 up, +1 down) */
  lookY?: number;
  /** horizontal look (-1 screen left, +1 screen right) */
  lookX?: number;
  reaction?: Reaction;
}

const inRange = (f: number, a: number, b: number) => f >= a && f < b;

function heavyLidBlink(f: number, phase: number, period = 112, length = 13, peak = 0.72): number {
  const local = (((f + phase) % period) + period) % period;
  if (local >= length) return 0;
  return peak * Math.sin((local / (length - 1)) * Math.PI);
}

const BONE = {
  bob: { blinkPhase: 0, reactPhase: 0.13 },
  jack: { blinkPhase: 37, reactPhase: 0.42 },
  cal: { blinkPhase: 74, reactPhase: 0.71 },
} as const;

function beatFor(id: CastId, f: number): Beat {
  if (id === "bob") {
    if (f < EV.BOB_SCOFF) return { sit: "sit_lean_back", expr: "baked", gest: "none", lookX: 0.35 };
    if (f < EV.JACK_SERIOUS) return { sit: "sit_lean_back", expr: "laughing", gest: "talk_gestures", lookX: 0.3 };
    if (f < EV.BOB_BET) return { sit: "sit_lean_forward", expr: "smirking", gest: "none", lookX: 0.45 };
    if (f < EV.JACK_DEAL)
      return { sit: "sit_lean_forward", expr: "smirking", gest: "point", lookX: 0.6, reaction: "sparkle" };
    if (f < EV.CAL_LAUGH) return { sit: "sit_sofa", expr: "smirking", gest: "none", lookX: 0.5 };
    if (f < EV.JACK_WHAT) return { sit: "sit_fidget", expr: "baked", gest: "none", lookX: 0.7 };
    if (f < EV.BOB_HERO)
      return { sit: "sit_fidget", expr: f < EV.JACK_HOW ? "suspicious" : "smirking", gest: "none", lookX: 0.45 };
    if (f < EV.LAUGH_FIT)
      return { sit: "sit_lean_forward", expr: "smirking", gest: "talk_gestures", lookX: 0.1, lookY: 0.1 };
    return { sit: "sit_lean_back", expr: "laughing", gest: "talk_gestures", lookX: 0.35 };
  }

  if (id === "jack") {
    if (f < EV.BOB_SCOFF) return { sit: "sit_lean_forward", expr: "angry", gest: "none", lookX: 0.25 };
    if (f < EV.JACK_SERIOUS) return { sit: "sit_fidget", expr: "baked", gest: "none", lookX: -0.2 };
    if (f < EV.BOB_BET) return { sit: "sit_fidget", expr: "baked", gest: "none", lookX: 0.1 };
    if (f < EV.JACK_DEAL) return { sit: "sit_lean_forward", expr: "smirking", gest: "point", lookX: 0.55 };
    if (f < EV.BOB_DEAL) return { sit: "sit_sofa", expr: "smirking", gest: "none", lookX: 0.4 };
    if (f < EV.CAL_LAUGH) return { sit: "sit_fidget", expr: "baked", gest: "none", lookX: 0.3 };
    if (f < EV.JACK_WHAT) return { sit: "sit_fidget", expr: "baked", gest: "none", lookX: 0.4 };
    if (f < EV.CAL_DUMB)
      return { sit: "sit_sofa", expr: "angry", gest: "none", lookX: -0.8, reaction: "none" };
    if (f < EV.JACK_DENY) return { sit: "sit_sofa", expr: "angry", gest: "none", lookX: -0.35 };
    if (f < EV.CAL_PROVE)
      return { sit: "sit_sofa", expr: "angry", gest: "none", lookX: 0.2, reaction: "shockLines" };
    if (f < EV.JACK_HOW) return { sit: "sit_sofa", expr: "angry", gest: "none", lookX: 0.3 };
    if (f < EV.BOB_HERO)
      return { sit: "sit_lean_forward", expr: "angry", gest: "frustrated_hands", lookX: 0.1, reaction: "anger" };
    if (f < EV.JACK_OUT) return { sit: "sit_lean_forward", expr: "angry", gest: "raise_both_hands", lookX: 0.4 };
    if (f < EV.PHONE_BUZZ)
      return { sit: "sit_lean_forward", expr: "angry", gest: "frustrated_hands", lookX: 0.45, reaction: "anger" };
    return { sit: "sit_sofa", expr: "shocked", gest: "none", lookX: 0.9, lookY: 0.35, reaction: "shockLines" };
  }

  if (f < EV.BOB_SCOFF) return { sit: "sit_lean_back", expr: "baked", gest: "none", lookX: -0.3 };
  if (f < EV.BOB_BET) return { sit: "sit_lean_back", expr: "baked", gest: "none", lookX: -0.2 };
  if (f < EV.JACK_DEAL) return { sit: "sit_sofa", expr: "baked", gest: "none", lookX: -0.4 };
  if (f < EV.CAL_LAUGH) return { sit: "sit_sofa", expr: "baked", gest: "none", lookX: -0.2 };
  if (f < EV.JACK_WHAT)
    return { sit: "sit_lean_back", expr: "laughing", gest: "talk_gestures", lookX: -0.15, lookY: -0.1, reaction: "sparkle" };
  if (f < EV.CAL_DUMB) return { sit: "sit_lean_back", expr: "laughing", gest: "none", lookX: -0.3 };
  if (f < EV.JACK_DENY) return { sit: "sit_lean_forward", expr: "sarcastic", gest: "talk_gestures", lookX: -0.25 };
  if (f < EV.CAL_PROVE) return { sit: "sit_lean_forward", expr: "smirking", gest: "none", lookX: -0.2 };
  if (f < EV.JACK_HOW) return { sit: "sit_fidget", expr: "baked", gest: "talk_gestures", lookX: -0.1 };
  if (f < EV.BOB_HERO) return { sit: "sit_lean_back", expr: "laughing", gest: "none", lookX: -0.15 };
  if (f < EV.JACK_OUT) return { sit: "sit_lean_back", expr: "laughing", gest: "talk_gestures", lookX: -0.2 };
  return { sit: "sit_lean_back", expr: "laughing", gest: "talk_gestures", lookX: -0.05 };
}

const BEAT_BOUNDS = [
  0,
  EV.BOB_SCOFF,
  EV.JACK_SERIOUS,
  EV.BOB_BET,
  EV.JACK_DEAL,
  EV.BOB_DEAL,
  EV.CAL_LAUGH,
  EV.JACK_WHAT,
  EV.CAL_DUMB,
  EV.JACK_DENY,
  EV.CAL_PROVE,
  EV.JACK_HOW,
  EV.BOB_HERO,
  EV.LAUGH_FIT,
  EV.JACK_OUT,
  EV.PHONE_BUZZ,
] as const;

function gestureStart(id: CastId, f: number, gest: GestureClipId): number {
  let start = 0;
  for (const b of BEAT_BOUNDS) {
    if (b > f) break;
    const g = beatFor(id, b).gest;
    if (g === gest) start = b;
  }
  return start;
}

export function evaluateActors(f: number): Record<CastId, ActorPlan> {
  const build = (id: CastId): ActorPlan => {
    const b = beatFor(id, f);
    const seat = SEATS[id];
    const blink = heavyLidBlink(f, BONE[id].blinkPhase);
    let lip = lipSyncFromWords(f, CAPTION_WORDS, id);
    if (id === "jack" && f >= EV.JACK_WHAT && f < EV.CAL_DUMB) {
      lip = { ...lip, mouth: lip.speaking ? "o" : "closed" };
    }
    const boundary = BEAT_BOUNDS.find((bb) => bb > 0 && f >= bb && f < bb + 8);
    const exprBlend = boundary
      ? { blendFrom: beatFor(id, boundary - 1).expr, blendT: (f - boundary) / 8 }
      : {};
    const sedated = b.expr === "baked" || b.expr === "smirking" || b.expr === "sarcastic";
    const req: BobRigRequest = {
      castId: id,
      frame: f,
      fps: FPS,
      view: "front",
      scale: MAIN_CAST_SCALES[id],
      sitting: {
        clip: b.sit,
        furniture: FURNITURE_PRESETS.sofa,
        furnitureType: "sofa",
        view: "front",
        startFrame: 0,
      },
      ...(b.gest !== "none"
        ? {
            gesture: {
              clip: b.gest,
              hand: "both" as const,
              startFrame: gestureStart(id, f, b.gest),
              speed: sedated ? 0.6 : 0.85,
              weight: sedated ? 0.9 : 1,
            },
          }
        : {}),
      expression: {
        clip: b.expr,
        ...exprBlend,
        blink,
        lookX: b.lookX ?? 0,
        lookY: b.lookY ?? 0,
        ...(b.reaction !== undefined
          ? { reaction: b.reaction, reactionPhase: (f / 30) * 1.4 + BONE[id].reactPhase }
          : {}),
      },
      lipSync: lip,
    };
    return {
      id,
      x: seat[0],
      y: 0,
      z: seat[2],
      scale: MAIN_CAST_SCALES[id],
      grounded: false,
      req,
    };
  };

  return { bob: build("bob"), jack: build("jack"), cal: build("cal") };
}

export interface CameraPlan {
  pos: V3;
  look: V3;
  fov: number;
  focusPoint: V3;
  cInf: number;
}

const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

const push = (u: number, a: V3, b: V3): V3 => [
  lerpN(a[0], b[0], u),
  lerpN(a[1], b[1], u),
  lerpN(a[2], b[2], u),
];

/** Slow, motivated sitcom coverage with a gentle in-shot push on every line. */
export function evaluateCamera(f: number): CameraPlan {
  const drift = Math.sin(f / 47) * 0.008 + Math.sin(f / 19.3) * 0.004;
  const bobPos: V3 = [-0.95 + drift, 1.28, 1.15];
  const jackPos: V3 = [0.05 + drift, 1.3, 1.22];
  const calPos: V3 = [1.02 + drift, 1.3, 1.22];
  const widePos: V3 = [0 + drift, 1.5, 3.9];
  const twoPos: V3 = [-0.42 + drift, 1.4, 2.35];

  if (f < EV.BOB_SCOFF) {
    const u = ease(f / EV.BOB_SCOFF);
    return {
      pos: push(u, widePos, [0 + drift, 1.45, 3.68]),
      look: [0, 0.88, -1.96],
      fov: 47,
      focusPoint: [0, 0.8, -1.96],
      cInf: DOF_PRESETS.WIDE,
    };
  }
  if (f < EV.JACK_SERIOUS) {
    const u = ease((f - EV.BOB_SCOFF) / 90);
    return {
      pos: push(u, bobPos, [-0.95 + drift, 1.3, 0.98]),
      look: [-0.95, 1.16, -1.96],
      fov: 35,
      focusPoint: [-0.95, 1.2, -1.96],
      cInf: DOF_PRESETS.CLOSEUP,
    };
  }
  if (f < EV.BOB_BET) {
    const u = ease((f - EV.JACK_SERIOUS) / 78);
    return {
      pos: push(u, jackPos, [0.05 + drift, 1.28, 1.04]),
      look: [0.05, 1.14, -1.96],
      fov: 35,
      focusPoint: [0.05, 1.18, -1.96],
      cInf: DOF_PRESETS.CLOSEUP,
    };
  }
  if (f < EV.JACK_DEAL) {
    const u = ease((f - EV.BOB_BET) / 90);
    return {
      pos: push(u, bobPos, [-0.95 + drift, 1.32, 0.92]),
      look: [-0.95, 1.18, -1.96],
      fov: 34,
      focusPoint: [-0.95, 1.2, -1.96],
      cInf: DOF_PRESETS.CLOSEUP,
    };
  }
  if (f < EV.CAL_LAUGH) {
    const u = ease((f - EV.JACK_DEAL) / 75);
    return {
      pos: push(u, twoPos, [-0.42 + drift, 1.36, 2.12]),
      look: [-0.4, 0.98, -1.96],
      fov: 41,
      focusPoint: [-0.4, 0.95, -1.96],
      cInf: DOF_PRESETS.MILD,
    };
  }
  if (f < EV.JACK_WHAT) {
    const u = ease((f - EV.CAL_LAUGH) / 110);
    return {
      pos: push(u, calPos, [1.02 + drift, 1.28, 1.04]),
      look: [1.02, 1.12, -1.96],
      fov: 35,
      focusPoint: [1.02, 1.16, -1.96],
      cInf: DOF_PRESETS.CLOSEUP,
    };
  }
  if (f < EV.CAL_DUMB) {
    const u = ease((f - EV.JACK_WHAT) / 80);
    return {
      pos: push(u, jackPos, [0.05 + drift, 1.32, 1.02]),
      look: [0.05, 1.16, -1.96],
      fov: 35,
      focusPoint: [0.05, 1.18, -1.96],
      cInf: DOF_PRESETS.CLOSEUP,
    };
  }
  if (f < EV.JACK_DENY) {
    const u = ease((f - EV.CAL_DUMB) / 38);
    return {
      pos: push(u, calPos, [1.02 + drift, 1.29, 1.1]),
      look: [1.02, 1.13, -1.96],
      fov: 35,
      focusPoint: [1.02, 1.15, -1.96],
      cInf: DOF_PRESETS.CLOSEUP,
    };
  }
  if (f < EV.CAL_PROVE) {
    const u = ease((f - EV.JACK_DENY) / 90);
    return {
      pos: push(u, jackPos, [0.05 + drift, 1.34, 0.94]),
      look: [0.05, 1.18, -1.96],
      fov: 34,
      focusPoint: [0.05, 1.2, -1.96],
      cInf: DOF_PRESETS.CLOSEUP,
    };
  }
  if (f < EV.JACK_HOW) {
    const u = ease((f - EV.CAL_PROVE) / 21);
    return {
      pos: push(u, calPos, [1.02 + drift, 1.3, 1.12]),
      look: [1.02, 1.14, -1.96],
      fov: 35,
      focusPoint: [1.02, 1.16, -1.96],
      cInf: DOF_PRESETS.CLOSEUP,
    };
  }
  if (f < EV.BOB_HERO) {
    const u = ease((f - EV.JACK_HOW) / 125);
    return {
      pos: push(u, jackPos, [0.05 + drift, 1.36, 0.9]),
      look: [0.05, 1.2, -1.96],
      fov: 33,
      focusPoint: [0.05, 1.22, -1.96],
      cInf: DOF_PRESETS.CLOSEUP,
    };
  }
  if (f < EV.LAUGH_FIT) {
    const u = ease((f - EV.BOB_HERO) / 154);
    return {
      pos: push(u, bobPos, [-0.95 + drift, 1.3, 0.88]),
      look: [-0.95, 1.16, -1.96],
      fov: 34,
      focusPoint: [-0.95, 1.18, -1.96],
      cInf: DOF_PRESETS.CLOSEUP,
    };
  }
  if (f < EV.PHONE_BUZZ) {
    const u = ease((f - EV.LAUGH_FIT) / 90);
    return {
      pos: push(u, [0 + drift, 1.48, 3.85], [0 + drift, 1.44, 3.62]),
      look: [0, 0.9, -1.96],
      fov: 46,
      focusPoint: [0.1, 0.7, -1.5],
      cInf: DOF_PRESETS.MILD,
    };
  }
  if (f < EV.STAMP) {
    const u = ease((f - EV.PHONE_BUZZ) / 63);
    return {
      pos: push(u, [0.42 + drift * 0.4, 0.92, 0.22], [0.42, 0.86, 0.06]),
      look: [0.42, 0.48, -0.82],
      fov: 33,
      focusPoint: [0.42, 0.32, -0.8],
      cInf: DOF_PRESETS.CLOSEUP,
    };
  }
  return {
    pos: [0.42, 0.86, 0.06],
    look: [0.42, 0.48, -0.82],
    fov: 33,
    focusPoint: [0.42, 0.32, -0.8],
    cInf: DOF_PRESETS.CLOSEUP,
  };
}

export const SPEAKER_COLORS: Record<string, string> = {
  bob: "#7DD3FC",
  cal: "#86EFAC",
  jack: "#FDE047",
};
