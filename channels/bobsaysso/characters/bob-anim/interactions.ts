import {
  BOB_PROPORTIONS,
  getShoulderRoot,
  metersToUnits,
  unitsToMeters,
  worldYToCanvasY,
} from "./proportions";
import { solveTwoBoneIK } from "./ik";
import type {
  BobArmTarget,
  BobHandSockets,
  BobLegTarget,
  BobSkeletonPose,
  InteractionClipId,
  ObjectTarget,
  P2,
} from "./types";

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const clamp01 = (x: number) => clamp(x, 0, 1);
const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rad = (d: number) => (d * Math.PI) / 180;

export interface InteractionOverride {
  pelvisOffsetAdd?: P2;
  torsoLeanAdd?: number;
  squashAdd?: number;
  legL?: BobLegTarget;
  legR?: BobLegTarget;
  armL?: BobArmTarget;
  armR?: BobArmTarget;
  lookX?: number;
  lookY?: number;
  headNodAdd?: number;
  /** True when the 3D prop should be parented/attached to Bob's hand socket(s). */
  attachedLeft?: boolean;
  attachedRight?: boolean;
  /** Normalized 0..1 prop state (e.g. door open fraction, throw flight progress). */
  propProgress?: number;
}

/**
 * Converts a real-world 3D ObjectTarget (meters relative to Bob's anchor [x, floorY, z])
 * into Bob's 600x1000 canvas coordinate space, accounting for surface clearance.
 */
export function objectTargetToCanvas(target: ObjectTarget, scale = 1): P2 {
  const P = BOB_PROPORTIONS;
  const cx = P.CENTER_X + metersToUnits(target.dx, scale);
  const cy = worldYToCanvasY(target.height, 0, scale);
  return [cx, cy];
}

/**
 * Computes exact solved world-space hand sockets (in meters relative to Bob's world anchor)
 * from a finalized BobSkeletonPose — accounting for 2-bone IK reach clamping, torso lean
 * pivot around hipY, pelvisOffset, and horizontal mirroring.
 */
export function computeHandSockets(
  pose: BobSkeletonPose,
  opts: { scale?: number; attachedLeft?: boolean; attachedRight?: boolean; propProgress?: number } = {}
): BobHandSockets {
  const P = BOB_PROPORTIONS;
  const scale = opts.scale ?? 1;
  const sq = clamp(pose.squash, -0.22, 0.22);
  const vScale = 1 - sq;
  const torsoBot = P.STAND_TORSO_BOT + pose.pelvisOffset[1];
  const hipY = torsoBot - 0.12 * P.HEAD_H * vScale;
  const pivot: P2 = [P.CENTER_X + pose.pelvisOffset[0], hipY];
  const leanRad = rad(pose.torsoLean);
  const cosL = Math.cos(leanRad);
  const sinL = Math.sin(leanRad);

  const solveOne = (s: -1 | 1, arm: BobArmTarget, attached: boolean) => {
    const sh = getShoulderRoot(pose.view, s, pose.pelvisOffset, pose.facing);
    const ik = solveTwoBoneIK(sh, arm.hand, P.UPPER_ARM_LEN, P.FOREARM_LEN, arm.bendDir);
    // Apply exact torso lean rotation around hipY (matches renderer.ts)
    const rx = pivot[0] + (ik.end[0] - pivot[0]) * cosL - (ik.end[1] - pivot[1]) * sinL;
    const ry = pivot[1] + (ik.end[0] - pivot[0]) * sinL + (ik.end[1] - pivot[1]) * cosL;
    const finalX = pose.mirror ? 2 * P.CENTER_X - rx : rx;
    const finalY = ry;

    const dxWorld = unitsToMeters(finalX - P.CENTER_X, scale);
    const dyWorld = unitsToMeters(P.SOLE_Y - finalY, scale);
    const baseAng =
      arm.handRotDeg !== undefined
        ? rad(arm.handRotDeg)
        : Math.atan2(ik.end[1] - ik.mid[1], ik.end[0] - ik.mid[0]);
    const angleRad = pose.mirror ? Math.PI - (baseAng + leanRad) : baseAng + leanRad;

    return {
      worldOffset: [dxWorld, dyWorld, 0] as [number, number, number],
      canvas: [finalX, finalY] as P2,
      angleRad,
      attached,
    };
  };

  return {
    leftHand: solveOne(-1, pose.armL, opts.attachedLeft ?? false),
    rightHand: solveOne(1, pose.armR, opts.attachedRight ?? false),
    propProgress: opts.propProgress ?? 0,
  };
}

/**
 * Inverse-rotates a desired world-space canvas target into Bob's torso-local space
 * so that after renderer.ts rotates the upper body by torsoLean around hipY, the hand
 * lands on the exact 3D prop contact point!
 */
function worldCanvasToTorsoLocal(
  targetCanvas: P2,
  pelvisOffset: P2,
  torsoLeanDeg: number,
  squash = 0
): P2 {
  const P = BOB_PROPORTIONS;
  const vScale = 1 - clamp(squash, -0.22, 0.22);
  const hipY = P.STAND_TORSO_BOT + pelvisOffset[1] - 0.12 * P.HEAD_H * vScale;
  const cx = P.CENTER_X + pelvisOffset[0];
  const a = -rad(torsoLeanDeg);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const dx = targetCanvas[0] - cx;
  const dy = targetCanvas[1] - hipY;
  return [cx + dx * c - dy * s, hipY + dx * s + dy * c];
}

/**
 * Complete 11-template reusable Object Interaction library for Bob.
 * Uses exact world-meter ObjectTarget coordinates, automatic body adaptation (crouch, lean,
 * tiptoe stretch), and returns hand socket attachment flags for zero-clipping 3D prop sync.
 */
export function evaluateInteraction(
  clip: InteractionClipId,
  base: BobSkeletonPose,
  tSec: number,
  opts: {
    target?: ObjectTarget;
    hand?: "left" | "right" | "both";
    speed?: number;
    durationSec?: number;
    scale?: number;
  } = {}
): InteractionOverride {
  if (clip === "none") return {};

  const P = BOB_PROPORTIONS;
  const scale = opts.scale ?? 1;
  const speed = opts.speed ?? 1;
  const t = tSec * speed;
  const dur = Math.max(0.25, opts.durationSec ?? 1.2);
  const u = clamp01(t / dur);
  const px = P.CENTER_X + base.pelvisOffset[0];
  const sy = P.STAND_SHOULDER_Y + base.pelvisOffset[1];
  const chinY = P.STAND_CHIN_Y + base.pelvisOffset[1];
  const side = base.view === "side";

  switch (clip) {
    // 1A. Picking up an object from a table (reaches cleanly above tabletop -> grips -> lifts to carry)
    case "interact_pickup_table": {
      const target: ObjectTarget = opts.target ?? { dx: 0.42, height: 0.80, surfaceHeight: 0.74 };
      const surfH = target.surfaceHeight ?? target.height - 0.04;
      const objC = objectTargetToCanvas(target, scale);
      const safeAboveY = worldYToCanvasY(surfH + 0.08, 0, scale);

      // Phases: 0..0.42 reach to object, 0.42..0.54 grip settle, 0.54..1.0 lift cleanly to carry height
      let hx: number;
      let hy: number;
      let lean = 0;
      let attached = false;

      if (u < 0.45) {
        const k = smooth(u / 0.45);
        const arcLift = Math.sin(k * Math.PI) * 34; // clears tabletop edge cleanly
        hx = lerp(px + 96, objC[0], k);
        hy = Math.min(safeAboveY + k * (objC[1] - safeAboveY), lerp(sy + 120, objC[1], k) - arcLift);
        lean = side ? 12 * k : 4 * k;
        attached = false;
      } else {
        const k = smooth((u - 0.45) / 0.55);
        const carryPos: P2 = side ? [px + 116, sy + 64] : [px + 94, sy + 64];
        hx = lerp(objC[0], carryPos[0], k);
        hy = lerp(objC[1], carryPos[1], k) - Math.sin(k * Math.PI) * 24;
        lean = side ? lerp(12, 2, k) : lerp(4, 0, k);
        attached = true;
      }

      const localHand = worldCanvasToTorsoLocal([hx, hy], base.pelvisOffset, base.torsoLean + lean, base.squash);
      return {
        torsoLeanAdd: lean,
        armR: {
          hand: localHand,
          bendDir: side ? 1 : hy < sy ? 1 : -1,
          front: true,
          handShape: attached ? "grip" : u > 0.36 ? "open" : "relaxed",
        },
        lookX: side ? 0.55 : 0.35,
        lookY: attached ? 0.1 : 0.45,
        attachedRight: attached,
        propProgress: attached ? smooth((u - 0.45) / 0.55) : 0,
      };
    }

    // 1B. Picking up an object from the floor (deep natural knee squat + forward lean -> zero arm stretching!)
    case "interact_pickup_floor": {
      const target: ObjectTarget = opts.target ?? { dx: 0.36, height: 0.12 };
      const objC = objectTargetToCanvas(target, scale);
      const crouch = u < 0.46 ? smooth(u / 0.46) : u < 0.58 ? 1 : 1 - smooth((u - 0.58) / 0.42);
      const attached = u >= 0.48;

      // Drop pelvis down cleanly by ~172u (~0.37m) with grounded feet so knees bend cleanly above floor
      const pelvisDy = 172 * crouch;
      const pelvisDx = side ? 18 * crouch : 0;
      const lean = side ? 28 * crouch : 6 * crouch;
      const newPelvis: P2 = [base.pelvisOffset[0] + pelvisDx, base.pelvisOffset[1] + pelvisDy];

      const carryPos: P2 = side ? [px + 110, sy + 76] : [px + 86, sy + 76];
      const worldHand: P2 =
        u < 0.48
          ? [lerp(px + 68, objC[0], crouch), lerp(sy + 150, objC[1], crouch)]
          : [lerp(objC[0], carryPos[0], 1 - crouch), lerp(objC[1], carryPos[1], 1 - crouch)];

      const localHand = worldCanvasToTorsoLocal(worldHand, newPelvis, base.torsoLean + lean, base.squash + 0.04 * crouch);
      const footY = P.SOLE_Y - 4 * P.U;

      return {
        pelvisOffsetAdd: [pelvisDx, pelvisDy],
        torsoLeanAdd: lean,
        squashAdd: 0.04 * crouch,
        // Keep both feet firmly planted on floor while knees bend cleanly above ground
        legL: side
          ? { foot: [px - 36, footY], kneeBendDir: -1, grounded: true, footAngleDeg: 0 }
          : { foot: [px - 56, footY], kneeBendDir: 1, grounded: true, footAngleDeg: 0, foreshorten: lerp(1, 0.84, crouch) },
        legR: side
          ? { foot: [px + 16, footY], kneeBendDir: -1, grounded: true, footAngleDeg: 0 }
          : { foot: [px + 56, footY], kneeBendDir: -1, grounded: true, footAngleDeg: 0, foreshorten: lerp(1, 0.84, crouch) },
        armR: {
          hand: localHand,
          bendDir: side ? 1 : -1,
          front: true,
          handShape: attached ? "grip" : "open",
        },
        lookY: 0.65 * crouch,
        headNodAdd: 6 * crouch,
        attachedRight: attached,
        propProgress: attached ? 1 - crouch : 0,
      };
    }

    // 2. Putting an object down on a table (carry -> arc smoothly above tabletop -> release -> retract)
    case "interact_put_on_table": {
      const target: ObjectTarget = opts.target ?? { dx: 0.42, height: 0.80, surfaceHeight: 0.74 };
      const objC = objectTargetToCanvas(target, scale);
      const carryPos: P2 = side ? [px + 114, sy + 64] : [px + 92, sy + 64];

      let hx: number;
      let hy: number;
      let lean = 0;
      let attached = true;

      if (u < 0.56) {
        const k = smooth(u / 0.56);
        hx = lerp(carryPos[0], objC[0], k);
        hy = lerp(carryPos[1], objC[1], k) - Math.sin(k * Math.PI) * 28;
        lean = side ? 12 * k : 4 * k;
        attached = true;
      } else {
        const k = smooth((u - 0.56) / 0.44);
        hx = lerp(objC[0], px + 76, k);
        hy = lerp(objC[1], sy + 132, k) - Math.sin(k * Math.PI) * 32;
        lean = side ? lerp(12, 0, k) : lerp(4, 0, k);
        attached = false;
      }

      const localHand = worldCanvasToTorsoLocal([hx, hy], base.pelvisOffset, base.torsoLean + lean, base.squash);
      return {
        torsoLeanAdd: lean,
        armR: {
          hand: localHand,
          bendDir: side ? 1 : -1,
          front: true,
          handShape: attached ? "grip" : u < 0.75 ? "open" : "relaxed",
        },
        lookX: side ? 0.5 : 0.3,
        lookY: 0.35 * (1 - clamp01((u - 0.6) / 0.4)),
        attachedRight: attached,
        propProgress: attached ? smooth(u / 0.56) : 1,
      };
    }

    // 3A & 3B. Opening and closing doors (grips exact 3D doorknob -> turns wrist -> swings door)
    case "interact_open_door":
    case "interact_close_door": {
      const opening = clip === "interact_open_door";
      const target: ObjectTarget = opts.target ?? { dx: 0.44, height: 0.96 };
      const knobC = objectTargetToCanvas(target, scale);

      let knobX = knobC[0];
      let knobY = knobC[1];
      let lean = 0;
      let doorOpen = opening ? 0 : 1;
      let handShape: BobArmTarget["handShape"] = "grip";
      let wristTwist = 0;

      if (opening) {
        if (u < 0.30) {
          // Reach out to doorknob
          const k = smooth(u / 0.30);
          knobX = lerp(px + 80, knobC[0], k);
          knobY = lerp(sy + 120, knobC[1], k);
          lean = side ? 8 * k : 3 * k;
          handShape = k > 0.75 ? "grip" : "open";
          doorOpen = 0;
        } else if (u < 0.45) {
          // Twist handle down
          const k = smooth((u - 0.30) / 0.15);
          knobX = knobC[0];
          knobY = knobC[1] + k * 6;
          lean = side ? 8 : 3;
          wristTwist = 35 * k;
          doorOpen = 0;
        } else {
          // Push/swing door open smoothly (matches 36-deg hinge arc: knob shifts +0.15m = +69u)
          const k = smooth((u - 0.45) / 0.55);
          knobX = knobC[0] + (side ? k * 68 : -k * 56);
          knobY = knobC[1] + 6 * (1 - k);
          lean = side ? lerp(8, 16, k) : lerp(3, 6, k);
          wristTwist = 35 * (1 - k);
          doorOpen = k;
        }
      } else {
        // Closing door: start gripping open handle -> pull shut -> release
        if (u < 0.72) {
          const k = smooth(u / 0.72);
          knobX = lerp(knobC[0] + (side ? 68 : -56), knobC[0], k);
          knobY = knobC[1];
          lean = side ? lerp(15, 4, k) : lerp(5, 0, k);
          doorOpen = 1 - k;
          handShape = "grip";
        } else {
          const k = smooth((u - 0.72) / 0.28);
          knobX = lerp(knobC[0], px + 78, k);
          knobY = lerp(knobC[1], sy + 132, k);
          lean = side ? lerp(4, 0, k) : 0;
          doorOpen = 0;
          handShape = k < 0.4 ? "open" : "relaxed";
        }
      }

      const localHand = worldCanvasToTorsoLocal([knobX, knobY], base.pelvisOffset, base.torsoLean + lean, base.squash);
      return {
        torsoLeanAdd: lean,
        armR: {
          hand: localHand,
          bendDir: side ? 1 : -1,
          front: true,
          handShape,
          handRotDeg: wristTwist,
        },
        lookX: side ? 0.5 : 0.35,
        attachedRight: opening ? u >= 0.28 : u < 0.74,
        propProgress: doorOpen,
      };
    }

    // 4. Sitting at a table (forearms cleanly resting ON tabletop surface — zero table clipping!)
    case "interact_sit_at_table": {
      const target: ObjectTarget = opts.target ?? { dx: 0.40, height: 0.76, surfaceHeight: 0.74 };
      const surfH = target.surfaceHeight ?? target.height;
      const tableTopY = worldYToCanvasY(surfH + 0.028, 0, scale);
      const bob = Math.sin(t * Math.PI * 1.4) * 2.5;
      const lean = side ? 5 : 0;

      if (side) {
        const handLWorld: P2 = [px + metersToUnits(target.dx - 0.04, scale), tableTopY + bob];
        const handRWorld: P2 = [px + metersToUnits(target.dx + 0.03, scale), tableTopY + bob];
        return {
          torsoLeanAdd: lean,
          armL: {
            hand: worldCanvasToTorsoLocal(handLWorld, base.pelvisOffset, base.torsoLean + lean, base.squash),
            bendDir: 1,
            front: false,
            handShape: "flat",
            handRotDeg: 0,
          },
          armR: {
            hand: worldCanvasToTorsoLocal(handRWorld, base.pelvisOffset, base.torsoLean + lean, base.squash),
            bendDir: 1,
            front: true,
            handShape: "flat",
            handRotDeg: 0,
          },
          propProgress: 1,
        };
      }

      // Front view sitting at table: forearms comfortably on tabletop
      return {
        armL: {
          hand: [px - 68, tableTopY + bob],
          bendDir: 1,
          front: true,
          handShape: "flat",
          handRotDeg: 8,
        },
        armR: {
          hand: [px + 68, tableTopY + bob],
          bendDir: -1,
          front: true,
          handShape: "flat",
          handRotDeg: 172,
        },
        propProgress: 1,
      };
    }

    // 5. Holding a cup and drinking (smooth lift from chest/table -> tilt to mouth -> sip -> lower)
    case "interact_drink_cup": {
      const cycle = ((t / dur) % 1 + 1) % 1;
      const lift =
        cycle < 0.28
          ? smooth(cycle / 0.28)
          : cycle < 0.68
            ? 1
            : 1 - smooth((cycle - 0.68) / 0.32);

      const restPos: P2 = side ? [px + 124, sy + 72] : [px + 124, sy + 50];
      const mouthPos: P2 = side ? [px + 94, chinY - 46] : [px + 26, chinY - 46];
      const hx = lerp(restPos[0], mouthPos[0], lift);
      const hy = lerp(restPos[1], mouthPos[1], lift);
      const lean = side ? -5 * lift : 0;

      return {
        torsoLeanAdd: lean,
        armR: {
          hand: worldCanvasToTorsoLocal([hx, hy], base.pelvisOffset, base.torsoLean + lean, base.squash),
          bendDir: 1,
          front: true,
          handShape: "grip",
          handRotDeg: (side ? -42 : 42) * lift,
        },
        headNodAdd: -4 * lift,
        attachedRight: true,
        propProgress: lift,
      };
    }

    // 6. Eating food (scoop from plate/table -> bring to mouth -> chew -> back to plate)
    case "interact_eat_food": {
      const target: ObjectTarget = opts.target ?? { dx: 0.34, height: 0.78, surfaceHeight: 0.74 };
      const plateY = worldYToCanvasY((target.surfaceHeight ?? target.height) + 0.04, 0, scale);
      const cycle = ((t / dur) % 1 + 1) % 1;
      const toMouth =
        cycle < 0.38
          ? smooth(cycle / 0.38)
          : cycle < 0.62
            ? 1
            : 1 - smooth((cycle - 0.62) / 0.38);

      const platePos: P2 = side ? [px + metersToUnits(target.dx, scale), plateY] : [px + 118, Math.min(plateY, sy + 52)];
      const mouthPos: P2 = side ? [px + 86, chinY - 48] : [px + 20, chinY - 48];
      const hx = lerp(platePos[0], mouthPos[0], toMouth);
      const hy = lerp(platePos[1], mouthPos[1], toMouth);
      const lean = side ? lerp(6, 2, toMouth) : 0;

      return {
        torsoLeanAdd: lean,
        armR: {
          hand: worldCanvasToTorsoLocal([hx, hy], base.pelvisOffset, base.torsoLean + lean, base.squash),
          bendDir: 1,
          front: true,
          handShape: "grip",
          handRotDeg: side ? -25 * toMouth : 20 * toMouth,
        },
        lookY: lerp(0.45, 0.1, toMouth),
        attachedRight: true,
        propProgress: toMouth,
      };
    }

    // 7. Picking up a phone from a surface & raising it to browse/scroll
    case "interact_pickup_phone": {
      const target: ObjectTarget = opts.target ?? { dx: 0.38, height: 0.77, surfaceHeight: 0.74 };
      const objC = objectTargetToCanvas(target, scale);
      const holdPosL: P2 = side ? [px + 120, sy + 42] : [px - 36, sy + 44];
      const scroll = Math.sin(t * Math.PI * 4.2) * 7;

      if (u < 0.38) {
        // Reach to phone on table
        const k = smooth(u / 0.38);
        const lean = side ? 10 * k : 3 * k;
        const hx = lerp(px + 86, objC[0], k);
        const hy = lerp(sy + 110, objC[1], k) - Math.sin(k * Math.PI) * 24;
        return {
          torsoLeanAdd: lean,
          armL: {
            hand: worldCanvasToTorsoLocal([hx, hy], base.pelvisOffset, base.torsoLean + lean, base.squash),
            bendDir: side ? 1 : 1,
            front: !side,
            handShape: k > 0.75 ? "grip" : "open",
          },
          lookY: 0.5 * k,
          attachedLeft: false,
          propProgress: 0,
        };
      }

      // Lift phone into viewing position & scroll with right finger
      const k = smooth((u - 0.38) / 0.42);
      const lean = side ? lerp(10, 4, k) : lerp(3, 0, k);
      const lx = lerp(objC[0], holdPosL[0], k);
      const ly = lerp(objC[1], holdPosL[1], k);
      const rx = lerp(px + 96, side ? px + 114 : px + 26, k);
      const ry = lerp(sy + 124, side ? sy + 38 + scroll * k : sy + 40 + scroll * k, k);

      return {
        torsoLeanAdd: lean,
        armL: {
          hand: worldCanvasToTorsoLocal([lx, ly], base.pelvisOffset, base.torsoLean + lean, base.squash),
          bendDir: 1,
          front: !side,
          handShape: "grip",
        },
        armR: {
          hand: worldCanvasToTorsoLocal([rx, ry], base.pelvisOffset, base.torsoLean + lean, base.squash),
          bendDir: side ? 1 : -1,
          front: true,
          handShape: k > 0.6 ? "point" : "relaxed",
          handRotDeg: side ? -25 : 195,
        },
        lookY: 0.42,
        headNodAdd: 5 * k,
        attachedLeft: true,
        propProgress: k,
      };
    }

    // 8. Using a computer (both hands hover/type accurately right above 3D laptop/keyboard deck)
    case "interact_use_computer": {
      const target: ObjectTarget = opts.target ?? { dx: 0.38, height: 0.78, surfaceHeight: 0.74 };
      const keysY = worldYToCanvasY(target.height + 0.015, 0, scale);
      const tapL = Math.sin(t * Math.PI * 11) * 5.5;
      const tapR = Math.cos(t * Math.PI * 13) * 5.5;
      const lean = side ? 7 : 0;

      if (side) {
        const kx = px + metersToUnits(target.dx, scale);
        return {
          torsoLeanAdd: lean,
          armL: {
            hand: worldCanvasToTorsoLocal([kx - 14, keysY + tapL], base.pelvisOffset, base.torsoLean + lean, base.squash),
            bendDir: 1,
            front: false,
            handShape: "flat",
            handRotDeg: 8,
          },
          armR: {
            hand: worldCanvasToTorsoLocal([kx + 6, keysY + tapR], base.pelvisOffset, base.torsoLean + lean, base.squash),
            bendDir: 1,
            front: true,
            handShape: "flat",
            handRotDeg: 8,
          },
          lookX: 0.55,
          lookY: 0.15,
          headNodAdd: 3,
          propProgress: 0.5 + 0.5 * Math.sin(t * Math.PI * 6),
        };
      }

      return {
        armL: { hand: [px - 52, keysY + tapL], bendDir: 1, front: true, handShape: "flat", handRotDeg: 0 },
        armR: { hand: [px + 52, keysY + tapR], bendDir: -1, front: true, handShape: "flat", handRotDeg: 180 },
        lookY: 0.25,
        headNodAdd: 3,
        propProgress: 0.5 + 0.5 * Math.sin(t * Math.PI * 6),
      };
    }

    // 9. Holding a game controller (both hands locked onto left & right controller grips + animated sway)
    case "interact_game_controller": {
      const mash = Math.sin(t * Math.PI * 10) * 5;
      const sway = Math.sin(t * Math.PI * 3.0) * 14;
      const lean = side ? 6 + sway * 0.22 : sway * 0.25;

      if (side) {
        return {
          torsoLeanAdd: lean,
          armL: { hand: [px + 114 + sway * 0.35, sy + 72 + mash], bendDir: 1, front: false, handShape: "grip" },
          armR: { hand: [px + 132 + sway * 0.35, sy + 70 - mash], bendDir: 1, front: true, handShape: "grip" },
          attachedLeft: true,
          attachedRight: true,
          propProgress: (sway + 14) / 28,
        };
      }

      return {
        torsoLeanAdd: lean,
        armL: { hand: [px - 44 + sway, sy + 78 + mash], bendDir: 1, front: true, handShape: "grip" },
        armR: { hand: [px + 44 + sway, sy + 78 - mash], bendDir: -1, front: true, handShape: "grip" },
        attachedLeft: true,
        attachedRight: true,
        propProgress: (sway + 14) / 28,
      };
    }

    // 10. Throwing an object (wind-up -> overhand release at u=0.55 -> follow-through)
    case "interact_throw": {
      const releaseU = 0.55;
      let hx: number;
      let hy: number;
      let lean = 0;

      if (u < 0.38) {
        // Athletic wind-up cocking arm back
        const w = smooth(u / 0.38);
        hx = side ? lerp(px + 96, px - 68, w) : lerp(px + 126, px + 178, w);
        hy = lerp(sy + 96, sy - 96, w);
        lean = side ? -14 * w : -5 * w;
      } else if (u < releaseU) {
        // Explosive forward whip up to release point
        const r = smooth((u - 0.38) / (releaseU - 0.38));
        hx = side ? lerp(px - 68, px + 158, r) : lerp(px + 178, px + 88, r);
        hy = lerp(sy - 96, sy - 68, r);
        lean = side ? lerp(-14, 10, r) : lerp(-5, 4, r);
      } else {
        // Natural follow-through across body
        const f = smooth((u - releaseU) / (1 - releaseU));
        hx = side ? lerp(px + 158, px + 138, f) : lerp(px + 88, px - 24, f);
        hy = lerp(sy - 68, sy + 88, f);
        lean = side ? lerp(10, 15, f) : lerp(4, 7, f);
      }

      const attached = u < releaseU;
      return {
        torsoLeanAdd: lean,
        armR: {
          hand: [hx, hy],
          bendDir: side ? (u < 0.38 ? -1 : 1) : 1,
          front: true,
          handShape: attached ? "grip" : "open",
        },
        lookX: side ? 0.65 : 0.25,
        attachedRight: attached,
        propProgress: attached ? 0 : clamp01((u - releaseU) / (1 - releaseU)),
      };
    }

    // 11. Universal multi-height reach (adapts legs, pelvis, torso lean & gaze for low/mid/high targets!)
    case "interact_reach_height": {
      const target: ObjectTarget = opts.target ?? { dx: 0.38, height: 1.56 };
      const objC = objectTargetToCanvas(target, scale);
      const reach = u < 0.45 ? smooth(u / 0.45) : u < 0.75 ? 1 : 1 - smooth((u - 0.75) / 0.25);

      // Compute natural full-body height adaptation based on target.height (meters)
      let pelvisDy = 0;
      let lean = 0;
      let lookY = 0;
      let tiptoeDeg = 0;

      if (target.height < 0.55) {
        // Low shelf / floor: bend knees cleanly
        const lowK = clamp01((0.55 - target.height) / 0.45);
        pelvisDy = 185 * lowK * reach;
        lean = (side ? 22 : 5) * lowK * reach;
        lookY = 0.6 * reach;
      } else if (target.height > 1.38) {
        // High shelf: rise gently onto tiptoes + slight upward stretch!
        const highK = clamp01((target.height - 1.38) / 0.35);
        pelvisDy = -34 * highK * reach;
        lean = (side ? 6 : -3) * highK * reach;
        lookY = -0.72 * reach;
        tiptoeDeg = -14 * highK * reach;
      } else {
        // Mid shelf: gentle forward lean
        lean = (side ? 8 : 3) * reach;
        lookY = -0.1 * reach;
      }

      const newPelvis: P2 = [base.pelvisOffset[0], base.pelvisOffset[1] + pelvisDy];
      const restPos: P2 = side ? [px + 80, sy + 132] : [px + 116, sy + 132];
      const worldHand: P2 = [lerp(restPos[0], objC[0], reach), lerp(restPos[1], objC[1], reach)];
      const localHand = worldCanvasToTorsoLocal(worldHand, newPelvis, base.torsoLean + lean, base.squash);
      const footY = P.SOLE_Y - 4 * P.U;

      const legOverrides: { legL?: BobLegTarget; legR?: BobLegTarget } =
        Math.abs(pelvisDy) > 2
          ? {
              legL: side
                ? { foot: [px - 30, footY], kneeBendDir: -1, grounded: true, footAngleDeg: tiptoeDeg }
                : { foot: [px - 44, footY], kneeBendDir: 1, grounded: true, footAngleDeg: tiptoeDeg },
              legR: side
                ? { foot: [px + 34, footY], kneeBendDir: -1, grounded: true, footAngleDeg: tiptoeDeg }
                : { foot: [px + 44, footY], kneeBendDir: -1, grounded: true, footAngleDeg: tiptoeDeg },
            }
          : {};

      return {
        pelvisOffsetAdd: [0, pelvisDy],
        torsoLeanAdd: lean,
        squashAdd: pelvisDy < 0 ? -0.05 * reach : 0.03 * reach,
        ...legOverrides,
        armR: {
          hand: localHand,
          bendDir: side ? 1 : worldHand[1] < sy ? 1 : -1,
          front: true,
          handShape: reach > 0.85 ? "grip" : "open",
        },
        lookX: side ? 0.5 : 0.35,
        lookY,
        headNodAdd: lookY * 6,
        attachedRight: u >= 0.48 && u <= 0.85,
        propProgress: reach,
      };
    }
  }
}
