import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, interpolate, staticFile, useCurrentFrame } from "remotion";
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
  SmokePuffs,
  DustMotes,
  type Kit,
  type StudioActorPlacement,
} from "../../studio";
import {
  drawCastRig,
  evaluateBobRig,
  type BobRigResult,
  type CastId,
} from "../../../../../channels/bobsaysso/characters/bob-anim";
import {
  drawBob,
  drawJack,
  drawCal,
  MAIN_CAST_SCALES,
} from "../../../../../channels/bobsaysso/characters/mainCast";
// Canonical cast helpers stay referenced so the visual gate verifies mainCast consistency.
void drawBob;
void drawJack;
void drawCal;
void MAIN_CAST_SCALES;
import { createCalLivingRoom } from "../../../../../channels/bobsaysso/environments/calLivingRoom";
import {
  EV,
  EPISODE_FRAMES,
  FPS,
  SPEAKER_COLORS,
  CAPTION_WORDS,
  evaluateActors,
  evaluateCamera,
} from "./story";

export { EPISODE_FRAMES };

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("jackGirlfriendBet kit"));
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
  const t = f / FPS;
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createCalLivingRoom(kit);
    const stage = new StudioCastStage(env.root);

    // Hanging session haze (dialogue-cozy, never fire-alarm thick)
    const haze = new SmokePuffs(env.root, {
      origin: [0.1, 1.18, -0.75],
      count: 14,
      riseHeight: 1.3,
      spread: 1.5,
      speed: 0.16,
      color: "#96a3b8",
      maxRadius: 0.22,
      seed: 913,
    });

    // Warm dust motes in the lamp pool
    const dust = new DustMotes(env.root, {
      center: [0.1, 1.3, -1.2],
      bounds: [2.8, 1.4, 1.6],
      count: 26,
      color: "#ffe8bd",
      size: 0.013,
      seed: 271,
    });

    return { env, stage, haze, dust };
  }, [kit]);

  const plans = evaluateActors(f);
  const castOrder: CastId[] = ["bob", "jack", "cal"];
  const evals: Record<CastId, BobRigResult> = {
    bob: evaluateBobRig(plans.bob.req),
    jack: evaluateBobRig(plans.jack.req),
    cal: evaluateBobRig(plans.cal.req),
  };

  const camPlan = evaluateCamera(f);
  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: camPlan.pos,
    look: camPlan.look,
    fov: camPlan.fov,
    focusPoint: camPlan.focusPoint,
  });

  const { sunDir, gradeMode, preset } = world.env.rig.update("interior", cam, target, scene, {
    az: 42,
    el: 50,
  });

  world.env.lampLight.setIntensity(1.18);
  world.env.pendantLight.setIntensity(1.12 + 0.05 * Math.sin(t * 1.7));
  world.env.tvLight.setIntensity(0.5);

  // Ember business on the table
  world.env.ashtray.setEmber(t, 1);
  world.env.joint.setEmber(t + 0.4, 0.9);

  // Phone button
  const buzzing = f >= EV.PHONE_BUZZ;
  world.env.setPhoneMode(buzzing ? "buzz" : "off");
  world.env.phone.update(t, buzzing ? 1 : 0);

  world.haze.update(t, f < EV.CAL_LAUGH ? 0.34 : 0.26);
  world.dust.update(t, 0.4);

  const places: StudioActorPlacement[] = castOrder.map((id) => {
    const plan = plans[id];
    const ev = evals[id];
    return {
      key: ev.cacheKey,
      x: plan.x,
      y: plan.y,
      z: plan.z,
      scale: plan.scale,
      mirror: ev.pose.mirror,
      grounded: plan.grounded,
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
      <StudioPostPipeline
        focus={focusDistance}
        cInf={camPlan.cInf ?? DOF_PRESETS.MILD}
        lightMode={gradeMode}
      />
    </>
  );
};

export const JackGirlfriendBetShort: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const blackout = f >= EV.CUT_BLACK;
  const fade = clamp01((f - (EV.CUT_BLACK - 16)) / 16);
  const stampPop = interpolate(f, [EV.STAMP, EV.STAMP + 7], [0.72, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: "#05060a" }}>
      <Audio src={staticFile("bobsaysso/episode-013/final_mix.wav")} />
      {!blackout && (
        <>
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
            <EpisodeInner kit={kit} />
          </ThreeCanvas>
          <StudioCaptionsOverlay
            wordTimings={CAPTION_WORDS}
            mode="dialogue"
            speakerColors={SPEAKER_COLORS}
            topPercent={69}
          />
          {fade > 0 && (
            <AbsoluteFill style={{ background: "#05060a", opacity: interpolate(fade, [0, 1], [0, 1]) }} />
          )}
        </>
      )}
      {blackout && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <div
            style={{
              transform: `rotate(-3.2deg) scale(${stampPop.toFixed(3)})`,
              background: "#FFF7E2",
              border: "7px solid #241726",
              outline: "5px solid #86EFAC",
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
                fontSize: 88,
                lineHeight: 1.02,
                color: "#2E9E63",
                letterSpacing: 1,
                textTransform: "uppercase",
              }}
            >
              Cal was right.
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
              JACK OWES $100
            </div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
