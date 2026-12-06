import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  loadKit,
  NOINK,
  lam,
  twoTone,
  stoneHD,
  StudioCastStage,
  StudioPostPipeline,
  StudioCaptionsOverlay,
  DOF_PRESETS,
  applyCamera,
  applyDrift,
  applyKick,
  clamp01,
  frameSubjects9x16,
  glide,
  handheldDrift,
  kickAt,
  lerp3,
  splineCam,
  springPush,
  drawBobCharacter,
  springStep,
  animateArm,
  squashImpulse,
  blinkOnBeats,
  SparkEmitter,
  ImpactBurst,
  lightFlicker,
  traumaShake,
  traumaDecay,
  rackFocus,
  anticipatedPush,
  crashZoom,
  DustMotes,
  SmokePuffs,
  createDiegeticSign,
  type Kit,
  type StudioActorPlacement,
  type StudioMood,
  type V3,
} from "../../studio";
import { createDaytimePark } from "./daytimeEnv";

export const UPGRADE_SHOWCASE_FRAMES = 300; // 10.0s @ 30fps, visuals-only

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("upgradeShowcase kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const q1 = (v: number) => Math.round(v);
const q05 = (v: number) => Math.round(v * 20) / 20;

const UpgradeShowcaseInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createDaytimePark(kit);
    const stage = new StudioCastStage(env.root);

    // Hero Brass Lantern Pedestal at (0, 0.14, -1.05)
    const pedGroup = new THREE.Group();
    pedGroup.position.set(0, 0.14, -1.05);
    env.root.add(pedGroup);

    const stoneMat = lam("upgStone", () => ({ map: stoneHD("#9a948c") }));
    const brassMat = twoTone(
      new THREE.MeshPhongMaterial({ color: "#d49b38", shininess: 48, specular: "#ffe29a" }),
      0.7
    );
    const darkMetal = lam("upgDarkMetal", () => ({ color: "#2c303a" }));

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.56), stoneMat);
    base.position.y = 0.08;
    base.castShadow = base.receiveShadow = true;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.36), stoneMat);
    pillar.position.y = 0.4;
    pillar.castShadow = pillar.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), stoneMat);
    cap.position.y = 0.68;
    cap.castShadow = cap.receiveShadow = true;

    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.08, 8), brassMat);
    lBase.position.y = 0.76;
    lBase.castShadow = true;
    const lRoof = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 8), brassMat);
    lRoof.position.y = 1.12;
    lRoof.castShadow = true;
    const lFinial = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), brassMat);
    lFinial.position.y = 1.24;

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.28, 0.028), darkMetal);
      bar.position.set(Math.cos(a) * 0.13, 0.92, Math.sin(a) * 0.13);
      pedGroup.add(bar);
    }

    const flameMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#ffaa33").multiplyScalar(3.5),
      fog: false,
    });
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 1), flameMat);
    flame.position.y = 0.92;
    flame.layers.set(NOINK);

    pedGroup.add(base, pillar, cap, lBase, lRoof, lFinial, flame);

    // Diegetic wooden warning sign behind pedestal
    const sign = createDiegeticSign({
      key: "noTouch",
      title: "DO NOT TOUCH",
      subtitle: "TOWN LANTERN",
      width: 1.22,
      height: 0.62,
      postHeight: 1.25,
    });
    sign.position.set(0, 0.14, -1.78);
    env.root.add(sign);

    // Practical warm lantern light pool + volumetric cone + ground pool
    const lanternLight = env.rig.addPracticalLight(env.root, {
      position: [0, 1.06, -1.05],
      color: "#ffaa44",
      intensity: 6.5,
      distance: 11,
      decay: 1.5,
      cone: { radius: 1.45, height: 2.1, opacity: 0.18 },
      groundPool: { radius: 2.7, opacity: 0.48, y: 0.165 },
      bulbRadius: 0.38,
    });

    // Deterministic VFX emitters
    const sparks = new SparkEmitter(env.root, {
      origin: [0, 1.15, -1.05],
      count: 30,
      spread: 0.34,
      riseHeight: 1.75,
      speed: 0.85,
      color: "#ff9d2e",
      hdr: 3.4,
      size: 0.028,
      seed: 19,
    });
    const dust = new DustMotes(env.root, {
      center: [0, 1.35, -1.1],
      bounds: [3.8, 2.2, 2.8],
      count: 42,
      color: "#ffe4b5",
      size: 0.018,
      seed: 73,
    });
    const smoke = new SmokePuffs(env.root, {
      origin: [0, 1.38, -1.05],
      count: 10,
      riseHeight: 1.3,
      spread: 0.22,
      speed: 0.45,
      color: "#e2e8f0",
      maxRadius: 0.14,
      seed: 131,
    });

    const burst = new ImpactBurst(env.root, { origin: [0, 1.3, -1.05], radius: 0.95, shards: 24, color: "#ffd9a0", hdr: 2.8, seed: 5 });

    return { env, stage, flame, flameMat, lanternLight, sparks, dust, smoke, burst };
  }, [kit]);

  // -------------------------------------------------------------------------
  // Auto-framed 9:16 2-shot target for Bob (-0.85) + Maya (+0.85) + Sign (0)
  // -------------------------------------------------------------------------
  const twoShot = useMemo(
    () =>
      frameSubjects9x16(
        [
          { pos: [-0.85, 0.14, -1.1], radius: 0.45, height: 1.9 },
          { pos: [0.85, 0.14, -1.15], radius: 0.45, height: 1.9 },
          { pos: [0, 0.14, -1.78], radius: 0.65, height: 1.65 },
        ],
        { fov: 40, horizontalFill: 0.72, verticalCenter: 0.47, elevationDeg: 6 }
      ),
    []
  );

  // -------------------------------------------------------------------------
  // Camera Choreography across 3 Acts (300 frames)
  // -------------------------------------------------------------------------
  let camState: { pos: V3; look: V3; fov: number; roll: number; focusPoint: V3 };
  let cInf: number = DOF_PRESETS.MILD;
  let focusShift = 0;

  if (f < 105) {
    // Act 1 (0..3.5s): Spline crane sweep from elevated town view into auto-framed 2-shot
    const u = glide(f / 88);
    const sp = splineCam(
      [
        [-2.2, 3.2, 6.2],
        [-0.7, 2.3, 4.7],
        twoShot.pos,
      ],
      [
        [0.0, 1.35, -1.3],
        [0.0, 1.2, -1.25],
        twoShot.look,
      ],
      u
    );
    camState = {
      pos: sp.pos,
      look: sp.look,
      fov: 40,
      roll: 0.015 * (1 - u),
      focusPoint: twoShot.focusPoint,
    };
    cInf = u < 0.5 ? DOF_PRESETS.WIDE : DOF_PRESETS.MILD;
  } else if (f < 210) {
    // Act 2 (3.5..7.0s): Subtle push-in on 2-shot as dusk falls & lantern ignites + kick at f=135
    const u = glide((f - 105) / 105);
    const drift = handheldDrift(t, 0.014, 0.0025, 3);
    const base = {
      pos: lerp3(twoShot.pos, [twoShot.pos[0] + 0.15, twoShot.pos[1] - 0.05, twoShot.pos[2] - 0.45], u),
      look: lerp3(twoShot.look, [0, 1.12, -1.25], u),
      fov: 40 - 2 * u,
      roll: 0,
    };
    const kicked = applyKick(applyDrift(base, drift), kickAt(t, [[135 / 30, 1.1]]));
    camState = { ...kicked, focusPoint: [0, 1.1, -1.1] };
    cInf = DOF_PRESETS.MEDIUM;
  } else if (f < 255) {
    // Act 3a (7.0..8.5s): Snappy springPush macro insert on glowing brass lantern + sparks + sign
    const sp = Math.max(-0.05, anticipatedPush(f, 210, 16, 0.07));
    const macroPos: V3 = [0.22, 1.24, 0.35];
    const macroLook: V3 = [0.0, 1.14, -1.15];
    camState = {
      pos: lerp3([0.35, 1.32, 1.15], macroPos, sp),
      look: macroLook,
      fov: 34,
      roll: -0.018,
      focusPoint: [0.0, 1.06, -1.05],
    };
    cInf = DOF_PRESETS.EXTREME;
    // Rack focus from the lantern to the sign behind it as the shot settles
    focusShift = rackFocus(f, 232, 18, 0, 0.45);
  } else {
    // Act 3b (8.5..10.0s): Cut back to 2-shot with handheld drift + impact kick
    const drift = handheldDrift(t, 0.022, 0.0038, 9);
    const shake = traumaShake(t, traumaDecay(f, 255, 0.9, 8), 4);
    const kicked = applyKick(
      applyDrift(applyDrift({ pos: twoShot.pos, look: twoShot.look, fov: crashZoom(f, 255, 38, 0.93, 5), roll: 0 }, drift), shake),
      kickAt(t, [[255 / 30, 1.25]])
    );
    camState = { ...kicked, focusPoint: twoShot.focusPoint };
    cInf = DOF_PRESETS.MEDIUM;
  }

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance: fd0, target } = applyCamera(cam, camState);
  const focusDistance = fd0 + focusShift;

  // -------------------------------------------------------------------------
  // Lighting: Smooth Day -> Golden -> Night blend + Practical Lantern Ignition
  // -------------------------------------------------------------------------
  let moodA: StudioMood = "day";
  let moodB: StudioMood = "day";
  let blendT = 0;
  if (f >= 95 && f < 155) {
    moodA = "day";
    moodB = "golden";
    blendT = glide((f - 95) / 60);
  } else if (f >= 155 && f < 215) {
    moodA = "golden";
    moodB = "night";
    blendT = glide((f - 155) / 60);
  } else if (f >= 215) {
    moodA = "night";
    moodB = "night";
    blendT = 1;
  }

  const { sunDir, gradeMode, preset } = world.env.rig.updateBlended(moodA, moodB, blendT, cam, target, scene, {
    az: 64 - clamp01((f - 95) / 120) * 14,
    el: 48 - clamp01((f - 95) / 120) * 18,
  });

  // Practical light + VFX ramp up on ignition (f = 135)
  const ignite = springStep(f, 135, 18, 0.14);
  const flicker = lightFlicker(t, "candle", 2);
  world.lanternLight.setIntensity(ignite, flicker);
  world.flame.visible = ignite > 0.02;
  world.flame.scale.setScalar(Math.max(0.01, ignite * (0.95 + 0.12 * Math.sin(t * 19))));
  world.sparks.update(t, ignite);
  world.smoke.update(t, ignite * 0.9);
  world.dust.update(t, 0.18 + 0.45 * clamp01((f - 110) / 60));
  world.burst.update(f, 255, camera);
  const caPulse = 0.0006 + 0.006 * traumaDecay(f, 255, 1, 5);

  // -------------------------------------------------------------------------
  // Character Acting: Continuous arm angles, squash/stretch, beat blinks, 2D FX
  // -------------------------------------------------------------------------
  const bobBlink = blinkOnBeats(f, [45, 134, 254], 92, 11);
  const mayaBlink = blinkOnBeats(f, [72, 142, 255], 88, 37);

  // Bob reaches out mischievously (f 45..135), then recoils at f 255
  const reachU = springStep(f, 48, 20, 0.1);
  const recoilU = springStep(f, 255, 12, 0.15);
  const bobArmRActing = animateArm(f, [{ f: 0, angle: 12, bend: 16, grip: "relaxed" }, { f: 68, angle: 90, bend: 14, grip: "open", dur: 22 }, { f: 138, angle: 96, bend: 8, grip: "pinch", dur: 16 }, { f: 266, angle: 56, bend: 30, grip: "spread", dur: 11, overshoot: 0.22 }], { seed: 1 });
  const bobArmLActing = animateArm(f, [{ f: 0, angle: 12, bend: 18, grip: "relaxed" }, { f: 266, angle: 38, bend: 24, grip: "fist", dur: 12 }], { seed: 2 });
  const bobArmR = bobArmRActing.angle;
  const bobLean = q1(8 * reachU - 14 * recoilU);
  const bobSq = q05(squashImpulse(f, 135, 0.11, 14) + squashImpulse(f, 255, 0.14, 16));
  const bobBounce = q1(Math.max(0, Math.sin(clamp01((f - 255) / 10) * Math.PI)) * 26);

  // Maya warns him (arm raised pointing), then reacts in shock
  const warnU = springStep(f, 68, 16, 0.12);
  const mayaArmLActing = animateArm(f, [{ f: 0, angle: 16, bend: 20, grip: "relaxed" }, { f: 84, angle: 104, bend: 12, grip: "point", dur: 18, overshoot: 0.2 }, { f: 190, angle: 94, bend: 14, grip: "flat", dur: 20 }, { f: 266, angle: 132, bend: 16, grip: "spread", dur: 11, overshoot: 0.25 }], { seed: 3 });
  const mayaArmRActing = animateArm(f, [{ f: 0, angle: 14, bend: 22, grip: "relaxed" }, { f: 266, angle: 44, bend: 26, grip: "fist", dur: 12 }], { seed: 4 });
  const mayaArmL = mayaArmLActing.angle;
  const mayaSq = q05(squashImpulse(f, 70, 0.09, 12) + squashImpulse(f, 255, 0.13, 15));

  const bobExpr =
    f < 75 ? "neutral" : f < 135 ? "grin" : f < 255 ? "smile" : "shock";
  const mayaExpr =
    f < 68 ? "neutral" : f < 135 ? "stern" : f < 255 ? "worried" : "shock";

  const bobReaction =
    f >= 48 && f < 95 ? "question" : f >= 145 && f < 210 ? "sparkle" : f >= 256 ? "shockLines" : "none";
  const mayaReaction =
    f >= 72 && f < 130 ? "anger" : f >= 150 && f < 210 ? "sweat" : "none";
  const rPhase = q05((t * 1.4) % 1);

  const places: StudioActorPlacement[] = [
    {
      key: `upgBob|${bobExpr}|${bobReaction}|${rPhase}|${bobBlink}|${JSON.stringify(bobArmRActing)}|${JSON.stringify(bobArmLActing)}|${bobLean}|${bobSq}|${bobBounce}`,
      x: -0.85,
      y: 0.14,
      z: -1.1,
      draw: (pen, light) =>
        drawBobCharacter(
          pen,
          { top: "#f5efe4", coat: "#3b6682", pants: "#2f3542", hair: "beanie", hatColor: "#b84b39", glasses: true },
          {
            view: "front",
            expr: bobExpr,
            facing: 1,
            look: f < 135 ? 0.55 : 0.2,
            blink: bobBlink,
            lean: bobLean,
            headTilt: q1(-bobLean * 0.4),
            hatTilt: q1(-bobLean * 0.65),
            squash: bobSq,
            bounce: bobBounce,
            armL: bobArmLActing,
            armR: { ...bobArmRActing, front: true },
            reaction: bobReaction,
            reactionPhase: rPhase,
            light,
            seed: 2,
          }
        ),
    },
    {
      key: `upgMaya|${mayaExpr}|${mayaReaction}|${rPhase}|${mayaBlink}|${JSON.stringify(mayaArmLActing)}|${JSON.stringify(mayaArmRActing)}|${mayaSq}`,
      x: 0.85,
      y: 0.14,
      z: -1.15,
      draw: (pen, light) =>
        drawBobCharacter(
          pen,
          { top: "#d46f45", apron: "#f7efe0", pants: "#485c48", hair: "bun", hairColor: "#2e1e18" },
          {
            view: "front",
            expr: mayaExpr,
            facing: -1,
            look: -0.6,
            blink: mayaBlink,
            lean: q1(-5 * warnU + 8 * recoilU),
            hatTilt: q1(4 * warnU),
            squash: mayaSq,
            armL: { ...mayaArmLActing, front: true },
            armR: mayaArmRActing,
            reaction: mayaReaction,
            reactionPhase: rPhase,
            light,
            seed: 4,
          }
        ),
    },
  ];

  world.stage.update(places, cam, sunDir, { actorShadow: preset.actorShadow, lightMode: gradeMode, lighting: world.env.rig.stageLighting() });

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline focus={focusDistance} cInf={cInf} lightMode={gradeMode} aberration={caPulse} />
    </>
  );
};

export const BobUpgradeShowcase: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const callouts =
    f >= 258
      ? [{ text: "WORTH IT.", visible: true, topPercent: 18, variant: "stamp" as const, accentColor: "#B83A2D" }]
      : [];

  return (
    <AbsoluteFill style={{ background: "#161d2e" }}>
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
        camera={{ fov: 40, near: 0.2, far: 1500 }}
      >
        <UpgradeShowcaseInner kit={kit} />
      </ThreeCanvas>
      <StudioCaptionsOverlay wordTimings={[]} callouts={callouts} />
    </AbsoluteFill>
  );
};
