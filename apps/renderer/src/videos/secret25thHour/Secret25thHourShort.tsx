import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  Pool,
  Actor,
  noInkFallback,
  StudioPostPipeline,
  StudioCaptionsOverlay,
} from "../../studio";
import { createResearchFacility } from "../../../../../channels/bobsaysso/environments/researchFacility";
import { createFrozenStreet } from "../../../../../channels/bobsaysso/environments/frozenStreet";
import {
  createFrozenRain,
  createFrozenBirds,
} from "../../../../../channels/bobsaysso/props/timeMachineProps";
import { WORD_TIMINGS } from "../../../../../channels/bobsaysso/episodes/episode-007/audio/audioData";
import { evaluateFrame, TOTAL_FRAMES } from "./story";

export const SECRET_25TH_HOUR_FRAMES = TOTAL_FRAMES;

const Secret25SceneInner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const masterRoot = new THREE.Group();
    const facility = createResearchFacility();
    const street = createFrozenStreet();
    const rain = createFrozenRain(200);
    const birds = createFrozenBirds();
    street.root.add(rain.root, birds.root);

    masterRoot.add(facility.root, street.root);

    const pool = new Pool();
    const actors = Array.from({ length: 6 }, () => new Actor(masterRoot));

    return { masterRoot, facility, street, rain, birds, pool, actors };
  }, []);

  const pose = evaluateFrame(f, {
    facility: world.facility,
    street: world.street,
    rain: world.rain,
    birds: world.birds,
  });

  world.facility.root.visible = pose.envMode === "facility";
  world.street.root.visible = pose.envMode === "street";

  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = pose.fov;
  cam.position.set(...pose.camPos);
  const target = new THREE.Vector3(...pose.camTarget);
  cam.lookAt(target);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();

  if (pose.envMode === "facility") {
    world.facility.applyLighting(pose.facilityMood, cam.position, target, scene, f);
  } else {
    world.street.applyLighting(pose.streetMood, cam.position, target, scene, f);
  }

  world.actors.forEach((a, i) => {
    const p = pose.places[i];
    if (!p) {
      a.mesh.visible = false;
      a.r = null;
      return;
    }
    const [w, h, k] = p.size ?? [1080, 1800, 1.8];
    a.r = world.pool.req(p.key, w, h, k, (pen) => p.draw(pen));
    a.mesh.visible = true;
    a.mesh.position.set(p.x, p.y, p.z);
    const sc = p.scale ?? 1;
    a.mesh.scale.set((p.mirror ? -1 : 1) * sc, sc, sc);
    a.mesh.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
  });

  world.pool.flush();
  world.actors.forEach((a) => a.bind());
  noInkFallback(world.masterRoot);

  const fwd = new THREE.Vector3();
  cam.getWorldDirection(fwd);
  const focus = Math.max(0.3, target.clone().sub(cam.position).dot(fwd));

  return (
    <>
      <primitive object={world.masterRoot} dispose={null} />
      <StudioPostPipeline
        focus={focus}
        cInf={pose.cInf}
        lightMode={pose.gradeMode}
        bloomIntensity={pose.bloomIntensity}
        enableInk={pose.enableInk}
      />
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

export const Secret25thHourShort: React.FC = () => {
  const f = useCurrentFrame();
  const noop = () => {};
  const pose = evaluateFrame(f, {
    facility: {
      root: { visible: false } as THREE.Group,
      setFacilityState: noop,
      applyLighting: noop,
    },
    street: {
      root: { visible: false } as THREE.Group,
      applyLighting: noop,
    },
    rain: {
      root: { visible: false } as THREE.Group,
      update: noop,
    },
    birds: {
      root: { visible: false } as THREE.Group,
    },
  });

  return (
    <AbsoluteFill style={{ background: "#020617" }}>
      <Audio src={staticFile("bobsaysso/episode-007/final_mix.wav")} />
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
        camera={{ fov: 42, near: 0.1, far: 1200 }}
      >
        <Secret25SceneInner />
      </ThreeCanvas>
      <StudioCaptionsOverlay
        wordTimings={WORD_TIMINGS}
        speakerColors={{ guard: "#FDE047", watcher: "#38BDF8" }}
        callouts={pose.callouts}
      />
    </AbsoluteFill>
  );
};
