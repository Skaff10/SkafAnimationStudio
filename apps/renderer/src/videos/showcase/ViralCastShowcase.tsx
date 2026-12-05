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
// viralCast exports a drop-in drawBobCharacter-grade builder for the reference style.
import { drawViralCharacter as drawBobCharacter, VIRAL_CAST } from "../../../../../channels/bobsaysso/characters/viralCast";
import { createDaytimePark } from "./daytimeEnv";

export const VIRAL_CAST_SHOWCASE_FRAMES = 90;

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("viralCastShowcase kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

const ViralCastInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createDaytimePark(kit);
    const stage = new StudioCastStage(env.root);
    return { env, stage };
  }, [kit]);

  const phase = f < 30 ? 0 : f < 60 ? 1 : 2; // lineup, king closeup, blacksmith closeup
  const t = (f % 30) / 30;

  const camPose = useMemo(() => {
    if (phase === 0) {
      return frameSubjects9x16(
        [
          { pos: [-0.92, 0.14, 3.0], radius: 0.44, height: 1.78 },
          { pos: [0, 0.14, 3.0], radius: 0.4, height: 1.74 },
          { pos: [0.92, 0.14, 3.0], radius: 0.44, height: 1.84 },
        ],
        { fov: 34, horizontalFill: 0.86, verticalCenter: 0.5, elevationDeg: 4, pad: 0.16 }
      );
    }
    return frameSubjects9x16(
      [{ pos: [5.4, 0.9, 3.0], radius: 0.3, height: 0.72 }],
      { fov: 34, horizontalFill: 0.82, verticalCenter: 0.5, elevationDeg: 2, pad: 0.04 }
    );
  }, [phase]);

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

  const places: StudioActorPlacement[] = useMemo(() => {
    if (phase === 0) {
      const ids = ["king", "blacksmith", "knight"] as const;
      const xs = [-0.92, 0, 0.92];
      return ids.map((id, i) => ({
        key: `viral_${id}_lineup`,
        x: xs[i],
        y: 0.14,
        z: 3.0,
        scale: 1.0,
        draw: (pen: any, light: number) =>
          drawBobCharacter(pen, VIRAL_CAST[id], {
            expr: id === "knight" ? "deadpan" : id === "blacksmith" ? "neutral" : "smile",
            facing: (i % 2 ? -1 : 1) as -1 | 0 | 1,
            headTilt: i % 2 ? 2.5 : -2,
            look: i % 2 ? 0.25 : -0.15,
            light,
            phase: 0.15 + i * 0.07,
          }),
      }));
    }
    const hero = phase === 1 ? VIRAL_CAST.king : VIRAL_CAST.blacksmith;
    return [
      {
        key: `viral_hero_${phase}`,
        x: 5.4,
        y: 0.14,
        z: 3.0,
        scale: 1.0,
        draw: (pen: any, light: number) =>
          drawBobCharacter(pen, hero, {
            expr: phase === 1 ? (t > 0.5 ? "laugh" : "grin") : t > 0.5 ? "deadpan" : "smug",
            mouthOverride: phase === 1 ? (t > 0.5 ? "open" : "mid") : "closed",
            facing: 0,
            look: phase === 1 ? 0.15 : -0.2,
            headTilt: Math.sin(t * Math.PI * 2) * 2.2,
            reaction: phase === 1 ? "sparkle" : "none",
            reactionPhase: t,
            light,
            phase: t,
          }),
      },
    ];
  }, [phase, t]);

  world.stage.update(places, cam, sunDir, {
    actorShadow: preset.actorShadow,
    lightMode: gradeMode,
  });

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline
        focus={focusDistance}
        cInf={phase === 0 ? DOF_PRESETS.MILD : DOF_PRESETS.CLOSEUP}
        lightMode={gradeMode}
      />
    </>
  );
};

export const BobViralCastShowcase: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const label =
    f < 30 ? "REFERENCE CAST" : f < 60 ? "KING" : "BLACKSMITH";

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
        camera={{ fov: 36, near: 0.2, far: 1500 }}
      >
        <ViralCastInner kit={kit} />
      </ThreeCanvas>
      <StudioCaptionsOverlay
        wordTimings={[]}
        callouts={[{ text: label, visible: true, topPercent: 86, variant: "tag" }]}
      />
    </AbsoluteFill>
  );
};
