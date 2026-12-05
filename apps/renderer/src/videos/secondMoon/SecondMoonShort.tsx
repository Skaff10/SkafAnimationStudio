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
import { createGarageLab } from "../../../../../channels/bobsaysso/environments/garageLab";
import { createSpaceOrbit } from "../../../../../channels/bobsaysso/environments/spaceOrbit";
import {
  createGravityMachine,
  createFloatingTools,
  createElectricArcs,
} from "../../../../../channels/bobsaysso/props/moonProps";
import { WORD_TIMINGS } from "../../../../../channels/bobsaysso/episodes/episode-004/audio/audioData";
import { evaluateFrame, TOTAL_FRAMES } from "./story";

export const SECOND_MOON_FRAMES = TOTAL_FRAMES;

const SecondMoonSceneInner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const masterRoot = new THREE.Group();
    const garage = createGarageLab();
    const space = createSpaceOrbit();
    const machine = createGravityMachine();
    const tools = createFloatingTools();
    const arcs = createElectricArcs();

    garage.root.add(machine.root, tools.root, arcs.root);
    masterRoot.add(garage.root, space.root);

    const pool = new Pool();
    const actors = Array.from({ length: 4 }, () => new Actor(masterRoot));
    const fxs = Array.from({ length: 4 }, () => new Fx(masterRoot));

    return { masterRoot, garage, space, machine, tools, arcs, pool, actors, fxs };
  }, []);

  const pose = evaluateFrame(f, {
    garage: world.garage,
    space: world.space,
    machine: world.machine,
    tools: world.tools,
    arcs: world.arcs,
  });

  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = pose.fov;
  cam.position.set(...pose.camPos);
  const target = new THREE.Vector3(...pose.camTarget);
  cam.lookAt(target);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();

  if (pose.envMode === "garage") {
    world.garage.applyLighting(pose.garageMood, cam.position, target, scene, f, pose.surgeGlow);
  } else {
    world.space.applyLighting(pose.spaceMood, scene, f);
  }

  world.actors.forEach((a, i) => {
    const p = pose.places[i];
    if (!p) {
      a.mesh.visible = false;
      a.r = null;
      return;
    }
    const [w, h, k] = p.size ?? [1080, 1800, 1.8];
    a.r = world.pool.req(p.key, w, h, k, p.draw);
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
    fObj.r = world.pool.req(fp.key, fp.cw, fp.ch, 1, fp.draw);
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

export const SecondMoonShort: React.FC = () => {
  const f = useCurrentFrame();
  const noop = () => {};
  const pose = evaluateFrame(f, {
    garage: {
      root: { visible: false } as THREE.Group,
      tvGroup: { visible: false } as THREE.Group,
      setOscilloscope: noop,
      setTvNews: noop,
      applyLighting: noop,
    },
    space: {
      root: { visible: false } as THREE.Group,
      spaceGroup: { visible: false } as THREE.Group,
      observatoryGroup: { visible: false } as THREE.Group,
      coastGroup: { visible: false } as THREE.Group,
      earthGroup: { position: new THREE.Vector3(), rotation: new THREE.Euler() } as THREE.Group,
      familiarMoon: { position: new THREE.Vector3() } as THREE.Mesh,
      secondMoon: { position: new THREE.Vector3(), rotation: new THREE.Euler() } as THREE.Mesh,
      gravityBeam: { visible: false, position: new THREE.Vector3(), rotation: new THREE.Euler(), scale: new THREE.Vector3() } as THREE.Mesh,
      oceanWaves: [],
      applyLighting: noop,
    },
    machine: {
      root: { position: new THREE.Vector3() } as THREE.Group,
      leverPivot: { rotation: new THREE.Euler() } as THREE.Group,
      setPower: noop,
    },
    tools: {
      root: { visible: false } as THREE.Group,
      heroBolt: { visible: false } as THREE.Group,
      updateTools: noop,
    },
    arcs: {
      root: { visible: false } as THREE.Group,
      updateArcs: noop,
    },
  });

  return (
    <AbsoluteFill style={{ background: "#020617" }}>
      <Audio src={staticFile("bobsaysso/episode-004/final_mix.wav")} />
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
        <SecondMoonSceneInner />
      </ThreeCanvas>
      <StudioCaptionsOverlay
        wordTimings={WORD_TIMINGS}
        speakerColors={{ astronomer: "#38BDF8", news_anchor: "#F87171" }}
        callouts={pose.callouts}
      />
    </AbsoluteFill>
  );
};
