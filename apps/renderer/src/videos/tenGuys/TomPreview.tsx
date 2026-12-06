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
  StudioPostPipeline,
  DOF_PRESETS,
  applyCamera,
  frameSubjects9x16,
  type Kit,
} from "../../studio";
import {
  BOB_BLUEPRINT,
  JACK_BLUEPRINT,
} from "../../../../../channels/bobsaysso/characters/mainCast3D";
import { createDaytimePark } from "../showcase/daytimeEnv";
import { TOM_BLUEPRINT } from "./tomBlueprint";

export const TOM_PREVIEW_FRAMES = 60;

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("tomPreview kit"));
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

const TomPreviewInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createDaytimePark(kit);
    const bob = new Studio3DCharacter(BOB_BLUEPRINT);
    const tom = new Studio3DCharacter(TOM_BLUEPRINT);
    const jack = new Studio3DCharacter(JACK_BLUEPRINT);

    bob.root.position.set(-0.95, 0.14, -0.65);
    tom.root.position.set(0.0, 0.14, -0.65);
    jack.root.position.set(0.95, 0.14, -0.65);

    env.root.add(bob.root, tom.root, jack.root);
    return { env, bob, tom, jack };
  }, [kit]);

  useEffect(() => {
    return () => {
      world.bob.dispose();
      world.tom.dispose();
      world.jack.dispose();
    };
  }, [world]);

  const isCloseup = f >= 30;

  const camPose = useMemo(() => {
    if (isCloseup) {
      return frameSubjects9x16(
        [{ pos: [0.0, 0.95, -0.65], radius: 0.34, height: 0.72 }],
        { fov: 28, horizontalFill: 0.72, verticalCenter: 0.5, elevationDeg: 3 }
      );
    }
    return frameSubjects9x16(
      [
        { pos: [-0.95, 0.14, -0.65], radius: 0.42, height: 1.85 },
        { pos: [0.0, 0.14, -0.65], radius: 0.34, height: 1.35 },
        { pos: [0.95, 0.14, -0.65], radius: 0.36, height: 1.85 },
      ],
      { fov: 36, horizontalFill: 0.84, verticalCenter: 0.52, elevationDeg: 5 }
    );
  }, [isCloseup]);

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

  const cInf = isCloseup ? DOF_PRESETS.CLOSEUP : DOF_PRESETS.MILD;

  world.bob.animate({
    state: "IDLE",
    timeSec: t,
    gesture: "arms_crossed",
    face: { expression: "deadpan", timeSec: t, seed: 1 },
    cameraWorldPos: _camWorldPos,
  });
  world.tom.animate({
    state: "IDLE",
    timeSec: t,
    gesture: "hands_on_hips",
    face: { expression: "smug", timeSec: t, seed: 2 },
    cameraWorldPos: _camWorldPos,
  });
  world.jack.animate({
    state: "IDLE",
    timeSec: t,
    gesture: "none",
    face: { expression: "grin", timeSec: t, seed: 3 },
    cameraWorldPos: _camWorldPos,
  });

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline
        focus={focusDistance}
        cInf={cInf}
        bloomIntensity={0.22}
        lightMode={gradeMode}
      />
    </>
  );
};

export const TomPreview: React.FC = () => {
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
        camera={{ fov: 36, near: 0.2, far: 1500 }}
      >
        <TomPreviewInner kit={kit} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
