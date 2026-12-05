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
import { createCorporateOffice } from "../../../../../channels/bobsaysso/environments/corporateOffice";
import {
  createOfficeCopier,
  createOfficeFern,
  createConferenceWhiteboard,
  createMascotTrophy,
} from "../../../../../channels/bobsaysso/props/officeProps";
import { WORD_TIMINGS } from "../../../../../channels/bobsaysso/episodes/episode-003/audio/audioData";
import { evaluateFrame, TOTAL_FRAMES } from "./story";

export const REX_INTERN_FRAMES = TOTAL_FRAMES;

const RexInternSceneInner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createCorporateOffice();
    const officeCopier = createOfficeCopier();
    const officeFern = createOfficeFern();
    const conferenceWhiteboard = createConferenceWhiteboard();
    const mascotTrophy = createMascotTrophy();

    env.root.add(officeCopier, officeFern, conferenceWhiteboard, mascotTrophy);

    const pool = new Pool();
    const actors = Array.from({ length: 4 }, () => new Actor(env.root));
    const fxs = Array.from({ length: 4 }, () => new Fx(env.root));

    return { env, officeCopier, officeFern, conferenceWhiteboard, mascotTrophy, pool, actors, fxs };
  }, []);

  const pose = evaluateFrame(f, {
    env: world.env,
    officeCopier: world.officeCopier,
    officeFern: world.officeFern,
    conferenceWhiteboard: world.conferenceWhiteboard,
    mascotTrophy: world.mascotTrophy,
  });

  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = pose.fov;
  cam.position.set(...pose.camPos);
  const target = new THREE.Vector3(...pose.camTarget);
  cam.lookAt(target);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();

  world.env.applyLighting(pose.mood, cam.position, target, scene, f);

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
  noInkFallback(world.env.root);

  const fwd = new THREE.Vector3();
  cam.getWorldDirection(fwd);
  const focus = Math.max(0.3, target.clone().sub(cam.position).dot(fwd));

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline
        focus={focus}
        cInf={pose.cInf}
        lightMode={pose.mood === "golden" ? "golden" : "day"}
      />
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

export const RexInternShort: React.FC = () => {
  const f = useCurrentFrame();
  const pose = evaluateFrame(f, {
    env: null as unknown as ReturnType<typeof createCorporateOffice>,
    officeCopier: { visible: false, position: new THREE.Vector3(), rotation: new THREE.Euler(), userData: {} } as unknown as THREE.Group,
    officeFern: { visible: false, position: new THREE.Vector3(), rotation: new THREE.Euler(), userData: {} } as unknown as THREE.Group,
    conferenceWhiteboard: { visible: false, position: new THREE.Vector3(), rotation: new THREE.Euler() } as unknown as THREE.Group,
    mascotTrophy: { visible: false, position: new THREE.Vector3(), rotation: new THREE.Euler(), scale: new THREE.Vector3() } as unknown as THREE.Group,
  });

  return (
    <AbsoluteFill style={{ background: "#64748b" }}>
      <Audio src={staticFile("bobsaysso/episode-003/final_mix.wav")} />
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
        <RexInternSceneInner />
      </ThreeCanvas>
      <StudioCaptionsOverlay
        wordTimings={WORD_TIMINGS}
        speakerColors={{ hr_manager: "#5EEAD4", coworker: "#FDE047" }}
        callouts={pose.callouts}
      />
    </AbsoluteFill>
  );
};
