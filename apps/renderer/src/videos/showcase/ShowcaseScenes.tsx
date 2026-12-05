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
import { createDaytimePark } from "./daytimeEnv";
import { createNighttimeStreet } from "./nighttimeEnv";
import { createInteriorStudy } from "./interiorEnv";

export const SHOWCASE_FRAMES = 90;

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("showcase kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

// ---------------- 1. DAYTIME SHOWCASE ----------------
const DaytimeInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => {
    const env = createDaytimePark(kit);
    const stage = new StudioCastStage(env.root);
    return { env, stage };
  }, [kit]);

  const c0 = dolly([-0.85, 1.65, 5.1], [0.05, 1.32, -1.2], pushK(f, 0, 0.0022), { fov: 40, roll: 0.015 });
  const c1 = dolly([0.35, 1.54, 4.1], [0.05, 1.38, -1.2], pushK(f, 26, 0.0022), { fov: 38, roll: -0.015 });
  const g = glide((f - 26) / 36);
  const pos: V3 = [c0.pos[0] + (c1.pos[0] - c0.pos[0]) * g, c0.pos[1] + (c1.pos[1] - c0.pos[1]) * g, c0.pos[2] + (c1.pos[2] - c0.pos[2]) * g];
  const look: V3 = [c0.look[0] + (c1.look[0] - c0.look[0]) * g, c0.look[1] + (c1.look[1] - c0.look[1]) * g, c0.look[2] + (c1.look[2] - c0.look[2]) * g];

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos,
    look,
    fov: (c0.fov ?? 40) + ((c1.fov ?? 38) - (c0.fov ?? 40)) * g,
    roll: (c0.roll ?? 0) + ((c1.roll ?? 0) - (c0.roll ?? 0)) * g,
    focusPoint: [0.05, 1.48, -1.15],
  });

  const { sunDir, gradeMode, preset } = world.env.rig.update("day", cam, target, scene, { az: 68, el: 48 });
  const bBlink = f >= 32 && f <= 35 ? 1 : 0;
  const mBlink = f >= 62 && f <= 65 ? 1 : 0;
  const strollX = 2.6 - (f / SHOWCASE_FRAMES) * 4.4;
  const strollPhase = Math.round(((f / 26) % 1) * 30) / 30;

  const places: StudioActorPlacement[] = [
    {
      key: `dayBob|${f < 42 ? "d" : "s"}|${bBlink}`,
      x: -0.68,
      y: 0.14,
      z: -1.1,
      draw: (pen, light) =>
        drawBobCharacter(
          pen,
          { top: "#f5efe4", coat: "#3b6682", pants: "#2f3542", hair: "messy", hairColor: "#422b1d", glasses: true },
          { view: "front", pose: "hold", expr: f < 42 ? "deadpan" : "smile", facing: 1, look: 0.5, blink: bBlink, prop: "coffee", light, seed: 2 }
        ),
    },
    {
      key: `dayMaya|${f < 40 ? "p" : "w"}|${mBlink}`,
      x: 0.72,
      y: 0.14,
      z: -1.2,
      draw: (pen, light) =>
        drawBobCharacter(
          pen,
          { top: "#d46f45", apron: "#f7efe0", pants: "#485c48", hair: "bun", hairColor: "#2e1e18" },
          { view: "front", pose: f < 40 ? "point" : "wave", expr: f < 40 ? "smile" : "grin", facing: -1, look: -0.5, blink: mBlink, light, seed: 4 }
        ),
    },
    {
      key: `dayWalk|${strollPhase}`,
      x: strollX,
      y: 0,
      z: -4.4,
      mirror: true,
      draw: (pen, light) =>
        drawBobCharacter(
          pen,
          { top: "#4f7a58", pants: "#383e4a", hair: "cap", hatColor: "#c4553b" },
          { view: "side", pose: "walk", expr: "neutral", phase: strollPhase, light, seed: 9 }
        ),
    },
  ];

  world.stage.update(places, cam, sunDir, { actorShadow: preset.actorShadow, lightMode: gradeMode });

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline focus={focusDistance} cInf={DOF_PRESETS.CLOSEUP} lightMode={gradeMode} />
    </>
  );
};

export const BobShowcaseDay: React.FC = () => {
  const kit = useKit();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#b8d0ec" }}>
      <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.2, far: 1500 }}>
        <DaytimeInner kit={kit} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

// ---------------- 2. NIGHTTIME SHOWCASE ----------------
const NighttimeInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => {
    const env = createNighttimeStreet(kit);
    const stage = new StudioCastStage(env.root);
    return { env, stage };
  }, [kit]);

  const c0 = dolly([0.75, 1.62, 5.1], [-0.15, 1.35, -1.2], pushK(f, 0, 0.0022), { fov: 40, roll: -0.018 });
  const c1 = dolly([-0.25, 1.5, 4.05], [-0.15, 1.4, -1.2], pushK(f, 24, 0.0022), { fov: 38, roll: 0.015 });
  const g = glide((f - 24) / 36);
  const pos: V3 = [c0.pos[0] + (c1.pos[0] - c0.pos[0]) * g, c0.pos[1] + (c1.pos[1] - c0.pos[1]) * g, c0.pos[2] + (c1.pos[2] - c0.pos[2]) * g];
  const look: V3 = [c0.look[0] + (c1.look[0] - c0.look[0]) * g, c0.look[1] + (c1.look[1] - c0.look[1]) * g, c0.look[2] + (c1.look[2] - c0.look[2]) * g];

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos,
    look,
    fov: (c0.fov ?? 40) + ((c1.fov ?? 38) - (c0.fov ?? 40)) * g,
    roll: (c0.roll ?? 0) + ((c1.roll ?? 0) - (c0.roll ?? 0)) * g,
    focusPoint: [-0.15, 1.45, -1.15],
  });

  const { sunDir, gradeMode, preset } = world.env.rig.update("night", cam, target, scene, { az: 55, el: 34 });
  const dBlink = f >= 40 && f <= 43 ? 1 : 0;
  const cBlink = f >= 64 && f <= 67 ? 1 : 0;
  const walkZ = -6.5 - (f / SHOWCASE_FRAMES) * 3.5;
  const walkPhase = Math.round(((f / 28) % 1) * 30) / 30;

  const places: StudioActorPlacement[] = [
    {
      key: `nightDet|${f < 48 ? "t" : "p"}|${dBlink}`,
      x: -0.78,
      y: 0,
      z: -1.1,
      draw: (pen, light) =>
        drawBobCharacter(
          pen,
          { top: "#3b4252", coat: "#7d6852", pants: "#242834", hair: "short", hairColor: "#2d2420", facialHair: "moustache" },
          { view: "front", pose: f < 48 ? "think" : "point", expr: "stern", facing: 1, look: 0.5, blink: dBlink, light, seed: 11 }
        ),
    },
    {
      key: `nightCit|${f < 44 ? "n" : "s"}|${cBlink}`,
      x: 0.55,
      y: 0,
      z: -1.25,
      draw: (pen, light) =>
        drawBobCharacter(
          pen,
          { top: "#486b8a", pants: "#2a303d", hair: "beanie", hatColor: "#8c3b4a" },
          { view: "front", pose: "hold", expr: f < 44 ? "nervous" : "shock", facing: -1, look: -0.5, blink: cBlink, prop: "phone", light, seed: 13 }
        ),
    },
    {
      key: `nightBg|${walkPhase}`,
      x: 0.4,
      y: 0,
      z: walkZ,
      draw: (pen, light) =>
        drawBobCharacter(
          pen,
          { top: "#334155", pants: "#1e293b", hair: "short" },
          { view: "side", pose: "walk", expr: "neutral", phase: walkPhase, light, seed: 17 }
        ),
    },
  ];

  world.stage.update(places, cam, sunDir, { actorShadow: preset.actorShadow, lightMode: gradeMode });

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline focus={focusDistance} cInf={DOF_PRESETS.CLOSEUP} lightMode={gradeMode} bloomIntensity={0.65} />
    </>
  );
};

export const BobShowcaseNight: React.FC = () => {
  const kit = useKit();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#080e1f" }}>
      <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.2, far: 1500 }}>
        <NighttimeInner kit={kit} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

// ---------------- 3. INTERIOR SHOWCASE ----------------
const InteriorInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => {
    const env = createInteriorStudy(kit);
    const stage = new StudioCastStage(env.root);
    return { env, stage };
  }, [kit]);

  const c0 = dolly([0.85, 1.62, 3.85], [0.05, 1.25, -1.2], pushK(f, 0, 0.002), { fov: 42, roll: -0.01 });
  const c1 = dolly([-0.3, 1.48, 3.15], [0.0, 1.3, -1.2], pushK(f, 28, 0.002), { fov: 40, roll: 0.015 });
  const g = glide((f - 28) / 34);
  const pos: V3 = [c0.pos[0] + (c1.pos[0] - c0.pos[0]) * g, c0.pos[1] + (c1.pos[1] - c0.pos[1]) * g, c0.pos[2] + (c1.pos[2] - c0.pos[2]) * g];
  const look: V3 = [c0.look[0] + (c1.look[0] - c0.look[0]) * g, c0.look[1] + (c1.look[1] - c0.look[1]) * g, c0.look[2] + (c1.look[2] - c0.look[2]) * g];

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos,
    look,
    fov: (c0.fov ?? 42) + ((c1.fov ?? 40) - (c0.fov ?? 42)) * g,
    roll: (c0.roll ?? 0) + ((c1.roll ?? 0) - (c0.roll ?? 0)) * g,
    focusPoint: [0.0, 1.35, -1.2],
  });

  const { sunDir, gradeMode, preset } = world.env.rig.update("interior", cam, target, scene, { az: 42, el: 50 });
  const sBlink = f >= 30 && f <= 33 ? 1 : 0;
  const cBlink = f >= 66 && f <= 69 ? 1 : 0;

  const places: StudioActorPlacement[] = [
    {
      key: `inSit|${f < 45 ? "t" : "s"}|${sBlink}`,
      x: -0.1,
      y: 0.0,
      z: -1.72,
      draw: (pen, light) =>
        drawBobCharacter(
          pen,
          { top: "#42566e", coat: "#f2eee6", pants: "#2a303c", hair: "messy", hairColor: "#3a2518", glasses: true, badge: true },
          { view: "front", pose: "sit", expr: f < 45 ? "talking" : "smile", facing: 1, look: 0.5, blink: sBlink, light, seed: 21 }
        ),
    },
    {
      key: `inCol|${f < 42 ? "p" : "h"}|${cBlink}`,
      x: 1.08,
      y: 0.0,
      z: -0.95,
      draw: (pen, light) =>
        drawBobCharacter(
          pen,
          { top: "#5c7d5e", pants: "#333945", tie: "#b84a3c", hair: "short", hairColor: "#4d3322" },
          { view: "front", pose: f < 42 ? "point" : "hold", expr: f < 42 ? "worried" : "grin", facing: -1, look: -0.5, blink: cBlink, prop: "folder", light, seed: 23 }
        ),
    },
  ];

  world.stage.update(places, cam, sunDir, { actorShadow: preset.actorShadow, lightMode: gradeMode });

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline focus={focusDistance} cInf={DOF_PRESETS.MEDIUM} lightMode={gradeMode} bloomIntensity={0.45} />
    </>
  );
};

export const BobShowcaseInterior: React.FC = () => {
  const kit = useKit();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#262c3a" }}>
      <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }} camera={{ fov: 42, near: 0.2, far: 1500 }}>
        <InteriorInner kit={kit} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
