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
  clamp01,
  frameSubjects9x16,
  glide,
  blinkOnBeats,
  type Kit,
  type StudioActorPlacement,
} from "../../studio";
import {
  drawBobRig,
  evaluateBobRig,
  FURNITURE_PRESETS,
  type BobRigRequest,
  type ExpressionClipId,
  type GestureClipId,
} from "../../../../../channels/bobsaysso/characters/bob-anim";
import { createDaytimePark } from "./daytimeEnv";

export const BOB_ANIM_PHASE4_FRAMES = 420; // 14.0s @ 30fps, Phase 4 Expressions & Gestures QA

const SIDEWALK_Y = 0.14;

interface ShowcaseSlot {
  label: string;
  expr: ExpressionClipId;
  prevExpr?: ExpressionClipId;
  gesture: GestureClipId;
  hand?: "left" | "right" | "both";
  sitting?: boolean;
  close?: boolean;
}

const SLOTS: readonly ShowcaseSlot[] = [
  { label: "1/14  CRYING • COVER FACE", expr: "crying", gesture: "cover_face", close: true },
  { label: "2/14  CONFUSED • SCRATCH HEAD", expr: "confused", prevExpr: "crying", gesture: "scratch_head", close: true },
  { label: "3/14  EMBARRASSED • SHRUG", expr: "embarrassed", prevExpr: "confused", gesture: "shrug" },
  { label: "4/14  EYE ROLLING • HANDS ON HIPS", expr: "eye_rolling", prevExpr: "embarrassed", gesture: "hands_on_hips", close: true },
  { label: "5/14  DISGUSTED • THUMBS DOWN", expr: "disgusted", prevExpr: "eye_rolling", gesture: "thumbs_down" },
  { label: "6/14  SARCASTIC • FACEPALM", expr: "sarcastic", prevExpr: "disgusted", gesture: "facepalm", close: true },
  { label: "7/14  SCARED • RAISE BOTH HANDS", expr: "scared", prevExpr: "sarcastic", gesture: "raise_both_hands" },
  { label: "8/14  SLEEPY (ZZZ) • SAD", expr: "sleepy", prevExpr: "scared", gesture: "none", close: true },
  { label: "9/14  EXCITED • PLAY VIDEO GAMES", expr: "excited", prevExpr: "sleepy", gesture: "play_video_games", sitting: true },
  { label: "10/14 SMIRKING • USE PHONE", expr: "smirking", prevExpr: "excited", gesture: "use_phone", close: true },
  { label: "11/14 THINKING • TALK GESTURES", expr: "thinking", prevExpr: "smirking", gesture: "talk_gestures" },
  { label: "12/14 ANGRY • FRUSTRATED HANDS", expr: "angry", prevExpr: "thinking", gesture: "frustrated_hands" },
  { label: "13/14 SUSPICIOUS • TYPE KEYBOARD", expr: "suspicious", prevExpr: "angry", gesture: "type_keyboard" },
  { label: "14/14 SURPRISED • CLAP & EXCITED", expr: "surprised", prevExpr: "suspicious", gesture: "clap" },
];

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("bobAnimPhase4 kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

// Uses bob-anim/renderer.ts (Bridge Pen shadedFill + inkRing craft, matching drawBobCharacter)
const BobAnimPhase4Inner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createDaytimePark(kit);
    const stage = new StudioCastStage(env.root);
    return { env, stage };
  }, [kit]);

  const slotIdx = Math.min(SLOTS.length - 1, Math.floor(f / 30));
  const localF = f - slotIdx * 30;
  const slot = SLOTS[slotIdx];
  const blendT = glide(clamp01(localF / 8));
  const blink = blinkOnBeats(f, [26, 146, 266, 386], 115, 4);

  const req: BobRigRequest = {
    frame: f,
    view: "front",
    ...(slot.sitting
      ? {
          sitting: {
            clip: "sit_chair",
            furniture: FURNITURE_PRESETS.chair,
            furnitureType: "chair",
            view: "front",
            startFrame: slotIdx * 30,
          },
        }
      : {
          locomotion: { clip: "stand_idle" },
        }),
    gesture: {
      clip: slot.gesture,
      hand: slot.hand ?? "right",
      startFrame: slotIdx * 30,
      weight: blendT,
    },
    expression: {
      clip: slot.expr,
      blendFrom: slot.prevExpr,
      blendT,
      blink: slot.expr === "sleepy" || slot.expr === "crying" ? 0 : blink,
    },
  };

  const evalRes = evaluateBobRig(req);

  // Tighter upper-body close-up on face-focused slots so eyebrows, eye-roll, tears, and blush read clearly!
  const camPose = frameSubjects9x16(
    slot.close
      ? [{ pos: [0, SIDEWALK_Y + 0.72, -1.0], radius: 0.56, height: 1.25 }]
      : [{ pos: [0, SIDEWALK_Y, -1.0], radius: 0.72, height: 2.0 }],
    { fov: slot.close ? 34 : 38, horizontalFill: 0.68, verticalCenter: 0.49, elevationDeg: 3 }
  );

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: camPose.pos,
    look: camPose.look,
    fov: camPose.fov,
    focusPoint: [0, SIDEWALK_Y + 1.25, -1.0],
  });

  const { sunDir, gradeMode, preset } = world.env.rig.update("day", cam, target, scene, {
    az: 64,
    el: 48,
  });

  const places: StudioActorPlacement[] = [
    {
      key: evalRes.cacheKey,
      x: 0,
      y: SIDEWALK_Y,
      z: -1.0,
      mirror: evalRes.pose.mirror,
      grounded: !slot.sitting,
      draw: (pen, light) => drawBobRig(pen, evalRes.pose, light),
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
        cInf={slot.close ? DOF_PRESETS.CLOSEUP : DOF_PRESETS.MILD}
        lightMode={gradeMode}
      />
    </>
  );
};

export const BobAnimPhase4Preview: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const slotIdx = Math.min(SLOTS.length - 1, Math.floor(f / 30));
  const callouts = [
    { text: SLOTS[slotIdx].label, visible: true, topPercent: 11, variant: "tag" as const },
  ];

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
        camera={{ fov: 38, near: 0.2, far: 1500 }}
      >
        <BobAnimPhase4Inner kit={kit} />
      </ThreeCanvas>
      <StudioCaptionsOverlay wordTimings={[]} callouts={callouts} />
    </AbsoluteFill>
  );
};
