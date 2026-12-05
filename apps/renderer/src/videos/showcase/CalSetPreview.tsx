import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  loadKit,
  StudioCastStage,
  StudioPostPipeline,
  DOF_PRESETS,
  applyCamera,
  type Kit,
  type StudioActorPlacement,
} from "../../studio";
import {
  drawCastRig,
  evaluateBobRig,
  FURNITURE_PRESETS,
  type CastId,
  type BobRigResult,
} from "../../../../../channels/bobsaysso/characters/bob-anim";
import {
  drawBob,
  drawJack,
  drawCal,
  MAIN_CAST_SCALES,
} from "../../../../../channels/bobsaysso/characters/mainCast";
void drawBob;
void drawJack;
void drawCal;
import {
  createCalLivingRoom,
  CAL_LIVING_ANCHORS,
} from "../../../../../channels/bobsaysso/environments/calLivingRoom";

export const CAL_SET_PREVIEW_FRAMES = 90;

const FPS = 30;

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("calSetPreview kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

const CalSetInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createCalLivingRoom(kit);
    const stage = new StudioCastStage(env.root);
    return { env, stage };
  }, [kit]);

  const casts: CastId[] = ["bob", "jack", "cal"];
  const evals: Record<CastId, BobRigResult> = useMemo(() => {
    const build = (id: CastId): BobRigResult =>
      evaluateBobRig({
        castId: id,
        frame: f,
        fps: FPS,
        view: "front",
        scale: MAIN_CAST_SCALES[id],
        sitting: {
          clip: "sit_sofa",
          furniture: FURNITURE_PRESETS.sofa,
          furnitureType: "sofa",
          view: "front",
          startFrame: 0,
        },
        expression: {
          clip: id === "bob" ? "smiling" : id === "cal" ? "sarcastic" : "neutral",
          blink: 0,
          lookX: id === "bob" ? 0.3 : id === "cal" ? -0.35 : 0,
          lookY: 0,
        },
      });
    return { bob: build("bob"), jack: build("jack"), cal: build("cal") };
  }, [f]);

  // Slow lateral inspection dolly so stills at different frames show each seat + the table props
  // 0-59: cast 3-shot inspection. 60-89: coffee-table prop close-up.
  const closeup = f >= 60;
  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = closeup
    ? applyCamera(cam, {
        pos: [0.1, 1.52, 1.1],
        look: [0.08, 0.38, -1.0],
        fov: 48,
        focusPoint: [0.1, 0.43, -1.0],
      })
    : applyCamera(cam, {
        pos: [0, 1.45, 4.35],
        look: [0, 0.8, -1.95],
        fov: 48,
        focusPoint: [0, 0.7, -1.15],
      });

  const { sunDir, gradeMode, preset } = world.env.rig.update("interior", cam, target, scene, {
    az: 42,
    el: 50,
  });

  // Practical balance + phone buzz beat at the end of the preview
  world.env.lampLight.setIntensity(1.2);
  world.env.pendantLight.setIntensity(1.2);
  world.env.tvLight.setIntensity(0.55);
  if (f > 60) world.env.setPhoneMode("buzz");
  world.env.phone.update(t, f > 60 ? 1 : 0);

  const places: StudioActorPlacement[] = casts.map((id) => {
    const seat = CAL_LIVING_ANCHORS.sofaSeats[id];
    const ev = evals[id];
    return {
      key: ev.cacheKey,
      x: seat[0],
      y: 0,
      z: seat[2],
      scale: MAIN_CAST_SCALES[id],
      mirror: ev.pose.mirror,
      grounded: false,
      draw: (pen, light) => drawCastRig(pen, id, ev.pose, light),
    };
  });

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

export const CalSetPreview: React.FC = () => {
  const kit = useKit();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#0a0b0f" }}>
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
        camera={{ fov: 43, near: 0.2, far: 1500 }}
      >
        <CalSetInner kit={kit} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
