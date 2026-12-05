import * as THREE from "three";
import type { Pen } from "../../studio/rendering";
import type { StudioCalloutItem } from "../../studio/StudioCaptionsOverlay";
import type { SuburbanLivingRoomEnv, SiegeMood } from "../../../../../channels/bobsaysso/environments/suburbanLivingRoom";
import { drawToddlerBoss, drawMarguerite, drawSwatOfficer } from "../../../../../channels/bobsaysso/characters/siegeCast";
import { EPISODE_TIMINGS } from "../../../../../channels/bobsaysso/episodes/episode-002/audio/audioData";

export const TOTAL_FRAMES = EPISODE_TIMINGS.total_frames;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const v3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

export interface ActorPlace {
  key: string;
  x: number;
  y: number;
  z: number;
  scale?: number;
  mirror?: boolean;
  roll?: number;
  size?: [number, number, number];
  draw: (p: Pen) => void;
}

export interface FxPlace {
  key: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  cw: number;
  ch: number;
  soft?: boolean;
  flat?: boolean;
  rot?: number;
  draw: (p: Pen) => void;
}

export interface FramePose {
  camPos: [number, number, number];
  camTarget: [number, number, number];
  fov: number;
  mood: SiegeMood;
  cInf: number;
  places: ActorPlace[];
  fx: FxPlace[];
  callouts: StudioCalloutItem[];
}

export interface SceneRefs {
  env: SuburbanLivingRoomEnv;
  heroSock: THREE.Group;
  snackBowls: THREE.Group[];
  crayonContract: THREE.Group;
}

const mouthPulse = (f: number, start: number, end: number): number => {
  if (f < start || f > end) return 0;
  return 0.35 + 0.55 * Math.abs(Math.sin((f - start) * 0.65));
};

const drawBullhornWaves = (p: Pen, phase: number) => {
  p.ol = 8;
  for (let i = 0; i < 3; i++) {
    const t = (phase + i * 0.33) % 1;
    const r = 30 + t * 95;
    p.arc(40, 128, r, r * 1.1, -38, 38, 10, "#fde047");
  }
};

export function evaluateFrame(f: number, refs: SceneRefs): FramePose {
  const { heroSock, snackBowls, crayonContract } = refs;

  // Reset dynamic prop visibility
  heroSock.visible = false;
  crayonContract.visible = false;
  for (const b of snackBowls) b.visible = false;

  const places: ActorPlace[] = [];
  const fx: FxPlace[] = [];
  const callouts: StudioCalloutItem[] = [];
  const blink = (seed: number) => (Math.sin(f * 0.08 + seed) > 0.965 ? 1 : 0);

  // ---------------- SHOT 1 (0..107): Hook — oversized sock on couch fortress ----------------
  if (f < 108) {
    const t = smooth(f / 107);
    heroSock.visible = true;
    heroSock.position.set(-0.22, 1.38 + Math.sin(f * 0.14) * 0.03, -0.92);
    heroSock.rotation.set(0.25, 0.35, -0.35 + Math.sin(f * 0.12) * 0.08);
    heroSock.scale.setScalar(1.35);

    places.push({
      key: `toddler_s1_${blink(1)}`,
      x: -0.2,
      y: 0.82,
      z: -1.58,
      scale: 0.82,
      draw: (p) => drawToddlerBoss(p, { expr: "deadpan", holdJuice: true, showSockFoot: false, blink: blink(1) }),
    });

    callouts.push({ text: "DEMAND: 1 SOCK", topPercent: 11, visible: f >= 14, accentColor: "#FACC15" });

    return {
      camPos: v3([-0.25, 1.85, 1.35], [-0.22, 1.62, 0.42], t),
      camTarget: [-0.2, 1.35, -1.1],
      fov: 38,
      mood: "tactical",
      cInf: 0.8,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 2 (108..315): Tactical siege & SWAT in hallway ----------------
  if (f < 316) {
    const t = smooth((f - 108) / 207);
    places.push({
      key: `swat_a_${blink(2)}`,
      x: 2.35,
      y: 0,
      z: -0.25,
      scale: 0.92,
      mirror: true,
      draw: (p) => drawSwatOfficer(p, { expr: "nervous", blink: blink(2) }),
    });
    places.push({
      key: `swat_b_${blink(3)}`,
      x: 3.15,
      y: 0,
      z: 0.65,
      scale: 0.92,
      mirror: true,
      draw: (p) => drawSwatOfficer(p, { expr: "baffled", blink: blink(3) }),
    });
    places.push({
      key: `toddler_s2_${blink(1)}`,
      x: -0.25,
      y: 0.86,
      z: -1.58,
      scale: 0.82,
      draw: (p) => drawToddlerBoss(p, { expr: "deadpan", holdJuice: true, blink: blink(1) }),
    });

    callouts.push({ text: "SUBURBAN SIEGE", topPercent: 12, visible: f >= 120 && f < 245, accentColor: "#60A5FA" });

    return {
      camPos: v3([-0.6, 2.05, 4.35], [1.95, 1.85, 4.15], t),
      camTarget: v3([-0.2, 1.35, -1.5], [2.65, 1.35, -0.15], t),
      fov: 48,
      mood: "tactical",
      cInf: 0.65,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 3 (316..438): Cartel Boss toddler behind couch ----------------
  if (f < 439) {
    const t = smooth((f - 316) / 122);
    places.push({
      key: `toddler_s3_${blink(4)}`,
      x: -0.2,
      y: 0.88,
      z: -1.56,
      scale: 0.86,
      draw: (p) => drawToddlerBoss(p, { expr: "commanding", holdJuice: true, blink: blink(4) }),
    });

    return {
      camPos: v3([-0.2, 1.92, 1.15], [-0.2, 1.78, 0.35], t),
      camTarget: [-0.2, 1.72, -1.5],
      fov: 38,
      mood: "tactical",
      cInf: 0.9,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 4 (439..822): Marguerite enters, SWAT whispers, bullhorn ----------------
  if (f < 823) {
    const t = smooth((f - 439) / 383);
    const swatTalking = f >= 594 && f <= 650;
    const bullhornUp = f >= 657;
    const margTalking = f >= 734 && f <= 818;
    const mOpen = margTalking ? mouthPulse(f, 734, 818) : 0;
    const sOpen = swatTalking ? mouthPulse(f, 594, 650) : 0;

    places.push({
      key: `marg_s4_${bullhornUp ? "bh" : "no"}_${margTalking ? Math.floor(f / 2) : "idle"}_${blink(5)}`,
      x: lerp(-1.15, -0.46, smooth((f - 439) / 60)),
      y: 0,
      z: 0.52,
      scale: 0.92,
      draw: (p) =>
        drawMarguerite(p, {
          expr: margTalking ? "talking" : "stoic",
          prop: bullhornUp ? "bullhorn" : "none",
          blink: blink(5),
          mouthOpen: mOpen,
        }),
    });

    places.push({
      key: `swat_s4_${swatTalking ? Math.floor(f / 2) : "idle"}_${blink(6)}`,
      x: 0.56,
      y: 0,
      z: 0.65,
      scale: 0.92,
      mirror: true,
      draw: (p) =>
        drawSwatOfficer(p, {
          expr: swatTalking ? "talking" : "baffled",
          blink: blink(6),
          mouthOpen: sOpen,
        }),
    });

    places.push({
      key: `toddler_s4_${blink(1)}`,
      x: -0.05,
      y: 0.86,
      z: -1.58,
      scale: 0.8,
      draw: (p) => drawToddlerBoss(p, { expr: "deadpan", holdJuice: true, blink: blink(1) }),
    });

    if (margTalking) {
      const phase = ((f - 734) % 24) / 24;
      fx.push({
        key: `bh_wave_${Math.floor(phase * 8)}`,
        x: -0.05,
        y: 1.38,
        z: 0.45,
        w: 0.55,
        h: 0.55,
        cw: 256,
        ch: 256,
        draw: (p) => drawBullhornWaves(p, phase),
      });
    }

    callouts.push({
      text: "FBI NEGOTIATOR: 30 YRS",
      topPercent: 12,
      visible: f >= 460 && f < 585,
      accentColor: "#FDE047",
    });

    return {
      camPos: v3([0.05, 1.78, 4.15], [0.05, 1.65, 3.65], t),
      camTarget: [0.02, 1.32, 0.25],
      fov: 46,
      mood: "tactical",
      cInf: 0.75,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 5 (823..1345): 9 Snack ransom drops + sweating Marguerite ----------------
  if (f < 1346) {
    const isKidBeat = f >= 1297;
    if (isKidBeat) {
      places.push({
        key: `toddler_s5_still`,
        x: -0.2,
        y: 0.88,
        z: -1.56,
        scale: 0.86,
        draw: (p) => drawToddlerBoss(p, { expr: "smug", holdJuice: true, blink: 0 }),
      });
      return {
        camPos: [-0.2, 1.82, 0.45],
        camTarget: [-0.2, 1.72, -1.5],
        fov: 38,
        mood: "tactical",
        cInf: 0.9,
        places,
        fx,
        callouts,
      };
    }

    // Show 1..9 snack bowls sliding onto the coffee table
    const progress = clamp01((f - 840) / 420);
    const activeCount = Math.min(9, Math.max(1, Math.floor(progress * 9) + 1));

    for (let i = 0; i < activeCount; i++) {
      const bowl = snackBowls[i];
      if (!bowl) continue;
      bowl.visible = true;
      const row = Math.floor(i / 3);
      const col = i % 3;
      const targetX = -0.46 + col * 0.36;
      const targetZ = 0.56 + row * 0.30;
      const slideT = smooth((progress * 9 - i) * 1.4);
      bowl.position.set(lerp(1.2, targetX, slideT), 0.50, targetZ);
      bowl.scale.setScalar(0.84);
    }

    const sweatPhase = ((f - 823) % 30) / 30;
    places.push({
      key: `marg_s5_sweat_${Math.floor(sweatPhase * 6)}`,
      x: -0.52,
      y: 0,
      z: 0.12,
      scale: 0.90,
      draw: (p) =>
        drawMarguerite(p, {
          expr: "sweating",
          prop: "none",
          sweat: sweatPhase,
          blink: blink(7),
        }),
    });

    places.push({
      key: `toddler_s5_${blink(1)}`,
      x: 0.32,
      y: 0.86,
      z: -1.58,
      scale: 0.80,
      draw: (p) => drawToddlerBoss(p, { expr: "deadpan", holdJuice: true, blink: blink(1) }),
    });

    callouts.push({
      text: `SNACKS NEGOTIATED: ${activeCount}/9`,
      topPercent: 12,
      visible: f >= 840,
      accentColor: "#FB923C",
    });

    return {
      camPos: v3([-0.10, 1.95, 3.85], [-0.08, 1.65, 3.25], progress),
      camTarget: [-0.08, 1.05, 0.2],
      fov: 46,
      mood: "tactical",
      cInf: 0.75,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 6 (1346..1663): Dusk surrender, crayon contract, sock returned ----------------
  const t6 = smooth((f - 1346) / 316);
  crayonContract.visible = true;
  crayonContract.position.set(-0.18, 0.505, 0.85);
  crayonContract.rotation.set(0, 0.12, 0);

  // Sock returns over the couch starting at frame 1570
  if (f >= 1565) {
    heroSock.visible = true;
    const arcT = smooth((f - 1565) / 45);
    const sx = lerp(-0.15, 0.28, arcT);
    const sz = lerp(-1.15, 0.86, arcT);
    const sy = arcT < 1 ? lerp(1.35, 0.56, arcT) + Math.sin(arcT * Math.PI) * 0.75 : 0.56;
    heroSock.position.set(sx, sy, sz);
    heroSock.rotation.set(lerp(0.6, Math.PI / 2, arcT), 0.3, lerp(-1.2, 0.4, arcT));
    heroSock.scale.setScalar(1.0);
  }

  places.push({
    key: `marg_s6_defeated_${blink(8)}`,
    x: -0.52,
    y: 0,
    z: 0.18,
    scale: 0.90,
    draw: (p) =>
      drawMarguerite(p, {
        expr: "defeated",
        prop: "crayon",
        blink: blink(8),
      }),
  });

  places.push({
    key: `toddler_s6_smug`,
    x: 0.32,
    y: 0.86,
    z: -1.56,
    scale: 0.80,
    draw: (p) => drawToddlerBoss(p, { expr: "smug", holdJuice: true, showSockFoot: false, blink: 0 }),
  });

  callouts.push({
    text: "DEAL: 40 MIN CARTOONS",
    topPercent: 12,
    visible: f >= 1440 && f < 1570,
    accentColor: "#F87171",
  });

  return {
    camPos: v3([-0.10, 1.85, 3.65], [-0.05, 1.62, 3.05], t6),
    camTarget: [-0.05, 1.0, 0.35],
    fov: 44,
    mood: "dusk",
    cInf: 0.8,
    places,
    fx,
    callouts,
  };
}
