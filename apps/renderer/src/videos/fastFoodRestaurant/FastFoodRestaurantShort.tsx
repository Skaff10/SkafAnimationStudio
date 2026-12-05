import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  getInputProps,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  loadKit,
  StudioCastStage,
  StudioPostPipeline,
  StudioCaptionsOverlay,
  DOF_PRESETS,
  applyCamera,
  clamp01,
  drawBobCharacter,
  type Kit,
  type StudioActorPlacement,
} from "../../studio";
import {
  drawCastRig,
  evaluateBobRig,
  type BobRigResult,
} from "../../../../../channels/bobsaysso/characters/bob-anim";
import { createFastFoodRestaurantEnv } from "./fastFoodRestaurantEnv";
import {
  EV,
  FAST_FOOD_FRAMES,
  FPS,
  SPEAKER_COLORS,
  CAPTION_WORDS,
  evaluateActors,
  evaluateCallouts,
  evaluateCamera,
  evaluateGuests,
  evaluateWorld,
} from "./story";

export { FAST_FOOD_FRAMES };

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("fastFoodRestaurant kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

const EpisodeInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const animF = Math.min(f, EV.FREEZE);
  const t = animF / FPS;
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createFastFoodRestaurantEnv(kit);
    const stage = new StudioCastStage(env.root);
    return { env, stage };
  }, [kit]);

  const plans = evaluateActors(animF);
  const evals: Record<"bob" | "jack", BobRigResult> = {
    bob: evaluateBobRig(plans.bob.req),
    jack: evaluateBobRig(plans.jack.req),
  };
  const guests = evaluateGuests(animF, drawBobCharacter);

  const camPlan = evaluateCamera(animF);
  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: camPlan.pos,
    look: camPlan.look,
    fov: camPlan.fov,
    focusPoint: camPlan.focusPoint,
  });

  const { sunDir, gradeMode, preset } = world.env.rig.update("interior", cam, target, scene, {
    az: 40,
    el: 52,
  });

  const ws = evaluateWorld(animF);
  world.env.setOrderName(ws.orderName);
  world.env.setTrayVisible(ws.trayVisible);
  world.env.setTrayProgress(ws.trayProgress);
  world.env.update(t);

  const cast: StudioActorPlacement[] = (["bob", "jack"] as const).map((id) => {
    const plan = plans[id];
    const ev = evals[id];
    return {
      key: ev.cacheKey,
      x: plan.x + ev.rootOffset[0],
      y: plan.y,
      z: plan.z + ev.rootOffset[2],
      scale: plan.scale,
      mirror: ev.pose.mirror,
      grounded: plan.grounded,
      draw: (pen, light) => drawCastRig(pen, id, ev.pose, light),
    };
  });

  const places: StudioActorPlacement[] = [
    ...cast,
    ...guests.map((g) => ({
      key: g.key,
      x: g.x,
      y: g.y,
      z: g.z,
      scale: g.scale,
      grounded: g.grounded,
      draw: g.draw,
    })),
  ];

  world.stage.update(places, cam, sunDir, {
    actorShadow: preset.actorShadow,
    lightMode: gradeMode,
    frustumCull: true,
  });

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline
        focus={focusDistance}
        cInf={camPlan.cInf ?? DOF_PRESETS.MILD}
        bloomIntensity={0.3}
        lightMode={gradeMode}
      />
    </>
  );
};

export const FastFoodRestaurantShort: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const stampPop = interpolate(f, [EV.STAMP, EV.STAMP + 7], [0.72, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const stampFade = clamp01((f - EV.STAMP) / 6);
  const callouts = evaluateCallouts(f);

  return (
    <AbsoluteFill style={{ background: "#05060a" }}>
      <Audio src={staticFile("bobsaysso/episode-014/final_mix.wav")} />
      <ThreeCanvas
        width={1080}
        height={1920}
        {...(dprOverride() ? { dpr: dprOverride() } : {})}
        shadows
        gl={{
          antialias: false,
          stencil: false,
          powerPreference: "high-performance",
          toneMappingExposure: 1.08,
        }}
        camera={{ fov: 40, near: 0.2, far: 1500 }}
      >
        <EpisodeInner kit={kit} />
      </ThreeCanvas>
      <StudioCaptionsOverlay
        wordTimings={CAPTION_WORDS}
        mode="dialogue"
        speakerColors={SPEAKER_COLORS}
        callouts={callouts}
        topPercent={69}
      />
      {f >= EV.STAMP && (
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            paddingTop: 380,
            opacity: stampFade,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              transform: `rotate(-3.2deg) scale(${stampPop.toFixed(3)})`,
              background: "#FFF7E2",
              border: "7px solid #241726",
              outline: "5px solid #FF9F68",
              borderRadius: 10,
              padding: "28px 44px 24px",
              textAlign: "center",
              boxShadow: "0 18px 50px rgba(0,0,0,0.55)",
            }}
          >
            <div
              style={{
                fontFamily: "'Arial Black', Impact, sans-serif",
                fontWeight: 900,
                fontSize: 86,
                lineHeight: 1.02,
                color: "#B83227",
                letterSpacing: 1,
                textTransform: "uppercase",
              }}
            >
              Batman
            </div>
            <div
              style={{
                marginTop: 12,
                fontFamily: "'Arial Black', Impact, sans-serif",
                fontWeight: 900,
                fontSize: 36,
                letterSpacing: 3,
                color: "#241726",
              }}
            >
              PARTY OF 2
            </div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
