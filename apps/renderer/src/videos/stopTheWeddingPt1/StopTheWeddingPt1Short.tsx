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
import { createStopTheWeddingPt1Env } from "./stopTheWeddingPt1Env";
import {
  EV,
  FPS,
  STOP_THE_WEDDING_FRAMES,
  SPEAKER_COLORS,
  CAPTION_WORDS,
  activeScene,
  evaluateActors,
  evaluateCamera,
  evaluateWorld,
} from "./story";

export { STOP_THE_WEDDING_FRAMES };

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("stop-the-wedding-pt1 kit"));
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
  const animF = Math.min(f, EV.CUT_TO_BLACK - 1);
  const t = animF / FPS;
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createStopTheWeddingPt1Env(kit);
    const stage = new StudioCastStage(env.root);
    return { env, stage };
  }, [kit]);

  const plans = evaluateActors(animF);
  const evals: Record<"cal" | "jack" | "bob", BobRigResult> = {
    cal: evaluateBobRig(plans.cal.req),
    jack: evaluateBobRig(plans.jack.req),
    bob: evaluateBobRig(plans.bob.req),
  };

  const camPlan = evaluateCamera(animF);
  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: camPlan.pos,
    look: camPlan.look,
    fov: camPlan.fov,
    focusPoint: camPlan.focusPoint,
  });

  const mood = camPlan.mode === "bob_call" ? "interior" : "golden";
  const { sunDir, gradeMode, preset } = world.env.rig.update(mood, cam, target, scene, {
    az: mood === "golden" ? 42 : 35,
    el: mood === "golden" ? 28 : 50,
  });

  const ws = evaluateWorld(animF);
  const jackRH = evals.jack.sockets.rightHand;
  const jackWorldPos: [number, number, number] = [
    plans.jack.x + evals.jack.rootOffset[0] + jackRH.worldOffset[0] * plans.jack.scale,
    plans.jack.y + jackRH.worldOffset[1] * plans.jack.scale,
    plans.jack.z + evals.jack.rootOffset[2] + jackRH.worldOffset[2] * plans.jack.scale,
  ];
  world.env.setPhoneState(ws.phoneVisible, jackWorldPos, jackRH.angleRad);
  world.env.update(t);

  const cast: StudioActorPlacement[] = (["cal", "jack", "bob"] as const).map((id) => {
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

  world.stage.update(cast, cam, sunDir, {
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
        bloomIntensity={0.28}
        lightMode={gradeMode}
      />
    </>
  );
};

export const StopTheWeddingPt1Short: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const mode = activeScene(f);
  const isBlackout = f >= EV.CUT_TO_BLACK;
  const isCall = mode === "bob_call" && !isBlackout;

  const callSec = Math.max(0, Math.floor((f - EV.BOB_WHATSUP) / FPS));
  const callTimer = `00:${String(callSec).padStart(2, "0")}`;

  const stampPop = interpolate(f, [EV.CUT_TO_BLACK, EV.CUT_TO_BLACK + 7], [0.74, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const stampFade = clamp01((f - EV.CUT_TO_BLACK) / 4);

  return (
    <AbsoluteFill style={{ background: "#05060a" }}>
      <Audio src={staticFile("bobsaysso/episode-015/final_mix.wav")} />
      {!isBlackout && (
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
      )}

      {isCall && (
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          <div
            style={{
              position: "absolute",
              top: 76,
              left: "50%",
              transform: "translateX(-50%)",
              display: "flex",
              alignItems: "center",
              gap: 14,
              background: "rgba(15, 20, 28, 0.72)",
              border: "2px solid rgba(255,255,255,0.22)",
              borderRadius: 999,
              padding: "10px 24px",
              color: "#F8FAFC",
              fontFamily: "Inter, system-ui, sans-serif",
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: 1,
            }}
          >
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: "50%",
                background: "#22C55E",
                boxShadow: "0 0 10px #22C55E",
              }}
            />
            <span>BOB · {callTimer}</span>
          </div>

          <div
            style={{
              position: "absolute",
              bottom: 130,
              right: 68,
              width: 78,
              height: 78,
              borderRadius: "50%",
              background: "#EF4444",
              border: "4px solid #241726",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FFFFFF",
              fontFamily: "'Arial Black', sans-serif",
              fontSize: 22,
              fontWeight: 900,
              boxShadow: "0 10px 24px rgba(0,0,0,0.45)",
            }}
          >
            END
          </div>
        </AbsoluteFill>
      )}

      {!isBlackout && (
        <StudioCaptionsOverlay
          wordTimings={CAPTION_WORDS}
          mode="dialogue"
          speakerColors={SPEAKER_COLORS}
          topPercent={72}
        />
      )}

      {isBlackout && (
        <AbsoluteFill
          style={{
            background: "#05060a",
            alignItems: "center",
            justifyContent: "center",
            opacity: stampFade,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              transform: `rotate(-2.4deg) scale(${stampPop.toFixed(3)})`,
              background: "#FFF7E2",
              border: "8px solid #241726",
              outline: "6px solid #FDE047",
              borderRadius: 12,
              padding: "34px 52px 30px",
              textAlign: "center",
              boxShadow: "0 22px 60px rgba(0,0,0,0.65)",
            }}
          >
            <div
              style={{
                fontFamily: "'Arial Black', Impact, sans-serif",
                fontWeight: 900,
                fontSize: 78,
                lineHeight: 1.05,
                color: "#B83227",
                letterSpacing: 2,
                textTransform: "uppercase",
              }}
            >
              END OF PART 1
            </div>
            <div
              style={{
                marginTop: 14,
                fontFamily: "'Arial Black', Impact, sans-serif",
                fontWeight: 900,
                fontSize: 38,
                letterSpacing: 2.5,
                color: "#241726",
                textTransform: "uppercase",
              }}
            >
              SUBSCRIBE FOR PART 2
            </div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
