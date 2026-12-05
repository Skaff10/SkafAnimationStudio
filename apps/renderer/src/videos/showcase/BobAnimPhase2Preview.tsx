import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  loadKit,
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
  type BobRigRequest,
} from "../../../../../channels/bobsaysso/characters/bob-anim";
import { createDaytimePark } from "./daytimeEnv";

export const BOB_ANIM_PHASE2_FRAMES = 360; // 12.0s @ 30fps, visuals-only Phase 2 Locomotion QA

const SIDEWALK_Y = 0.14;

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("bobAnimPhase2 kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

function phase2Label(f: number): string {
  if (f < 20) return "1/6  START WALK (ACCEL)";
  if (f < 60) return "1/6  SLOW WALK (CHUBBY STROLL)";
  if (f < 96) return "2/6  FAST WALK (URGENT)";
  if (f < 120) return "2/6  STOP WALK (DECEL)";
  if (f < 180) return "3/6  RUNNING (FLIGHT + FISTS)";
  if (f < 210) return "4/6  WALK DIAGONAL TOWARD (3/4)";
  if (f < 240) return "4/6  WALK DIAGONAL AWAY (BACK)";
  if (f < 300) return "5/6  TURN WHILE WALKING";
  if (f < 342) return "6/6  TURN AROUND (180° PIVOT)";
  return "6/6  LOOK AROUND IDLE";
}

// Uses bob-anim/renderer.ts (Bridge Pen shadedFill + inkRing craft, matching drawBobCharacter)
const BobAnimPhase2Inner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createDaytimePark(kit);
    const stage = new StudioCastStage(env.root);
    return { env, stage };
  }, [kit]);

  const blink = blinkOnBeats(f, [18, 58, 96, 178, 208, 298, 340], 88, 7);

  let req: BobRigRequest;
  let baseX = 0;
  let baseZ = -1.0;

  if (f < 20) {
    // 1a. Start walking from stand
    baseX = -0.65;
    req = {
      frame: f,
      locomotion: { clip: "start_walk", startFrame: 0, durationFrames: 20, direction: "right" },
      expression: { clip: "neutral", blink },
    };
  } else if (f < 60) {
    // 1b. Slow walk continuing smoothly from start_walk end offset
    baseX = -0.47;
    req = {
      frame: f,
      locomotion: { clip: "walk_slow", startFrame: 20, direction: "right" },
      expression: { clip: "smiling", blink },
    };
  } else if (f < 96) {
    // 2a. Fast walk
    baseX = -0.95;
    req = {
      frame: f,
      locomotion: { clip: "walk_fast", startFrame: 60, direction: "right" },
      expression: { clip: "angry", blink },
    };
  } else if (f < 120) {
    // 2b. Natural braking stop from fast walk
    baseX = 0.12;
    req = {
      frame: f,
      locomotion: { clip: "stop_walk", startFrame: 96, durationFrames: 22, direction: "right" },
      expression: { clip: "neutral", blink },
    };
  } else if (f < 180) {
    // 3. Running (with dynamic camera tracking along X so Bob stays framed!)
    baseX = -1.6;
    req = {
      frame: f,
      locomotion: { clip: "run", startFrame: 120, direction: "right" },
      expression: { clip: "shocked", blink },
    };
  } else if (f < 210) {
    // 4a. Diagonal walk toward camera (3/4 view)
    baseX = -0.35;
    baseZ = -1.35;
    req = {
      frame: f,
      locomotion: { clip: "walk_diag_toward_right", startFrame: 180 },
      expression: { clip: "smiling", blink },
    };
  } else if (f < 240) {
    // 4b. Diagonal walk away from camera (angled back view — zero face!)
    baseX = 0.3;
    baseZ = -0.75;
    req = {
      frame: f,
      locomotion: { clip: "walk_diag_away_left", startFrame: 210 },
      expression: { clip: "neutral" },
    };
  } else if (f < 300) {
    // 5. Turning right while walking (curved 135-deg banking arc)
    baseX = -0.32;
    baseZ = -0.65;
    req = {
      frame: f,
      locomotion: { clip: "turn_while_walking_right", startFrame: 240, durationFrames: 58 },
      expression: { clip: "smiling", blink },
    };
  } else if (f < 322) {
    // 6a. Turn around in place (front -> 3/4 -> side -> back)
    baseX = 0;
    baseZ = -1.0;
    req = {
      frame: f,
      locomotion: { clip: "turn_around", startFrame: 300, durationFrames: 22, fromBack: false },
      expression: { clip: "neutral", blink },
    };
  } else if (f < 342) {
    // 6b. Turn around back -> front
    baseX = 0;
    baseZ = -1.0;
    req = {
      frame: f,
      locomotion: { clip: "turn_around", startFrame: 322, durationFrames: 20, fromBack: true },
      expression: { clip: "smiling", blink },
    };
  } else {
    // 6c. Look around while standing
    baseX = 0;
    baseZ = -1.0;
    req = {
      frame: f,
      locomotion: { clip: "look_around", startFrame: 342 },
      expression: { clip: "neutral", blink },
    };
  }

  const evalRes = evaluateBobRig(req);
  const bobX = baseX + evalRes.rootOffset[0];
  const bobY = SIDEWALK_Y + evalRes.rootOffset[1];
  const bobZ = baseZ + evalRes.rootOffset[2];

  // Track Bob smoothly during fast travel segments (run, fast walk) while holding steady on turns/strolls
  const trackX = f >= 120 && f < 180 ? bobX : f >= 60 && f < 96 ? bobX * 0.4 : 0;
  const camPose = frameSubjects9x16(
    [{ pos: [trackX, SIDEWALK_Y, -1.0], radius: 0.78, height: 2.08 }],
    { fov: 38, horizontalFill: 0.64, verticalCenter: 0.5, elevationDeg: 5 }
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
      grounded: true,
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

export const BobAnimPhase2Preview: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const callouts = [
    { text: phase2Label(f), visible: true, topPercent: 11, variant: "tag" as const },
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
        <BobAnimPhase2Inner kit={kit} />
      </ThreeCanvas>
      <StudioCaptionsOverlay wordTimings={[]} callouts={callouts} />
    </AbsoluteFill>
  );
};
