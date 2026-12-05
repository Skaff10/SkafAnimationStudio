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
  type Kit,
  type StudioActorPlacement,
} from "../../studio";
import { drawBob, drawJack, drawCal, MAIN_CAST_SCALES } from "../../../../../channels/bobsaysso/characters/mainCast";
import { createDaytimePark } from "./daytimeEnv";

export const MAIN_CAST_SHOWCASE_FRAMES = 60;

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("mainCastShowcase kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

// Uses mainCast.ts (Bridge Pen shadedFill + inkRing craft, matching drawBobCharacter)
const MainCastInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createDaytimePark(kit);
    const stage = new StudioCastStage(env.root);
    return { env, stage };
  }, [kit]);

  const isCloseup = f >= 30;

  const camPose = useMemo(() => {
    if (!isCloseup) {
      return frameSubjects9x16(
        [
          { pos: [-1.05, 0.14, -1.1], radius: 0.42, height: 1.95 },
          { pos: [0.0, 0.14, -1.1], radius: 0.35, height: 1.95 },
          { pos: [1.05, 0.14, -1.1], radius: 0.42, height: 2.2 },
        ],
        { fov: 38, horizontalFill: 0.78, verticalCenter: 0.5, elevationDeg: 5 }
      );
    }
    return frameSubjects9x16(
      [
        { pos: [-1.05, 1.05, -1.1], radius: 0.4, height: 1.05 },
        { pos: [0.0, 1.05, -1.1], radius: 0.34, height: 1.05 },
        { pos: [1.05, 1.15, -1.1], radius: 0.4, height: 1.15 },
      ],
      { fov: 34, horizontalFill: 0.84, verticalCenter: 0.5, elevationDeg: 3 }
    );
  }, [isCloseup]);

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: camPose.pos,
    look: camPose.look,
    fov: camPose.fov,
    focusPoint: camPose.focusPoint,
  });

  const { sunDir, gradeMode, preset } = world.env.rig.update("day", cam, target, scene, {
    az: 62,
    el: 48,
  });

  const places: StudioActorPlacement[] = [
    {
      key: `bob_${isCloseup ? "cu" : "full"}`,
      x: -1.05,
      y: 0.14,
      z: -1.1,
      scale: MAIN_CAST_SCALES.bob,
      draw: (pen, light) =>
        drawBob(pen, {
          view: "front",
          expr: isCloseup ? "laugh" : "smile",
          pose: isCloseup ? "wave" : "stand",
          facing: 1,
          look: 0.2,
          reaction: isCloseup ? "sparkle" : "none",
          reactionPhase: 0.2,
          light,
        }),
    },
    {
      key: `jack_${isCloseup ? "cu" : "full"}`,
      x: 0.0,
      y: 0.14,
      z: -1.1,
      scale: MAIN_CAST_SCALES.jack,
      draw: (pen, light) =>
        drawJack(pen, {
          view: "front",
          expr: isCloseup ? "deadpan" : "neutral",
          pose: isCloseup ? "think" : "stand",
          facing: 0,
          look: -0.3,
          reaction: isCloseup ? "sweat" : "none",
          reactionPhase: 0.35,
          light,
        }),
    },
    {
      key: `cal_${isCloseup ? "cu" : "full"}`,
      x: 1.05,
      y: 0.14,
      z: -1.1,
      scale: MAIN_CAST_SCALES.cal,
      draw: (pen, light) =>
        drawCal(pen, {
          view: "front",
          expr: isCloseup ? "talking" : "smile",
          pose: isCloseup ? "point" : "stand",
          facing: -1,
          look: -0.2,
          light,
        }),
    },
  ];

  world.stage.update(places, cam, sunDir, {
    actorShadow: preset.actorShadow,
    lightMode: gradeMode,
  });

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline
        focus={focusDistance}
        cInf={isCloseup ? DOF_PRESETS.CLOSEUP : DOF_PRESETS.MILD}
        lightMode={gradeMode}
      />
    </>
  );
};

export const BobMainCastShowcase: React.FC = () => {
  const kit = useKit();
  if (!kit) return null;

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
        <MainCastInner kit={kit} />
      </ThreeCanvas>
      <StudioCaptionsOverlay wordTimings={[]} />
    </AbsoluteFill>
  );
};
