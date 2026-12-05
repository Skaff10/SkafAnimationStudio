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
  dolly,
  glide,
  pushK,
  drawBobCharacter,
  type Kit,
  type StudioActorPlacement,
  type V3,
} from "../../studio";
import { createBenchmarkSquare } from "./squareEnv";

export const BENCHMARK_FRAMES = 90;

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("benchmark kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const BOB_OUTFIT = {
  top: "#f6f0e4",
  coat: "#355e7d",
  pants: "#2d3440",
  shoes: "#1e1b24",
  hair: "messy" as const,
  hairColor: "#422b1d",
  glasses: true,
};

const MAYA_OUTFIT = {
  top: "#c96b43",
  apron: "#f4ebd9",
  pants: "#475946",
  shoes: "#3b2618",
  hair: "bun" as const,
  hairColor: "#2a1d19",
};

const STROLLER_OUTFIT = {
  top: "#3d7052",
  pants: "#3a3f4d",
  shoes: "#241726",
  hair: "cap" as const,
  hatColor: "#8c3b4a",
};

const BenchmarkSceneInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createBenchmarkSquare(kit);
    const stage = new StudioCastStage(env.root);
    return { env, stage };
  }, [kit]);

  // Camera: continuous slow push-in + symmetric smootherstep glide into hero two-shot
  const camStart = dolly([0.9, 1.65, 5.2], [-0.1, 1.32, -1.2], pushK(f, 0, 0.0024), {
    fov: 40,
    roll: -0.015,
  });
  const camEnd = dolly([-0.35, 1.52, 4.1], [-0.1, 1.38, -1.2], pushK(f, 28, 0.0022), {
    fov: 38,
    roll: 0.02,
  });
  const g = glide((f - 28) / 34);
  const pos: V3 = [
    camStart.pos[0] + (camEnd.pos[0] - camStart.pos[0]) * g,
    camStart.pos[1] + (camEnd.pos[1] - camStart.pos[1]) * g,
    camStart.pos[2] + (camEnd.pos[2] - camStart.pos[2]) * g,
  ];
  const look: V3 = [
    camStart.look[0] + (camEnd.look[0] - camStart.look[0]) * g,
    camStart.look[1] + (camEnd.look[1] - camStart.look[1]) * g,
    camStart.look[2] + (camEnd.look[2] - camStart.look[2]) * g,
  ];

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos,
    look,
    fov: (camStart.fov ?? 40) + ((camEnd.fov ?? 38) - (camStart.fov ?? 40)) * g,
    roll: (camStart.roll ?? 0) + ((camEnd.roll ?? 0) - (camStart.roll ?? 0)) * g,
    focusPoint: [-0.15, 1.48, -1.15],
  });

  const { sunDir, gradeMode, preset } = world.env.rig.update("day", cam, target, scene, {
    az: 72,
    el: 46,
  });

  const bobBlink = f >= 36 && f <= 39 ? 1 : 0;
  const mayaBlink = f >= 58 && f <= 61 ? 1 : 0;
  const bobExpr = f < 40 ? "deadpan" : "smile";
  const bobHeadTilt = Math.round(Math.sin(f * 0.08) * 3 * 10) / 10;
  const mayaWave = f >= 45;
  const strollX = -2.2 + (f / BENCHMARK_FRAMES) * 3.8;
  const strollPhase = Math.round((((f / 28) % 1) * 30)) / 30;

  const places: StudioActorPlacement[] = [
    {
      key: `bob|${bobExpr}|${bobBlink}|${bobHeadTilt}`,
      x: -0.82,
      y: 0.14,
      z: -1.1,
      draw: (pen, light) =>
        drawBobCharacter(pen, BOB_OUTFIT, {
          view: "front",
          pose: "hold",
          expr: bobExpr,
          facing: 1,
          look: 0.5,
          blink: bobBlink,
          headTilt: bobHeadTilt,
          prop: "coffee",
          light,
          seed: 3,
        }),
    },
    {
      key: `maya|${mayaWave ? "w" : "h"}|${mayaBlink}`,
      x: 0.58,
      y: 0.14,
      z: -1.25,
      draw: (pen, light) =>
        drawBobCharacter(pen, MAYA_OUTFIT, {
          view: "front",
          pose: mayaWave ? "wave" : "hold",
          expr: mayaWave ? "grin" : "smile",
          facing: -1,
          look: -0.5,
          blink: mayaBlink,
          prop: mayaWave ? "none" : "clipboard",
          light,
          seed: 5,
        }),
    },
    {
      key: `stroll|${strollPhase}`,
      x: strollX,
      y: 0.0,
      z: -4.8,
      draw: (pen, light) =>
        drawBobCharacter(pen, STROLLER_OUTFIT, {
          view: "side",
          pose: "walk",
          expr: "neutral",
          phase: strollPhase,
          light,
          seed: 7,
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
        cInf={DOF_PRESETS.CLOSEUP}
        lightMode={gradeMode}
      />
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

export const BobBenchmarkShort: React.FC = () => {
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
        camera={{ fov: 40, near: 0.2, far: 1500 }}
      >
        <BenchmarkSceneInner kit={kit} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
