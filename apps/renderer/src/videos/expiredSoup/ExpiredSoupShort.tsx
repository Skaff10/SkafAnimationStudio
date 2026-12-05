import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  loadKit,
  StudioCastStage,
  StudioPostPipeline,
  StudioCaptionsOverlay,
  DOF_PRESETS,
  applyCamera,
  drawBobCharacter,
  type Kit,
} from "../../studio";
import { WORD_TIMINGS } from "../../../../../channels/bobsaysso/episodes/episode-011/audio/audioData";
import { createExpiredSoupWorld } from "./expiredSoupEnv";
import { evaluateExpiredSoupFrame, TOTAL_FRAMES } from "./story";

export const EXPIRED_SOUP_FRAMES = TOTAL_FRAMES;

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("expiredSoup kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

const ExpiredSoupInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createExpiredSoupWorld(kit);
    const stage = new StudioCastStage(env.root);
    return { env, stage };
  }, [kit]);

  const pose = evaluateExpiredSoupFrame(f, drawBobCharacter);
  world.env.update(pose.worldParams);

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: pose.camPos,
    look: pose.camLook,
    fov: pose.fov,
    roll: pose.roll,
    focusPoint: pose.focusPoint,
  });

  const { sunDir, gradeMode, preset } = world.env.rig.update(
    pose.lightMood,
    cam,
    target,
    scene,
    pose.sunAngles
  );

  world.stage.update(pose.actors, cam, sunDir, {
    actorShadow: preset.actorShadow,
    lightMode: gradeMode,
  });

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline focus={focusDistance} cInf={pose.cInf ?? DOF_PRESETS.MEDIUM} lightMode={gradeMode} />
    </>
  );
};

export const ExpiredSoupShort: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  const pose = useMemo(() => evaluateExpiredSoupFrame(f, drawBobCharacter), [f]);
  if (!kit) return null;

  const callouts = pose.callout ? [{ ...pose.callout, topPercent: 18 }] : [];

  return (
    <AbsoluteFill style={{ background: "#141a21" }}>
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
        camera={{ fov: 40, near: 0.2, far: 1500 }}
      >
        <ExpiredSoupInner kit={kit} />
      </ThreeCanvas>
      <Audio src={staticFile("bobsaysso/episode-011/final_mix.wav")} />
      <StudioCaptionsOverlay wordTimings={WORD_TIMINGS} mode="narration" callouts={callouts} />
    </AbsoluteFill>
  );
};
