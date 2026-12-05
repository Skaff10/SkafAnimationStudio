// Complete 54-second animated Remotion composition for Bob Explains Episode 1:
// "What Happens If Gravity Disappears for 5 Seconds?" (1080x1920, 30 FPS, single ThreeCanvas).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { loadKit } from "../bridge/world";
import { Kit } from "../bridge/build";
import { InkPass, noInkFallback } from "../bridge/ink";
import { LensBlur } from "../bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../bridge/grade";
import { Pool, Actor, Fx } from "../bridge/cast";
import { twoTone } from "../bridge/shade";
import { createCafeEnvironment } from "./cafeEnv";
import { createCoffeeMug, createFloatingCoffee, createServingTray } from "./props";
import { evaluateFrame, FLASH_AT, TOTAL_FRAMES } from "./story";
import { CaptionsOverlay } from "./CaptionsOverlay";

export const GRAVITY_SHORT_FRAMES = TOTAL_FRAMES;

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("gravity short kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.45,
    luminanceThreshold: 1.0,
    luminanceSmoothing: 0.2,
    mipmapBlur: true,
    levels: 6,
    radius: 0.55,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const GravitySceneInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createCafeEnvironment(kit);
    const heroMug = createCoffeeMug();
    const floatingCoffee = createFloatingCoffee();
    const servingTray = createServingTray();

    // Single falling coffee drop for Shot 11 punchline
    const dropMat = twoTone(
      new THREE.MeshPhongMaterial({ color: "#5e2c12", specular: "#ffcf8c", shininess: 110 }),
      0.25
    );
    const dropCoffee = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), dropMat);
    dropCoffee.scale.set(0.85, 1.35, 0.85);
    dropCoffee.visible = false;

    env.root.add(heroMug, floatingCoffee, servingTray, dropCoffee);

    const pool = new Pool();
    const actors = Array.from({ length: 4 }, () => new Actor(env.root));
    const fxs = Array.from({ length: 8 }, () => new Fx(env.root));

    return { env, heroMug, floatingCoffee, servingTray, dropCoffee, pool, actors, fxs };
  }, [kit]);

  const fx = useMemo(
    () => ({
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
      lens: new LensBlur({ maxCoC: 22, nearScale: 1.2 }),
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    }),
    [camera, scene]
  );
  useEffect(() => () => fx.ink.dispose(), [fx]);

  const post = useMemo(
    () => (
      <EffectComposer multisampling={4}>
        <primitive key="ink" object={fx.ink} dispose={null} />
        <primitive key="pre" object={fx.lens.pre} dispose={null} />
        <primitive key="lens" object={fx.lens.main} dispose={null} />
        <primitive key="bloom" object={fx.bloom} dispose={null} />
        <primitive key="tone" object={fx.tone} dispose={null} />
        <primitive key="grade" object={fx.grade} dispose={null} />
      </EffectComposer>
    ),
    [fx]
  );

  const pose = evaluateFrame(f, {
    env: world.env,
    heroMug: world.heroMug,
    floatingCoffee: world.floatingCoffee,
    servingTray: world.servingTray,
    dropCoffee: world.dropCoffee,
  });

  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = pose.fov;
  cam.position.set(...pose.camPos);
  const target = new THREE.Vector3(...pose.camTarget);
  cam.lookAt(target);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();

  world.env.applyLighting(pose.mood, cam.position, target, scene);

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
  fx.lens.focus = Math.max(0.3, target.clone().sub(cam.position).dot(fwd));
  fx.lens.cInf = pose.cInf;
  gradeFor(fx.grade, pose.mood === "golden" ? "golden" : "day");

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      {post}
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

export const GravityShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;

  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;

  return (
    <AbsoluteFill style={{ background: "#b8d0ec" }}>
      <Audio src={staticFile("gravity/final_mix.wav")} />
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
        camera={{ fov: 40, near: 0.1, far: 1200 }}
      >
        <GravitySceneInner kit={kit} />
      </ThreeCanvas>
      <CaptionsOverlay />
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
    </AbsoluteFill>
  );
};
