import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import {
  AbsoluteFill,
  Audio,
  Img,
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
import { drawCastRig, evaluateBobRig, type BobRigResult } from "../../../../../channels/bobsaysso/characters/bob-anim";
import { createStopTheWeddingPt2Env } from "./stopTheWeddingPt2Env";
import {
  FPS,
  STOP_THE_WEDDING_PT2_FRAMES,
  SPEAKER_COLORS,
  CAPTION_WORDS,
  STAMP_START,
  STAMP_END,
  PHOTO_START,
  PHOTO_END,
  activeScene,
  evaluateActors,
  evaluateCamera,
  evaluateWorld,
} from "./story";

export { STOP_THE_WEDDING_PT2_FRAMES };

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("stop-the-wedding-pt2 kit"));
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
  const animF = Math.min(f, STOP_THE_WEDDING_PT2_FRAMES - 1);
  const t = animF / FPS;
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createStopTheWeddingPt2Env(kit);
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

  const { sunDir, gradeMode, preset } = world.env.rig.update("golden", cam, target, scene, {
    az: 42,
    el: 28,
  });

  const ws = evaluateWorld(animF);
  const calRH = evals.cal.sockets.rightHand;
  const calWorldPos: [number, number, number] = [
    plans.cal.x + evals.cal.rootOffset[0] + calRH.worldOffset[0] * plans.cal.scale,
    plans.cal.y + calRH.worldOffset[1] * plans.cal.scale,
    plans.cal.z + evals.cal.rootOffset[2] + calRH.worldOffset[2] * plans.cal.scale,
  ];
  world.env.setPhoneState(ws.phoneVisible, calWorldPos, calRH.angleRad);
  world.env.update(t);

  const cast: StudioActorPlacement[] = (["cal", "jack", "bob"] as const)
    .filter((id) => plans[id].visible)
    .map((id) => {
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

const StampCard: React.FC<{ pop: number; fade: number }> = ({ pop, fade }) => (
  <AbsoluteFill
    style={{
      background: "#05060a",
      alignItems: "center",
      justifyContent: "center",
      pointerEvents: "none",
    }}
  >
    <div
      style={{
        opacity: fade,
        transform: `rotate(-2.2deg) scale(${pop.toFixed(3)})`,
        background: "#FFF7E2",
        border: "8px solid #241726",
        outline: "6px solid #FDE047",
        borderRadius: 12,
        padding: "34px 56px 30px",
        textAlign: "center",
        boxShadow: "0 22px 60px rgba(0,0,0,0.65)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18 }}>
        <svg width="64" height="64" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="26" fill="none" stroke="#B83227" strokeWidth="7" />
          <path d="M32 16 L32 33 L44 40" fill="none" stroke="#B83227" strokeWidth="7" strokeLinecap="round" />
        </svg>
        <div
          style={{
            fontFamily: "'Arial Black', Impact, sans-serif",
            fontWeight: 900,
            fontSize: 46,
            lineHeight: 1.05,
            color: "#B83227",
            letterSpacing: 1.5,
            textAlign: "left",
          }}
        >
          30 MINUTES
          <br />
          LATER
        </div>
      </div>
    </div>
  </AbsoluteFill>
);

const PhonePhotoInsert: React.FC<{ frame: number }> = ({ frame }) => {
  const zoom = interpolate(frame, [PHOTO_START, PHOTO_END], [1.0, 1.07], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeIn = clamp01((frame - PHOTO_START) / 4);
  const fadeOut = clamp01((PHOTO_END - frame) / 4);

  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut), pointerEvents: "none" }}>
      {/* keep the real terrace visible; only a light veil for readability */}
      <AbsoluteFill style={{ background: "rgba(6, 8, 12, 0.18)" }} />

      <div
        style={{
          position: "absolute",
          left: 230,
          top: 150,
          width: 620,
          height: 1102,
          borderRadius: 54,
          background: "#0b0d12",
          border: "12px solid #23272f",
          boxShadow: "0 40px 90px rgba(0,0,0,0.6), 0 0 0 3px #3a3f48 inset",
          overflow: "hidden",
          transform: `scale(${zoom.toFixed(4)})`,
          transformOrigin: "50% 50%",
        }}
      >
        <Img
          src={staticFile("bobsaysso/episode-016/cals-fiance.png")}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        <div
          style={{
            position: "absolute",
            top: 16,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div style={{ width: 150, height: 30, borderRadius: 16, background: "#0b0d12" }} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 24,
            bottom: 26,
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "8px 16px",
            borderRadius: 999,
            background: "rgba(10, 12, 16, 0.62)",
            color: "#E8F0F8",
            fontFamily: "Inter, system-ui, sans-serif",
            fontSize: 22,
            fontWeight: 600,
            letterSpacing: 0.5,
          }}
        >
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#F472B6" }} />
          1 photo
        </div>
      </div>

      {/* right-side cartoon stick hand holding the phone */}
      <svg
        width={1080}
        height={1920}
        viewBox="0 0 1080 1920"
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <linearGradient id="handSkin" x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0" stopColor="#F3CFA8" />
            <stop offset="1" stopColor="#D9A272" />
          </linearGradient>
          <clipPath id="rightOfPhone">
            <rect x={852} y={0} width={228} height={1920} />
          </clipPath>
        </defs>

        {/* forearm + palm stay behind the phone edge */}
        <g clipPath="url(#rightOfPhone)" stroke="#241726" strokeLinecap="round" fill="none">
          <path d="M1110 1165 L 880 1008" strokeWidth={132} />
          <path d="M1110 1165 L 880 1008" strokeWidth={116} stroke="url(#handSkin)" />
          <ellipse cx={878} cy={978} rx={58} ry={74} fill="url(#handSkin)" strokeWidth={11} />
        </g>

        {/* fingertips wrap over the phone's right edge */}
        <g stroke="#241726" strokeLinecap="round" fill="none">
          <ellipse cx={850} cy={904} rx={17} ry={14} fill="url(#handSkin)" strokeWidth={8} />
          <ellipse cx={852} cy={956} rx={18} ry={15} fill="url(#handSkin)" strokeWidth={8} />
          <ellipse cx={848} cy={1006} rx={16} ry={13} fill="url(#handSkin)" strokeWidth={8} />

          {/* thumb lying on the front of the phone */}
          <path d="M850 962 C 824 950, 800 932, 782 908" strokeWidth={50} />
          <path d="M850 962 C 824 950, 800 932, 782 908" strokeWidth={36} stroke="url(#handSkin)" />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

export const StopTheWeddingPt2Short: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const mode = activeScene(f);
  const isBlack = mode === "black";
  const isStamp = f >= STAMP_START && f < STAMP_END;
  const isPhoto = f >= PHOTO_START && f < PHOTO_END;

  const stampPop = interpolate(f, [STAMP_START, STAMP_START + 7], [0.74, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const stampFade = clamp01((f - STAMP_START) / 4) * clamp01((STAMP_END - f) / 4);

  const endStampStart = STOP_THE_WEDDING_PT2_FRAMES - 26;
  const endPop = interpolate(f, [endStampStart, endStampStart + 7], [0.8, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const endFade = clamp01((f - endStampStart) / 5);

  return (
    <AbsoluteFill style={{ background: "#05060a" }}>
      <Audio src={staticFile("bobsaysso/episode-016/final_mix.wav")} />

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

      {isBlack && !isStamp && <AbsoluteFill style={{ background: "#05060a" }} />}

      {isStamp && <StampCard pop={stampPop} fade={stampFade} />}

      {isPhoto && <PhonePhotoInsert frame={f} />}

      {!isStamp && (
        <StudioCaptionsOverlay
          wordTimings={CAPTION_WORDS}
          mode="dialogue"
          speakerColors={SPEAKER_COLORS}
          topPercent={isPhoto ? 70 : 68}
          wordsPerChunk={1}
          lowercase
          fontSize={76}
        />
      )}

      {f >= endStampStart && (
        <AbsoluteFill
          style={{
            background: "#05060a",
            alignItems: "center",
            justifyContent: "center",
            opacity: endFade,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              transform: `rotate(-2.4deg) scale(${endPop.toFixed(3)})`,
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
              END OF PART 2
            </div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
