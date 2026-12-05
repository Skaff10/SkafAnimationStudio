import * as THREE from "three";
import type { Pen } from "../../studio/rendering";
import type { StudioCalloutItem } from "../../studio/StudioCaptionsOverlay";
import type { CorporateOfficeEnv, OfficeMood } from "../../../../../channels/bobsaysso/environments/corporateOffice";
import {
  drawRexIntern,
  drawHrManager,
  drawOfficeCoworker,
} from "../../../../../channels/bobsaysso/characters/officeCast";
import { EPISODE_TIMINGS } from "../../../../../channels/bobsaysso/episodes/episode-003/audio/audioData";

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
  mood: OfficeMood;
  cInf: number;
  places: ActorPlace[];
  fx: FxPlace[];
  callouts: StudioCalloutItem[];
}

export interface SceneRefs {
  env: CorporateOfficeEnv;
  officeCopier: THREE.Group;
  officeFern: THREE.Group;
  conferenceWhiteboard: THREE.Group;
  mascotTrophy: THREE.Group;
}

const mouthPulse = (f: number, start: number, end: number): number => {
  if (f < start || f > end) return 0;
  return 0.35 + 0.55 * Math.abs(Math.sin((f - start) * 0.65));
};

export function evaluateFrame(f: number, refs: SceneRefs): FramePose {
  const { officeCopier, officeFern, conferenceWhiteboard, mascotTrophy } = refs;

  officeCopier.visible = false;
  officeFern.visible = false;
  conferenceWhiteboard.visible = false;
  mascotTrophy.visible = false;

  const places: ActorPlace[] = [];
  const fx: FxPlace[] = [];
  const callouts: StudioCalloutItem[] = [];
  const blink = (seed: number) => (Math.sin(f * 0.08 + seed) > 0.965 ? 1 : 0);

  // ---------------- SHOT 1 (0..142): Hook — Rex at cubicle desk ----------------
  if (f < 143) {
    const t = smooth(f / 142);
    places.push({
      key: `rex_s1_${blink(1)}`,
      x: 0.0,
      y: 0,
      z: -0.15,
      scale: 0.94,
      draw: (p) => drawRexIntern(p, { expr: "deadpan", blink: blink(1) }),
    });
    callouts.push({ text: "EXPERIENCE: 0 YRS", topPercent: 12, visible: f >= 20, accentColor: "#FACC15" });

    return {
      camPos: v3([0.0, 1.72, 3.65], [0.0, 1.55, 2.95], t),
      camTarget: [0.0, 1.15, -0.35],
      fov: 42,
      mood: "day",
      cInf: 0.8,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 2 (143..452): Fire alarm & cubicle stampede ----------------
  if (f < 453) {
    const alarmOn = f >= 230;
    const panicOn = f >= 235;
    const t = smooth((f - 235) / 217);
    const rexX = panicOn ? lerp(-0.45, 0.48, t) : 0.0;
    const bounceY = panicOn ? Math.abs(Math.sin((f - 235) * 0.42)) * 0.14 : 0;

    places.push({
      key: `rex_s2_${panicOn ? "panic" : "idle"}_${blink(2)}`,
      x: rexX,
      y: bounceY,
      z: 0.15,
      scale: 0.92,
      roll: panicOn ? Math.sin((f - 235) * 0.35) * 0.06 : 0,
      draw: (p) => drawRexIntern(p, { expr: panicOn ? "panic" : "awkward", blink: panicOn ? 0 : blink(2) }),
    });
    callouts.push({ text: "FIRE ALARM!", topPercent: 12, visible: panicOn, accentColor: "#EF4444" });

    return {
      camPos: v3([0.0, 1.72, 3.75], [0.15, 1.65, 3.35], smooth((f - 143) / 309)),
      camTarget: [0.0, 1.15, 0.0],
      fov: 45,
      mood: alarmOn ? "alarm" : "day",
      cInf: 0.75,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 3 (453..658): Printer incident ----------------
  if (f < 659) {
    officeCopier.visible = true;
    officeCopier.position.set(0.68, 0, 0.10);
    officeCopier.rotation.set(0, -0.45, 0);

    const tray = officeCopier.userData.paperTray as THREE.Group | undefined;
    if (tray) {
      if (f >= 585) {
        const dt = smooth((f - 585) / 20);
        tray.rotation.z = lerp(0, 0.85, dt);
        tray.position.y = lerp(0.56, 0.22, dt);
      } else {
        tray.rotation.z = 0;
        tray.position.y = 0.56;
      }
    }

    const hrTalking = f >= 455 && f <= 519;
    const hrOpen = hrTalking ? mouthPulse(f, 455, 519) : 0;
    const reach = f >= 525 ? 0.5 + 0.5 * Math.sin((f - 525) * 0.35) : 0;

    places.push({
      key: `hr_s3_${hrTalking ? Math.floor(f / 2) : "idle"}_${blink(3)}`,
      x: -0.60,
      y: 0,
      z: 0.42,
      scale: 0.86,
      draw: (p) => drawHrManager(p, { expr: hrTalking ? "talking" : "polite", blink: blink(3), mouthOpen: hrOpen }),
    });

    places.push({
      key: `rex_s3_${Math.floor(reach * 4)}_${blink(4)}`,
      x: -0.08,
      y: 0,
      z: 0.28,
      scale: 0.86,
      draw: (p) => drawRexIntern(p, { expr: "awkward", armReach: reach, blink: blink(4) }),
    });

    return {
      camPos: [0.02, 1.65, 4.05],
      camTarget: [0.04, 1.05, 0.1],
      fov: 46,
      mood: "day",
      cInf: 0.75,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 4 (659..879): Breakroom fern ----------------
  if (f < 880) {
    officeFern.visible = true;
    officeFern.position.set(0.0, 0, 0.45);
    const leaves = officeFern.userData.leaves as THREE.Group | undefined;
    if (leaves) {
      leaves.visible = f < 775;
    }

    const eaten = f >= 775;
    const cwTalking = f >= 838 && f <= 875;
    const cwOpen = cwTalking ? mouthPulse(f, 838, 875) : 0;

    places.push({
      key: `rex_s4_${eaten ? "eat" : "awk"}_${blink(5)}`,
      x: -0.35,
      y: 0,
      z: 0.1,
      scale: 0.9,
      draw: (p) =>
        drawRexIntern(p, {
          expr: eaten ? "chewing" : "awkward",
          fernInMouth: eaten,
          blink: blink(5),
        }),
    });

    places.push({
      key: `cw_s4_${cwTalking ? Math.floor(f / 2) : "idle"}_${blink(6)}`,
      x: 0.52,
      y: 0,
      z: 0.35,
      scale: 0.88,
      mirror: true,
      draw: (p) => drawOfficeCoworker(p, { expr: cwTalking ? "talking" : "shocked", blink: blink(6), mouthOpen: cwOpen }),
    });

    callouts.push({ text: "R.I.P. BRENDA'S PLANT", topPercent: 12, visible: eaten, accentColor: "#22C55E" });

    return {
      camPos: [0.05, 1.68, 3.75],
      camTarget: [0.05, 1.08, 0.25],
      fov: 45,
      mood: "day",
      cInf: 0.75,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 5 (880..1048): 3:00 PM Emergency Meeting ----------------
  if (f < 1049) {
    conferenceWhiteboard.visible = true;
    conferenceWhiteboard.position.set(0.0, 0, -0.85);
    conferenceWhiteboard.rotation.set(0, 0, 0);

    places.push({
      key: `rex_s5_slumped_${blink(7)}`,
      x: -0.42,
      y: 0,
      z: 0.25,
      scale: 0.88,
      draw: (p) => drawRexIntern(p, { expr: "slumped", blink: blink(7) }),
    });

    places.push({
      key: `hr_s5_serious_${blink(8)}`,
      x: 0.48,
      y: 0,
      z: 0.25,
      scale: 0.88,
      mirror: true,
      draw: (p) => drawHrManager(p, { expr: "serious", blink: blink(8) }),
    });

    callouts.push({ text: "3:00 PM EMERGENCY", topPercent: 12, visible: f >= 890, accentColor: "#F87171" });

    return {
      camPos: v3([0.0, 1.72, 3.95], [0.0, 1.58, 3.45], smooth((f - 880) / 168)),
      camTarget: [0.0, 1.18, -0.2],
      fov: 45,
      mood: "day",
      cInf: 0.8,
      places,
      fx,
      callouts,
    };
  }

  // ---------------- SHOT 6 (1049..1329): Company Mascot Promotion ----------------
  const t6 = smooth((f - 1049) / 280);
  mascotTrophy.visible = true;
  mascotTrophy.position.set(0.46, 0, 0.55);
  mascotTrophy.scale.setScalar(1.5);
  mascotTrophy.rotation.y = f * 0.03;

  const isMascot = f >= 1110;
  places.push({
    key: `rex_s6_${isMascot ? "mascot" : "proud"}_${blink(9)}`,
    x: -0.05,
    y: 0,
    z: 0.15,
    scale: 0.94,
    draw: (p) => drawRexIntern(p, { expr: "proud", mascotMode: isMascot, blink: blink(9) }),
  });

  callouts.push({ text: "OFFICIAL MASCOT", topPercent: 12, visible: f >= 1140, accentColor: "#FACC15" });

  return {
    camPos: v3([0.0, 1.65, 3.75], [0.0, 1.52, 3.2], t6),
    camTarget: [0.05, 1.1, 0.2],
    fov: 43,
    mood: "golden",
    cInf: 0.85,
    places,
    fx,
    callouts,
  };
}
