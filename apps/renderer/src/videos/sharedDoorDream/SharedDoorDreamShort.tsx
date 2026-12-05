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
import { createNightApartment } from "../../../../../channels/bobsaysso/environments/nightApartment";
import { createDreamField } from "../../../../../channels/bobsaysso/environments/dreamField";
import { createModernCity } from "../../../../../channels/bobsaysso/environments/modernCity";
import { createResearchFacility } from "../../../../../channels/bobsaysso/environments/researchFacility";
import { createParkingGarage } from "../../../../../channels/bobsaysso/environments/parkingGarage";
import { WORD_TIMINGS } from "../../../../../channels/bobsaysso/episodes/episode-008/audio/audioData";
import { evaluateFrame, TOTAL_FRAMES } from "./story";

export const SHARED_DOOR_DREAM_FRAMES = TOTAL_FRAMES;

const SharedDoorSceneInner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const masterRoot = new THREE.Group();
    const apartment = createNightApartment();
    const dream = createDreamField();
    const city = createModernCity();
    const facility = createResearchFacility();
    const garage = createParkingGarage();

    masterRoot.add(apartment.root, dream.root, city.root, facility.root, garage.root);

    const pool = new Pool();
    const actors = Array.from({ length: 6 }, () => new Actor(masterRoot));

    return { masterRoot, apartment, dream, city, facility, garage, pool, actors };
  }, []);

  const pose = evaluateFrame(f, {
    apartment: world.apartment,
    dream: world.dream,
    city: world.city,
    facility: world.facility,
    garage: world.garage,
  });

  world.apartment.root.visible = pose.envMode === "apartment";
  world.dream.root.visible = pose.envMode === "dream";
  world.city.root.visible = pose.envMode === "city";
  world.facility.root.visible = pose.envMode === "lab";
  world.garage.root.visible = pose.envMode === "garage";

  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = pose.fov;
  cam.position.set(...pose.camPos);
  const target = new THREE.Vector3(...pose.camTarget);
  cam.lookAt(target);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();

  if (pose.envMode === "apartment") {
    world.apartment.applyLighting(pose.apartmentMood, cam.position, target, scene, f);
  } else if (pose.envMode === "dream") {
    world.dream.applyLighting(pose.dreamMood, cam.position, target, scene, f);
  } else if (pose.envMode === "city") {
    world.city.applyLighting(pose.cityMood, cam.position, target, scene, f);
  } else if (pose.envMode === "lab") {
    world.facility.applyLighting(pose.facilityMood, cam.position, target, scene, f);
  } else {
    world.garage.applyLighting(pose.garageMood, cam.position, target, scene, f);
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

export const SharedDoorDreamShort: React.FC = () => {
  const f = useCurrentFrame();
  const noop = () => {};
  const pose = evaluateFrame(f, {
    apartment: { root: { visible: false } as THREE.Group, setScreenState: noop, applyLighting: noop },
    dream: {
      root: { visible: false } as THREE.Group,
      door: {
        root: { visible: false } as THREE.Group,
        doorPivot: { visible: false } as THREE.Group,
        handleMesh: {} as THREE.Mesh,
        setOpenAngle: noop,
        setHandleVisible: noop,
      },
      setState: noop,
      applyLighting: noop,
    },
    city: {
      root: { visible: false } as THREE.Group,
      setZone: noop,
      setBillboardMode: noop,
      setSkylineWave: noop,
      applyLighting: noop,
    },
    facility: { root: { visible: false } as THREE.Group, setFacilityState: noop, applyLighting: noop },
    garage: {
      root: { visible: false } as THREE.Group,
      door: {
        root: { visible: false } as THREE.Group,
        doorPivot: { visible: false } as THREE.Group,
        handleMesh: {} as THREE.Mesh,
        setOpenAngle: noop,
        setHandleVisible: noop,
      },
      setClockText: noop,
      applyLighting: noop,
    },
  });

  return (
    <AbsoluteFill style={{ background: "#000000" }}>
      <Audio src={staticFile("bobsaysso/episode-008/final_mix.wav")} />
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
        <SharedDoorSceneInner />
      </ThreeCanvas>
      <StudioCaptionsOverlay
        wordTimings={WORD_TIMINGS}
        speakerColors={{ narrator: "#FFFFFF" }}
        callouts={pose.callouts}
      />
    </AbsoluteFill>
  );
};
