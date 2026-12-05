import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  loadKit,
  lam,
  planksHD,
  StudioCastStage,
  StudioPostPipeline,
  StudioCaptionsOverlay,
  DOF_PRESETS,
  applyCamera,
  frameSubjects9x16,
  blinkOnBeats,
  type Kit,
  type StudioActorPlacement,
} from "../../studio";
import {
  drawBobRig,
  evaluateBobRig,
  FURNITURE_PRESETS,
  type BobRigRequest,
  type FurnitureDimensions,
} from "../../../../../channels/bobsaysso/characters/bob-anim";
import { createDaytimePark } from "./daytimeEnv";

export const BOB_ANIM_PHASE3_FRAMES = 360; // 12.0s @ 30fps, visuals-only Phase 3 Sitting QA

const SIDEWALK_Y = 0.14;

function buildDiningChair(d: FurnitureDimensions): THREE.Group {
  const g = new THREE.Group();
  const wood = lam("p3DiningWood", () => ({ color: "#8c5c38", map: planksHD() }));
  const pad = lam("p3DiningPad", () => ({ color: "#c94c4c" }));
  const sw = d.seatDepth;
  const sd = d.seatWidth ?? 0.45;
  const sh = d.seatHeight;
  const bh = d.backrestHeight ?? 1.04;

  const base = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.045, sd), wood);
  base.position.set(0, sh - 0.045, 0);
  base.castShadow = base.receiveShadow = true;
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(sw - 0.03, 0.03, sd - 0.03), pad);
  cushion.position.set(0, sh - 0.015, 0);
  cushion.castShadow = cushion.receiveShadow = true;
  g.add(base, cushion);

  const legH = sh - 0.045;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, legH, 0.05), wood);
      leg.position.set(sx * (sw * 0.5 - 0.04), legH * 0.5, sz * (sd * 0.5 - 0.04));
      leg.castShadow = true;
      g.add(leg);
    }
  }

  // Tall dining backrest with 3 slats
  const backH = bh - sh;
  const bx = -sw * 0.5 + 0.025;
  for (const sz of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, backH, 0.05), wood);
    post.position.set(bx, sh + backH * 0.5, sz * (sd * 0.5 - 0.04));
    post.castShadow = true;
    g.add(post);
  }
  for (const ry of [0.28, 0.58, 0.88]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, sd - 0.04), wood);
    slat.position.set(bx, sh + backH * ry, 0);
    slat.castShadow = true;
    g.add(slat);
  }
  return g;
}

function buildSofa(d: FurnitureDimensions): THREE.Group {
  const g = new THREE.Group();
  const fabric = lam("p3SofaFabric", () => ({ color: "#4c6b8a" }));
  const cushionCol = lam("p3SofaCushion", () => ({ color: "#5c7fa3" }));
  const legCol = lam("p3SofaLeg", () => ({ color: "#3d2b1f" }));

  const sw = d.seatDepth; // X depth
  const sd = 1.1; // extends away from camera (-Z), near face at z = 0
  const sh = d.seatHeight;
  const bh = d.backrestHeight ?? 0.92;

  // Base frame + plush seat cushion
  const frame = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.14, 0.16, sd), fabric);
  frame.position.set(-0.07, 0.16, -sd * 0.5);
  frame.castShadow = frame.receiveShadow = true;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(sw, sh - 0.24, sd - 0.08), cushionCol);
  seat.position.set(0, 0.24 + (sh - 0.24) * 0.5, -sd * 0.5);
  seat.castShadow = seat.receiveShadow = true;
  // Backrest cushion
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.22, bh - 0.16, sd), fabric);
  back.position.set(-sw * 0.5 - 0.08, 0.16 + (bh - 0.16) * 0.5, -sd * 0.5);
  back.castShadow = back.receiveShadow = true;
  // Far armrest (at -sd so it frames behind Bob without blocking side view!)
  const farArm = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.14, (d.armrestHeight ?? 0.66) - 0.12, 0.16), fabric);
  farArm.position.set(-0.07, 0.12 + ((d.armrestHeight ?? 0.66) - 0.12) * 0.5, -sd + 0.08);
  farArm.castShadow = true;
  g.add(frame, seat, back, farArm);

  for (const sx of [-1, 1]) {
    for (const sz of [0.08, sd - 0.08]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.06), legCol);
      leg.position.set(sx * (sw * 0.45), 0.045, -sz);
      g.add(leg);
    }
  }
  return g;
}

function buildBed(d: FurnitureDimensions): THREE.Group {
  const g = new THREE.Group();
  const wood = lam("p3BedWood", () => ({ color: "#7a5233", map: planksHD() }));
  const mattress = lam("p3BedMattress", () => ({ color: "#f2eee6" }));
  const blanket = lam("p3BedBlanket", () => ({ color: "#4e7c63" }));
  const pillow = lam("p3BedPillow", () => ({ color: "#ffffff" }));

  const sw = d.seatDepth; // 0.90 X depth
  const sd = 1.1; // extends in -Z, near edge at z = 0
  const sh = d.seatHeight; // 0.56 m

  const frame = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.08, 0.18, sd), wood);
  frame.position.set(-0.14, 0.22, -sd * 0.5);
  frame.castShadow = frame.receiveShadow = true;
  const mat = new THREE.Mesh(new THREE.BoxGeometry(sw, sh - 0.31, sd - 0.06), mattress);
  mat.position.set(-0.14, 0.31 + (sh - 0.31) * 0.5, -sd * 0.5);
  mat.castShadow = mat.receiveShadow = true;
  const cover = new THREE.Mesh(new THREE.BoxGeometry(sw * 0.65, 0.05, sd - 0.04), blanket);
  cover.position.set(-0.28, sh - 0.015, -sd * 0.5);
  cover.castShadow = cover.receiveShadow = true;
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(0.08, d.backrestHeight ?? 1.05, sd), wood);
  headboard.position.set(-0.14 - sw * 0.5 - 0.04, (d.backrestHeight ?? 1.05) * 0.5, -sd * 0.5);
  headboard.castShadow = true;
  const pil = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.42), pillow);
  pil.position.set(-0.14 - sw * 0.34, sh + 0.05, -0.35);
  pil.castShadow = true;

  for (const sx of [-1, 1]) {
    for (const sz of [0.08, sd - 0.08]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.15, 0.07), wood);
      leg.position.set(-0.14 + sx * (sw * 0.46), 0.075, -sz);
      g.add(leg);
    }
  }
  g.add(frame, mat, cover, headboard, pil);
  return g;
}

function buildNormalChair(d: FurnitureDimensions): THREE.Group {
  const g = new THREE.Group();
  const wood = lam("p3ChairWood", () => ({ color: "#a87248", map: planksHD() }));
  const dark = lam("p3ChairDark", () => ({ color: "#6e482b" }));
  const sw = d.seatDepth;
  const sd = d.seatWidth ?? 0.46;
  const sh = d.seatHeight;
  const bh = d.backrestHeight ?? 0.96;

  const seat = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.05, sd), wood);
  seat.position.set(0, sh - 0.025, 0);
  seat.castShadow = seat.receiveShadow = true;
  g.add(seat);

  const legH = sh - 0.05;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, legH, 0.055), dark);
      leg.position.set(sx * (sw * 0.5 - 0.045), legH * 0.5, sz * (sd * 0.5 - 0.045));
      leg.castShadow = true;
      g.add(leg);
    }
  }
  const backH = bh - sh;
  const bx = -sw * 0.5 + 0.03;
  for (const sz of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, backH, 0.055), dark);
    post.position.set(bx, sh + backH * 0.5, sz * (sd * 0.5 - 0.045));
    post.castShadow = true;
    g.add(post);
  }
  for (const ry of [0.35, 0.78]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.11, sd - 0.04), wood);
    slat.position.set(bx, sh + backH * ry, 0);
    slat.castShadow = true;
    g.add(slat);
  }
  return g;
}

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("bobAnimPhase3 kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

function phase3Label(f: number): string {
  if (f < 28) return "1/5  STAND -> DINING CHAIR";
  if (f < 70) return "1/5  DINING CHAIR • LEAN FORWARD";
  if (f < 108) return "2/5  SOFA • GETTING COMFORTABLE";
  if (f < 150) return "2/5  SOFA • LEAN BACK";
  if (f < 192) return "3/5  BED • SITTING & FIDGETING";
  if (f < 225) return "3/5  BED -> STANDING UP";
  if (f < 252) return "4/5  STAND -> FLOOR SIT";
  if (f < 278) return "4/5  FLOOR SIT (SIDE VIEW)";
  if (f < 302) return "4/5  FLOOR SIT (FRONT CROSS-LEG)";
  if (f < 322) return "4/5  FLOOR -> STANDING UP";
  return "5/5  CHAIR • CROSS LEGS + THUMBS UP";
}

// Uses bob-anim/renderer.ts (Bridge Pen shadedFill + inkRing craft, matching drawBobCharacter)
const BobAnimPhase3Inner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createDaytimePark(kit);
    const stage = new StudioCastStage(env.root);

    const dining = buildDiningChair(FURNITURE_PRESETS.dining_chair);
    dining.position.set(-0.08, SIDEWALK_Y, -1.28);

    const sofa = buildSofa(FURNITURE_PRESETS.sofa);
    sofa.position.set(-0.06, SIDEWALK_Y, -1.04);

    const bed = buildBed(FURNITURE_PRESETS.bed);
    bed.position.set(-0.16, SIDEWALK_Y, -1.04);

    const chair = buildNormalChair(FURNITURE_PRESETS.chair);
    chair.position.set(-0.08, SIDEWALK_Y, -1.28);

    env.root.add(dining, sofa, bed, chair);
    return { env, stage, dining, sofa, bed, chair };
  }, [kit]);

  const blink = blinkOnBeats(f, [26, 68, 108, 148, 190, 250, 300, 322], 84, 5);

  let req: BobRigRequest;
  let bobX = -0.08;
  let bobZ = -1.02;
  let activeProp: "dining" | "sofa" | "bed" | "chair" | "none" = "none";

  if (f < 28) {
    activeProp = "dining";
    bobZ = -1.28 + 0.255;
    req = {
      frame: f,
      sitting: {
        clip: "stand_to_sit",
        furniture: FURNITURE_PRESETS.dining_chair,
        furnitureType: "dining_chair",
        view: "side",
        startFrame: 0,
        durationFrames: 24,
      },
      expression: { clip: "neutral", blink },
    };
  } else if (f < 70) {
    activeProp = "dining";
    bobZ = -1.28 + 0.255;
    req = {
      frame: f,
      sitting: {
        clip: f < 46 ? "sit_dining_chair" : "sit_lean_forward",
        furniture: FURNITURE_PRESETS.dining_chair,
        furnitureType: "dining_chair",
        view: "side",
        startFrame: 28,
      },
      expression: { clip: f < 46 ? "smiling" : "talking", blink },
    };
  } else if (f < 150) {
    activeProp = "sofa";
    bobX = -0.06;
    bobZ = -1.01;
    req = {
      frame: f,
      sitting: {
        clip: f < 108 ? "sit_get_comfortable" : "sit_lean_back",
        furniture: FURNITURE_PRESETS.sofa,
        furnitureType: "sofa",
        view: "side",
        startFrame: f < 108 ? 70 : 108,
        durationFrames: 34,
      },
      expression: { clip: "smiling", blink },
    };
  } else if (f < 225) {
    activeProp = "bed";
    bobX = 0.06;
    bobZ = -1.01;
    req = {
      frame: f,
      sitting: {
        clip: f < 170 ? "sit_bed" : f < 192 ? "sit_fidget" : "sit_to_stand",
        furniture: FURNITURE_PRESETS.bed,
        furnitureType: "bed",
        view: "side",
        startFrame: f < 170 ? 150 : f < 192 ? 170 : 192,
        durationFrames: 26,
      },
      expression: { clip: f < 192 ? "neutral" : "smiling", blink },
    };
  } else if (f < 322) {
    activeProp = "none";
    bobX = -0.1;
    bobZ = -1.02;
    if (f < 252) {
      req = {
        frame: f,
        sitting: {
          clip: "stand_to_sit",
          furniture: FURNITURE_PRESETS.floor,
          furnitureType: "floor",
          view: "side",
          startFrame: 225,
          durationFrames: 24,
        },
        expression: { clip: "neutral", blink },
      };
    } else if (f < 278) {
      req = {
        frame: f,
        sitting: {
          clip: "sit_floor",
          furniture: FURNITURE_PRESETS.floor,
          furnitureType: "floor",
          view: "side",
          startFrame: 252,
        },
        expression: { clip: "smiling", blink },
      };
    } else if (f < 302) {
      bobX = 0;
      req = {
        frame: f,
        sitting: {
          clip: "sit_floor",
          furniture: FURNITURE_PRESETS.floor,
          furnitureType: "floor",
          view: "front",
          startFrame: 278,
        },
        expression: { clip: "laughing", blink },
      };
    } else {
      req = {
        frame: f,
        sitting: {
          clip: "sit_to_stand",
          furniture: FURNITURE_PRESETS.floor,
          furnitureType: "floor",
          view: "side",
          startFrame: 302,
          durationFrames: 18,
        },
        expression: { clip: "smiling", blink },
      };
    }
  } else {
    activeProp = "chair";
    bobX = -0.08;
    bobZ = -1.28 + 0.26;
    req = {
      frame: f,
      sitting: {
        clip: "sit_cross_legs",
        furniture: FURNITURE_PRESETS.chair,
        furnitureType: "chair",
        view: "side",
        startFrame: 322,
      },
      gesture: { clip: "thumbs_up", hand: "right", startFrame: 322, weight: 1 },
      expression: { clip: "smiling", blink },
    };
  }

  world.dining.visible = activeProp === "dining";
  world.sofa.visible = activeProp === "sofa";
  world.bed.visible = activeProp === "bed";
  world.chair.visible = activeProp === "chair";

  const evalRes = evaluateBobRig(req);

  const camPose = frameSubjects9x16(
    [
      { pos: [-0.25, SIDEWALK_Y, -1.05], radius: 0.62, height: 1.9 },
      { pos: [0.35, SIDEWALK_Y, -1.0], radius: 0.45, height: 1.9 },
    ],
    { fov: 38, horizontalFill: 0.66, verticalCenter: 0.5, elevationDeg: 2 }
  );

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: camPose.pos,
    look: camPose.look,
    fov: camPose.fov,
    focusPoint: [bobX, SIDEWALK_Y + 0.9, bobZ],
  });

  const { sunDir, gradeMode, preset } = world.env.rig.update("day", cam, target, scene, {
    az: 64,
    el: 48,
  });

  const places: StudioActorPlacement[] = [
    {
      key: evalRes.cacheKey,
      x: bobX,
      y: SIDEWALK_Y,
      z: bobZ,
      mirror: evalRes.pose.mirror,
      grounded: activeProp === "none",
      draw: (pen, light) => drawBobRig(pen, evalRes.pose, light),
    },
  ];

  world.stage.update(places, cam, sunDir, {
    actorShadow: preset.actorShadow,
    lightMode: gradeMode,
  });

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline focus={focusDistance} cInf={DOF_PRESETS.MILD} lightMode={gradeMode} />
    </>
  );
};

export const BobAnimPhase3Preview: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const callouts = [
    { text: phase3Label(f), visible: true, topPercent: 11, variant: "tag" as const },
  ];

  return (
    <AbsoluteFill style={{ background: "#b8d0ec" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        {...(dprOverride() ? { dpr: dprOverride() } : {})}
        shadows
        gl={{
          antialias: false,
          stencil: false,
          powerPreference: "high-performance",
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 38, near: 0.2, far: 1500 }}
      >
        <BobAnimPhase3Inner kit={kit} />
      </ThreeCanvas>
      <StudioCaptionsOverlay wordTimings={[]} callouts={callouts} />
    </AbsoluteFill>
  );
};
