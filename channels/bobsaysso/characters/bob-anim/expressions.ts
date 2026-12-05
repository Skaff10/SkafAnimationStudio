import type { BobFacePose, ExpressionClipId, LipSyncOverride } from "./types";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export const DEFAULT_FACE_POSE: BobFacePose = {
  browLHeight: 0,
  browRHeight: 0,
  browLAngle: 0,
  browRAngle: 0,
  eyeOpenL: 0.92,
  eyeOpenR: 0.92,
  eyeWide: 0,
  pupilScale: 1,
  lookX: 0,
  lookY: 0,
  blink: 0,
  mouthShape: "neutral",
  jawOpen: 0,
  mouthWidth: 1,
  cheekLift: 0,
  blush: 0.35,
  tears: 0,
  headTilt: 0,
  headNod: 0,
  hairBounce: 0,
  reaction: "none",
  reactionPhase: 0,
};

/**
 * Complete 21-expression parametric library for Bob.
 * Every expression coordinates eyebrows, eye openness/direction, mouth/jaw,
 * cheeks/blush/tears, and accompanying head/hair motion, and smoothly blends with any other.
 */
export function evaluateExpression(
  clip: ExpressionClipId,
  tSec: number
): BobFacePose {
  const slow = Math.sin(tSec * Math.PI * 1.6);
  const pulse = Math.sin(tSec * Math.PI * 2.2);
  const fast = Math.sin(tSec * Math.PI * 7.5);
  const shiver = Math.sin(tSec * Math.PI * 18);

  switch (clip) {
    case "neutral":
      return {
        ...DEFAULT_FACE_POSE,
        headTilt: 0.8 * Math.sin(tSec * 1.4),
      };

    case "talking": {
      const syll = 0.5 + 0.5 * Math.sin(tSec * 16.5);
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: -1.8 - syll * 1.4,
        browRHeight: -1.5 - syll * 1.4,
        browLAngle: -3,
        browRAngle: -2,
        eyeOpenL: 1.0,
        eyeOpenR: 1.0,
        mouthShape: syll > 0.3 ? "talking" : "smile",
        jawOpen: 0.2 + 0.65 * syll,
        mouthWidth: 1.02 + 0.08 * syll,
        cheekLift: 0.3,
        blush: 0.38,
        headTilt: 1.6 * Math.sin(tSec * 3.1),
        headNod: -2.2 * syll,
        hairBounce: -1.2 * Math.sin(tSec * 3.1),
      };
    }

    case "smiling":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: -2.2,
        browRHeight: -2.2,
        browLAngle: -4,
        browRAngle: -4,
        eyeOpenL: 1.0,
        eyeOpenR: 1.0,
        mouthShape: "smile",
        jawOpen: 0.15,
        mouthWidth: 1.08,
        cheekLift: 0.55,
        blush: 0.5,
        headTilt: 2.0 + pulse * 0.8,
        hairBounce: -1.0,
      };

    case "laughing":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: -4.2,
        browRHeight: -4.2,
        browLAngle: -6,
        browRAngle: -6,
        eyeOpenL: 0.04,
        eyeOpenR: 0.04,
        mouthShape: "laugh",
        jawOpen: 0.72 + 0.25 * Math.abs(fast),
        mouthWidth: 1.18,
        cheekLift: 0.95,
        blush: 0.65,
        headTilt: -4.5 + fast * 2.2,
        headNod: -2.5 * Math.abs(fast),
        hairBounce: 2.5 * fast,
      };

    case "crying":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: -2.8,
        browRHeight: -2.8,
        browLAngle: -20,
        browRAngle: -20,
        eyeOpenL: 0.28,
        eyeOpenR: 0.28,
        mouthShape: "wave",
        jawOpen: 0.55 + 0.2 * Math.abs(fast),
        mouthWidth: 1.06,
        cheekLift: 0.2,
        blush: 0.55,
        tears: 0.85 + 0.15 * Math.abs(pulse),
        headTilt: 2.2 * Math.sin(tSec * 4.5),
        headNod: 5.5 + Math.abs(fast) * 2.0,
        hairBounce: -1.5 * Math.sin(tSec * 4.5),
      };

    case "angry":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: 3.4,
        browRHeight: 3.4,
        browLAngle: 22,
        browRAngle: 22,
        eyeOpenL: 0.62,
        eyeOpenR: 0.62,
        pupilScale: 0.9,
        mouthShape: "frown",
        jawOpen: 0.45,
        mouthWidth: 1.05,
        blush: 0.62,
        headTilt: -3.0,
        headNod: 3.0,
        reaction: "anger",
        reactionPhase: (tSec * 1.6) % 1,
      };

    case "shocked":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: -7.5,
        browRHeight: -7.5,
        browLAngle: -10,
        browRAngle: -10,
        eyeOpenL: 1.35,
        eyeOpenR: 1.35,
        eyeWide: 1.0,
        pupilScale: 0.72,
        mouthShape: "shockO",
        jawOpen: 0.92,
        mouthWidth: 1.05,
        blush: 0.12,
        headTilt: -3.5,
        headNod: -4.0,
        hairBounce: -4.5,
        reaction: "shockLines",
        reactionPhase: (tSec * 2.0) % 1,
      };

    case "surprised":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: -6.2,
        browRHeight: -6.2,
        browLAngle: -8,
        browRAngle: -8,
        eyeOpenL: 1.25,
        eyeOpenR: 1.25,
        eyeWide: 0.65,
        pupilScale: 0.92,
        mouthShape: "openO",
        jawOpen: 0.58,
        mouthWidth: 0.95,
        blush: 0.35,
        headTilt: 2.5,
        headNod: -3.0,
        hairBounce: -3.0,
      };

    case "confused":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: -4.8,
        browRHeight: 2.6,
        browLAngle: -12,
        browRAngle: 14,
        eyeOpenL: 1.02,
        eyeOpenR: 0.64,
        lookX: 0.25 * slow,
        mouthShape: "wave",
        jawOpen: 0.2,
        mouthWidth: 0.88,
        headTilt: 9.5 + slow * 1.5,
        hairBounce: -2.5,
        reaction: "question",
        reactionPhase: (tSec * 1.2) % 1,
      };

    case "worried":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: -2.5,
        browRHeight: -2.5,
        browLAngle: -16,
        browRAngle: -16,
        eyeOpenL: 0.86,
        eyeOpenR: 0.86,
        pupilScale: 0.88,
        lookX: -0.35,
        mouthShape: "frown",
        jawOpen: 0.25,
        mouthWidth: 0.92,
        blush: 0.25,
        headTilt: -4.0,
        headNod: 2.5,
        reaction: "sweat",
        reactionPhase: (tSec * 1.1) % 1,
      };

    case "scared":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: -5.5,
        browRHeight: -5.5,
        browLAngle: -18,
        browRAngle: -18,
        eyeOpenL: 1.32,
        eyeOpenR: 1.32,
        eyeWide: 0.92,
        pupilScale: 0.65,
        lookX: shiver * 0.14,
        mouthShape: "grimace",
        jawOpen: 0.4,
        mouthWidth: 1.08,
        blush: 0.08,
        headTilt: shiver * 2.2,
        headNod: -2.0,
        hairBounce: shiver * 2.5,
        reaction: "sweat",
        reactionPhase: (tSec * 1.8) % 1,
      };

    case "disgusted":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: 2.8,
        browRHeight: 0.8,
        browLAngle: 16,
        browRAngle: -8,
        eyeOpenL: 0.36,
        eyeOpenR: 0.56,
        lookX: -0.3,
        mouthShape: "wave",
        jawOpen: 0.35,
        mouthWidth: 1.02,
        cheekLift: 0.35,
        blush: 0.2,
        headTilt: -7.5,
        headNod: -2.5,
      };

    case "embarrassed":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: -2.0,
        browRHeight: -2.0,
        browLAngle: -14,
        browRAngle: -14,
        eyeOpenL: 0.85,
        eyeOpenR: 0.85,
        lookX: 0.72,
        lookY: 0.25,
        mouthShape: "smirk",
        jawOpen: 0.1,
        mouthWidth: 0.82,
        cheekLift: 0.4,
        blush: 1.0,
        headTilt: 6.5,
        headNod: 5.0,
        reaction: "sweat",
        reactionPhase: (tSec * 1.3) % 1,
      };

    case "sad":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: -1.8,
        browRHeight: -1.8,
        browLAngle: -18,
        browRAngle: -18,
        eyeOpenL: 0.58,
        eyeOpenR: 0.58,
        lookY: 0.45,
        mouthShape: "sad",
        jawOpen: 0.3,
        mouthWidth: 0.94,
        blush: 0.22,
        headTilt: -4.5,
        headNod: 6.5,
      };

    case "excited":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: -5.0,
        browRHeight: -5.0,
        browLAngle: -8,
        browRAngle: -8,
        eyeOpenL: 1.15,
        eyeOpenR: 1.15,
        pupilScale: 1.15,
        mouthShape: "grin",
        jawOpen: 0.85 + 0.12 * Math.abs(fast),
        mouthWidth: 1.16,
        cheekLift: 0.75,
        blush: 0.62,
        headTilt: 3.5 * pulse,
        headNod: -3.5 * Math.abs(pulse),
        hairBounce: -3.0 * pulse,
        reaction: "sparkle",
        reactionPhase: (tSec * 1.6) % 1,
      };

    case "baked": {
      const doze = Math.sin(tSec * 0.9);
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: 0.9,
        browRHeight: 0.6,
        browLAngle: -5,
        browRAngle: -3,
        eyeOpenL: 0.28,
        eyeOpenR: 0.28,
        eyeWide: 0,
        pupilScale: 1.0,
        lookY: 0.15,
        mouthShape: "neutral",
        jawOpen: 0.05,
        mouthWidth: 0.9,
        cheekLift: 0.08,
        blush: 0.42,
        tears: 0,
        headTilt: 2.8 + doze * 1.6,
        headNod: 1.8 + Math.sin(tSec * 0.65 + 0.4) * 1.2,
        hairBounce: -0.5 * doze,
        reaction: "none",
        reactionPhase: 0,
      };
    }

    case "sleepy":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: 1.5,
        browRHeight: 1.5,
        browLAngle: -8,
        browRAngle: -8,
        eyeOpenL: 0.22,
        eyeOpenR: 0.22,
        lookY: 0.35,
        mouthShape: slow > 0.45 ? "openO" : "neutral",
        jawOpen: slow > 0.45 ? 0.55 : 0.1,
        mouthWidth: 0.85,
        blush: 0.3,
        headTilt: 7.0 + slow * 3.5,
        headNod: 5.5 + slow * 3.0,
        reaction: "zzz",
        reactionPhase: (tSec * 0.85) % 1,
      };

    case "suspicious":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: 2.2,
        browRHeight: -1.8,
        browLAngle: 8,
        browRAngle: -6,
        eyeOpenL: 0.36,
        eyeOpenR: 0.36,
        lookX: 0.82,
        mouthShape: "neutral",
        jawOpen: 0,
        mouthWidth: 0.88,
        blush: 0.25,
        headTilt: -4.5,
        headNod: 1.5,
      };

    case "sarcastic":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: 1.2,
        browRHeight: -3.2,
        browLAngle: 4,
        browRAngle: -10,
        eyeOpenL: 0.5,
        eyeOpenR: 0.52,
        lookX: -0.45,
        mouthShape: "sarcastic",
        jawOpen: 0,
        mouthWidth: 1.0,
        headTilt: 5.5,
      };

    case "eye_rolling": {
      const ang = ((tSec * 1.35) % 1) * Math.PI;
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: -2.4,
        browRHeight: -2.4,
        browLAngle: -4,
        browRAngle: -4,
        eyeOpenL: 1.05,
        eyeOpenR: 1.05,
        eyeWide: 0.45,
        pupilScale: 0.9,
        lookX: -Math.cos(ang) * 0.85,
        lookY: -Math.sin(ang) * 0.95,
        mouthShape: "sarcastic",
        jawOpen: 0,
        mouthWidth: 0.95,
        headTilt: 4.5 * Math.sin(ang),
        headNod: -2.5 * Math.sin(ang),
      };
    }

    case "smirking":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: 0.8,
        browRHeight: -3.5,
        browLAngle: 4,
        browRAngle: -10,
        eyeOpenL: 0.65,
        eyeOpenR: 0.88,
        lookX: 0.3,
        mouthShape: "smirk",
        jawOpen: 0.05,
        mouthWidth: 1.08,
        cheekLift: 0.35,
        blush: 0.4,
        headTilt: -5.0,
      };

    case "thinking":
      return {
        ...DEFAULT_FACE_POSE,
        browLHeight: 2.0,
        browRHeight: -3.6,
        browLAngle: 10,
        browRAngle: -10,
        eyeOpenL: 0.82,
        eyeOpenR: 0.95,
        lookX: 0.65,
        lookY: -0.78,
        mouthShape: "sarcastic",
        jawOpen: 0,
        mouthWidth: 0.78,
        headTilt: 7.0 + slow * 1.2,
        headNod: -1.5,
      };
  }
}

/** Smoothly interpolates every facial channel between two expressions. */
export function blendFacePose(a: BobFacePose, b: BobFacePose, tRaw: number): BobFacePose {
  const t = clamp01(tRaw);
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    browLHeight: lerp(a.browLHeight, b.browLHeight, t),
    browRHeight: lerp(a.browRHeight, b.browRHeight, t),
    browLAngle: lerp(a.browLAngle, b.browLAngle, t),
    browRAngle: lerp(a.browRAngle, b.browRAngle, t),
    eyeOpenL: lerp(a.eyeOpenL, b.eyeOpenL, t),
    eyeOpenR: lerp(a.eyeOpenR, b.eyeOpenR, t),
    eyeWide: lerp(a.eyeWide, b.eyeWide, t),
    pupilScale: lerp(a.pupilScale, b.pupilScale, t),
    lookX: lerp(a.lookX, b.lookX, t),
    lookY: lerp(a.lookY, b.lookY, t),
    blink: Math.max(a.blink, b.blink),
    mouthShape: t < 0.5 ? a.mouthShape : b.mouthShape,
    jawOpen: lerp(a.jawOpen, b.jawOpen, t),
    mouthWidth: lerp(a.mouthWidth, b.mouthWidth, t),
    cheekLift: lerp(a.cheekLift, b.cheekLift, t),
    blush: lerp(a.blush, b.blush, t),
    tears: lerp(a.tears, b.tears, t),
    headTilt: lerp(a.headTilt, b.headTilt, t),
    headNod: lerp(a.headNod, b.headNod, t),
    hairBounce: lerp(a.hairBounce, b.hairBounce, t),
    reaction: t < 0.5 ? a.reaction : b.reaction,
    reactionPhase: t < 0.5 ? a.reactionPhase : b.reactionPhase,
  };
}

/** Applies audio-driven lipSyncFromWords onto any active BobFacePose. */
export function applyLipSyncToFace(face: BobFacePose, lip?: LipSyncOverride): BobFacePose {
  if (!lip || !lip.speaking) return face;
  const mouthMap = {
    closed: { shape: "neutral" as const, jaw: 0.05 },
    mid: { shape: "talking" as const, jaw: 0.45 },
    open: { shape: "talking" as const, jaw: 0.85 },
    o: { shape: "openO" as const, jaw: 0.65 },
  }[lip.mouth];
  return {
    ...face,
    mouthShape: mouthMap.shape,
    jawOpen: mouthMap.jaw,
    headNod: face.headNod - lip.headBob * 1.4,
  };
}
