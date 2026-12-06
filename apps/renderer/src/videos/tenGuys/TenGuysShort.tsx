import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  getInputProps,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  loadKit,
  Studio3DCharacter,
  StudioPostPipeline,
  StudioCaptionsOverlay,
  NOINK,
  DOF_PRESETS,
  applyCamera,
  type Kit,
} from "../../studio";
import {
  BOB_BLUEPRINT,
  JACK_BLUEPRINT,
} from "../../../../../channels/bobsaysso/characters/mainCast3D";
import { TOM_BLUEPRINT } from "./tomBlueprint";
import { createNightCafeEnv } from "./nightCafeEnv";
import {
  FPS,
  TEN_GUYS_FRAMES,
  SPEAKER_COLORS,
  CAPTION_WORDS,
  evaluateActors,
  evaluateCamera,
  evaluateWorld,
} from "./story";

export { TEN_GUYS_FRAMES };

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("tenGuys kit"));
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

const TenGuysInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const animF = Math.min(f, TEN_GUYS_FRAMES - 1);
  const t = animF / FPS;
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createNightCafeEnv(kit);
    const bob = new Studio3DCharacter(BOB_BLUEPRINT);
    const jack = new Studio3DCharacter(JACK_BLUEPRINT);
    const tom = new Studio3DCharacter(TOM_BLUEPRINT);

    // Small glossy 3D teardrop mesh on Tom's faceFXGroup (NOINK layer)
    const tearGeo = new THREE.SphereGeometry(0.018, 10, 8);
    tearGeo.scale(0.8, 1.35, 0.7);
    const tearMat = new THREE.MeshBasicMaterial({ color: "#96D8FF" });
    const tearMesh = new THREE.Mesh(tearGeo, tearMat);
    tearMesh.layers.set(NOINK);
    tearMesh.visible = false;
    tom.faceFXGroup.add(tearMesh);

    env.root.add(bob.root, jack.root, tom.root);
    return { env, bob, jack, tom, tearMesh, tearGeo, tearMat };
  }, [kit]);

  useEffect(() => {
    return () => {
      world.bob.dispose();
      world.jack.dispose();
      world.tom.dispose();
      world.tearGeo.dispose();
      world.tearMat.dispose();
    };
  }, [world]);

  const camPlan = evaluateCamera(animF);
  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: camPlan.pos,
    look: camPlan.look,
    fov: camPlan.fov,
    focusPoint: camPlan.focusPoint,
  });

  const { gradeMode } = world.env.rig.update("interior", cam, target, scene, {
    az: 35,
    el: 54,
  });

  _camWorldPos.set(camPlan.pos[0], camPlan.pos[1], camPlan.pos[2]);

  const actors = evaluateActors(animF);
  const ws = evaluateWorld(animF);

  const applyActor = (
    char: Studio3DCharacter,
    plan: ReturnType<typeof evaluateActors>["bob"],
    seed: number
  ) => {
    char.root.visible = plan.visible;
    if (!plan.visible) return;
    char.root.position.set(plan.pos[0], plan.pos[1], plan.pos[2]);
    char.root.rotation.y = plan.rotY;
    char.animate({
      state: plan.state,
      sitVariant: plan.sitVariant,
      standToSitProgress: plan.standToSitProgress,
      timeSec: t,
      gesture: plan.gesture,
      pointTargetLocal: plan.pointTargetLocal
        ? new THREE.Vector3(...plan.pointTargetLocal)
        : undefined,
      headBeatTimeSec: plan.headBeatTimeSec,
      squashImpulseTimeSec: plan.squashImpulseTimeSec,
      cameraWorldPos: _camWorldPos,
      face: {
        expression: plan.expression,
        fx: plan.fx,
        isSpeaking: plan.isSpeaking,
        autoBlink: plan.isBlinking ?? true,
        lookX: plan.lookX,
        timeSec: t,
        seed,
      },
    });
  };

  applyActor(world.bob, actors.bob, 1);
  applyActor(world.jack, actors.jack, 2);
  applyActor(world.tom, actors.tom, 3);

  // Single teardrop rolling down Tom's right cheek during S23–S24
  if (ws.tomTearProgress > 0 && actors.tom.visible) {
    world.tearMesh.visible = true;
    const p = ws.tomTearProgress;
    const sc = Math.min(1, p * 3.5);
    world.tearMesh.scale.setScalar(sc);
    world.tearMesh.position.set(0.085, 0.025 - p * 0.115, 0.24);
  } else {
    world.tearMesh.visible = false;
  }

  world.env.setCutleryRattle(ws.cutleryRattle, t);
  world.env.setTomChairSlide(ws.tomChairSlide);
  world.env.setDoorOpenAngle(ws.doorOpenAngle);
  world.env.update(t);

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline
        focus={focusDistance}
        cInf={camPlan.cInf ?? DOF_PRESETS.MEDIUM}
        bloomIntensity={0.28}
        lightMode={gradeMode}
      />
    </>
  );
};

export const TenGuysShort: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const ws = evaluateWorld(Math.min(f, TEN_GUYS_FRAMES - 1));

  return (
    <AbsoluteFill style={{ background: "#000000" }}>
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
        camera={{ fov: 34, near: 0.2, far: 1500 }}
      >
        <TenGuysInner kit={kit} />
      </ThreeCanvas>

      {ws.isBlack && (
        <AbsoluteFill style={{ background: "#000000", pointerEvents: "none" }} />
      )}

      <Audio src={staticFile("bobsaysso/episode-017/final_mix.wav")} />

      <StudioCaptionsOverlay
        wordTimings={CAPTION_WORDS}
        mode="dialogue"
        speakerColors={SPEAKER_COLORS}
        wordsPerChunk={1}
        lowercase={true}
        fontSize={76}
        topPercent={68}
      />
    </AbsoluteFill>
  );
};
