import {
  DOF_PRESETS,
  dolly,
  glide,
  lerp3,
  pushK,
  type BobCharOpts,
  type BobOutfit,
  type StudioActorPlacement,
  type StudioMood,
  type V3,
} from "../../studio";
import type { WreckingBallUpdateParams } from "./wreckingBallEnv";

export const TOTAL_FRAMES = 1369; // 45.622s @ 30fps

// ---------------------------------------------------------------------------
// Character Outfits
// ---------------------------------------------------------------------------
export const ENGINEER_OUTFIT: BobOutfit = {
  top: "#f4f6f8",
  coat: "#3b4654",
  pants: "#272d38",
  shoes: "#1a1820",
  hair: "cap",
  hatColor: "#eab308",
  glasses: true,
};

export const DEVELOPER_OUTFIT: BobOutfit = {
  top: "#f8fafc",
  coat: "#1e3a5f",
  tie: "#eab308",
  pants: "#172554",
  shoes: "#111827",
  hair: "messy",
  hairColor: "#2c1d18",
};

export const WORKER_OUTFIT: BobOutfit = {
  top: "#e07a38",
  pants: "#2d3a4b",
  shoes: "#1e1b24",
  hair: "cap",
  hatColor: "#facc15",
};

// ---------------------------------------------------------------------------
// Frame Evaluation State
// ---------------------------------------------------------------------------
export interface WreckingBallFrameState {
  camPos: V3;
  camLook: V3;
  fov: number;
  roll: number;
  focusPoint: V3;
  cInf: number;
  lightMood: StudioMood;
  sunAngles: { az: number; el: number };
  worldParams: WreckingBallUpdateParams;
  actors: StudioActorPlacement[];
  callout: { text: string; visible: boolean; accentColor?: string } | null;
}

type DrawFn = (pen: any, outfit: BobOutfit, opts: BobCharOpts) => void;

function blinkAt(f: number, period = 92, offset = 0): number {
  const m = (f + offset) % period;
  return m >= period - 4 ? 1 : 0;
}

function quant(v: number, step = 0.05): number {
  return Math.round(v / step) * step;
}

export function evaluateWreckingBallFrame(f: number, drawBob: DrawFn): WreckingBallFrameState {
  const t = f / 30;
  const engBlink = blinkAt(f, 88, 12);
  const devBlink = blinkAt(f, 96, 41);

  // Default world state
  let zone: WreckingBallUpdateParams["zone"] = "interior";
  let sphereAngle = Math.sin(t * 0.9) * 0.015;
  let towerLean = 0;
  let neighborFlex = 0;
  let panePop: [number, number, number] = [0, 0, 0];
  let rainIntensity = 0;
  let lightning = 0;
  let calendarMonth = 0;
  let cutawayGlow = 0;
  let notePeel = 0;

  let lightMood: StudioMood = "day";
  let sunAngles = { az: 64, el: 44 };
  let camPos: V3 = [0, 2.2, 6.2];
  let camLook: V3 = [0, 2.5, 0];
  let fov = 40;
  let roll = 0;
  let focusPoint: V3 = [0, 2.5, 0];
  let cInf: number = DOF_PRESETS.MEDIUM;
  let callout: WreckingBallFrameState["callout"] = null;

  const actors: StudioActorPlacement[] = [];

  // =========================================================================
  // BEAT 1 — THE HOOK (0.00s - 5.64s | f 0..169)
  // =========================================================================
  if (f < 50) {
    // Shot 1 (f 0..50): Tight foreground ECU on braided cables & 660T gold sphere rim; Engineer blurred below
    const c = dolly([3.1, 4.4, 6.4], [-0.5, 2.7, -0.4], pushK(f, 0, 0.004), { fov: 38, roll: -0.02 });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 38;
    roll = c.roll ?? 0;
    focusPoint = [0, 3.2, 0];
    cInf = DOF_PRESETS.CLOSEUP;
    sphereAngle = Math.sin(t * 1.4) * 0.025;

    const lookUp = f > 22 ? 0.4 : -0.2;
    actors.push({
      key: `eng_s1_${engBlink}_${lookUp}`,
      x: -2.4,
      y: 0.02,
      z: -1.8,
      draw: (pen, light) =>
        drawBob(pen, ENGINEER_OUTFIT, {
          view: "front",
          pose: "hold",
          expr: "neutral",
          facing: 1,
          look: lookUp,
          blink: engBlink,
          headTilt: -8,
          prop: "clipboard",
          light,
          seed: 3,
        }),
    });
  } else if (f < 105) {
    // Shot 2 (f 50..105): Low-angle wide reveal looking straight up the 4-story hollow core (88F-92F)
    const u = glide((f - 50) / 55);
    camPos = lerp3([0.4, 0.9, 5.2], [0.0, 1.4, 6.4], u);
    camLook = lerp3([0, 3.2, -1.5], [0, 13.5, -2.5], u);
    fov = 48 - u * 4;
    roll = 0.015 * (1 - u);
    focusPoint = [0, 8.0, -1.5];
    cInf = DOF_PRESETS.MILD;
    sphereAngle = Math.sin(t * 1.2) * 0.02;

    actors.push({
      key: `worker_s2_${f > 75 ? 1 : 0}`,
      x: 3.4,
      y: 5.7,
      z: -5.4,
      draw: (pen, light) =>
        drawBob(pen, WORKER_OUTFIT, {
          view: "front",
          pose: f > 75 ? "wave" : "stand",
          expr: "neutral",
          facing: -1,
          blink: engBlink,
          light,
          seed: 9,
        }),
    });
  } else if (f < 169) {
    // Shot 3 (f 105..169): Whip-pan across empty luxury penthouse void + "4 LUXURY FLOORS: EMPTY" easel
    const u = glide((f - 105) / 48);
    camPos = lerp3([-4.8, 1.85, 5.6], [-1.2, 1.75, 5.4], u);
    camLook = lerp3([-3.2, 1.45, 1.8], [-1.8, 1.45, 1.8], u);
    fov = 40;
    roll = -0.02 * (1 - u);
    focusPoint = [-2.4, 1.4, 2.2];
    cInf = DOF_PRESETS.MILD;

    const engPose = f > 142 ? "stand" : "hold";
    actors.push({
      key: `eng_s3_${engPose}_${engBlink}`,
      x: -1.1,
      y: 0.02,
      z: 2.2,
      draw: (pen, light) =>
        drawBob(pen, ENGINEER_OUTFIT, {
          view: "front",
          pose: engPose,
          expr: "deadpan",
          facing: -1,
          look: -0.4,
          blink: engBlink,
          prop: engPose === "hold" ? "clipboard" : "none",
          light,
          seed: 3,
        }),
    });
  }

  // =========================================================================
  // BEAT 2 — STAKES & CONFLICT (5.64s - 14.16s | f 169..425)
  // =========================================================================
  else if (f < 245) {
    // Shot 4 (f 169..245): Backward dolly tracking Developer storming down 90th-floor glass corridor waving $4M invoice
    const u = (f - 169) / 76;
    const walkPhase = quant(((f - 169) / 14) % 1, 0.04);
    const devX = 9.8 - u * 4.4;
    camPos = [devX - 2.6, 1.68, 3.6];
    camLook = [devX, 1.48, 0.6];
    fov = 38;
    roll = Math.sin(t * 8) * 0.012;
    focusPoint = [devX, 1.45, 0.6];
    cInf = DOF_PRESETS.MEDIUM;
    callout = { text: "$4,000,000 INVOICE", visible: f >= 188 && f <= 238, accentColor: "#ef4444" };

    const devExpr = f > 210 ? "shock" : "stern";
    actors.push({
      key: `dev_s4_${walkPhase}_${devExpr}_${devBlink}`,
      x: devX,
      y: 0.02,
      z: 0.6,
      draw: (pen, light) =>
        drawBob(pen, DEVELOPER_OUTFIT, {
          view: "side",
          pose: "walk",
          expr: devExpr,
          mouthOverride: f % 10 < 5 ? "open" : "mid",
          phase: walkPhase,
          facing: -1,
          blink: devBlink,
          prop: "folder",
          light,
          seed: 12,
        }),
    });
  } else if (f < 345) {
    // Shot 5 (f 245..345): Tight two-shot at observation rail (Developer left yelling up at sphere, Engineer right calm)
    const c = dolly([0.0, 1.68, 8.8], [0.0, 1.60, 3.2], pushK(f, 245, 0.0025), { fov: 40, roll: 0.01 });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 40;
    roll = c.roll ?? 0;
    focusPoint = [0, 1.5, 3.3];
    cInf = DOF_PRESETS.MEDIUM;

    const devPose = f > 285 ? "point" : "wave";
    const devExpr = f > 300 ? "stern" : "talking";
    actors.push(
      {
        key: `dev_s5_${devPose}_${devExpr}_${devBlink}_${f % 8 < 4 ? 1 : 0}`,
        x: -0.65,
        y: 0.02,
        z: 3.3,
        draw: (pen, light) =>
          drawBob(pen, DEVELOPER_OUTFIT, {
            view: "front",
            pose: devPose,
            expr: devExpr,
            mouthOverride: f % 8 < 4 ? "open" : "mid",
            facing: 1,
            look: 0.6,
            blink: devBlink,
            headTilt: f > 285 ? -10 : 0,
            prop: "folder",
            light,
            seed: 12,
          }),
      },
      {
        key: `eng_s5_${engBlink}`,
        x: 0.65,
        y: 0.02,
        z: 3.2,
        draw: (pen, light) =>
          drawBob(pen, ENGINEER_OUTFIT, {
            view: "front",
            pose: "hold",
            expr: "deadpan",
            facing: -1,
            look: -0.6,
            blink: engBlink,
            prop: "clipboard",
            light,
            seed: 3,
          }),
      }
    );
  } else if (f < 425) {
    // Shot 6 (f 345..425): Continuous pan following Engineer pointing calmly toward steel cables and walking away
    const u = glide((f - 345) / 80);
    camPos = lerp3([0.3, 1.7, 8.5], [2.2, 1.75, 8.0], u);
    camLook = lerp3([0.1, 1.65, 3.2], [1.2, 2.0, 0.8], u);
    fov = 40;
    focusPoint = [0.7, 1.6, 3.1];
    cInf = DOF_PRESETS.MILD;

    const engWalk = f > 382;
    const walkPhase = engWalk ? quant(((f - 382) / 16) % 1, 0.04) : 0;
    const engX = engWalk ? 0.65 + ((f - 382) / 43) * 2.2 : 0.65;

    actors.push(
      {
        key: `dev_s6_${devBlink}`,
        x: -0.65,
        y: 0.02,
        z: 3.3,
        draw: (pen, light) =>
          drawBob(pen, DEVELOPER_OUTFIT, {
            view: "front",
            pose: "stand",
            expr: "stern",
            facing: 1,
            look: 0.8,
            blink: devBlink,
            light,
            seed: 12,
          }),
      },
      {
        key: `eng_s6_${engWalk ? walkPhase : "pt"}_${engBlink}`,
        x: engX,
        y: 0.02,
        z: 3.1,
        draw: (pen, light) =>
          drawBob(pen, ENGINEER_OUTFIT, {
            view: engWalk ? "side" : "front",
            pose: engWalk ? "walk" : "point",
            expr: "neutral",
            phase: walkPhase,
            facing: 1,
            look: engWalk ? 0 : -0.4,
            headTilt: engWalk ? 0 : -14,
            blink: engBlink,
            prop: "clipboard",
            light,
            seed: 3,
          }),
      }
    );
  }

  // =========================================================================
  // BEAT 3 — FALSE PROOF / UTOPIA (14.16s - 26.76s | f 425..803)
  // =========================================================================
  else if (f < 500) {
    // Shot 7 (f 425..500): Warm golden aerial shot of gleaming finished skyscraper & blue sky
    zone = "exterior";
    lightMood = "golden";
    sunAngles = { az: 48, el: 32 };
    const u = glide((f - 425) / 75);
    camPos = lerp3([6.5, 16.5, -14.0], [11.5, 19.0, -7.5], u);
    camLook = [0, 11.0, -32.0];
    fov = 42;
    roll = -0.015;
    focusPoint = [0, 12.0, -32.0];
    cInf = DOF_PRESETS.WIDE;
    calendarMonth = Math.min(5, Math.floor(u * 5.5));
  } else if (f < 575) {
    // Shot 8 (f 500..575): Tight close-up on floor measurement arc as pointer needle nudges to 1 INCH
    lightMood = "golden";
    sunAngles = { az: 54, el: 36 };
    const u = glide((f - 500) / 75);
    camPos = lerp3([0.6, 1.35, 3.3], [0.85, 1.05, 2.55], u);
    camLook = [0.65, 0.15, 0.0];
    fov = 34;
    focusPoint = [0.65, 0.15, 0.0];
    cInf = DOF_PRESETS.CLOSEUP;
    sphereAngle = 0.015 + u * 0.035; // shifts past 1 INCH mark
    callout = { text: "SHIFT: 1 INCH", visible: f >= 515 && f <= 568, accentColor: "#38bdf8" };
  } else if (f < 670) {
    // Shot 9 (f 575..670): Crane tilt down onto floor needle hitting 3 INCHES, then 1 FOOT
    lightMood = "golden";
    sunAngles = { az: 54, el: 36 };
    const u = glide((f - 575) / 95);
    camPos = lerp3([1.4, 2.4, 3.6], [1.2, 1.15, 2.65], u);
    camLook = [1.1, 0.25, 0.0];
    fov = 35;
    focusPoint = [1.1, 0.2, 0.0];
    cInf = DOF_PRESETS.CLOSEUP;
    sphereAngle = u < 0.5 ? 0.05 + u * 0.07 : 0.085 + (u - 0.5) * 0.12;
    callout = {
      text: u < 0.5 ? "SQUALL: 3 INCHES" : "GALE: 1 FOOT",
      visible: f >= 585 && f <= 662,
      accentColor: "#facc15",
    };
  } else if (f < 803) {
    // Shot 10 (f 670..803): Plush penthouse office; Developer leans by glass ("WRECKING BALL GUY"), grins, raises coffee
    lightMood = "golden";
    sunAngles = { az: 45, el: 28 };
    const c = dolly([9.2, 1.72, 5.0], [8.5, 1.48, 0.3], pushK(f, 670, 0.0022), { fov: 40, roll: 0.015 });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 38;
    roll = c.roll ?? 0;
    focusPoint = [8.6, 1.5, 0.5];
    cInf = DOF_PRESETS.MEDIUM;
    calendarMonth = 5;

    const tapPhase = f >= 705 && f <= 742;
    const devExpr = f >= 742 ? "laugh" : "grin";
    actors.push({
      key: `dev_s10_${tapPhase ? "tap" : "hold"}_${devExpr}_${devBlink}`,
      x: 8.3,
      y: 0.02,
      z: 0.5,
      draw: (pen, light) =>
        drawBob(pen, DEVELOPER_OUTFIT, {
          view: "front",
          pose: tapPhase ? "wave" : "hold",
          expr: devExpr,
          mouthOverride: f >= 742 && f % 9 < 5 ? "open" : undefined,
          facing: -1,
          look: -0.5,
          blink: devBlink,
          prop: tapPhase ? "none" : "coffee",
          light,
          seed: 12,
        }),
    });
  }

  // =========================================================================
  // BEAT 4 — TIPPING POINT (26.76s - 36.13s | f 803..1084)
  // =========================================================================
  else if (f < 885) {
    // Shot 11 (f 803..885): Dutch-tilt exterior wide of skyline as Category 5 typhoon slams the coast
    zone = "exterior";
    lightMood = "night";
    sunAngles = { az: 120, el: 22 };
    rainIntensity = 1.0;
    lightning = f === 824 || f === 862 ? 1 : 0;
    towerLean = -0.022 + Math.sin(t * 4.5) * 0.008;
    neighborFlex = 0.5;

    const u = glide((f - 803) / 82);
    camPos = lerp3([14.0, 14.0, -8.0], [9.5, 16.5, -13.0], u);
    camLook = [0, 10.5, -32.0];
    fov = 44 - u * 4;
    roll = -0.11 + Math.sin(t * 16) * 0.014; // Dutch tilt + storm shudder
    focusPoint = [0, 11.0, -32.0];
    cInf = DOF_PRESETS.WIDE;
    callout = { text: "CATEGORY 5 TYPHOON", visible: f >= 812 && f <= 875, accentColor: "#38bdf8" };
  } else if (f < 991) {
    // Shot 12 (f 885..991): Neighboring glass towers flexing violently; 3 glass panels pop outward in 3-step rhythm
    zone = "exterior";
    lightMood = "night";
    sunAngles = { az: 120, el: 22 };
    rainIntensity = 1.0;
    neighborFlex = 1.0;
    towerLean = -0.03 + Math.sin(t * 5.0) * 0.01;
    panePop = [
      Math.max(0, Math.min(1, (f - 910) / 28)),
      Math.max(0, Math.min(1, (f - 928) / 28)),
      Math.max(0, Math.min(1, (f - 946) / 28)),
    ];

    const u = glide((f - 885) / 106);
    camPos = lerp3([-11.0, 6.0, -14.0], [2.0, 12.0, -12.0], u);
    camLook = [-4.0, 10.5, -33.0];
    fov = 42;
    roll = Math.sin(t * 5.0) * 0.04;
    focusPoint = [-10.0, 10.0, -32.0];
    cInf = DOF_PRESETS.MILD;
  } else if (f < 1084) {
    // Shot 13 (f 991..1084): Tight foreground ECU on Developer's porcelain coffee cup (dead-steady, zero ripples!)
    lightMood = "night";
    sunAngles = { az: 115, el: 26 };
    rainIntensity = 0.65;
    const c = dolly([9.85, 1.32, 1.55], [9.85, 1.12, 0.32], pushK(f, 991, 0.0042), { fov: 34, roll: 0 });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 34;
    roll = 0; // dead-steady!
    focusPoint = [9.85, 1.12, 0.32];
    cInf = DOF_PRESETS.EXTREME; // blurs terrified Developer behind

    actors.push({
      key: `dev_s13_${devBlink}`,
      x: 10.6,
      y: 0.02,
      z: -1.1,
      draw: (pen, light) =>
        drawBob(pen, DEVELOPER_OUTFIT, {
          view: "front",
          pose: "stand",
          expr: "shock",
          facing: 0,
          blink: devBlink,
          light,
          seed: 12,
        }),
    });
  }

  // =========================================================================
  // BEAT 5 — MECHANISM REVEAL & CLOSED LOOP (36.13s - 45.62s | f 1084..1369)
  // =========================================================================
  else if (f < 1285) {
    // Shot 14 (f 1084..1285): 6.7s LONG CONTINUOUS TAKE — pull through glass wall from penthouse into atrium,
    // orbiting the 660-ton sphere swinging dramatically right past 5 FT mark while tower leans left!
    zone = "cutaway";
    lightMood = "night";
    sunAngles = { az: 72, el: 40 };
    cutawayGlow = glide((f - 1105) / 30);

    // Counter-phase oscillation: tower leans left (-), sphere swings right (+)
    const osc = Math.sin(((f - 1084) / 52) * Math.PI);
    towerLean = -0.045 * Math.abs(osc);
    sphereAngle = 0.24 * Math.sin(((f - 1084) / 48) * Math.PI + 0.35);

    const u = glide((f - 1084) / 201);
    if (u < 0.35) {
      const s = u / 0.35;
      camPos = lerp3([8.8, 1.85, 3.6], [4.2, 2.3, 5.8], s);
      camLook = lerp3([6.2, 2.2, 0.5], [0.2, 2.6, 0.0], s);
      fov = 40;
    } else if (u < 0.72) {
      const s = (u - 0.35) / 0.37;
      camPos = lerp3([4.2, 2.3, 5.8], [-2.8, 1.5, 6.2], s);
      camLook = lerp3([0.2, 2.6, 0.0], [0.4, 2.0, 0.0], s);
      fov = 42;
    } else {
      const s = (u - 0.72) / 0.28;
      camPos = lerp3([-2.8, 1.5, 6.2], [0.2, 2.8, 8.6], s);
      camLook = lerp3([0.4, 2.0, 0.0], [0.0, 2.9, 0.0], s);
      fov = 44;
    }
    roll = -0.02 * Math.sin(u * Math.PI);
    focusPoint = [0, 2.6, 0];
    cInf = DOF_PRESETS.MILD;
    callout = { text: "TUNED MASS DAMPER", visible: f >= 1105 && f <= 1210, accentColor: "#fb923c" };

    actors.push({
      key: `eng_s14_${engBlink}`,
      x: -4.2,
      y: 0.02,
      z: -1.8,
      draw: (pen, light) =>
        drawBob(pen, ENGINEER_OUTFIT, {
          view: "front",
          pose: "hold",
          expr: "smile",
          facing: 1,
          look: 0.4,
          blink: engBlink,
          prop: "clipboard",
          light,
          seed: 3,
        }),
    });
  } else {
    // Shot 15 (f 1285..1369): Symmetrical closing frame mirroring Beat 1 — Developer stunned beside glass,
    // WRECKING BALL GUY note peeling off, massive swinging sphere filling upper frame
    zone = "interior";
    lightMood = "night";
    sunAngles = { az: 72, el: 40 };
    cutawayGlow = 0.65;
    sphereAngle = 0.21 * Math.sin(((f - 1084) / 48) * Math.PI + 0.35);
    notePeel = glide((f - 1295) / 45);

    const u = glide((f - 1285) / 84);
    camPos = lerp3([8.4, 1.75, 2.8], [9.8, 2.1, 4.4], u);
    camLook = lerp3([4.0, 2.3, 0.2], [2.4, 2.5, 0.0], u);
    fov = 40;
    roll = 0;
    focusPoint = [7.6, 1.6, 0.6];
    cInf = DOF_PRESETS.MEDIUM;

    actors.push({
      key: `dev_s15_${devBlink}`,
      x: 7.5,
      y: 0.02,
      z: 0.6,
      draw: (pen, light) =>
        drawBob(pen, DEVELOPER_OUTFIT, {
          view: "front",
          pose: "stand",
          expr: f > 1330 ? "dazed" : "shock",
          facing: -1,
          look: -0.8,
          blink: devBlink,
          headTilt: -8,
          light,
          seed: 12,
        }),
    });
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
    worldParams: {
      zone,
      sphereAngle,
      towerLean,
      neighborFlex,
      panePop,
      rainIntensity,
      lightning,
      elevatorPhase: (f / 180) % 1,
      calendarMonth,
      cutawayGlow,
      notePeel,
      timeSec: t,
    },
    actors,
    callout,
  };
}
