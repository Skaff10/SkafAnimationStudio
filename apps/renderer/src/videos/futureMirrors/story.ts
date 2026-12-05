import {
  DOF_PRESETS,
  dolly,
  glide,
  pushK,
  kickAt,
  applyKick,
  drawBobCharacter,
  type StudioActorPlacement,
  type StudioMood,
  type V3,
} from "../../studio";
import type { MirrorEnvMode } from "./mirrorEnvs";

export const TOTAL_FRAMES = 1445;

export interface FrameEvaluation {
  envMode: MirrorEnvMode;
  lightMood: StudioMood;
  sunAngles: { az: number; el: number };
  camPos: V3;
  camLook: V3;
  fov: number;
  roll: number;
  focusPoint: V3;
  cInf: number;
  fogOpacity: number;
  writeProgress: number;
  doorwayShadow: number;
  shatteredGlass: boolean;
  emergencyProps: boolean;
  actors: StudioActorPlacement[];
}

const WOMAN_OUTFIT = {
  top: "#7c91a3",
  coat: "#384654",
  pants: "#232a33",
  hair: "bob" as const,
  hairColor: "#251a17",
};

const MAN_OUTFIT = {
  top: "#dce4ec",
  coat: "#4a5c6e",
  pants: "#2b323b",
  hair: "short" as const,
  hairColor: "#332219",
};

export function evaluateMirrorFrame(f: number, drawChar: typeof drawBobCharacter = drawBobCharacter): FrameEvaluation {
  void drawChar;
  const blink = (start: number) => (f >= start && f <= start + 3 ? 1 : 0);

  // -------------------------------------------------------------------------
  // SHOT 1 (0..155): Bathroom — Dropped glass in mirror while man still holds it
  // -------------------------------------------------------------------------
  if (f < 155) {
    const t = f / 155;
    const cam = dolly([-0.72, 1.58, 1.45], [-0.08, 1.48, -2.2], pushK(f, 0, 0.0028), { fov: 40, roll: -0.01 });
    const glassDroppedInMirror = f > 42;
    return {
      envMode: "bathroom",
      lightMood: "interior",
      sunAngles: { az: 62, el: 44 },
      camPos: cam.pos,
      camLook: cam.look,
      fov: cam.fov ?? 40,
      roll: cam.roll ?? 0,
      focusPoint: [0, 1.45, -2.4],
      cInf: DOF_PRESETS.MEDIUM,
      fogOpacity: 0,
      writeProgress: 0,
      doorwayShadow: 0,
      shatteredGlass: glassDroppedInMirror,
      emergencyProps: false,
      actors: [
        {
          key: `s1_realMan|${blink(40)}`,
          x: -0.52,
          y: 0,
          z: -1.15,
          draw: (pen, light) =>
            drawBobCharacter(pen, MAN_OUTFIT, {
              view: "front",
              pose: "hold",
              expr: f < 90 ? "neutral" : "shock",
              facing: 1,
              look: 0.3,
              blink: blink(40),
              prop: "coffee",
              light,
              seed: 11,
            }),
        },
        {
          key: `s1_mirMan|${glassDroppedInMirror ? "p" : "h"}|${Math.round(t * 4)}`,
          x: 0.16,
          y: 0,
          z: -3.35,
          draw: (pen, light) =>
            drawBobCharacter(pen, MAN_OUTFIT, {
              view: "front",
              pose: glassDroppedInMirror ? "panic" : "hold",
              expr: glassDroppedInMirror ? "shock" : "neutral",
              facing: -1,
              look: -0.2,
              prop: glassDroppedInMirror ? "none" : "coffee",
              light,
              seed: 12,
            }),
        },
      ],
    };
  }

  // -------------------------------------------------------------------------
  // SHOT 2 (155..366): Office / Elevator — Phone ringing & stranger in reflection
  // -------------------------------------------------------------------------
  if (f < 366) {
    const u = (f - 155) / 211;
    const cam = dolly([0.85, 1.62, 1.6], [-0.1, 1.45, -2.2], pushK(f, 155, 0.0024), { fov: 40, roll: 0.012 });
    const strangerWalk = Math.round(((u * 1.4) % 1) * 16) / 16;
    return {
      envMode: "office",
      lightMood: "interior",
      sunAngles: { az: 58, el: 40 },
      camPos: cam.pos,
      camLook: cam.look,
      fov: cam.fov ?? 40,
      roll: cam.roll ?? 0,
      focusPoint: [0, 1.45, -2.35],
      cInf: DOF_PRESETS.MEDIUM,
      fogOpacity: 0,
      writeProgress: 0,
      doorwayShadow: 0,
      shatteredGlass: false,
      emergencyProps: false,
      actors: [
        {
          key: `s2_realWorker|${blink(210)}`,
          x: 0.65,
          y: 0,
          z: -0.95,
          draw: (pen, light) =>
            drawBobCharacter(
              pen,
              { top: "#e6edf4", coat: "#344454", pants: "#242b33", hair: "messy", hairColor: "#3b2a20", glasses: true },
              {
                view: "front",
                pose: f > 290 ? "hold" : "stand",
                expr: f > 290 ? "worried" : "neutral",
                facing: -1,
                look: -0.4,
                blink: blink(210),
                prop: f > 290 ? "phone" : "none",
                light,
                seed: 21,
              }
            ),
        },
        {
          key: `s2_mirWorker|${blink(190)}`,
          x: -0.35,
          y: 0,
          z: -3.25,
          draw: (pen, light) =>
            drawBobCharacter(
              pen,
              { top: "#e6edf4", coat: "#344454", pants: "#242b33", hair: "messy", hairColor: "#3b2a20", glasses: true },
              {
                view: "front",
                pose: "hold",
                expr: "shock",
                facing: 1,
                look: 0.2,
                blink: blink(190),
                prop: "phone",
                light,
                seed: 22,
              }
            ),
        },
        {
          key: `s2_stranger|${strangerWalk}`,
          x: 0.85 - u * 0.75,
          y: 0,
          z: -4.15,
          mirror: true,
          draw: (pen, light) =>
            drawBobCharacter(
              pen,
              { top: "#536578", coat: "#28323d", pants: "#1c2229", hair: "cap", hatColor: "#364452" },
              { view: "side", pose: "walk", expr: "deadpan", phase: strangerWalk, light, seed: 23 }
            ),
        },
      ],
    };
  }

  // -------------------------------------------------------------------------
  // SHOT 3 (366..567): Science Lab — High-speed clocks (+10.00s ahead)
  // -------------------------------------------------------------------------
  if (f < 567) {
    const cam = dolly([-0.45, 1.62, 3.05], [-0.1, 1.55, -1.8], pushK(f, 366, 0.0022), { fov: 42, roll: -0.01 });
    return {
      envMode: "lab",
      lightMood: "interior",
      sunAngles: { az: 70, el: 46 },
      camPos: cam.pos,
      camLook: cam.look,
      fov: cam.fov ?? 42,
      roll: cam.roll ?? 0,
      focusPoint: [0, 1.55, -1.9],
      cInf: DOF_PRESETS.MILD,
      fogOpacity: 0,
      writeProgress: 0,
      doorwayShadow: 0,
      shatteredGlass: false,
      emergencyProps: false,
      actors: [
        {
          key: `s3_sci1|${blink(430)}`,
          x: -0.95,
          y: 0,
          z: -0.55,
          draw: (pen, light) =>
            drawBobCharacter(
              pen,
              { top: "#d0dce8", coat: "#eef3f8", pants: "#2b3540", hair: "bald", glasses: true },
              {
                view: "front",
                pose: "hold",
                expr: f > 480 ? "shock" : "stern",
                facing: 1,
                look: 0.5,
                blink: blink(430),
                prop: "clipboard",
                light,
                seed: 31,
              }
            ),
        },
        {
          key: `s3_sci2|${blink(500)}`,
          x: 0.92,
          y: 0,
          z: -0.65,
          draw: (pen, light) =>
            drawBobCharacter(
              pen,
              { top: "#c7d4e0", coat: "#eef3f8", pants: "#2b3540", hair: "bun", hairColor: "#36251c" },
              {
                view: "front",
                pose: "point",
                expr: f > 480 ? "worried" : "neutral",
                facing: -1,
                look: -0.4,
                blink: blink(500),
                light,
                seed: 32,
              }
            ),
        },
        {
          key: `s3_mirSci`,
          x: 0.15,
          y: 0,
          z: -3.05,
          draw: (pen, light) =>
            drawBobCharacter(
              pen,
              { top: "#d0dce8", coat: "#eef3f8", pants: "#2b3540", hair: "bald", glasses: true },
              {
                view: "front",
                pose: "panic",
                expr: "shock",
                facing: 0,
                look: 0,
                light,
                seed: 33,
              }
            ),
        },
      ],
    };
  }

  // -------------------------------------------------------------------------
  // SHOT 4 (567..695): Night City — Emergency crews using mirrors
  // -------------------------------------------------------------------------
  if (f < 695) {
    const cam = dolly([1.2, 1.65, 2.2], [-0.4, 1.35, -3.2], pushK(f, 567, 0.0028), { fov: 42, roll: 0.014 });
    return {
      envMode: "cityNight",
      lightMood: "night",
      sunAngles: { az: 52, el: 34 },
      camPos: cam.pos,
      camLook: cam.look,
      fov: cam.fov ?? 42,
      roll: cam.roll ?? 0,
      focusPoint: [-0.4, 1.35, -3.2],
      cInf: DOF_PRESETS.MILD,
      fogOpacity: 0,
      writeProgress: 0,
      doorwayShadow: 0,
      shatteredGlass: false,
      emergencyProps: true,
      actors: [
        {
          key: `s4_crew1|${blink(610)}`,
          x: -0.95,
          y: 0,
          z: -2.4,
          draw: (pen, light) =>
            drawBobCharacter(
              pen,
              { top: "#f2f5f8", coat: "#e06d3b", pants: "#2a313b", hair: "cap", hatColor: "#2e4054" },
              {
                view: "front",
                pose: "point",
                expr: "stern",
                facing: 1,
                look: 0.4,
                blink: blink(610),
                light,
                seed: 41,
              }
            ),
        },
        {
          key: `s4_civ|${blink(645)}`,
          x: 0.65,
          y: 0,
          z: -3.3,
          draw: (pen, light) =>
            drawBobCharacter(
              pen,
              { top: "#728699", coat: "#3b4957", pants: "#222930", hair: "short", hairColor: "#2d1f18" },
              {
                view: "front",
                pose: "panic",
                expr: "shock",
                facing: -1,
                look: -0.5,
                blink: blink(645),
                light,
                seed: 42,
              }
            ),
        },
      ],
    };
  }

  // -------------------------------------------------------------------------
  // SHOT 5 (695..845): Night City — Criminal reading shopfront reflection
  // -------------------------------------------------------------------------
  if (f < 845) {
    const u = (f - 695) / 150;
    const cam = dolly([1.15, 1.58, 1.85], [-1.95, 1.48, -1.95], pushK(f, 695, 0.0026), { fov: 42, roll: -0.015 });
    const walkPhase = Math.round(((u * 1.5) % 1) * 16) / 16;
    return {
      envMode: "cityNight",
      lightMood: "night",
      sunAngles: { az: 48, el: 30 },
      camPos: cam.pos,
      camLook: cam.look,
      fov: cam.fov ?? 42,
      roll: cam.roll ?? 0,
      focusPoint: [-2.1, 1.45, -1.75],
      cInf: DOF_PRESETS.MEDIUM,
      fogOpacity: 0,
      writeProgress: 0,
      doorwayShadow: 0,
      shatteredGlass: false,
      emergencyProps: false,
      actors: [
        {
          key: `s5_criminal`,
          x: -1.35,
          y: 0,
          z: -0.75,
          draw: (pen, light) =>
            drawBobCharacter(
              pen,
              { top: "#2d3540", coat: "#1e242c", pants: "#171b22", hair: "beanie", hatColor: "#2c3440" },
              {
                view: "front",
                pose: "think",
                expr: "deadpan",
                facing: -1,
                look: -0.6,
                light,
                seed: 51,
              }
            ),
        },
        {
          key: `s5_victimRefl|${walkPhase}`,
          x: -3.55,
          y: 0.14,
          z: -2.4 + u * 1.2,
          draw: (pen, light) =>
            drawBobCharacter(
              pen,
              { top: "#8da2b5", coat: "#455566", pants: "#28303a", hair: "short", hairColor: "#3a281e" },
              {
                view: "side",
                pose: "walk",
                expr: "neutral",
                phase: walkPhase,
                light,
                seed: 52,
              }
            ),
        },
      ],
    };
  }

  // -------------------------------------------------------------------------
  // SHOT 6 (845..994): Bathroom — Woman standing alone, calm turning uneasy
  // -------------------------------------------------------------------------
  if (f < 994) {
    const cam = dolly([-0.68, 1.58, 1.25], [-0.04, 1.52, -2.4], pushK(f, 845, 0.0022), { fov: 39, roll: 0 });
    return {
      envMode: "bathroom",
      lightMood: "interior",
      sunAngles: { az: 64, el: 40 },
      camPos: cam.pos,
      camLook: cam.look,
      fov: cam.fov ?? 39,
      roll: cam.roll ?? 0,
      focusPoint: [0, 1.52, -2.5],
      cInf: DOF_PRESETS.CLOSEUP,
      fogOpacity: 0.08,
      writeProgress: 0,
      doorwayShadow: 0,
      shatteredGlass: false,
      emergencyProps: false,
      actors: [
        {
          key: `s6_realWoman|${blink(890)}`,
          x: -0.52,
          y: 0,
          z: -1.12,
          draw: (pen, light) =>
            drawBobCharacter(pen, WOMAN_OUTFIT, {
              view: "front",
              pose: "stand",
              expr: f < 930 ? "neutral" : "worried",
              facing: 1,
              look: 0.35,
              blink: blink(890),
              light,
              seed: 61,
            }),
        },
        {
          key: `s6_mirWoman`,
          x: 0.12,
          y: 0,
          z: -3.3,
          draw: (pen, light) =>
            drawBobCharacter(pen, WOMAN_OUTFIT, {
              view: "front",
              pose: "stand",
              expr: "deadpan",
              facing: 0,
              look: 0,
              light,
              seed: 62,
            }),
        },
      ],
    };
  }

  // -------------------------------------------------------------------------
  // SHOT 7 (994..1124): Bathroom — Reflection stops copying, stares straight
  // -------------------------------------------------------------------------
  if (f < 1124) {
    const u = (f - 994) / 130;
    const cam = dolly([-0.55, 1.56, 0.72], [0.06, 1.54, -2.85], pushK(f, 994, 0.0024), { fov: 36, roll: -0.01 });
    return {
      envMode: "bathroom",
      lightMood: "interior",
      sunAngles: { az: 64, el: 38 },
      camPos: cam.pos,
      camLook: cam.look,
      fov: cam.fov ?? 36,
      roll: cam.roll ?? 0,
      focusPoint: [0.08, 1.54, -3.1],
      cInf: DOF_PRESETS.CLOSEUP,
      fogOpacity: 0.18 + u * 0.14,
      writeProgress: 0,
      doorwayShadow: 0,
      shatteredGlass: false,
      emergencyProps: false,
      actors: [
        {
          key: `s7_realWoman|${blink(1040)}`,
          x: -0.58,
          y: 0,
          z: -1.05,
          draw: (pen, light) =>
            drawBobCharacter(pen, WOMAN_OUTFIT, {
              view: "front",
              pose: "think",
              expr: f < 1055 ? "worried" : "nervous",
              facing: 1,
              look: 0.45,
              blink: blink(1040),
              light,
              seed: 61,
            }),
        },
        {
          key: `s7_mirWoman`,
          x: 0.1,
          y: 0,
          z: -3.15,
          draw: (pen, light) =>
            drawBobCharacter(pen, WOMAN_OUTFIT, {
              view: "front",
              pose: "stand",
              expr: "deadpan",
              facing: 0,
              look: 0,
              light,
              seed: 62,
            }),
        },
      ],
    };
  }

  // -------------------------------------------------------------------------
  // SHOT 8 (1124..1240): Bathroom — Woman freezes; reflection raises one hand
  // -------------------------------------------------------------------------
  if (f < 1240) {
    const u = (f - 1124) / 116;
    const cam = dolly([-0.38, 1.55, 0.35], [0.08, 1.56, -2.9], pushK(f, 1124, 0.0026), { fov: 34, roll: 0 });
    return {
      envMode: "bathroom",
      lightMood: "interior",
      sunAngles: { az: 64, el: 36 },
      camPos: cam.pos,
      camLook: cam.look,
      fov: cam.fov ?? 34,
      roll: cam.roll ?? 0,
      focusPoint: [0.08, 1.56, -3.0],
      cInf: DOF_PRESETS.CLOSEUP,
      fogOpacity: 0.32 + u * 0.25,
      writeProgress: 0,
      doorwayShadow: 0,
      shatteredGlass: false,
      emergencyProps: false,
      actors: [
        {
          key: `s8_realWoman`,
          x: -0.56,
          y: 0,
          z: -1.02,
          draw: (pen, light) =>
            drawBobCharacter(pen, WOMAN_OUTFIT, {
              view: "front",
              pose: "stand",
              expr: "shock",
              facing: 1,
              look: 0.4,
              light,
              seed: 61,
            }),
        },
        {
          key: `s8_mirWoman|${f > 1170 ? "raise" : "still"}`,
          x: 0.08,
          y: 0,
          z: -2.98,
          draw: (pen, light) =>
            drawBobCharacter(pen, WOMAN_OUTFIT, {
              view: "front",
              pose: f > 1170 ? "wave" : "stand",
              expr: "deadpan",
              facing: 0,
              look: 0,
              light,
              seed: 62,
            }),
        },
      ],
    };
  }

  // -------------------------------------------------------------------------
  // SHOT 9 (1240..1350): Bathroom — Macro on fogged mirror as it writes
  // -------------------------------------------------------------------------
  if (f < 1350) {
    const u = (f - 1240) / 110;
    const cam = dolly([0.12, 1.66, -0.35], [0.0, 1.68, -2.36], pushK(f, 1240, 0.0022), { fov: 32, roll: 0 });
    return {
      envMode: "bathroom",
      lightMood: "interior",
      sunAngles: { az: 64, el: 34 },
      camPos: cam.pos,
      camLook: cam.look,
      fov: cam.fov ?? 32,
      roll: cam.roll ?? 0,
      focusPoint: [0, 1.68, -2.36],
      cInf: DOF_PRESETS.EXTREME,
      fogOpacity: 0.57 + u * 0.35,
      writeProgress: glide(u) * 0.65,
      doorwayShadow: 0,
      shatteredGlass: false,
      emergencyProps: false,
      actors: [
        {
          key: `s9_mirWoman`,
          x: 0.06,
          y: 0,
          z: -2.92,
          draw: (pen, light) =>
            drawBobCharacter(pen, WOMAN_OUTFIT, {
              view: "front",
              pose: "point",
              expr: "deadpan",
              facing: 0,
              look: 0,
              light,
              seed: 62,
            }),
        },
      ],
    };
  }

  // -------------------------------------------------------------------------
  // SHOT 10 (1350..1445): Bathroom — "BEHIND YOU." + dark figure in doorway
  // -------------------------------------------------------------------------
  const u = Math.min(1, (f - 1350) / 75);
  const baseCam = dolly([-0.38, 1.58, 0.85], [0.05, 1.62, -2.5], pushK(f, 1350, 0.002), { fov: 40, roll: 0 });
  const kick = kickAt(f, [[1396, 0.22]]);
  const kicked = applyKick({ pos: baseCam.pos, look: baseCam.look, fov: baseCam.fov ?? 40, roll: baseCam.roll ?? 0 }, kick);

  return {
    envMode: "bathroom",
    lightMood: "interior",
    sunAngles: { az: 64, el: 32 },
    camPos: kicked.pos,
    camLook: kicked.look,
    fov: kicked.fov ?? 40,
    roll: kicked.roll ?? 0,
    focusPoint: [0.05, 1.66, -2.38],
    cInf: DOF_PRESETS.CLOSEUP,
    fogOpacity: 0.65,
    writeProgress: 0.65 + glide(Math.min(1, u * 1.4)) * 0.35,
    doorwayShadow: glide(Math.max(0, (u - 0.18) / 0.82)),
    shatteredGlass: false,
    emergencyProps: false,
    actors: [
      {
        key: `s10_realWoman`,
        x: -0.62,
        y: 0,
        z: -1.05,
        draw: (pen, light) =>
          drawBobCharacter(pen, WOMAN_OUTFIT, {
            view: "front",
            pose: "panic",
            expr: "shock",
            facing: 1,
            look: 0.4,
            light,
            seed: 61,
          }),
      },
      {
        key: `s10_mirWoman`,
        x: 0.08,
        y: 0,
        z: -3.02,
        draw: (pen, light) =>
          drawBobCharacter(pen, WOMAN_OUTFIT, {
            view: "front",
            pose: "stand",
            expr: "deadpan",
            facing: 0,
            look: 0,
            light,
            seed: 62,
          }),
      },
    ],
  };
}
