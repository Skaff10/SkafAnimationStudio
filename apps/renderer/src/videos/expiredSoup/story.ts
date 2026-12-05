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
import type { ExpiredSoupUpdateParams } from "./expiredSoupEnv";

export const TOTAL_FRAMES = 1212; // 40.413s @ 30fps

// ---------------------------------------------------------------------------
// Character Outfits
// ---------------------------------------------------------------------------
export const HERO_OUTFIT: BobOutfit = {
  top: "#7c806c",
  coat: "#4a5240",
  pants: "#333942",
  shoes: "#1e1b20",
  hair: "beanie",
  hatColor: "#5c4a3a",
  facialHair: "stubble",
};

export const CASHIER_OUTFIT: BobOutfit = {
  top: "#f4f6f8",
  apron: "#1d6b58",
  pants: "#252f3a",
  shoes: "#181c22",
  hair: "cap",
  hatColor: "#1d6b58",
  badge: true,
};

export const SHOPPER_A_OUTFIT: BobOutfit = {
  top: "#9b2c3b",
  pants: "#27303f",
  shoes: "#1d1a20",
  hair: "bob",
  hairColor: "#3b231a",
};

export const SHOPPER_B_OUTFIT: BobOutfit = {
  top: "#d49b38",
  pants: "#2d3748",
  shoes: "#1d1a20",
  hair: "short",
  hairColor: "#2c1d18",
  glasses: true,
};

// ---------------------------------------------------------------------------
// Frame Evaluation State
// ---------------------------------------------------------------------------
export interface ExpiredSoupFrameState {
  camPos: V3;
  camLook: V3;
  fov: number;
  roll: number;
  focusPoint: V3;
  cInf: number;
  lightMood: StudioMood;
  sunAngles: { az: number; el: number };
  worldParams: ExpiredSoupUpdateParams;
  actors: StudioActorPlacement[];
  callout: { text: string; visible: boolean; accentColor?: string } | null;
}

type DrawFn = (pen: any, outfit: BobOutfit, opts: BobCharOpts) => void;

function blinkAt(f: number, period = 90, offset = 0): number {
  const m = (f + offset) % period;
  return m >= period - 4 ? 1 : 0;
}

function quant(v: number, step = 0.05): number {
  return Math.round(v / step) * step;
}

export function evaluateExpiredSoupFrame(f: number, drawBob: DrawFn): ExpiredSoupFrameState {
  const t = f / 30;
  const heroBlink = blinkAt(f, 88, 10);
  const cashBlink = blinkAt(f, 84, 34);
  const shopABlink = blinkAt(f, 94, 19);
  const shopBBlink = blinkAt(f, 102, 52);

  // Defaults
  let binFill = 1;
  let cartFill = 0;
  let cartPos: [number, number] = [-1.9, -1.1];
  let cartRotY = 0.2;
  let beltPhase = (t * 0.25) % 1;
  let registerStage: 0 | 1 | 2 = 0;
  let cashVisible = false;
  let doorOpen = 0;
  let macroCanVisible = false;
  let macroCanFlip = 0;
  let macroGlow = 0;

  let lightMood: StudioMood = "interior";
  let sunAngles = { az: 48, el: 44 };
  let camPos: V3 = [0, 1.8, 3.5];
  let camLook: V3 = [-2.5, 1.2, -1.2];
  let fov = 40;
  let roll = 0;
  let focusPoint: V3 = [-2.5, 1.2, -1.2];
  let cInf: number = DOF_PRESETS.MEDIUM;
  let callout: ExpiredSoupFrameState["callout"] = null;

  const actors: StudioActorPlacement[] = [];

  // =========================================================================
  // BEAT 1 — HOOK (0.00s - 6.13s | f 0..184)
  // =========================================================================
  if (f < 58) {
    // Shot 1 (f 0..58): Tight ECU on Clearance Bin cans ("CLEARANCE DENTED 31¢"), Hero blurred behind
    const c = dolly([-2.15, 1.52, -0.15], [-3.1, 1.18, -1.45], pushK(f, 0, 0.0045), { fov: 36, roll: -0.02 });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 36;
    roll = c.roll ?? 0;
    focusPoint = [-3.1, 1.15, -1.45];
    cInf = DOF_PRESETS.CLOSEUP;
    binFill = 1 - (f / 58) * 0.25;
    cartFill = (f / 58) * 0.25;

    actors.push({
      key: `hero_s1_${heroBlink}`,
      x: -2.15,
      y: 0.0,
      z: -1.75,
      draw: (pen, light) =>
        drawBob(pen, HERO_OUTFIT, {
          view: "front",
          pose: "hold",
          expr: "deadpan",
          facing: -1,
          look: -0.5,
          blink: heroBlink,
          light,
          seed: 7,
        }),
    });
  } else if (f < 122) {
    // Shot 2 (f 58..122): Medium shot of Hero calmly sweeping cans from bin into cart
    const u = glide((f - 58) / 64);
    binFill = 0.75 * (1 - u);
    cartFill = 0.25 + u * 0.65;
    camPos = lerp3([-0.7, 1.72, 1.35], [-1.1, 1.62, 1.1], u);
    camLook = lerp3([-2.4, 1.15, -1.3], [-2.1, 1.12, -1.2], u);
    fov = 40;
    focusPoint = [-2.2, 1.15, -1.3];
    cInf = DOF_PRESETS.MILD;

    const armPose = f % 24 < 12 ? "hold" : "point";
    actors.push({
      key: `hero_s2_${armPose}_${heroBlink}`,
      x: -2.05,
      y: 0.0,
      z: -1.8,
      draw: (pen, light) =>
        drawBob(pen, HERO_OUTFIT, {
          view: "front",
          pose: armPose,
          expr: "neutral",
          facing: -1,
          look: -0.3,
          blink: heroBlink,
          light,
          seed: 7,
        }),
    });
  } else if (f < 184) {
    // Shot 3 (f 122..184): Low-angle push onto overflowing cart piled with 40 bruised tins
    const u = glide((f - 122) / 62);
    binFill = 0;
    cartFill = 0.9 + u * 0.1;
    cartPos = [-1.9 + u * 0.5, -1.1 + u * 0.3];
    cartRotY = 0.35;
    camPos = lerp3([-0.4, 0.95, 0.9], [-0.2, 1.05, 0.35], u);
    camLook = [cartPos[0], 0.92, cartPos[1]];
    fov = 38;
    roll = 0.015;
    focusPoint = [cartPos[0], 0.92, cartPos[1]];
    cInf = DOF_PRESETS.CLOSEUP;
    callout = { text: "40 EXPIRED CANS", visible: f >= 132 && f <= 178, accentColor: "#facc15" };

    actors.push({
      key: `hero_s3_${heroBlink}`,
      x: cartPos[0] - 0.55,
      y: 0.0,
      z: cartPos[1] - 0.35,
      draw: (pen, light) =>
        drawBob(pen, HERO_OUTFIT, {
          view: "front",
          pose: "stand",
          expr: "deadpan",
          facing: 1,
          look: 0.3,
          blink: heroBlink,
          light,
          seed: 7,
        }),
    });
  }

  // =========================================================================
  // BEAT 2 — STAKES & SKEPTIC (6.13s - 14.26s | f 184..428)
  // =========================================================================
  else if (f < 328) {
    // Shot 4 (f 184..328): Tracking shot as Hero rolls cart past two snickering shoppers toward checkout
    const u = glide((f - 184) / 144);
    binFill = 0;
    cartFill = 1;
    const hx = -1.2 + u * 3.1;
    const hz = -0.6 + u * 0.9;
    cartPos = [hx + 0.65, hz + 0.25];
    cartRotY = Math.PI * 0.45;

    const walkPhase = quant(((f - 184) / 15) % 1, 0.04);
    camPos = [hx + 0.2, 1.65, hz + 2.8];
    camLook = [hx + 0.15, 1.38, hz - 0.3];
    fov = 40;
    focusPoint = [hx, 1.35, hz];
    cInf = DOF_PRESETS.MILD;

    const shopExpr = f > 240 ? "laugh" : "grin";
    actors.push(
      {
        key: `hero_s4_${walkPhase}_${heroBlink}`,
        x: hx,
        y: 0.0,
        z: hz,
        draw: (pen, light) =>
          drawBob(pen, HERO_OUTFIT, {
            view: "side",
            pose: "walk",
            expr: "deadpan",
            phase: walkPhase,
            facing: 1,
            blink: heroBlink,
            light,
            seed: 7,
          }),
      },
      {
        key: `shopA_s4_${shopExpr}_${shopABlink}`,
        x: -0.6,
        y: 0.0,
        z: -1.5,
        draw: (pen, light) =>
          drawBob(pen, SHOPPER_A_OUTFIT, {
            view: "front",
            pose: "wave",
            expr: shopExpr,
            mouthOverride: f > 240 && f % 10 < 5 ? "open" : undefined,
            facing: 1,
            look: 0.5,
            blink: shopABlink,
            light,
            seed: 14,
          }),
      },
      {
        key: `shopB_s4_${shopExpr}_${shopBBlink}`,
        x: 0.35,
        y: 0.0,
        z: -1.55,
        draw: (pen, light) =>
          drawBob(pen, SHOPPER_B_OUTFIT, {
            view: "front",
            pose: "point",
            expr: shopExpr,
            facing: -1,
            look: -0.3,
            blink: shopBBlink,
            light,
            seed: 21,
          }),
      }
    );
  } else if (f < 428) {
    // Shot 5 (f 328..428): Tight two-shot at checkout counter — Cashier mocks "Soup King", Hero deadpan
    binFill = 0;
    cartFill = 0.65;
    cartPos = [2.25, 0.6];
    cartRotY = 0.1;
    registerStage = 1;

    const c = dolly([3.45, 1.72, 4.25], [3.45, 1.45, 0.0], pushK(f, 328, 0.002), { fov: 42, roll: -0.01 });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 42;
    roll = c.roll ?? 0;
    focusPoint = [3.35, 1.42, 0.0];
    cInf = DOF_PRESETS.MEDIUM;

    const mouthOpen = f >= 332 && f <= 425 && f % 8 < 4 ? "open" : "mid";
    const cashPose = f > 375 ? "point" : "wave";
    actors.push(
      {
        key: `hero_s5_${heroBlink}`,
        x: 2.55,
        y: 0.0,
        z: 0.15,
        draw: (pen, light) =>
          drawBob(pen, HERO_OUTFIT, {
            view: "front",
            pose: "stand",
            expr: "deadpan",
            facing: 1,
            look: 0.7,
            blink: heroBlink,
            light,
            seed: 7,
          }),
      },
      {
        key: `cash_s5_${cashPose}_${mouthOpen}_${cashBlink}`,
        x: 4.35,
        y: 0.0,
        z: -0.05,
        draw: (pen, light) =>
          drawBob(pen, CASHIER_OUTFIT, {
            view: "front",
            pose: cashPose,
            expr: "talking",
            mouthOverride: mouthOpen,
            facing: -1,
            look: -0.6,
            headTilt: f > 375 ? -10 : 6,
            blink: cashBlink,
            light,
            seed: 5,
          }),
      }
    );
  }

  // =========================================================================
  // BEAT 3 — FALSE PROOF + PLANTED CLUE (14.26s - 23.67s | f 428..710)
  // =========================================================================
  else if (f < 486) {
    // Shot 6 (f 428..486): Planted clue — tight ECU on Hero flipping the 40th can to check the gold bottom
    lightMood = "golden";
    sunAngles = { az: 42, el: 34 };
    binFill = 0;
    cartFill = 1;
    cartPos = [2.25, 0.6];
    registerStage = 2;
    macroCanVisible = true;
    const u = glide((f - 428) / 58);
    macroCanFlip = u * Math.PI * 0.85; // brief glimpse of gold bottom!
    macroGlow = 0;

    camPos = lerp3([4.6, 1.95, -3.7], [4.6, 1.85, -4.1], u);
    camLook = [4.6, 1.85, -5.8];
    fov = 34;
    focusPoint = [4.6, 1.85, -5.8];
    cInf = DOF_PRESETS.CLOSEUP;
  } else if (f < 540) {
    // Shot 7 (f 486..540): Counter ECU on $12.40 cash hitting the counter + register LED reading $12.40
    lightMood = "golden";
    sunAngles = { az: 42, el: 34 };
    binFill = 0;
    cartFill = 1;
    cartPos = [2.25, 0.6];
    registerStage = 2;
    cashVisible = true;
    callout = { text: "TOTAL: $12.40", visible: true, accentColor: "#4ade80" };

    const c = dolly([3.1, 1.62, 1.65], [3.86, 1.22, -0.30], pushK(f, 486, 0.0035), { fov: 36, roll: 0.01 });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 36;
    roll = c.roll ?? 0;
    focusPoint = [3.86, 1.22, -0.30];
    cInf = DOF_PRESETS.CLOSEUP;
  } else if (f < 593) {
    // Shot 8 (f 540..593): Hero calmly wheels overflowing cart out through sliding glass doors
    lightMood = "golden";
    sunAngles = { az: 42, el: 34 };
    binFill = 0;
    cartFill = 1;
    registerStage = 2;
    cashVisible = true;
    const u = glide((f - 540) / 53);
    doorOpen = Math.min(1, u * 1.4);
    const hx = 1.6 - u * 2.5;
    const hz = -0.8 - u * 3.8;
    cartPos = [hx - 0.1, hz - 0.85];
    cartRotY = 0;
    const walkPhase = quant(((f - 540) / 14) % 1, 0.04);

    camPos = lerp3([1.8, 1.85, 1.4], [1.2, 1.9, 0.4], u);
    camLook = [hx, 1.35, hz - 0.5];
    fov = 42;
    focusPoint = [hx, 1.35, hz];
    cInf = DOF_PRESETS.MILD;

    actors.push({
      key: `hero_s8_${walkPhase}_${heroBlink}`,
      x: hx,
      y: 0.0,
      z: hz,
      draw: (pen, light) =>
        drawBob(pen, HERO_OUTFIT, {
          view: "side",
          pose: "walk",
          expr: "neutral",
          phase: walkPhase,
          facing: -1,
          blink: heroBlink,
          light,
          seed: 7,
        }),
    });
  } else if (f < 715) {
    // Shot 9 (f 593..715): Cashier laughing with next customer in line ("eating rust for a month")
    lightMood = "golden";
    sunAngles = { az: 42, el: 34 };
    binFill = 0;
    cartFill = 1;
    cartPos = [-1.5, -6.5];
    registerStage = 2;
    cashVisible = true;

    const c = dolly([2.6, 1.65, 2.3], [3.65, 1.46, -0.05], pushK(f, 593, 0.002), { fov: 38, roll: -0.01 });
    camPos = c.pos;
    camLook = c.look;
    fov = c.fov ?? 38;
    roll = c.roll ?? 0;
    focusPoint = [3.65, 1.45, -0.05];
    cInf = DOF_PRESETS.MEDIUM;

    const talking = f >= 666 && f <= 710;
    const mouth = talking && f % 8 < 4 ? "open" : "mid";
    actors.push(
      {
        key: `cash_s9_${talking ? mouth : "laugh"}_${cashBlink}`,
        x: 4.35,
        y: 0.0,
        z: -0.05,
        draw: (pen, light) =>
          drawBob(pen, CASHIER_OUTFIT, {
            view: "front",
            pose: "wave",
            expr: talking ? "talking" : "laugh",
            mouthOverride: talking ? mouth : undefined,
            facing: -1,
            look: -0.5,
            blink: cashBlink,
            light,
            seed: 5,
          }),
      },
      {
        key: `shopA_s9_${shopABlink}`,
        x: 2.65,
        y: 0.0,
        z: 0.25,
        draw: (pen, light) =>
          drawBob(pen, SHOPPER_A_OUTFIT, {
            view: "front",
            pose: "stand",
            expr: "laugh",
            facing: 1,
            look: 0.6,
            blink: shopABlink,
            light,
            seed: 14,
          }),
      }
    );
  }

  // =========================================================================
  // BEAT 4 — TIPPING POINT (23.83s - 29.23s | f 715..885)
  // =========================================================================
  else if (f < 885) {
    // Shot 10 (f 715..885): 5.6s LONG CONTINUOUS 3D CAMERA TAKE — Cashier stops laughing, glances right
    // toward storefront glass; camera sweeps smoothly from register to bright yellow promo poster,
    // then pushes onto Cashier's frozen shocked face
    lightMood = f > 800 ? "golden" : "interior";
    sunAngles = { az: 46, el: 32 };
    binFill = 0;
    cartFill = 1;
    cartPos = [-1.5, -6.5];
    registerStage = 2;
    cashVisible = true;

    const u = glide((f - 715) / 170);
    if (u < 0.45) {
      const s = u / 0.45;
      camPos = lerp3([2.9, 1.64, 2.0], [3.6, 1.85, -0.6], s);
      camLook = lerp3([4.35, 1.48, -0.05], [4.6, 2.05, -4.06], s);
      fov = 38;
      focusPoint = lerp3([4.35, 1.48, -0.05], [4.6, 2.05, -4.06], s);
    } else {
      const s = (u - 0.45) / 0.55;
      camPos = lerp3([3.6, 1.85, -0.6], [3.55, 1.72, 2.15], s);
      camLook = lerp3([4.6, 2.05, -4.06], [4.35, 1.52, -0.05], s);
      fov = 38 - s * 2;
      focusPoint = [4.35, 1.52, -0.05];
    }
    roll = -0.015 * Math.sin(u * Math.PI);
    cInf = DOF_PRESETS.MEDIUM;

    const cashExpr = f < 750 ? "neutral" : f < 810 ? "nervous" : "shock";
    actors.push({
      key: `cash_s10_${cashExpr}_${cashBlink}`,
      x: 4.35,
      y: 0.0,
      z: -0.05,
      draw: (pen, light) =>
        drawBob(pen, CASHIER_OUTFIT, {
          view: "front",
          pose: "stand",
          expr: cashExpr,
          facing: -1,
          look: f < 770 ? 0.8 : -0.3,
          headTilt: f > 810 ? -6 : 0,
          blink: cashBlink,
          light,
          seed: 5,
        }),
    });
  }

  // =========================================================================
  // BEAT 5 — MECHANISM REVEAL & CLOSED LOOP (29.50s - 40.41s | f 885..1212)
  // =========================================================================
  else if (f < 965) {
    // Shot 11 (f 885..965): Tight ECU on Promotional Poster taped to glass ("1 IN 50 CANS WINS $10,000")
    lightMood = "golden";
    sunAngles = { az: 44, el: 30 };
    binFill = 0;
    cartFill = 1;
    cartPos = [-1.5, -6.5];
    const u = glide((f - 885) / 80);
    camPos = lerp3([4.6, 2.15, -1.6], [4.6, 2.02, -2.15], u);
    camLook = [4.6, 2.05, -4.06];
    fov = 34;
    focusPoint = [4.6, 2.05, -4.06];
    cInf = DOF_PRESETS.CLOSEUP;
    callout = { text: "1 IN 50 WINS $10,000", visible: f >= 895 && f <= 958, accentColor: "#facc15" };
  } else if (f < 1075) {
    // Shot 12 (f 965..1075): Hero Macro Can Reveal — dented can rotates upside down exposing gold rim + BATCH #G-77
    lightMood = "golden";
    sunAngles = { az: 40, el: 35 };
    binFill = 0;
    cartFill = 1;
    cartPos = [-1.5, -6.5];
    macroCanVisible = true;
    const u = glide((f - 965) / 72);
    macroCanFlip = u * Math.PI; // flips 180 deg so gold bottom faces upward/camera
    macroGlow = glide((f - 995) / 35);

    camPos = lerp3([4.6, 2.45, -3.95], [4.6, 2.75, -4.45], u);
    camLook = [4.6, 1.95, -5.8];
    fov = 34;
    focusPoint = [4.6, 1.95, -5.8];
    cInf = DOF_PRESETS.EXTREME;
    callout = null;
  } else {
    // Shot 13 (f 1075..1212): Symmetrical closing frame from sunlit sidewalk looking in through window —
    // Cashier frozen in dazed shock behind glass beside poster; Hero walks past foreground with cart & calm smile
    lightMood = "golden";
    sunAngles = { az: 44, el: 30 };
    binFill = 0;
    cartFill = 1;

    const u = glide((f - 1075) / 137);
    const hx = 1.4 + u * 1.4;
    const hz = -6.3;
    cartPos = [hx + 0.72, hz];
    cartRotY = Math.PI * 0.5;
    const walkPhase = quant(((f - 1075) / 16) % 1, 0.04);

    camPos = lerp3([2.6, 1.75, -11.4], [3.2, 1.80, -11.8], u);
    camLook = lerp3([3.4, 1.65, -3.6], [3.8, 1.70, -3.4], u);
    fov = 42;
    focusPoint = [3.6, 1.7, -4.2];
    cInf = DOF_PRESETS.MEDIUM;
    callout = { text: "$12.40 -> JACKPOT", visible: f >= 1110 && f <= 1195, accentColor: "#4ade80" };

    actors.push(
      {
        key: `cash_s13_${cashBlink}`,
        x: 4.35,
        y: 0.0,
        z: -2.2,
        draw: (pen, light) =>
          drawBob(pen, CASHIER_OUTFIT, {
            view: "front",
            pose: "stand",
            expr: f > 1130 ? "dazed" : "shock",
            facing: -1,
            look: 0.0,
            blink: cashBlink,
            light,
            seed: 5,
          }),
      },
      {
        key: `hero_s13_${walkPhase}_${heroBlink}`,
        x: hx,
        y: 0.0,
        z: hz,
        draw: (pen, light) =>
          drawBob(pen, HERO_OUTFIT, {
            view: "side",
            pose: "walk",
            expr: "smile",
            phase: walkPhase,
            facing: 1,
            blink: heroBlink,
            light,
            seed: 7,
          }),
      }
    );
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
      binFill,
      cartFill,
      cartPos,
      cartRotY,
      beltPhase,
      registerStage,
      cashVisible,
      doorOpen,
      macroCanVisible,
      macroCanFlip,
      macroGlow,
      timeSec: t,
    },
    actors,
    callout,
  };
}
