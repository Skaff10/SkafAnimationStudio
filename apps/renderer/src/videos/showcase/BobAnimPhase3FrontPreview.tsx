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

export const BOB_ANIM_PHASE3_FRONT_FRAMES = 360; // 12.0s @ 30fps, Front-Facing Sitting QA

const SIDEWALK_Y = 0.14;

/** Front-facing (+Z) normal wooden chair: front seat edge at local z = 0, backrest at -seatDepth. */
function buildFrontChair(d: FurnitureDimensions): THREE.Group {
  const g = new THREE.Group();
  const wood = lam("p3fChairWood", () => ({ color: "#a87248", map: planksHD() }));
  const dark = lam("p3fChairDark", () => ({ color: "#6e482b" }));
  const w = d.seatWidth ?? 0.50;
  const depth = d.seatDepth;
  const sh = d.seatHeight;
  const bh = d.backrestHeight ?? 0.96;

  const seat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, depth), wood);
  seat.position.set(0, sh - 0.025, -depth * 0.5);
  seat.castShadow = seat.receiveShadow = true;
  g.add(seat);

  const legH = sh - 0.05;
  for (const sx of [-1, 1]) {
    for (const sz of [0.045, depth - 0.045]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, legH, 0.055), dark);
      leg.position.set(sx * (w * 0.5 - 0.045), legH * 0.5, -sz);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  const backH = bh - sh;
  const bz = -depth + 0.03;
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, backH, 0.055), dark);
    post.position.set(sx * (w * 0.5 - 0.045), sh + backH * 0.5, bz);
    post.castShadow = true;
    g.add(post);
  }
  for (const ry of [0.35, 0.78]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.11, 0.035), wood);
    slat.position.set(0, sh + backH * ry, bz);
    slat.castShadow = true;
    g.add(slat);
  }
  return g;
}

/** Front-facing (+Z) tall dining chair with red cushion pad. */
function buildFrontDiningChair(d: FurnitureDimensions): THREE.Group {
  const g = new THREE.Group();
  const wood = lam("p3fDinWood", () => ({ color: "#8c5c38", map: planksHD() }));
  const pad = lam("p3fDinPad", () => ({ color: "#c94c4c" }));
  const w = d.seatWidth ?? 0.48;
  const depth = d.seatDepth;
  const sh = d.seatHeight;
  const bh = d.backrestHeight ?? 1.04;

  const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, depth), wood);
  base.position.set(0, sh - 0.045, -depth * 0.5);
  base.castShadow = base.receiveShadow = true;
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(w - 0.03, 0.03, depth - 0.03), pad);
  cushion.position.set(0, sh - 0.015, -depth * 0.5);
  cushion.castShadow = cushion.receiveShadow = true;
  g.add(base, cushion);

  const legH = sh - 0.045;
  for (const sx of [-1, 1]) {
    for (const sz of [0.04, depth - 0.04]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, legH, 0.05), wood);
      leg.position.set(sx * (w * 0.5 - 0.04), legH * 0.5, -sz);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  const backH = bh - sh;
  const bz = -depth + 0.025;
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, backH, 0.05), wood);
    post.position.set(sx * (w * 0.5 - 0.04), sh + backH * 0.5, bz);
    post.castShadow = true;
    g.add(post);
  }
  for (const ry of [0.28, 0.58, 0.88]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.08, 0.03), wood);
    slat.position.set(0, sh + backH * ry, bz);
    slat.castShadow = true;
    g.add(slat);
  }
  return g;
}

/** Front-facing (+Z) wide plush blue sofa with flanking armrests & back cushions. */
function buildFrontSofa(d: FurnitureDimensions): THREE.Group {
  const g = new THREE.Group();
  const fabric = lam("p3fSofaFab", () => ({ color: "#4c6b8a" }));
  const cush = lam("p3fSofaCush", () => ({ color: "#5c7fa3" }));
  const legCol = lam("p3fSofaLeg", () => ({ color: "#3d2b1f" }));

  const w = d.seatWidth ?? 1.45;
  const depth = d.seatDepth;
  const sh = d.seatHeight;
  const bh = d.backrestHeight ?? 0.92;
  const ah = d.armrestHeight ?? 0.66;

  const frame = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, depth + 0.12), fabric);
  frame.position.set(0, 0.16, -(depth + 0.12) * 0.5);
  frame.castShadow = frame.receiveShadow = true;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(w - 0.28, sh - 0.24, depth), cush);
  seat.position.set(0, 0.24 + (sh - 0.24) * 0.5, -depth * 0.5);
  seat.castShadow = seat.receiveShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, bh - 0.16, 0.22), fabric);
  back.position.set(0, 0.16 + (bh - 0.16) * 0.5, -depth - 0.05);
  back.castShadow = back.receiveShadow = true;
  g.add(frame, seat, back);

  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, ah - 0.12, depth + 0.12), fabric);
    arm.position.set(sx * (w * 0.5 - 0.08), 0.12 + (ah - 0.12) * 0.5, -(depth + 0.12) * 0.5);
    arm.castShadow = arm.receiveShadow = true;
    g.add(arm);
    for (const sz of [0.08, depth]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.06), legCol);
      leg.position.set(sx * (w * 0.44), 0.045, -sz);
      g.add(leg);
    }
  }
  return g;
}

/** Front-facing (+Z) bedroom bed with wooden headboard, green blanket, and two pillows. */
function buildFrontBed(d: FurnitureDimensions): THREE.Group {
  const g = new THREE.Group();
  const wood = lam("p3fBedWood", () => ({ color: "#7a5233", map: planksHD() }));
  const matCol = lam("p3fBedMat", () => ({ color: "#f2eee6" }));
  const blankCol = lam("p3fBedBlank", () => ({ color: "#4e7c63" }));
  const pilCol = lam("p3fBedPil", () => ({ color: "#ffffff" }));

  const w = d.seatWidth ?? 1.35;
  const depth = d.seatDepth;
  const sh = d.seatHeight;
  const bh = d.backrestHeight ?? 1.05;

  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.18, depth + 0.06), wood);
  frame.position.set(0, 0.22, -depth * 0.5);
  frame.castShadow = frame.receiveShadow = true;
  const mat = new THREE.Mesh(new THREE.BoxGeometry(w, sh - 0.31, depth), matCol);
  mat.position.set(0, 0.31 + (sh - 0.31) * 0.5, -depth * 0.5);
  mat.castShadow = mat.receiveShadow = true;
  const cover = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.05, depth * 0.65), blankCol);
  cover.position.set(0, sh - 0.015, -depth * 0.32);
  cover.castShadow = cover.receiveShadow = true;
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, bh, 0.08), wood);
  headboard.position.set(0, bh * 0.5, -depth - 0.04);
  headboard.castShadow = true;
  g.add(frame, mat, cover, headboard);

  for (const sx of [-1, 1]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.26), pilCol);
    pil.position.set(sx * 0.32, sh + 0.055, -depth + 0.18);
    pil.castShadow = true;
    g.add(pil);
    for (const sz of [0.08, depth - 0.08]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.15, 0.07), wood);
      leg.position.set(sx * (w * 0.46), 0.075, -sz);
      g.add(leg);
    }
  }
  return g;
}

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("bobAnimPhase3Front kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

function phase3FrontLabel(f: number): string {
  if (f < 26) return "1/6  FRONT: STAND -> CHAIR";
  if (f < 48) return "1/6  FRONT: NORMAL CHAIR";
  if (f < 72) return "2/6  FRONT: DINING CHAIR";
  if (f < 98) return "2/6  FRONT: LEAN FORWARD";
  if (f < 134) return "3/6  FRONT: SOFA GET COMFY";
  if (f < 166) return "3/6  FRONT: SOFA LEAN BACK";
  if (f < 204) return "4/6  FRONT: CROSS LEGS";
  if (f < 246) return "5/6  FRONT: BED & FIDGET";
  if (f < 272) return "5/6  FRONT: BED -> STAND UP";
  if (f < 300) return "6/6  FRONT: STAND -> FLOOR";
  if (f < 330) return "6/6  FRONT: FLOOR CROSS-LEG";
  return "6/6  FRONT: CHAIR + POINT + LAUGH";
}

// Uses bob-anim/renderer.ts (Bridge Pen shadedFill + inkRing craft, matching drawBobCharacter)
const BobAnimPhase3FrontInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createDaytimePark(kit);
    const stage = new StudioCastStage(env.root);

    const chair = buildFrontChair(FURNITURE_PRESETS.chair);
    chair.position.set(0, SIDEWALK_Y, -1.04);

    const dining = buildFrontDiningChair(FURNITURE_PRESETS.dining_chair);
    dining.position.set(0, SIDEWALK_Y, -1.04);

    const sofa = buildFrontSofa(FURNITURE_PRESETS.sofa);
    sofa.position.set(0, SIDEWALK_Y, -1.04);

    const bed = buildFrontBed(FURNITURE_PRESETS.bed);
    bed.position.set(0, SIDEWALK_Y, -1.04);

    env.root.add(chair, dining, sofa, bed);
    return { env, stage, chair, dining, sofa, bed };
  }, [kit]);

  const blink = blinkOnBeats(f, [24, 48, 72, 132, 166, 204, 246, 298, 330], 84, 3);

  let req: BobRigRequest;
  let activeProp: "chair" | "dining" | "sofa" | "bed" | "none" = "chair";

  if (f < 26) {
    activeProp = "chair";
    req = {
      frame: f,
      sitting: {
        clip: "stand_to_sit",
        furniture: FURNITURE_PRESETS.chair,
        furnitureType: "chair",
        view: "front",
        startFrame: 0,
        durationFrames: 22,
      },
      expression: { clip: "neutral", blink },
    };
  } else if (f < 48) {
    activeProp = "chair";
    req = {
      frame: f,
      sitting: {
        clip: "sit_chair",
        furniture: FURNITURE_PRESETS.chair,
        furnitureType: "chair",
        view: "front",
        startFrame: 26,
      },
      expression: { clip: "smiling", blink },
    };
  } else if (f < 72) {
    activeProp = "dining";
    req = {
      frame: f,
      sitting: {
        clip: "sit_dining_chair",
        furniture: FURNITURE_PRESETS.dining_chair,
        furnitureType: "dining_chair",
        view: "front",
        startFrame: 48,
      },
      expression: { clip: "smiling", blink },
    };
  } else if (f < 98) {
    activeProp = "dining";
    req = {
      frame: f,
      sitting: {
        clip: "sit_lean_forward",
        furniture: FURNITURE_PRESETS.dining_chair,
        furnitureType: "dining_chair",
        view: "front",
        startFrame: 72,
      },
      expression: { clip: "talking", blink },
    };
  } else if (f < 134) {
    activeProp = "sofa";
    req = {
      frame: f,
      sitting: {
        clip: "sit_get_comfortable",
        furniture: FURNITURE_PRESETS.sofa,
        furnitureType: "sofa",
        view: "front",
        startFrame: 98,
        durationFrames: 32,
      },
      expression: { clip: "smiling", blink },
    };
  } else if (f < 166) {
    activeProp = "sofa";
    req = {
      frame: f,
      sitting: {
        clip: "sit_lean_back",
        furniture: FURNITURE_PRESETS.sofa,
        furnitureType: "sofa",
        view: "front",
        startFrame: 134,
      },
      expression: { clip: "smiling", blink },
    };
  } else if (f < 204) {
    activeProp = "sofa";
    req = {
      frame: f,
      sitting: {
        clip: "sit_cross_legs",
        furniture: FURNITURE_PRESETS.sofa,
        furnitureType: "sofa",
        view: "front",
        startFrame: 166,
      },
      expression: { clip: "talking", blink },
    };
  } else if (f < 246) {
    activeProp = "bed";
    req = {
      frame: f,
      sitting: {
        clip: f < 224 ? "sit_bed" : "sit_fidget",
        furniture: FURNITURE_PRESETS.bed,
        furnitureType: "bed",
        view: "front",
        startFrame: f < 224 ? 204 : 224,
      },
      expression: { clip: "neutral", blink },
    };
  } else if (f < 272) {
    activeProp = "bed";
    req = {
      frame: f,
      sitting: {
        clip: "sit_to_stand",
        furniture: FURNITURE_PRESETS.bed,
        furnitureType: "bed",
        view: "front",
        startFrame: 246,
        durationFrames: 22,
      },
      expression: { clip: "smiling", blink },
    };
  } else if (f < 300) {
    activeProp = "none";
    req = {
      frame: f,
      sitting: {
        clip: "stand_to_sit",
        furniture: FURNITURE_PRESETS.floor,
        furnitureType: "floor",
        view: "front",
        startFrame: 272,
        durationFrames: 24,
      },
      expression: { clip: "neutral", blink },
    };
  } else if (f < 330) {
    activeProp = "none";
    req = {
      frame: f,
      sitting: {
        clip: "sit_floor",
        furniture: FURNITURE_PRESETS.floor,
        furnitureType: "floor",
        view: "front",
        startFrame: 300,
      },
      expression: { clip: "laughing", blink },
    };
  } else {
    activeProp = "chair";
    req = {
      frame: f,
      sitting: {
        clip: "sit_chair",
        furniture: FURNITURE_PRESETS.chair,
        furnitureType: "chair",
        view: "front",
        startFrame: 330,
      },
      gesture: { clip: "point", hand: "right", startFrame: 330, weight: 1 },
      expression: { clip: "laughing", blink },
    };
  }

  world.chair.visible = activeProp === "chair";
  world.dining.visible = activeProp === "dining";
  world.sofa.visible = activeProp === "sofa";
  world.bed.visible = activeProp === "bed";

  const evalRes = evaluateBobRig(req);
  const bobZ = -1.01; // 3cm cleanly in front of seat front edge (zero clipping, negligible parallax)

  const camPose = frameSubjects9x16(
    [{ pos: [0, SIDEWALK_Y, -1.05], radius: 0.82, height: 1.92 }],
    { fov: 38, horizontalFill: 0.72, verticalCenter: 0.5, elevationDeg: 3 }
  );

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: camPose.pos,
    look: camPose.look,
    fov: camPose.fov,
    focusPoint: [0, SIDEWALK_Y + 0.9, bobZ],
  });

  const { sunDir, gradeMode, preset } = world.env.rig.update("day", cam, target, scene, {
    az: 64,
    el: 48,
  });

  const places: StudioActorPlacement[] = [
    {
      key: evalRes.cacheKey,
      x: 0,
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

export const BobAnimPhase3FrontPreview: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const callouts = [
    { text: phase3FrontLabel(f), visible: true, topPercent: 11, variant: "tag" as const },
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
        <BobAnimPhase3FrontInner kit={kit} />
      </ThreeCanvas>
      <StudioCaptionsOverlay wordTimings={[]} callouts={callouts} />
    </AbsoluteFill>
  );
};
