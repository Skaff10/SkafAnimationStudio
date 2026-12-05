import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  Pool,
  Actor,
  Fx,
  noInkFallback,
  StudioPostPipeline,
  StudioCaptionsOverlay,
} from "../../studio";
import { createModernCity } from "../../../../../channels/bobsaysso/environments/modernCity";
import { createNightApartment } from "../../../../../channels/bobsaysso/environments/nightApartment";
import {
  createHeroPhone,
  createTransmissionWaves,
  createFloatingAlerts,
} from "../../../../../channels/bobsaysso/props/futureProps";
import { WORD_TIMINGS } from "../../../../../channels/bobsaysso/episodes/episode-005/audio/audioData";
import { evaluateFrame, TOTAL_FRAMES } from "./story";

export const FUTURE_MESSAGE_FRAMES = TOTAL_FRAMES;

const FutureMessageSceneInner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const masterRoot = new THREE.Group();
    const city = createModernCity();
    const apartment = createNightApartment();
    const phone = createHeroPhone();
    const waves = createTransmissionWaves();
    const alerts = createFloatingAlerts();

    masterRoot.add(city.root, apartment.root, phone.root, waves.root, alerts.root);

    const pool = new Pool();
    const actors = Array.from({ length: 6 }, () => new Actor(masterRoot));
    const fxs = Array.from({ length: 4 }, () => new Fx(masterRoot));

    return { masterRoot, city, apartment, phone, waves, alerts, pool, actors, fxs };
  }, []);

  const pose = evaluateFrame(f, {
    city: world.city,
    apartment: world.apartment,
    phone: world.phone,
    waves: world.waves,
    alerts: world.alerts,
  });

  world.city.root.visible = pose.envMode === "city";
  world.apartment.root.visible = pose.envMode === "apartment";
  if (pose.envMode === "city") {
    world.city.setZone(pose.cityZone);
  }

  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = pose.fov;
  cam.position.set(...pose.camPos);
  const target = new THREE.Vector3(...pose.camTarget);
  cam.lookAt(target);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();

  if (pose.envMode === "city") {
    world.city.applyLighting(pose.cityMood, cam.position, target, scene, f, pose.pulse);
  } else {
    world.apartment.applyLighting(pose.aptMood, cam.position, target, scene, f, pose.pulse);
  }

  world.actors.forEach((a, i) => {
    const p = pose.places[i];
    if (!p) {
      a.mesh.visible = false;
      a.r = null;
      return;
    }
    const [w, h, k] = p.size ?? [1080, 1800, 1.8];
    a.r = world.pool.req(p.key, w, h, k, (pen) => p.draw(pen.g));
    a.mesh.visible = true;
    a.mesh.position.set(p.x, p.y, p.z);
    const sc = p.scale ?? 1;
    a.mesh.scale.set((p.mirror ? -1 : 1) * sc, sc, sc);
    a.mesh.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
  });

  world.fxs.forEach((fObj, i) => {
    const fp = pose.fx[i];
    if (!fp) {
      fObj.mesh.visible = false;
      fObj.r = null;
      return;
    }
    fObj.r = world.pool.req(fp.key, fp.cw, fp.ch, 1, (pen) => fp.draw(pen.g));
    fObj.use(!!fp.soft);
    fObj.mesh.visible = true;
    fObj.mesh.position.set(fp.x, fp.y, fp.z);
    fObj.mesh.scale.set(fp.w, fp.h, 1);
    if (fp.flat) {
      fObj.mesh.rotation.set(-Math.PI / 2, 0, fp.rot ?? 0);
    } else {
      fObj.mesh.rotation.set(0, Math.atan2(cam.position.x - fp.x, cam.position.z - fp.z), fp.rot ?? 0);
    }
  });

  world.pool.flush();
  world.actors.forEach((a) => a.bind());
  world.fxs.forEach((fObj) => fObj.bind());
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

export const FutureMessageShort: React.FC = () => {
  const f = useCurrentFrame();
  const noop = () => {};
  const pose = evaluateFrame(f, {
    city: {
      root: { visible: false } as THREE.Group,
      setZone: noop,
      setBillboardMode: noop,
      setSkylineWave: noop,
      applyLighting: noop,
    },
    apartment: {
      root: { visible: false } as THREE.Group,
      setScreenState: noop,
      applyLighting: noop,
    },
    phone: {
      root: { visible: false, position: new THREE.Vector3(), rotation: new THREE.Euler(), scale: new THREE.Vector3() } as THREE.Group,
      setScreen: noop,
    },
    waves: {
      root: { visible: false } as THREE.Group,
      updateWaves: noop,
    },
    alerts: {
      root: { visible: false } as THREE.Group,
      updateAlerts: noop,
    },
  });

  return (
    <AbsoluteFill style={{ background: "#020617" }}>
      <Audio src={staticFile("bobsaysso/episode-005/final_mix.wav")} />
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
        <FutureMessageSceneInner />
      </ThreeCanvas>
      <StudioCaptionsOverlay
        wordTimings={WORD_TIMINGS}
        speakerColors={{ commuter: "#FACC15", news_anchor: "#F87171" }}
        callouts={pose.callouts}
      />
    </AbsoluteFill>
  );
};
