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
  type Kit,
  type StudioActorPlacement,
} from "../../studio";
import { drawBob, drawCal, drawJack } from "../../../../../channels/bobsaysso/characters/mainCast";
import { WORD_TIMINGS } from "../../../../../channels/bobsaysso/episodes/video-demo-1/audio/audioData";
import { createPerfectCounterfeitEnv } from "./perfectCounterfeitEnv";
import { evaluateCounterfeitFrame, moodFor, TOTAL_FRAMES, type CounterfeitCast } from "./story";

export const PERFECT_COUNTERFEIT_FRAMES = TOTAL_FRAMES;

const CAST: CounterfeitCast = { bob: drawBob, jack: drawJack, cal: drawCal };

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("perfect-counterfeit kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

const CounterfeitInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createPerfectCounterfeitEnv(kit);
    const stage = new StudioCastStage(env.root);
    return { env, stage };
  }, [kit]);

  const pose = useMemo(() => evaluateCounterfeitFrame(f, CAST, WORD_TIMINGS), [f]);
  world.env.update(pose.worldParams);

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: pose.camPos,
    look: pose.camLook,
    fov: pose.fov,
    roll: pose.roll,
    focusPoint: pose.focusPoint,
  });

  const mood = moodFor(pose);
  const { sunDir, gradeMode, preset } = world.env.rig.updateBlended(
    mood.a,
    mood.b,
    mood.t,
    cam,
    target,
    scene,
    pose.sunAngles
  );

  const places: StudioActorPlacement[] = pose.actors;
  world.stage.update(places, cam, sunDir, {
    actorShadow: preset.actorShadow,
    lightMode: gradeMode,
  });

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline
        focus={focusDistance}
        cInf={pose.cInf || DOF_PRESETS.MEDIUM}
        lightMode={gradeMode}
      />
    </>
  );
};

export const PerfectCounterfeitShort: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  const pose = useMemo(() => evaluateCounterfeitFrame(f, CAST, WORD_TIMINGS), [f]);
  if (!kit) return null;

  const callouts = pose.callout ? [{ ...pose.callout, topPercent: 8 }] : [];

  return (
    <AbsoluteFill style={{ background: "#0d1014" }}>
      <Audio src={staticFile("bobsaysso/video-demo-1/final_mix.wav")} />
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
        <CounterfeitInner kit={kit} />
      </ThreeCanvas>
      <StudioCaptionsOverlay
        wordTimings={WORD_TIMINGS}
        mode="dialogue"
        speakerColors={{ bob: "#FFE066", jack: "#7DD3FC", cal: "#86EFAC" }}
        callouts={callouts}
      />
    </AbsoluteFill>
  );
};
