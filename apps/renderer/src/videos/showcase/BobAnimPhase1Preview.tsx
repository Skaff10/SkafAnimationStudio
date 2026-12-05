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
  clamp01,
  frameSubjects9x16,
  glide,
  blinkOnBeats,
  type Kit,
  type StudioActorPlacement,
} from "../../studio";
import {
  drawBobRig,
  evaluateBobRig,
  type BobRigRequest,
  type FurnitureDimensions,
} from "../../../../../channels/bobsaysso/characters/bob-anim";
import { createDaytimePark } from "./daytimeEnv";

export const BOB_ANIM_PHASE1_FRAMES = 360; // 12.0s @ 30fps, visuals-only QA preview

const SIDEWALK_Y = 0.14;
const CHAIR_DIMS: FurnitureDimensions = {
  seatHeight: 0.48,
  seatDepth: 0.44,
  seatWidth: 0.46,
  backrestHeight: 0.96,
  cushionSink: 0,
};

function buildWoodenChair(dims: FurnitureDimensions): THREE.Group {
  const g = new THREE.Group();
  const wood = lam("qaChairWood", () => ({ color: "#a87248", map: planksHD() }));
  const darkWood = lam("qaChairDark", () => ({ color: "#6e482b" }));

  const sw = dims.seatDepth; // X span (chair faces +X)
  const sd = dims.seatWidth ?? 0.46; // Z span
  const sh = dims.seatHeight;
  const bh = dims.backrestHeight ?? 0.96;
  const seatThick = 0.05;

  // Seat slab (top surface at exact y = sh)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(sw, seatThick, sd), wood);
  seat.position.set(0, sh - seatThick * 0.5, 0);
  seat.castShadow = seat.receiveShadow = true;
  g.add(seat);

  // 4 sturdy legs from y = 0 to underside of seat
  const legH = sh - seatThick;
  const lx = sw * 0.5 - 0.045;
  const lz = sd * 0.5 - 0.045;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, legH, 0.055), darkWood);
      leg.position.set(sx * lx, legH * 0.5, sz * lz);
      leg.castShadow = leg.receiveShadow = true;
      g.add(leg);
    }
  }

  // Side cross-rails
  for (const sz of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(sw - 0.08, 0.04, 0.035), darkWood);
    rail.position.set(0, legH * 0.35, sz * lz);
    rail.castShadow = true;
    g.add(rail);
  }

  // Backrest posts + horizontal slats at -X edge
  const backH = bh - sh;
  const bx = -sw * 0.5 + 0.03;
  for (const sz of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, backH, 0.055), darkWood);
    post.position.set(bx, sh + backH * 0.5, sz * lz);
    post.castShadow = post.receiveShadow = true;
    g.add(post);
  }
  for (const ry of [0.35, 0.78]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.11, sd - 0.04), wood);
    slat.position.set(bx, sh + backH * ry, 0);
    slat.castShadow = slat.receiveShadow = true;
    g.add(slat);
  }

  return g;
}

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("bobAnimPhase1 kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

function segmentLabel(f: number): string {
  if (f < 22) return "1/4  FRONT VIEW • SMILING";
  if (f < 45) return "1/4  3/4 VIEW • TALKING";
  if (f < 67) return "1/4  SIDE VIEW • ANGRY";
  if (f < 90) return "1/4  BACK VIEW • HOOD";
  if (f < 140) return "2/4  WALK RIGHT + WAVE + SMILE";
  if (f < 180) return "2/4  WALK AWAY (BACK VIEW)";
  if (f < 210) return "3/4  STAND -> SIT (3D CHAIR)";
  if (f < 245) return "3/4  SIT + POINT + LAUGH";
  if (f < 270) return "3/4  SIT -> STAND (3D CHAIR)";
  if (f < 305) return "4/4  ANGRY + ARMS CROSSED";
  if (f < 335) return "4/4  THUMBS UP + LAUGHING";
  return "4/4  SHOCKED EXPRESSION";
}

// Uses bob-anim/renderer.ts (Bridge Pen shadedFill + inkRing craft, matching drawBobCharacter)
const BobAnimPhase1Inner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createDaytimePark(kit);
    const stage = new StudioCastStage(env.root);

    const chair = buildWoodenChair(CHAIR_DIMS);
    chair.position.set(-0.08, SIDEWALK_Y, -1.28);
    env.root.add(chair);

    return { env, stage, chair };
  }, [kit]);

  const blink = blinkOnBeats(f, [20, 44, 66, 138, 210, 268, 304, 334], 86, 9);

  // Build Bob's layered animation request per segment
  let req: BobRigRequest;
  let baseX = 0;
  let baseZ = -1.0;
  let chairVisible = false;

  if (f < 90) {
    // Segment 1: 4-View Turnaround (front -> 3/4 -> side -> back)
    const view = f < 22 ? "front" : f < 45 ? "threeQuarter" : f < 67 ? "side" : "back";
    const expr = f < 22 ? "smiling" : f < 45 ? "talking" : f < 67 ? "angry" : "neutral";
    req = {
      frame: f,
      view,
      locomotion: { clip: "stand_idle" },
      expression: { clip: expr, blink },
    };
  } else if (f < 140) {
    // Segment 2a: Walk Right + Wave + Smiling (zero foot sliding!)
    baseX = -0.68;
    req = {
      frame: f,
      locomotion: { clip: "walk_right", startFrame: 90, speed: 1.0 },
      gesture: { clip: "wave", hand: "right", startFrame: 90, weight: 1.0 },
      expression: { clip: "smiling", blink },
    };
  } else if (f < 180) {
    // Segment 2b: Walk Away from camera (back view — no face!)
    baseX = 0;
    baseZ = -0.65;
    req = {
      frame: f,
      locomotion: { clip: "walk_away", startFrame: 140, speed: 1.0 },
      expression: { clip: "neutral" },
    };
  } else if (f < 270) {
    // Segment 3: Real 3D Chair — stand -> sit -> sit + point + laugh -> stand
    chairVisible = true;
    baseX = -0.08;
    // Place Bob's billboard cleanly in front of chair's near-Z edge (no 3D seat slicing legs)
    baseZ = -1.28 + (CHAIR_DIMS.seatWidth ?? 0.46) * 0.5 + 0.03;

    if (f < 210) {
      req = {
        frame: f,
        sitting: {
          clip: "stand_to_sit_chair",
          furniture: CHAIR_DIMS,
          view: "side",
          startFrame: 180,
          durationFrames: 26,
        },
        expression: { clip: "neutral", blink },
      };
    } else if (f < 245) {
      const gestIn = glide((f - 210) / 10);
      req = {
        frame: f,
        sitting: {
          clip: "sit_chair",
          furniture: CHAIR_DIMS,
          view: "side",
          startFrame: 210,
        },
        gesture: { clip: "point", hand: "right", startFrame: 210, weight: gestIn },
        expression: { clip: "laughing", blendFrom: "neutral", blendT: gestIn },
      };
    } else {
      req = {
        frame: f,
        sitting: {
          clip: "sit_to_stand_chair",
          furniture: CHAIR_DIMS,
          view: "side",
          startFrame: 245,
          durationFrames: 24,
        },
        expression: { clip: "smiling", blink },
      };
    }
  } else {
    // Segment 4: Multi-layer Combos & Smooth Expression Transitions
    if (f < 305) {
      const w = glide((f - 270) / 10);
      req = {
        frame: f,
        view: "front",
        locomotion: { clip: "stand_idle" },
        gesture: { clip: "arms_crossed", startFrame: 270, weight: w },
        expression: { clip: "angry", blendFrom: "neutral", blendT: w, blink },
      };
    } else if (f < 335) {
      const tBlend = clamp01((f - 305) / 10);
      req = {
        frame: f,
        view: "front",
        locomotion: { clip: "stand_idle" },
        gesture: { clip: "thumbs_up", hand: "right", startFrame: 305, weight: glide(tBlend) },
        expression: { clip: "laughing", blendFrom: "angry", blendT: glide(tBlend) },
      };
    } else {
      const tBlend = clamp01((f - 335) / 8);
      req = {
        frame: f,
        view: "front",
        locomotion: { clip: "stand_idle" },
        expression: { clip: "shocked", blendFrom: "laughing", blendT: glide(tBlend) },
      };
    }
  }

  world.chair.visible = chairVisible;

  const evalRes = evaluateBobRig(req);
  const bobX = baseX + evalRes.rootOffset[0];
  const bobY = SIDEWALK_Y + evalRes.rootOffset[1];
  const bobZ = baseZ + evalRes.rootOffset[2];

  // Auto-framed 9:16 camera (near eye-to-seat level on chair segment to minimize parallax)
  const camPose = frameSubjects9x16(
    chairVisible
      ? [
          { pos: [-0.08, SIDEWALK_Y, -1.1], radius: 0.65, height: 1.95 },
          { pos: [0.35, SIDEWALK_Y, -1.0], radius: 0.4, height: 1.95 },
        ]
      : [{ pos: [f >= 90 && f < 140 ? 0.0 : bobX, SIDEWALK_Y, -1.0], radius: 0.72, height: 2.05 }],
    {
      fov: 38,
      horizontalFill: 0.64,
      verticalCenter: 0.5,
      elevationDeg: chairVisible ? 2 : 5,
    }
  );

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: camPose.pos,
    look: camPose.look,
    fov: camPose.fov,
    focusPoint: [bobX, bobY + 1.1, bobZ],
  });

  const { sunDir, gradeMode, preset } = world.env.rig.update("day", cam, target, scene, {
    az: 64,
    el: 48,
  });

  const places: StudioActorPlacement[] = [
    {
      key: evalRes.cacheKey,
      x: bobX,
      y: bobY,
      z: bobZ,
      mirror: evalRes.pose.mirror,
      grounded: !chairVisible,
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

export const BobAnimPhase1Preview: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const callouts = [
    { text: segmentLabel(f), visible: true, topPercent: 11, variant: "tag" as const },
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
        <BobAnimPhase1Inner kit={kit} />
      </ThreeCanvas>
      <StudioCaptionsOverlay wordTimings={[]} callouts={callouts} />
    </AbsoluteFill>
  );
};
