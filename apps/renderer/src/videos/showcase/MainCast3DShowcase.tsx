import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  getInputProps,
  useCurrentFrame,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  loadKit,
  Studio3DCharacter,
  createCharacterBlueprint,
  StudioPostPipeline,
  StudioCaptionsOverlay,
  DOF_PRESETS,
  applyCamera,
  frameSubjects9x16,
  orbitCam,
  type Kit,
  type StudioCalloutItem,
} from "../../studio";
import {
  BOB_BLUEPRINT,
  JACK_BLUEPRINT,
  CAL_BLUEPRINT,
} from "../../../../../channels/bobsaysso/characters/mainCast3D";
import { createDaytimePark } from "./daytimeEnv";

export const MAIN_CAST_3D_SHOWCASE_FRAMES = 180;

const GUEST_CHEF_BLUEPRINT = createCharacterBlueprint({
  id: "guest_chef",
  name: "Chef",
  archetype: "short_elderly",
  skinColor: "#F6DFC9",
  hair: {
    archetype: "balding",
    color: "#8C857B",
  },
  hat: {
    archetype: "chef_toque",
    color: "#F8FAFC",
    accentColor: "#E2E8F0",
  },
  outfit: {
    pattern: "apron",
    baseColor: "#475569",
    accentColor: "#F8FAFC",
  },
  face: {
    defaultEyes: "happy_arc",
    defaultMouth: "grin_teeth",
    facialHair: "mustache",
    facialHairColor: "#8C857B",
  },
});

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("mainCast3DShowcase kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () =>
  (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

const _camWorldPos = new THREE.Vector3();

const MainCast3DInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createDaytimePark(kit);
    const bob = new Studio3DCharacter(BOB_BLUEPRINT);
    const jack = new Studio3DCharacter(JACK_BLUEPRINT);
    const cal = new Studio3DCharacter(CAL_BLUEPRINT);
    const chef = new Studio3DCharacter(GUEST_CHEF_BLUEPRINT);

    bob.root.position.set(-1.35, 0.14, -0.65);
    jack.root.position.set(-0.45, 0.14, -0.65);
    cal.root.position.set(0.45, 0.14, -0.65);
    chef.root.position.set(1.35, 0.14, -0.65);

    env.root.add(bob.root, jack.root, cal.root, chef.root);
    return { env, bob, jack, cal, chef };
  }, [kit]);

  useEffect(() => {
    return () => {
      world.bob.dispose();
      world.jack.dispose();
      world.cal.dispose();
      world.chef.dispose();
    };
  }, [world]);

  const beat = Math.floor(f / 36);

  const camPose = useMemo(() => {
    if (beat === 1) {
      // Orbiting 360° walk showcase
      const u = (f - 36) / 36;
      const center: [number, number, number] = [0.0, 1.0, -0.65];
      return {
        ...orbitCam(center, 6.2, THREE.MathUtils.degToRad(-25 + u * 110), 1.3),
        fov: 38,
        focusPoint: center,
      };
    }
    if (beat === 2) {
      // 3/4 side run framing
      const center: [number, number, number] = [0.0, 1.05, -0.65];
      return {
        ...orbitCam(center, 5.8, THREE.MathUtils.degToRad(52), 0.9),
        fov: 38,
        focusPoint: center,
      };
    }
    if (beat === 4) {
      // Tight head-and-shoulders close-up on Bob, Jack & Cal
      return frameSubjects9x16(
        [
          { pos: [-1.35, 1.32, -0.65], radius: 0.36, height: 0.72 },
          { pos: [-0.45, 1.32, -0.65], radius: 0.34, height: 0.72 },
          { pos: [0.45, 1.42, -0.65], radius: 0.36, height: 0.80 },
        ],
        { fov: 30, horizontalFill: 0.90, verticalCenter: 0.5, elevationDeg: 3 }
      );
    }
    // Lineup (IDLE / SIT)
    return frameSubjects9x16(
      [
        { pos: [-1.35, 0.14, -0.65], radius: 0.42, height: 1.85 },
        { pos: [-0.45, 0.14, -0.65], radius: 0.36, height: 1.85 },
        { pos: [0.45, 0.14, -0.65], radius: 0.42, height: 2.05 },
        { pos: [1.35, 0.14, -0.65], radius: 0.38, height: 1.65 },
      ],
      { fov: 38, horizontalFill: 0.84, verticalCenter: 0.5, elevationDeg: 6 }
    );
  }, [beat, f]);

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: camPose.pos,
    look: camPose.look,
    fov: camPose.fov,
    focusPoint: camPose.focusPoint,
  });

  const { gradeMode } = world.env.rig.update("day", cam, target, scene, {
    az: 62,
    el: 48,
  });

  _camWorldPos.set(camPose.pos[0], camPose.pos[1], camPose.pos[2]);

  const cInf =
    beat === 4
      ? DOF_PRESETS.CLOSEUP
      : beat === 2
        ? DOF_PRESETS.MEDIUM
        : DOF_PRESETS.MILD;

  if (beat === 0) {
    // Beat 0: IDLE + gestures
    world.bob.animate({
      state: "IDLE",
      timeSec: t,
      gesture: "wave",
      face: { expression: "happy", timeSec: t, seed: 1 },
      cameraWorldPos: _camWorldPos,
    });
    world.jack.animate({
      state: "IDLE",
      timeSec: t,
      gesture: "hands_on_hips",
      face: { expression: "deadpan", timeSec: t, seed: 2 },
      cameraWorldPos: _camWorldPos,
    });
    world.cal.animate({
      state: "IDLE",
      timeSec: t,
      gesture: "arms_crossed",
      face: { expression: "smug", timeSec: t, seed: 3 },
      cameraWorldPos: _camWorldPos,
    });
    world.chef.animate({
      state: "IDLE",
      timeSec: t,
      gesture: "shrug",
      face: { expression: "grin", timeSec: t, seed: 4 },
      cameraWorldPos: _camWorldPos,
    });
  } else if (beat === 1) {
    // Beat 1: WALK + 360 orbit + head camera cheat
    world.bob.animate({
      state: "WALK",
      timeSec: t,
      face: { expression: "talking", isSpeaking: true, timeSec: t, seed: 1 },
      cameraWorldPos: _camWorldPos,
    });
    world.jack.animate({
      state: "WALK",
      timeSec: t + 0.15,
      face: { expression: "deadpan", timeSec: t, seed: 2 },
      cameraWorldPos: _camWorldPos,
    });
    world.cal.animate({
      state: "WALK",
      timeSec: t + 0.3,
      face: { expression: "wink", timeSec: t, seed: 3 },
      cameraWorldPos: _camWorldPos,
    });
    world.chef.animate({
      state: "WALK",
      timeSec: t + 0.45,
      face: { expression: "happy", timeSec: t, seed: 4 },
      cameraWorldPos: _camWorldPos,
    });
  } else if (beat === 2) {
    // Beat 2: RUN
    world.bob.animate({
      state: "RUN",
      timeSec: t,
      face: { expression: "panic", timeSec: t, seed: 1 },
      cameraWorldPos: _camWorldPos,
    });
    world.jack.animate({
      state: "RUN",
      timeSec: t + 0.1,
      face: { expression: "wince", timeSec: t, seed: 2 },
      cameraWorldPos: _camWorldPos,
    });
    world.cal.animate({
      state: "RUN",
      timeSec: t + 0.2,
      face: { expression: "angry", timeSec: t, seed: 3 },
      cameraWorldPos: _camWorldPos,
    });
    world.chef.animate({
      state: "RUN",
      timeSec: t + 0.3,
      face: { expression: "shock", timeSec: t, seed: 4 },
      cameraWorldPos: _camWorldPos,
    });
  } else if (beat === 3) {
    // Beat 3: SIT variants with stand-to-sit transition
    const sitProg = Math.min(1, (f - 108) / 22);
    world.bob.animate({
      state: "SIT",
      sitVariant: "chair",
      standToSitProgress: sitProg,
      timeSec: t,
      face: { expression: "happy", timeSec: t, seed: 1 },
      cameraWorldPos: _camWorldPos,
    });
    world.jack.animate({
      state: "SIT",
      sitVariant: "front_splayed",
      standToSitProgress: sitProg,
      timeSec: t,
      face: { expression: "deadpan", timeSec: t, seed: 2 },
      cameraWorldPos: _camWorldPos,
    });
    world.cal.animate({
      state: "SIT",
      sitVariant: "lounge",
      standToSitProgress: sitProg,
      timeSec: t,
      face: { expression: "smug", timeSec: t, seed: 3 },
      cameraWorldPos: _camWorldPos,
    });
    world.chef.animate({
      state: "SIT",
      sitVariant: "chair",
      standToSitProgress: sitProg,
      timeSec: t,
      face: { expression: "sleep", timeSec: t, seed: 4 },
      cameraWorldPos: _camWorldPos,
    });
  } else {
    // Beat 4: Expressive close-up + snappy head micro-bounce
    const beatTime = (f - 144) / 30;
    world.bob.animate({
      state: "IDLE",
      timeSec: t,
      gesture: "arms_up_panic",
      face: { expression: "panic", fx: "head_shake", timeSec: t, seed: 1 },
      headBeatTimeSec: beatTime,
      cameraWorldPos: _camWorldPos,
    });
    world.jack.animate({
      state: "IDLE",
      timeSec: t,
      gesture: "facepalm",
      face: { expression: "wince", fx: "sweat", timeSec: t, seed: 2 },
      headBeatTimeSec: beatTime,
      cameraWorldPos: _camWorldPos,
    });
    world.cal.animate({
      state: "IDLE",
      timeSec: t,
      gesture: "point",
      face: { expression: "angry", fx: "anger_sparks", timeSec: t, seed: 3 },
      headBeatTimeSec: beatTime,
      cameraWorldPos: _camWorldPos,
    });
    world.chef.animate({
      state: "IDLE",
      timeSec: t,
      gesture: "cheer",
      face: { expression: "grin", timeSec: t, seed: 4 },
      headBeatTimeSec: beatTime,
      cameraWorldPos: _camWorldPos,
    });
  }

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline
        focus={focusDistance}
        cInf={cInf}
        lightMode={gradeMode}
      />
    </>
  );
};

const BEAT_LABELS = [
  "3D CAST — IDLE & GESTURES",
  "3D CAST — ORBIT WALK",
  "3D CAST — RUN CYCLE",
  "3D CAST — SIT VARIANTS",
  "3D CAST — EXPRESSIONS & FX",
];

export const BobMainCast3DShowcase: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const beat = Math.min(4, Math.floor(f / 36));
  const callouts: StudioCalloutItem[] = [
    {
      text: BEAT_LABELS[beat],
      visible: true,
      variant: "tag",
    },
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
        <MainCast3DInner kit={kit} />
      </ThreeCanvas>
      <StudioCaptionsOverlay wordTimings={[]} callouts={callouts} />
    </AbsoluteFill>
  );
};
