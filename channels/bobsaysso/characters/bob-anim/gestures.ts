import { BOB_PROPORTIONS } from "./proportions";
import type { BobArmTarget, BobSkeletonPose, GestureClipId } from "./types";

export interface GestureOverride {
  armL?: BobArmTarget;
  armR?: BobArmTarget;
  torsoLeanAdd?: number;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Complete 26-gesture independent hand & arm library for Bob.
 * Every gesture evaluates relative to Bob's current pelvis & view so it combines
 * seamlessly with standing, walking, or sitting (both front and side views).
 */
export function evaluateGesture(
  clip: GestureClipId,
  base: BobSkeletonPose,
  tSec: number,
  opts: { hand?: "left" | "right" | "both"; speed?: number } = {}
): GestureOverride {
  if (clip === "none") return {};

  const P = BOB_PROPORTIONS;
  const speed = opts.speed ?? 1;
  const t = tSec * speed;
  const handChoice = opts.hand ?? "right";
  const useL = handChoice === "left" || handChoice === "both";
  const useR = handChoice === "right" || handChoice === "both";
  const px = P.CENTER_X + base.pelvisOffset[0];
  const sy = P.STAND_SHOULDER_Y + base.pelvisOffset[1];
  const chinY = P.STAND_CHIN_Y + base.pelvisOffset[1];
  const side = base.view === "side";

  switch (clip) {
    // 1. Waving
    case "wave": {
      const wag = Math.sin(t * Math.PI * 5.2);
      const make = (s: -1 | 1): BobArmTarget =>
        side
          ? { hand: [px + 158 + wag * 24, sy - 84 + Math.abs(wag) * 10], bendDir: 1, front: true, handShape: "open", handRotDeg: -65 + wag * 26 }
          : { hand: [px + s * (162 + wag * 28), sy - 112 + Math.abs(wag) * 12], bendDir: s > 0 ? 1 : -1, front: true, handShape: "open", handRotDeg: -90 + s * (16 + wag * 22) };
      return { armL: useL ? make(-1) : undefined, armR: useR ? make(1) : undefined };
    }

    // 2. Pointing
    case "point": {
      const bob = Math.sin(t * Math.PI * 3.0) * 6;
      const make = (s: -1 | 1): BobArmTarget =>
        side
          ? { hand: [px + 184, sy - 6 + bob], bendDir: 1, front: true, handShape: "point", handRotDeg: 0 }
          : { hand: [px + s * 196, sy - 10 + bob], bendDir: s > 0 ? 1 : -1, front: true, handShape: "point", handRotDeg: s > 0 ? 0 : 180 };
      return { armL: useL ? make(-1) : undefined, armR: useR ? make(1) : undefined, torsoLeanAdd: side ? 3.5 : 0 };
    }

    // 3. Thumbs up
    case "thumbs_up": {
      const pop = Math.sin(t * Math.PI * 2.2) * 5;
      const make = (s: -1 | 1): BobArmTarget =>
        side
          ? { hand: [px + 132, sy - 22 + pop], bendDir: 1, front: true, handShape: "thumbsUp", handRotDeg: 0 }
          : { hand: [px + s * 158, sy - 24 + pop], bendDir: s > 0 ? 1 : -1, front: true, handShape: "thumbsUp", handRotDeg: 0 };
      return { armL: useL ? make(-1) : undefined, armR: useR ? make(1) : undefined };
    }

    // 4. Thumbs down
    case "thumbs_down": {
      const dip = Math.sin(t * Math.PI * 2.4) * 6;
      const make = (s: -1 | 1): BobArmTarget =>
        side
          ? { hand: [px + 146, sy + 26 + dip], bendDir: 1, front: true, handShape: "thumbsDown", handRotDeg: 0 }
          : { hand: [px + s * 176, sy + 20 + dip], bendDir: s > 0 ? 1 : -1, front: true, handShape: "thumbsDown", handRotDeg: 0 };
      return { armL: useL ? make(-1) : undefined, armR: useR ? make(1) : undefined };
    }

    // 5. Clapping
    case "clap": {
      const c = Math.abs(Math.sin(t * Math.PI * 4.8)); // 0 = palms together, 1 = spread apart
      if (side) {
        return {
          armL: { hand: [px + 112 + c * 16, sy + 24 - c * 12], bendDir: 1, front: false, handShape: "flat", handRotDeg: -60 },
          armR: { hand: [px + 116 + c * 28, sy + 26 + c * 10], bendDir: 1, front: true, handShape: "flat", handRotDeg: -75 },
        };
      }
      return {
        armL: { hand: [px - 10 - c * 46, sy + 32], bendDir: 1, front: true, handShape: "open", handRotDeg: -30 },
        armR: { hand: [px + 10 + c * 46, sy + 32], bendDir: -1, front: true, handShape: "open", handRotDeg: 210 },
      };
    }

    // 6. Scratching head
    case "scratch_head": {
      const rub = Math.sin(t * Math.PI * 6.5) * 9;
      const make = (s: -1 | 1): BobArmTarget =>
        side
          ? { hand: [px - 28 + rub, chinY - 154 + rub * 0.4], bendDir: -1, front: true, handShape: "open", handRotDeg: 40 }
          : { hand: [px + s * 78 + rub * 0.8, chinY - 150 + Math.abs(rub) * 0.4], bendDir: s > 0 ? 1 : -1, front: true, handShape: "open", handRotDeg: s > 0 ? 150 : 30 };
      return { armL: useL ? make(-1) : undefined, armR: useR ? make(1) : undefined, torsoLeanAdd: side ? -2 : 0 };
    }

    // 7. Facepalm
    case "facepalm": {
      const sigh = Math.sin(t * Math.PI * 1.4) * 3;
      const make = (s: -1 | 1): BobArmTarget =>
        side
          ? { hand: [px + 54, chinY - 110 + sigh], bendDir: 1, front: true, handShape: "open", handRotDeg: -105 }
          : { hand: [px + s * 16, chinY - 110 + sigh], bendDir: s > 0 ? 1 : -1, front: true, handShape: "open", handRotDeg: -90 };
      return { armL: useL ? make(-1) : undefined, armR: useR ? make(1) : undefined, torsoLeanAdd: side ? 4 : 0 };
    }

    // 8. Hands on hips
    case "hands_on_hips": {
      const breath = Math.sin(t * Math.PI * 1.6) * 2.5;
      if (side) {
        return {
          armL: { hand: [px + 4, sy + 132 + breath], bendDir: -1, front: false, handShape: "fist" },
          armR: { hand: [px + 12, sy + 132 + breath], bendDir: -1, front: true, handShape: "fist" },
          torsoLeanAdd: -2.5,
        };
      }
      return {
        armL: { hand: [px - 102, sy + 136 + breath], bendDir: 1, front: true, handShape: "fist" },
        armR: { hand: [px + 102, sy + 136 + breath], bendDir: -1, front: true, handShape: "fist" },
      };
    }

    // 9. Arms crossed
    case "arms_crossed": {
      const breath = Math.sin(t * Math.PI * 1.4) * 3;
      if (side) {
        return {
          armL: { hand: [px + 64, sy + 76 + breath], bendDir: 1, front: true, handShape: "flat", handRotDeg: 0 },
          armR: { hand: [px + 78, sy + 64 + breath], bendDir: 1, front: true, handShape: "fist", handRotDeg: -10 },
          torsoLeanAdd: -3.5,
        };
      }
      return {
        armL: { hand: [px + 72, sy + 76 + breath], bendDir: 1, front: true, handShape: "fist", handRotDeg: -10 },
        armR: { hand: [px - 72, sy + 64 + breath], bendDir: -1, front: true, handShape: "fist", handRotDeg: 190 },
        torsoLeanAdd: -2.0,
      };
    }

    // 10. Shrugging
    case "shrug": {
      const lift = Math.sin(t * Math.PI * 2.0) * 6;
      if (side) {
        return {
          armL: { hand: [px + 96, sy + 28 - lift], bendDir: 1, front: false, handShape: "open", handRotDeg: -10 },
          armR: { hand: [px + 124, sy + 22 - lift], bendDir: 1, front: true, handShape: "open", handRotDeg: -15 },
        };
      }
      return {
        armL: { hand: [px - 178, sy + 14 - lift], bendDir: -1, front: true, handShape: "open", handRotDeg: 195 },
        armR: { hand: [px + 178, sy + 14 - lift], bendDir: 1, front: true, handShape: "open", handRotDeg: -15 },
      };
    }

    // 11. Raising both hands
    case "raise_both_hands": {
      const sway = Math.sin(t * Math.PI * 3.0) * 10;
      if (side) {
        return {
          armL: { hand: [px + 62 + sway, sy - 162], bendDir: 1, front: false, handShape: "open", handRotDeg: -85 },
          armR: { hand: [px + 94 - sway, sy - 158], bendDir: 1, front: true, handShape: "open", handRotDeg: -80 },
        };
      }
      return {
        armL: { hand: [px - 144 + sway, sy - 166], bendDir: -1, front: true, handShape: "open", handRotDeg: -100 },
        armR: { hand: [px + 144 - sway, sy - 166], bendDir: 1, front: true, handShape: "open", handRotDeg: -80 },
      };
    }

    // 12. Covering face
    case "cover_face": {
      const tremor = Math.sin(t * Math.PI * 8) * 3;
      if (side) {
        return {
          armL: { hand: [px + 46, chinY - 104 + tremor], bendDir: 1, front: true, handShape: "open", handRotDeg: -100 },
          armR: { hand: [px + 60, chinY - 108 - tremor], bendDir: 1, front: true, handShape: "open", handRotDeg: -105 },
          torsoLeanAdd: 5,
        };
      }
      return {
        armL: { hand: [px - 36 + tremor, chinY - 106], bendDir: -1, front: true, handShape: "open", handRotDeg: -75 },
        armR: { hand: [px + 36 - tremor, chinY - 106], bendDir: 1, front: true, handShape: "open", handRotDeg: -105 },
      };
    }

    // 13. Showing something
    case "show_something": {
      const sweep = Math.sin(t * Math.PI * 2.0) * 8;
      const make = (s: -1 | 1): BobArmTarget =>
        side
          ? { hand: [px + 168, sy + 18 + sweep], bendDir: 1, front: true, handShape: "flat", handRotDeg: -12 }
          : { hand: [px + s * 186, sy + 16 + sweep], bendDir: s > 0 ? 1 : -1, front: true, handShape: "flat", handRotDeg: s > 0 ? -15 : 195 };
      return { armL: useL ? make(-1) : undefined, armR: useR ? make(1) : undefined };
    }

    // 14. Picking up objects
    case "pick_up": {
      const u = clamp01(t / 1.0);
      const reach = Math.sin(u * Math.PI);
      const lift = smooth(clamp01((u - 0.5) / 0.5));
      const y = lerp(sy + 178, sy + 248, reach) - lift * 90;
      const make = (s: -1 | 1): BobArmTarget =>
        side
          ? { hand: [px + 112 + reach * 34, y], bendDir: 1, front: true, handShape: u > 0.48 ? "grip" : "open" }
          : { hand: [px + s * (120 - reach * 36), y], bendDir: s > 0 ? -1 : 1, front: true, handShape: u > 0.48 ? "grip" : "open" };
      return {
        armL: useL ? make(-1) : undefined,
        armR: useR ? make(1) : undefined,
        torsoLeanAdd: side ? reach * 16 : 0,
      };
    }

    // 15. Putting objects down
    case "put_down": {
      const u = clamp01(t / 1.0);
      const lower = smooth(clamp01(u / 0.55));
      const ret = smooth(clamp01((u - 0.65) / 0.35));
      const y = lerp(sy + 86, sy + 168, lower) + ret * 10;
      const make = (s: -1 | 1): BobArmTarget =>
        side
          ? { hand: [px + 148 - ret * 40, y], bendDir: 1, front: true, handShape: u < 0.58 ? "grip" : "open" }
          : { hand: [px + s * (112 + ret * 20), y], bendDir: s > 0 ? -1 : 1, front: true, handShape: u < 0.58 ? "grip" : "open" };
      return {
        armL: useL ? make(-1) : undefined,
        armR: useR ? make(1) : undefined,
        torsoLeanAdd: side ? (lower - ret) * 10 : 0,
      };
    }

    // 16. Throwing objects (wind-up -> snappy overhand release -> follow-through)
    case "throw_object": {
      const u = clamp01(t / 0.85);
      let hx: number;
      let hy: number;
      let lean = 0;
      if (u < 0.42) {
        const w = smooth(u / 0.42);
        hx = side ? lerp(px + 90, px - 68, w) : lerp(px + 134, px + 172, w);
        hy = lerp(sy + 140, sy - 92, w);
        lean = side ? -12 * w : -4 * w;
      } else {
        const r = smooth((u - 0.42) / 0.58);
        hx = side ? lerp(px - 68, px + 178, r) : lerp(px + 172, px + 44, r);
        hy = lerp(sy - 92, sy + 64, r);
        lean = side ? lerp(-12, 14, r) : lerp(-4, 6, r);
      }
      return {
        armR: {
          hand: [hx, hy],
          bendDir: side ? (u < 0.42 ? -1 : 1) : 1,
          front: true,
          handShape: u < 0.58 ? "grip" : "open",
        },
        torsoLeanAdd: lean,
      };
    }

    // 17. Catching objects
    case "catch_object": {
      const u = clamp01(t / 0.75);
      const recoil = smooth(clamp01((u - 0.4) / 0.6));
      if (side) {
        return {
          armL: { hand: [px + 160 - recoil * 64, sy + 10 + recoil * 44], bendDir: 1, front: false, handShape: u > 0.42 ? "grip" : "open" },
          armR: { hand: [px + 176 - recoil * 62, sy + 18 + recoil * 42], bendDir: 1, front: true, handShape: u > 0.42 ? "grip" : "open" },
          torsoLeanAdd: -6 * recoil,
        };
      }
      return {
        armL: { hand: [px - 74 + recoil * 28, sy + 24 + recoil * 46], bendDir: 1, front: true, handShape: u > 0.42 ? "grip" : "open" },
        armR: { hand: [px + 74 - recoil * 28, sy + 24 + recoil * 46], bendDir: -1, front: true, handShape: u > 0.42 ? "grip" : "open" },
      };
    }

    // 18. Holding objects
    case "hold_object": {
      const bob = Math.sin(t * Math.PI * 1.8) * 3;
      const make = (s: -1 | 1): BobArmTarget =>
        side
          ? { hand: [px + 128, sy + 72 + bob], bendDir: 1, front: true, handShape: "grip", handRotDeg: 0 }
          : { hand: [px + s * 98, sy + 74 + bob], bendDir: s > 0 ? -1 : 1, front: true, handShape: "grip", handRotDeg: 0 };
      return { armL: useL ? make(-1) : undefined, armR: useR ? make(1) : undefined };
    }

    // 19. Eating
    case "eat": {
      const cycle = ((t * 0.95) % 1 + 1) % 1;
      const toMouth = cycle < 0.45 ? smooth(cycle / 0.45) : 1 - smooth((cycle - 0.45) / 0.55);
      const hx = side ? lerp(px + 116, px + 88, toMouth) : lerp(px + 132, px + 22, toMouth);
      const hy = side ? lerp(sy + 118, chinY - 58, toMouth) : lerp(sy + 48, chinY - 58, toMouth);
      return {
        armR: { hand: [hx, hy], bendDir: 1, front: true, handShape: "grip" },
      };
    }

    // 20. Drinking
    case "drink": {
      const cycle = ((t * 0.65) % 1 + 1) % 1;
      const lift =
        cycle < 0.3
          ? smooth(cycle / 0.3)
          : cycle < 0.7
            ? 1
            : 1 - smooth((cycle - 0.7) / 0.3);
      const hx = side ? lerp(px + 122, px + 96, lift) : lerp(px + 136, px + 28, lift);
      const hy = side ? lerp(sy + 116, chinY - 54, lift) : lerp(sy + 46, chinY - 54, lift);
      return {
        armR: { hand: [hx, hy], bendDir: 1, front: true, handShape: "grip", handRotDeg: -45 * lift },
        torsoLeanAdd: side ? -5 * lift : 0,
      };
    }

    // 21. Typing on a keyboard
    case "type_keyboard": {
      const tapL = Math.sin(t * Math.PI * 11) * 7;
      const tapR = Math.cos(t * Math.PI * 13) * 7;
      if (side) {
        return {
          armL: { hand: [px + 132, sy + 106 + tapL], bendDir: 1, front: false, handShape: "flat", handRotDeg: 8 },
          armR: { hand: [px + 150, sy + 106 + tapR], bendDir: 1, front: true, handShape: "flat", handRotDeg: 8 },
          torsoLeanAdd: 5,
        };
      }
      return {
        armL: { hand: [px - 56, sy + 112 + tapL], bendDir: 1, front: true, handShape: "flat", handRotDeg: 0 },
        armR: { hand: [px + 56, sy + 112 + tapR], bendDir: -1, front: true, handShape: "flat", handRotDeg: 180 },
      };
    }

    // 22. Using a phone
    case "use_phone": {
      const scroll = Math.sin(t * Math.PI * 3.8) * 8;
      if (side) {
        return {
          armL: { hand: [px + 124, sy + 52], bendDir: 1, front: false, handShape: "grip" },
          armR: { hand: [px + 118, sy + 46 + scroll], bendDir: 1, front: true, handShape: "point", handRotDeg: -25 },
          torsoLeanAdd: 4,
        };
      }
      return {
        armL: { hand: [px - 44, sy + 58], bendDir: 1, front: true, handShape: "grip" },
        armR: { hand: [px + 22, sy + 52 + scroll], bendDir: -1, front: true, handShape: "point", handRotDeg: 195 },
      };
    }

    // 23. Playing video games (controller held forward with energetic mash & lean!)
    case "play_video_games": {
      const mash = Math.sin(t * Math.PI * 10) * 6;
      const sway = Math.sin(t * Math.PI * 3.2) * 14;
      if (side) {
        return {
          armL: { hand: [px + 116 + sway * 0.4, sy + 82 + mash], bendDir: 1, front: false, handShape: "grip" },
          armR: { hand: [px + 132 + sway * 0.4, sy + 80 - mash], bendDir: 1, front: true, handShape: "grip" },
          torsoLeanAdd: 7 + sway * 0.25,
        };
      }
      return {
        armL: { hand: [px - 42 + sway, sy + 86 + mash], bendDir: 1, front: true, handShape: "grip" },
        armR: { hand: [px + 42 + sway, sy + 86 - mash], bendDir: -1, front: true, handShape: "grip" },
        torsoLeanAdd: sway * 0.28,
      };
    }

    // 24. Hand gestures during conversations
    case "talk_gestures": {
      const a = Math.sin(t * Math.PI * 2.6);
      const b = Math.cos(t * Math.PI * 1.9);
      if (side) {
        return {
          armL: { hand: [px + 112 + a * 26, sy + 64 - b * 24], bendDir: 1, front: false, handShape: "open", handRotDeg: -20 + a * 20 },
          armR: { hand: [px + 138 - b * 24, sy + 54 + a * 28], bendDir: 1, front: true, handShape: "open", handRotDeg: -15 - b * 22 },
        };
      }
      return {
        armL: { hand: [px - 148 - a * 20, sy + 32 - b * 24], bendDir: -1, front: true, handShape: "open", handRotDeg: 170 + a * 25 },
        armR: { hand: [px + 148 + b * 20, sy + 28 + a * 24], bendDir: 1, front: true, handShape: "open", handRotDeg: 10 - b * 25 },
      };
    }

    // 25. Expressing frustration with hands
    case "frustrated_hands": {
      const shake = Math.sin(t * Math.PI * 12) * 10;
      const chop = Math.sin(t * Math.PI * 4.5) * 18;
      if (side) {
        return {
          armL: { hand: [px + 126 + shake, sy + 18 + chop], bendDir: 1, front: false, handShape: "fist" },
          armR: { hand: [px + 148 - shake, sy + 12 - chop], bendDir: 1, front: true, handShape: "fist" },
          torsoLeanAdd: 6,
        };
      }
      return {
        armL: { hand: [px - 156 + shake, sy + 2 + chop], bendDir: -1, front: true, handShape: "fist" },
        armR: { hand: [px + 156 - shake, sy + 2 - chop], bendDir: 1, front: true, handShape: "fist" },
      };
    }

    // 26. Expressing excitement with hands
    case "excited_hands": {
      const pump = Math.abs(Math.sin(t * Math.PI * 5.2));
      if (side) {
        return {
          armL: { hand: [px + 114, sy - 64 - pump * 42], bendDir: 1, front: false, handShape: "fist" },
          armR: { hand: [px + 144, sy - 70 - (1 - pump) * 42], bendDir: 1, front: true, handShape: "fist" },
        };
      }
      return {
        armL: { hand: [px - 158, sy - 62 - pump * 48], bendDir: -1, front: true, handShape: "fist" },
        armR: { hand: [px + 158, sy - 62 - (1 - pump) * 48], bendDir: 1, front: true, handShape: "fist" },
      };
    }

    // 27. Panicking / flailing both hands wildly overhead
    case "panic_flail": {
      const flail = Math.sin(t * Math.PI * 9.5);
      const flail2 = Math.cos(t * Math.PI * 8.2);
      if (side) {
        return {
          armL: { hand: [px + 78 + flail * 34, sy - 134 + flail2 * 22], bendDir: 1, front: false, handShape: "open", handRotDeg: -75 + flail * 35 },
          armR: { hand: [px + 114 - flail * 36, sy - 138 - flail2 * 20], bendDir: 1, front: true, handShape: "open", handRotDeg: -70 - flail * 35 },
          torsoLeanAdd: -4 + flail * 5,
        };
      }
      return {
        armL: { hand: [px - 156 + flail * 30, sy - 142 + flail2 * 26], bendDir: -1, front: true, handShape: "open", handRotDeg: -105 + flail * 28 },
        armR: { hand: [px + 156 - flail * 30, sy - 142 - flail2 * 26], bendDir: 1, front: true, handShape: "open", handRotDeg: -75 - flail * 28 },
        torsoLeanAdd: flail * 4.5,
      };
    }

    // 28. Sudden simultaneous shock freeze (hands locked mid-air in tense surprise)
    case "freeze_shock": {
      const micro = Math.sin(t * Math.PI * 22) * 1.4;
      if (side) {
        return {
          armL: { hand: [px + 108 + micro, sy - 42], bendDir: 1, front: false, handShape: "open", handRotDeg: -50 },
          armR: { hand: [px + 128 - micro, sy - 38], bendDir: 1, front: true, handShape: "open", handRotDeg: -45 },
          torsoLeanAdd: -5,
        };
      }
      return {
        armL: { hand: [px - 148 + micro, sy - 38], bendDir: -1, front: true, handShape: "open", handRotDeg: -115 },
        armR: { hand: [px + 148 - micro, sy - 38], bendDir: 1, front: true, handShape: "open", handRotDeg: -65 },
        torsoLeanAdd: -2,
      };
    }

    // 29. Swinging / jabbing a household broom upward toward the ceiling alarm
    case "broom_swing": {
      const jab = Math.sin(t * Math.PI * 3.4);
      const lift = Math.max(0, jab);
      if (side) {
        return {
          armL: { hand: [px + 94 + lift * 22, sy - 18 - lift * 62], bendDir: 1, front: false, handShape: "grip", handRotDeg: -55 },
          armR: { hand: [px + 116 + lift * 28, sy - 76 - lift * 74], bendDir: 1, front: true, handShape: "grip", handRotDeg: -65 },
          torsoLeanAdd: -5 + lift * 9,
        };
      }
      return {
        armL: { hand: [px - 36 + lift * 16, sy - 22 - lift * 58], bendDir: 1, front: true, handShape: "grip", handRotDeg: -70 },
        armR: { hand: [px + 52 + lift * 24, sy - 92 - lift * 76], bendDir: 1, front: true, handShape: "grip", handRotDeg: -80 },
        torsoLeanAdd: -3 + lift * 6,
      };
    }

    // 30. Energetically waving a kitchen towel to clear smoke
    case "towel_wave": {
      const sw = Math.sin(t * Math.PI * 5.8);
      const lift = Math.cos(t * Math.PI * 5.8);
      if (side) {
        return {
          armL: { hand: [px + 92, sy + 72], bendDir: 1, front: false, handShape: "open" },
          armR: { hand: [px + 146 + sw * 46, sy - 68 + lift * 38], bendDir: 1, front: true, handShape: "grip", handRotDeg: -45 + sw * 42 },
          torsoLeanAdd: 4 + sw * 6,
        };
      }
      return {
        armL: { hand: [px - 118, sy + 64], bendDir: 1, front: true, handShape: "open" },
        armR: { hand: [px + 138 + sw * 62, sy - 78 + lift * 34], bendDir: 1, front: true, handShape: "grip", handRotDeg: -75 + sw * 48 },
        torsoLeanAdd: sw * 5,
      };
    }

    // 31. Proudly reaching up toward ceiling alarm (Bob on chair)
    case "reach_ceiling": {
      const probe = Math.sin(t * Math.PI * 2.4) * 10;
      if (side) {
        return {
          armL: { hand: [px + 10, sy + 122], bendDir: -1, front: false, handShape: "fist" },
          armR: { hand: [px + 82 + probe, sy - 178 + Math.abs(probe) * 0.4], bendDir: 1, front: true, handShape: "point", handRotDeg: -85 },
          torsoLeanAdd: -4,
        };
      }
      return {
        armL: { hand: [px - 104, sy + 128], bendDir: 1, front: true, handShape: "fist" },
        armR: { hand: [px + 72 + probe, sy - 182], bendDir: 1, front: true, handShape: "point", handRotDeg: -85 },
        torsoLeanAdd: -3,
      };
    }

    // 32. Operating microwave buttons (tapping keypad)
    case "press_buttons": {
      const tap = Math.sin(t * Math.PI * 8.0);
      const reach = Math.max(0, tap) * 14;
      if (side) {
        return {
          armL: { hand: [px + 86, sy + 94], bendDir: 1, front: false, handShape: "relaxed" },
          armR: { hand: [px + 158 + reach, sy + 12 + Math.cos(t * Math.PI * 4) * 8], bendDir: 1, front: true, handShape: "point", handRotDeg: 0 },
          torsoLeanAdd: 6,
        };
      }
      return {
        armL: { hand: [px - 96, sy + 88], bendDir: 1, front: true, handShape: "relaxed" },
        armR: { hand: [px + 148 + reach, sy + 6 + Math.cos(t * Math.PI * 4) * 8], bendDir: 1, front: true, handShape: "point", handRotDeg: -5 },
        torsoLeanAdd: 3,
      };
    }

    // 33. Nervous fidgeting (hands trembling together near chest)
    case "nervous_fidget": {
      const j = Math.sin(t * Math.PI * 12) * 5;
      if (side) {
        return {
          armL: { hand: [px + 94 + j, sy + 52], bendDir: 1, front: false, handShape: "grip" },
          armR: { hand: [px + 106 - j, sy + 56], bendDir: 1, front: true, handShape: "grip" },
          torsoLeanAdd: 4,
        };
      }
      return {
        armL: { hand: [px - 28 + j, sy + 54], bendDir: 1, front: true, handShape: "grip" },
        armR: { hand: [px + 28 - j, sy + 56], bendDir: -1, front: true, handShape: "grip" },
      };
    }
  }
}
