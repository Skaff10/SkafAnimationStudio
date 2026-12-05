// Complete 11-shot timeline, camera choreography, character acting, lip-sync, and 3D prop physics
// for Bob Explains Episode 1: "What Happens If Gravity Disappears for 5 Seconds?" (1.2x locked audio = 1621 frames).
import * as THREE from "three";
import { WORD_TIMINGS, EPISODE_TIMINGS } from "./audioData";
import { drawGary, drawBarista, fxEarPop, CharExpr, GaryPose, BaristaPose, MouthKind } from "./characters";
import { CafeEnvironmentHandle, LightingMood, SIDEWALK_Y } from "./cafeEnv";
import { updateFloatingCoffee } from "./props";
import { Place, FxPlace } from "../bridge/cast";
import { fxContact, fxPuff, fxBurst } from "../bridge/toon";

export const FPS = 30;
export const TOTAL_FRAMES = EPISODE_TIMINGS.total_frames; // 1621 frames (54.047s)
export const FLASH_AT = 1201; // 4-frame white impact flash at end of Shot 9

export interface ShotSpec {
  id: number;
  name: string;
  a: number;
  b: number;
  mood: LightingMood;
}

export const SHOTS: ShotSpec[] = [
  { id: 1, name: "Floating Coffee Hook", a: 0, b: 129, mood: "day" },
  { id: 2, name: "Barista Skeptic Voice", a: 129, b: 195, mood: "day" },
  { id: 3, name: "Gary Suspicious Turn", a: 195, b: 266, mood: "day" },
  { id: 4, name: "Merry-Go-Round Metaphor", a: 266, b: 436, mood: "day" },
  { id: 5, name: "Plaza Drifts Off", a: 436, b: 497, mood: "day" },
  { id: 6, name: "Zero Traction Car Glide", a: 497, b: 720, mood: "cool" },
  { id: 7, name: "Gary Launches Upward", a: 720, b: 844, mood: "cool" },
  { id: 8, name: "Expanding Air Tableau", a: 844, b: 1079, mood: "cool" },
  { id: 9, name: "Second Five - Oh", a: 1079, b: 1205, mood: "cool" },
  { id: 10, name: "Gravity Returns 32 ft/s2", a: 1205, b: 1432, mood: "golden" },
  { id: 11, name: "Bookend Punchline", a: 1432, b: 1621, mood: "golden" },
];

export const shotAt = (f: number): ShotSpec =>
  SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const q = (v: number, n = 60) => Math.round(v * n) / n;

/** 4-frame blink curve [0.5, 1, 1, 0.5] + blink across expression swaps. */
const LID = [0.5, 1, 1, 0.5];
const lidAt = (f: number, seed: number, swaps: number[] = []): number => {
  for (const sf of swaps) {
    const k = f - (sf - 2);
    if (k >= 0 && k < 4) return LID[k];
  }
  const period = 68 + (seed % 29);
  const k = (f + seed * 17) % period;
  return k < 4 ? LID[k] : 0;
};

/** Word-synced viseme mouth override for speaking characters. */
const mouthForSpeaker = (speaker: "barista" | "gary", f: number): MouthKind | undefined => {
  const active = WORD_TIMINGS.find(
    (w) => w.speaker === speaker && f >= w.startFrame && f <= w.endFrame
  );
  if (!active) return undefined;
  if (speaker === "gary") return "o";
  const shapes: MouthKind[] = ["grin", "smileWide", "o", "smile"];
  return shapes[Math.floor((f - active.startFrame) / 2) % shapes.length];
};

/** 5.0 -> 0.0 countdown value across Shots 1..9 (freezes at 0.0 at FLASH_AT). */
export const countdownAt = (f: number): number | null => {
  if (f < 8 || f >= FLASH_AT + 4) return null;
  if (f >= FLASH_AT - 10) return 0.0;
  const u = clamp01((f - 8) / (FLASH_AT - 18));
  return Math.max(0, 5.0 * (1 - u));
};

export interface FramePose {
  shot: ShotSpec;
  camPos: [number, number, number];
  camTarget: [number, number, number];
  fov: number;
  cInf: number;
  mood: LightingMood;
  places: Place[];
  fx: FxPlace[];
}

export interface DynamicRefs {
  env: CafeEnvironmentHandle;
  heroMug: THREE.Group;
  floatingCoffee: THREE.Group;
  servingTray: THREE.Group;
  dropCoffee: THREE.Mesh;
}

export const evaluateFrame = (f: number, refs: DynamicRefs): FramePose => {
  const s = shotAt(f);
  const t = f / FPS;
  const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
  const ty = SIDEWALK_Y;
  const ht = refs.env.heroTablePos;

  // Reset all dynamic 3D objects to clean resting positions before posing current shot
  refs.env.resetDynamicProps();
  refs.env.merryGoRound.arrow.visible = false;
  refs.heroMug.visible = true;
  refs.floatingCoffee.visible = true;
  refs.servingTray.visible = true;
  refs.dropCoffee.visible = false;

  refs.heroMug.position.set(ht.x - 0.14, ty + 0.755, ht.z + 0.08);
  refs.heroMug.rotation.set(0, 0, 0);
  refs.floatingCoffee.position.set(ht.x - 0.14, ty + 0.83, ht.z + 0.08);
  refs.servingTray.position.set(ht.x + 0.14, ty + 0.755, ht.z - 0.08);
  refs.servingTray.rotation.set(0, 0, 0);

  const places: Place[] = [];
  const fx: FxPlace[] = [];
  let camPos: [number, number, number] = [ht.x, ty + 1.5, ht.z + 3.0];
  let camTarget: [number, number, number] = [ht.x, ty + 1.1, ht.z];
  let fov = 38;
  let cInf = 0.45;
  let mood: LightingMood = s.mood;

  switch (s.id) {
    // -----------------------------------------------------------------------
    // SHOT 1: Floating Coffee Hook (f 0..129)
    // -----------------------------------------------------------------------
    case 1: {
      const k = smooth(u);
      camPos = [ht.x - 0.18, ty + lerp(1.44, 1.41, k), ht.z + lerp(2.55, 2.28, k)];
      camTarget = [ht.x - 0.25, ty + 1.12, ht.z - 0.22];
      fov = 38;
      cInf = 0.55;

      const lift = smooth((f - 18) / 85);
      refs.floatingCoffee.position.set(ht.x - 0.14, ty + 0.80 + 0.22 * lift, ht.z + 0.08);
      updateFloatingCoffee(refs.floatingCoffee, t);

      // Gary's chair & Gary lift gently 8cm
      const chair = refs.env.chairs[2];
      if (chair) chair.mesh.position.y = ty + 0.07 * lift;

      const expr: CharExpr = f < 56 ? "deadpan" : "oh";
      const blink = lidAt(f, 1, [56]);
      const garyY = ty + 0.07 * lift;
      places.push({
        key: `gary|s1|${expr}|${blink}|${f >= 56 ? 1 : 0}`,
        x: ht.x - 0.38,
        y: garyY,
        z: ht.z - 0.38,
        scale: 0.94,
        draw: (p) =>
          drawGary(p, {
            expr,
            pose: "sit_sip",
            holdMug: false,
            look: f >= 56 ? 1 : 0,
            blink,
            facing: 1,
          }),
      });
      fx.push({
        key: "blob|contact|#3a3e58",
        cw: 128,
        ch: 128,
        draw: (p) => fxContact(p, "#3a3e58"),
        x: ht.x - 0.38,
        y: ty + 0.018,
        z: ht.z - 0.38,
        w: 0.62 - 0.1 * lift,
        h: 0.45 - 0.08 * lift,
        flat: true,
      });
      break;
    }

    // -----------------------------------------------------------------------
    // SHOT 2: Barista Skeptic Voice (f 129..195)
    // -----------------------------------------------------------------------
    case 2: {
      const k = smooth(u);
      camPos = [lerp(ht.x - 0.25, ht.x - 0.42, k), ty + lerp(1.44, 1.54, k), ht.z + 2.95];
      camTarget = [lerp(ht.x - 0.45, ht.x - 0.65, k), ty + lerp(1.18, 1.28, k), ht.z - 0.55];
      fov = 38;
      cInf = 0.45;
      updateFloatingCoffee(refs.floatingCoffee, t);

      const bob = 0.04 * Math.sin(t * 3.2);
      const mouthB = mouthForSpeaker("barista", f);
      const blinkB = lidAt(f, 3);
      places.push({
        key: `barista|s2|${mouthB ?? "rest"}|${blinkB}`,
        x: ht.x - 0.92,
        y: ty + 0.28 + bob,
        z: ht.z - 1.15,
        scale: 0.94,
        draw: (p) =>
          drawBarista(p, {
            expr: "grin",
            pose: "float_cheer",
            mouthOverride: mouthB,
            blink: blinkB,
            facing: 1,
          }),
      });
      places.push({
        key: `gary|s2|${lidAt(f, 1)}`,
        x: ht.x - 0.38,
        y: ty + 0.08,
        z: ht.z - 0.38,
        scale: 0.94,
        draw: (p) =>
          drawGary(p, {
            expr: "deadpan",
            pose: "sit_sip",
            holdMug: false,
            look: -1,
            blink: lidAt(f, 1),
            facing: 1,
          }),
      });
      fx.push({
        key: "blob|contact|#3a3e58",
        cw: 128,
        ch: 128,
        draw: (p) => fxContact(p, "#3a3e58"),
        x: ht.x - 0.92,
        y: ty + 0.018,
        z: ht.z - 1.15,
        w: 0.44,
        h: 0.32,
        flat: true,
      });
      break;
    }

    // -----------------------------------------------------------------------
    // SHOT 3: Gary Suspicious Turn (f 195..266)
    // -----------------------------------------------------------------------
    case 3: {
      camPos = [ht.x - 0.12, ty + 1.38, ht.z + 1.65];
      camTarget = [ht.x - 0.36, ty + 1.14, ht.z - 0.38];
      fov = 35;
      cInf = 0.65;
      updateFloatingCoffee(refs.floatingCoffee, t);

      // Background parked car silently lifts 0.35m off asphalt
      const carLift = smooth((f - 205) / 55);
      refs.env.carGroup.position.set(2.9, 0.35 * carLift, 3.4);
      refs.env.carGroup.rotation.z = 0.04 * carLift;

      const blinkG = lidAt(f, 2, [202]);
      places.push({
        key: `gary|s3|${blinkG}`,
        x: ht.x - 0.38,
        y: ty + 0.08,
        z: ht.z - 0.38,
        scale: 0.94,
        draw: (p) =>
          drawGary(p, {
            expr: "suspicious",
            pose: "sit_sip",
            holdMug: false,
            look: 1,
            blink: blinkG,
            facing: 1,
          }),
      });
      break;
    }

    // -----------------------------------------------------------------------
    // SHOT 4: Spinning Merry-Go-Round Metaphor (f 266..436)
    // -----------------------------------------------------------------------
    case 4: {
      const mgr = refs.env.merryGoRound;
      const gp = mgr.group.position;
      const k = smooth(u);
      camPos = [gp.x - lerp(2.3, 1.8, k), gp.y + lerp(2.5, 2.25, k), gp.z + lerp(3.3, 3.6, k)];
      camTarget = [gp.x + 0.35 * k, gp.y + 0.45, gp.z];
      fov = 38;
      cInf = 0.35;

      // Spin merry-go-round continuously
      const omega = 1.65; // rad/s
      const releaseT = 365; // frame when mug "lets go"
      const angle = (f - s.a) * (omega / FPS);
      mgr.disc.rotation.y = angle;

      const rimR = 1.25;
      if (f < releaseT) {
        const theta = angle + 0.4;
        mgr.mug.position.set(Math.cos(theta) * rimR, 0.27, -Math.sin(theta) * rimR);
        mgr.mug.rotation.y = theta;
        mgr.arrow.visible = false;
      } else {
        // Straight-line tangent inertia!
        const theta0 = (releaseT - s.a) * (omega / FPS) + 0.4;
        const p0x = Math.cos(theta0) * rimR;
        const p0z = -Math.sin(theta0) * rimR;
        // Tangent direction of CCW rotation in XZ
        const tx = -Math.sin(theta0);
        const tz = -Math.cos(theta0);
        const dt = (f - releaseT) / FPS;
        const speed = rimR * omega * 1.15;
        mgr.mug.position.set(p0x + tx * speed * dt, 0.27 + 0.08 * dt, p0z + tz * speed * dt);
        mgr.mug.rotation.y = theta0;

        mgr.arrow.visible = true;
        mgr.arrow.position.set(p0x, 0.30, p0z);
        mgr.arrow.rotation.y = Math.atan2(tx, tz);
      }
      break;
    }

    // -----------------------------------------------------------------------
    // SHOT 5: Unbolted Plaza Drifts Off (f 436..497)
    // -----------------------------------------------------------------------
    case 5: {
      const k = smooth(u);
      camPos = [-1.5, ty + 2.4, 10.6];
      camTarget = [0.0, ty + lerp(2.1, 2.85, k), -1.4];
      fov = 44;
      cInf = 0.25;

      // Drift all patio furniture & characters gently upward
      const driftY = 0.95 * k;
      const driftX = 0.35 * k;
      refs.env.tables.forEach((r, i) => {
        r.mesh.position.set(r.restPos.x + driftX, r.restPos.y + driftY * (0.85 + 0.1 * i), r.restPos.z);
        r.mesh.rotation.z = 0.06 * k * (i % 2 ? 1 : -1);
      });
      refs.env.chairs.forEach((r, i) => {
        r.mesh.position.set(r.restPos.x + driftX * 1.1, r.restPos.y + driftY * (0.9 + 0.12 * (i % 3)), r.restPos.z);
        r.mesh.rotation.z = 0.12 * k * (i % 2 ? 1 : -1);
      });
      refs.env.chalkboard.mesh.position.y = refs.env.chalkboard.restPos.y + driftY * 0.7;
      refs.heroMug.position.y += driftY * 0.95;
      refs.floatingCoffee.position.y += driftY * 1.1;
      refs.servingTray.position.y += driftY * 0.95;

      places.push({
        key: `gary|s5|${lidAt(f, 1)}`,
        x: ht.x - 0.56 + driftX,
        y: ty + driftY * 0.95,
        z: ht.z - 0.35,
        scale: 0.92,
        draw: (p) =>
          drawGary(p, { expr: "nervous", pose: "sit_sip", holdMug: false, sweat: true, blink: lidAt(f, 1), facing: 1 }),
      });
      places.push({
        key: `barista|s5|${lidAt(f, 3)}`,
        x: -0.3 + driftX,
        y: ty + 0.25 + driftY * 1.1,
        z: -0.95,
        scale: 0.96,
        draw: (p) =>
          drawBarista(p, { expr: "nervous", pose: "float_cheer", sweat: true, blink: lidAt(f, 3), facing: 1 }),
      });
      fx.push({
        key: "blob|contact|#3a3e58",
        cw: 128,
        ch: 128,
        draw: (p) => fxContact(p, "#3a3e58"),
        x: -0.3 + driftX,
        y: ty + 0.018,
        z: -0.95,
        w: 0.42 * (1 - 0.4 * k),
        h: 0.30 * (1 - 0.4 * k),
        flat: true,
      });
      break;
    }

    // -----------------------------------------------------------------------
    // SHOT 6: Zero Traction — Car Glides Off Speed Bump (f 497..720)
    // -----------------------------------------------------------------------
    case 6: {
      const k = smooth(u);
      mood = u < 0.35 ? "day" : "cool";

      // Car drives -x from x = +7.5 across speed bump (x = 3.5) and lifts into air
      const carX = lerp(7.8, -3.5, k);
      const liftT = clamp01((7.8 - carX - 3.6) / 6.2); // starts lifting right after x=3.5 bump
      const carY = liftT > 0 ? 1.85 * Math.pow(liftT, 1.35) : 0.0;
      const pitch = -0.18 * liftT;

      refs.env.carGroup.position.set(carX, carY, 3.4);
      refs.env.carGroup.rotation.set(0, Math.PI, -pitch);

      camPos = [carX + 0.5, 1.45 + 0.35 * liftT, 10.8];
      camTarget = [carX - 0.3, 0.95 + 0.65 * liftT, 3.4];
      fov = 42;
      cInf = 0.4;
      break;
    }

    // -----------------------------------------------------------------------
    // SHOT 7: Gary Kicks Off & Launches Past Awning (f 720..844)
    // -----------------------------------------------------------------------
    case 7: {
      const k = smooth(u);
      const riseY = lerp(ty + 0.4, ty + 5.8, k);

      camPos = [ht.x - 0.3, ty + 1.65, ht.z + 3.6];
      camTarget = [ht.x - 0.35, lerp(ty + 1.4, ty + 5.6, k), ht.z - 0.35];
      fov = 40;
      cInf = 0.45;

      // Bumped chair tumbles slowly downward-left
      const chair = refs.env.chairs[2];
      if (chair) {
        chair.mesh.position.set(ht.x - 0.7 - 0.6 * k, ty + 0.8 - 0.4 * k, ht.z + 0.1);
        chair.mesh.rotation.z = 0.8 * k;
      }

      places.push({
        key: `gary|s7|${lidAt(f, 5)}`,
        x: ht.x - 0.38,
        y: riseY,
        z: ht.z - 0.38,
        scale: 0.94,
        roll: 0.08 * Math.sin(t * 4),
        draw: (p) =>
          drawGary(p, {
            expr: "shock",
            pose: "float_shock",
            sweat: true,
            blink: lidAt(f, 5),
            facing: 1,
          }),
      });
      break;
    }

    // -----------------------------------------------------------------------
    // SHOT 8: Expanding Air & High-Altitude Floating Tableau (f 844..1079)
    // -----------------------------------------------------------------------
    case 8: {
      // Smooth continuous pull-back from MCU on Gary to Wide High-Altitude Neighborhood
      const pull = smooth((f - 910) / 145);
      const garyY = 6.2 + 0.45 * Math.sin(t * 1.2);
      const garyX = ht.x - 0.38;

      camPos = [
        lerp(garyX + 0.1, -2.4, pull),
        lerp(garyY + 1.05, 8.6, pull),
        lerp(2.1, 13.8, pull),
      ];
      camTarget = [
        lerp(garyX, 0.2, pull),
        lerp(garyY + 1.0, 6.2, pull),
        lerp(ht.z - 0.38, 0.2, pull),
      ];
      fov = lerp(38, 44, pull);
      cInf = lerp(0.55, 0.2, pull);

      // Float tables, chairs, chalkboard, and blue car high above the café roof
      refs.env.tables.forEach((r, i) => {
        r.mesh.position.set(r.restPos.x + 0.4, 5.2 + 0.6 * i + 0.2 * Math.sin(t + i), r.restPos.z);
        r.mesh.rotation.z = 0.18 * Math.sin(t * 0.9 + i);
      });
      refs.env.chairs.forEach((r, i) => {
        r.mesh.position.set(r.restPos.x + 0.5, 4.8 + 0.4 * (i % 3) + 0.25 * Math.cos(t + i), r.restPos.z + 0.3);
        r.mesh.rotation.set(0.2 * Math.sin(t + i), r.restRotY, 0.25 * Math.cos(t + i));
      });
      refs.env.carGroup.position.set(1.6, 5.6 + 0.25 * Math.sin(t * 0.8), 3.2);
      refs.env.carGroup.rotation.set(0.08, Math.PI, -0.14);

      places.push({
        key: `gary|s8|${lidAt(f, 1)}`,
        x: garyX,
        y: garyY,
        z: ht.z - 0.38,
        scale: 0.94,
        draw: (p) =>
          drawGary(p, {
            expr: "nervous",
            pose: "hang_deadpan",
            holdMug: true,
            sweat: true,
            blink: lidAt(f, 1),
            facing: 1,
          }),
      });
      places.push({
        key: `barista|s8|${lidAt(f, 3)}`,
        x: -1.6,
        y: 6.5 + 0.35 * Math.cos(t * 1.4),
        z: -0.6,
        scale: 0.96,
        roll: 0.1 * Math.sin(t * 5),
        draw: (p) =>
          drawBarista(p, {
            expr: "panic",
            pose: "panic_float",
            sweat: true,
            blink: lidAt(f, 3),
            facing: 1,
          }),
      });

      // Ear-pop squiggles beside Gary's head during MCU phase
      if (f >= 910 && f < 995) {
        const ep = q(((f - 910) / 18) % 1, 15);
        fx.push({
          key: `earpop|${ep}`,
          cw: 300,
          ch: 300,
          draw: (p) => fxEarPop(p, ep),
          x: garyX + 0.36,
          y: garyY + 1.48,
          z: ht.z - 0.35,
          w: 0.45,
          h: 0.45,
        });
      }
      break;
    }

    // -----------------------------------------------------------------------
    // SHOT 9: Second Five — Deadpan "Oh." (f 1079..1205)
    // -----------------------------------------------------------------------
    case 9: {
      const garyX = ht.x - 0.38;
      const garyY = 7.4;
      camPos = [garyX, garyY + 1.32, ht.z + 1.15];
      camTarget = [garyX, garyY + 1.28, ht.z - 0.38];
      fov = 34;
      cInf = 0.65;

      const mouthG = mouthForSpeaker("gary", f);
      const blinkG = lidAt(f, 7, [1087]);
      places.push({
        key: `gary|s9|${mouthG ?? "rest"}|${blinkG}`,
        x: garyX,
        y: garyY,
        z: ht.z - 0.38,
        scale: 0.94,
        draw: (p) =>
          drawGary(p, {
            expr: "oh",
            pose: "hang_deadpan",
            holdMug: true,
            mouthOverride: mouthG,
            blink: blinkG,
            facing: 1,
          }),
      });
      break;
    }

    // -----------------------------------------------------------------------
    // SHOT 10: Gravity Returns 32 ft/s² (f 1205..1432)
    // -----------------------------------------------------------------------
    case 10: {
      // Ballistic fall from y=7.0 -> y=0 over 1.35s (40 frames), then bounce & settle
      const fallU = clamp01((f - s.a) / 42);
      const fallCurve = fallU * fallU; // g = 32 ft/s^2 acceleration!
      const impactF = s.a + 42;
      const bounce =
        f >= impactF && f < impactF + 16
          ? Math.abs(Math.sin(((f - impactF) / 16) * Math.PI)) * 0.22 * (1 - (f - impactF) / 16)
          : 0;

      // 6-frame damped camera shake on touchdown
      const shakeT = f >= impactF && f < impactF + 8 ? Math.sin((f - impactF) * 2.5) * 0.14 * (1 - (f - impactF) / 8) : 0;

      const tiltDown = smooth((f - s.a) / 36);
      camPos = [-1.5 + shakeT, ty + lerp(4.8, 2.25, tiltDown) + shakeT * 0.6, 10.6];
      camTarget = [0.0, ty + lerp(4.2, 1.85, tiltDown), -1.0];
      fov = 44;
      cInf = 0.3;

      const propY = lerp(5.4, 0, fallCurve) + bounce;
      refs.env.tables.forEach((r) => {
        r.mesh.position.set(r.restPos.x, r.restPos.y + propY, r.restPos.z);
      });
      refs.env.chairs.forEach((r, i) => {
        r.mesh.position.set(r.restPos.x + (i % 2 ? 0.12 : -0.12), r.restPos.y + propY * 1.05, r.restPos.z);
        if (f >= impactF && i === 2) r.mesh.rotation.z = 0.42; // hero chair tips slightly
      });
      refs.env.carGroup.position.set(2.2, lerp(5.6, 0, fallCurve) + bounce * 0.7, 3.4);
      refs.env.carGroup.rotation.set(0, Math.PI, -0.14 * (1 - fallCurve));

      const charY = ty + lerp(6.8, 0, fallCurve) + bounce;
      places.push({
        key: `gary|s10|${f < impactF ? "fall" : "land"}|${lidAt(f, 1)}`,
        x: ht.x - 0.52,
        y: charY,
        z: ht.z - 0.38,
        scale: 0.94,
        draw: (p) =>
          drawGary(p, {
            expr: f < impactF ? "shock" : "dazed",
            pose: f < impactF ? "float_shock" : "dazed_sit",
            frizzed: f >= impactF,
            sweat: f < impactF,
            blink: lidAt(f, 1),
            facing: 1,
          }),
      });
      places.push({
        key: `barista|s10|${f < impactF ? "fall" : "land"}|${lidAt(f, 3)}`,
        x: -0.35,
        y: charY,
        z: -0.95,
        scale: 0.96,
        draw: (p) =>
          drawBarista(p, {
            expr: f < impactF ? "panic" : "nervous",
            pose: f < impactF ? "panic_float" : "stand_serve",
            sweat: true,
            blink: lidAt(f, 3),
            facing: 1,
          }),
      });

      // Dust puffs on impact
      if (f >= impactF && f < impactF + 24) {
        const pu = q((f - impactF) / 24, 24);
        for (const [px, pz] of [[ht.x - 0.5, ht.z - 0.3], [2.2, 3.4], [-0.35, -0.95]]) {
          fx.push({
            key: `puff|${pu}`,
            cw: 300,
            ch: 300,
            draw: (p) => fxPuff(p, pu),
            x: px,
            y: ty + 0.45,
            z: pz + 0.2,
            w: 1.4,
            h: 1.4,
          });
        }
      }
      break;
    }

    // -----------------------------------------------------------------------
    // SHOT 11: Visual Bookend & Coffee-Drop Plop Punchline (f 1432..1621)
    // -----------------------------------------------------------------------
    case 11: {
      camPos = [ht.x - 0.52, ty + 1.45, ht.z + 3.55];
      camTarget = [ht.x - 0.38, ty + 1.12, ht.z - 0.5];
      fov = 40;
      cInf = 0.45;
      refs.floatingCoffee.visible = false;

      places.push({
        key: `gary|s11|${lidAt(f, 2)}`,
        x: ht.x - 0.4,
        y: ty,
        z: ht.z - 0.42,
        scale: 0.94,
        draw: (p) =>
          drawGary(p, {
            expr: "dazed",
            pose: "dazed_sit",
            frizzed: true,
            holdMug: false,
            blink: lidAt(f, 2),
            facing: 1,
          }),
      });
      places.push({
        key: `barista|s11|${lidAt(f, 4)}`,
        x: ht.x - 0.96,
        y: ty,
        z: ht.z - 0.95,
        scale: 0.96,
        draw: (p) =>
          drawBarista(p, {
            expr: "nervous",
            pose: "stand_serve",
            sweat: true,
            blink: lidAt(f, 4),
            facing: 1,
          }),
      });
      fx.push({
        key: "blob|contact|#3d3454",
        cw: 128,
        ch: 128,
        draw: (p) => fxContact(p, "#3d3454"),
        x: ht.x - 0.4,
        y: ty + 0.018,
        z: ht.z - 0.42,
        w: 0.72,
        h: 0.52,
        flat: true,
      });
      fx.push({
        key: "blob|contact|#3d3454",
        cw: 128,
        ch: 128,
        draw: (p) => fxContact(p, "#3d3454"),
        x: ht.x - 0.96,
        y: ty + 0.018,
        z: ht.z - 0.95,
        w: 0.65,
        h: 0.48,
        flat: true,
      });

      // Single glossy coffee drop falls from top of frame into the mug at f = 1612 (plop!)
      const dropStart = 1590;
      const dropHit = 1613;
      if (f >= dropStart && f < dropHit) {
        const du = (f - dropStart) / (dropHit - dropStart);
        refs.dropCoffee.visible = true;
        refs.dropCoffee.position.set(ht.x - 0.14, lerp(ty + 2.4, ty + 0.85, du * du), ht.z + 0.08);
      } else if (f >= dropHit) {
        const bu = q(clamp01((f - dropHit) / 8), 16);
        fx.push({
          key: `plopburst|${bu}`,
          cw: 500,
          ch: 500,
          draw: (p) => fxBurst(p, bu, "#c87a38", 6, 25, 110),
          x: ht.x - 0.14,
          y: ty + 0.89,
          z: ht.z + 0.08,
          w: 0.24,
          h: 0.24,
        });
      }
      break;
    }
  }

  return { shot: s, camPos, camTarget, fov, cInf, mood, places, fx };
};
