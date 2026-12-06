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
  DustMotes,
  DOF_PRESETS,
  applyCamera,
  frameSubjects9x16,
  orbitCam,
  dolly,
  type Kit,
  type StudioCalloutItem,
} from "../../studio";
import {
  BOB_BLUEPRINT,
  JACK_BLUEPRINT,
  CAL_BLUEPRINT,
} from "../../../../../channels/bobsaysso/characters/mainCast3D";
import { createDaytimePark } from "./daytimeEnv";

export const BOB_3D_DEMO_30S_FRAMES = 900;

const GUEST_CHEF_BLUEPRINT = createCharacterBlueprint({
  id: "demo_chef",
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
    pantsColor: "#334155",
  },
  face: {
    defaultEyes: "happy_arc",
    defaultMouth: "grin_teeth",
    facialHair: "mustache",
    facialHairColor: "#8C857B",
  },
});

const GUEST_MAYA_BLUEPRINT = createCharacterBlueprint({
  id: "demo_maya",
  name: "Maya",
  archetype: "standard",
  skinColor: "#F3D6C0",
  hair: {
    archetype: "bun",
    color: "#3A221E",
    highlightColor: "#5C3831",
    bunPinColor: "#F59E0B",
  },
  outfit: {
    pattern: "dress",
    baseColor: "#7C3AED",
    undershirtColor: "#FAF5FF",
    accentColor: "#F472B6",
    trimColor: "#5B21B6",
  },
  face: {
    defaultEyes: "dot_neutral",
    defaultMouth: "smirk",
    cheekBlushColor: "#F4A29E",
  },
});

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("bob3DDemo30s kit"));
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

const Bob3DDemoInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createDaytimePark(kit);
    const bob = new Studio3DCharacter(BOB_BLUEPRINT);
    const jack = new Studio3DCharacter(JACK_BLUEPRINT);
    const cal = new Studio3DCharacter(CAL_BLUEPRINT);
    const chef = new Studio3DCharacter(GUEST_CHEF_BLUEPRINT);
    const maya = new Studio3DCharacter(GUEST_MAYA_BLUEPRINT);

    bob.root.position.set(-1.55, 0.14, -0.55);
    jack.root.position.set(-0.78, 0.14, -0.55);
    cal.root.position.set(0.0, 0.14, -0.55);
    maya.root.position.set(0.78, 0.14, -0.55);
    chef.root.position.set(1.55, 0.14, -0.55);

    const motes = new DustMotes(env.root, {
      bounds: [8, 4, 8],
      center: [0, 1.5, -0.55],
      count: 65,
      color: "#FFF6D6",
    });

    env.root.add(bob.root, jack.root, cal.root, maya.root, chef.root);
    return { env, bob, jack, cal, maya, chef, motes };
  }, [kit]);

  useEffect(() => {
    return () => {
      world.bob.dispose();
      world.jack.dispose();
      world.cal.dispose();
      world.maya.dispose();
      world.chef.dispose();
    };
  }, [world]);

  const beat = Math.min(9, Math.floor(f / 90));
  const localF = f - beat * 90;
  const beatU = localF / 90;

  world.motes.update(t, 0.5 + 0.5 * Math.sin(t * 0.4));

  const camPose = useMemo(() => {
    const center: [number, number, number] = [0.0, 1.05, -0.55];
    switch (beat) {
      case 0: {
        // Hero lineup + subtle push-in
        const base = frameSubjects9x16(
          [
            { pos: [-1.55, 0.14, -0.55], radius: 0.42, height: 1.85 },
            { pos: [-0.78, 0.14, -0.55], radius: 0.36, height: 1.85 },
            { pos: [0.0, 0.14, -0.55], radius: 0.42, height: 2.05 },
            { pos: [0.78, 0.14, -0.55], radius: 0.36, height: 1.85 },
            { pos: [1.55, 0.14, -0.55], radius: 0.38, height: 1.65 },
          ],
          { fov: 38, horizontalFill: 0.88, verticalCenter: 0.5, elevationDeg: 6 }
        );
        return {
          ...dolly(base.pos, base.look, 1 - 0.08 * beatU, { fov: base.fov }),
          focusPoint: base.focusPoint,
        };
      }
      case 1: {
        // 360° orbit walk
        return {
          ...orbitCam(
            center,
            6.5,
            THREE.MathUtils.degToRad(-20 + beatU * 340),
            1.35
          ),
          fov: 38,
          focusPoint: center,
        };
      }
      case 2: {
        // Run cycle 3/4 side tracking
        return {
          ...orbitCam(center, 5.8, THREE.MathUtils.degToRad(58 - beatU * 20), 0.95),
          fov: 38,
          focusPoint: center,
        };
      }
      case 3: {
        // Sneak low-angle
        return {
          ...orbitCam([0, 0.85, -0.55], 5.6, THREE.MathUtils.degToRad(-42 + beatU * 28), 0.65),
          fov: 36,
          focusPoint: [0, 0.85, -0.55] as [number, number, number],
        };
      }
      case 4: {
        // Sit variants
        const base = frameSubjects9x16(
          [
            { pos: [-1.55, 0.14, -0.55], radius: 0.42, height: 1.55 },
            { pos: [0.0, 0.14, -0.55], radius: 0.42, height: 1.75 },
            { pos: [1.55, 0.14, -0.55], radius: 0.38, height: 1.45 },
          ],
          { fov: 38, horizontalFill: 0.86, verticalCenter: 0.52, elevationDeg: 8 }
        );
        return base;
      }
      case 5:
      case 6: {
        // Close-up on Bob, Jack & Cal for gestures & expressions
        return frameSubjects9x16(
          [
            { pos: [-1.55, 1.18, -0.55], radius: 0.38, height: 0.88 },
            { pos: [-0.78, 1.18, -0.55], radius: 0.35, height: 0.88 },
            { pos: [0.0, 1.28, -0.55], radius: 0.38, height: 0.95 },
          ],
          { fov: 32, horizontalFill: 0.88, verticalCenter: 0.5, elevationDeg: 3 }
        );
      }
      case 7: {
        // Crawl & ladder 3/4 angle
        return {
          ...orbitCam([0, 0.95, -0.55], 6.1, THREE.MathUtils.degToRad(38), 1.25),
          fov: 38,
          focusPoint: [0, 0.95, -0.55] as [number, number, number],
        };
      }
      case 8: {
        // Zero-G night float
        return {
          ...orbitCam([0, 1.25, -0.55], 6.4, THREE.MathUtils.degToRad(-24 + beatU * 48), 1.1),
          fov: 38,
          focusPoint: [0, 1.25, -0.55] as [number, number, number],
        };
      }
      default: {
        // Finale celebration pull-back
        return {
          ...orbitCam(center, 6.8 + beatU * 0.8, THREE.MathUtils.degToRad(18 - beatU * 36), 1.4),
          fov: 38,
          focusPoint: center,
        };
      }
    }
  }, [beat, beatU]);

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: camPose.pos,
    look: camPose.look,
    fov: camPose.fov,
    focusPoint: camPose.focusPoint,
  });

  // Smooth lighting mood transitions: day -> golden -> night -> day
  const lighting =
    beat < 4
      ? world.env.rig.update("day", cam, target, scene, { az: 62, el: 48 })
      : beat === 4
        ? world.env.rig.updateBlended("day", "golden", beatU, cam, target, scene)
        : beat < 7
          ? world.env.rig.update("golden", cam, target, scene, { az: 48, el: 22 })
          : beat === 7
            ? world.env.rig.updateBlended("golden", "night", beatU, cam, target, scene)
            : beat === 8
              ? world.env.rig.update("night", cam, target, scene)
              : world.env.rig.updateBlended("night", "day", beatU, cam, target, scene);

  _camWorldPos.set(camPose.pos[0], camPose.pos[1], camPose.pos[2]);

  const cInf =
    beat === 5 || beat === 6
      ? DOF_PRESETS.CLOSEUP
      : beat === 2 || beat === 3
        ? DOF_PRESETS.MEDIUM
        : DOF_PRESETS.MILD;

  switch (beat) {
    case 0: {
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
      world.maya.animate({
        state: "IDLE",
        timeSec: t,
        gesture: "cheer",
        face: { expression: "grin", timeSec: t, seed: 4 },
        cameraWorldPos: _camWorldPos,
      });
      world.chef.animate({
        state: "IDLE",
        timeSec: t,
        gesture: "shrug",
        face: { expression: "happy", timeSec: t, seed: 5 },
        cameraWorldPos: _camWorldPos,
      });
      break;
    }

    case 1: {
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
      world.maya.animate({
        state: "WALK",
        timeSec: t + 0.45,
        face: { expression: "happy", timeSec: t, seed: 4 },
        cameraWorldPos: _camWorldPos,
      });
      world.chef.animate({
        state: "WALK",
        timeSec: t + 0.6,
        face: { expression: "grin", timeSec: t, seed: 5 },
        cameraWorldPos: _camWorldPos,
      });
      break;
    }

    case 2: {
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
      world.maya.animate({
        state: "RUN",
        timeSec: t + 0.3,
        face: { expression: "happy", timeSec: t, seed: 4 },
        cameraWorldPos: _camWorldPos,
      });
      world.chef.animate({
        state: "RUN",
        timeSec: t + 0.4,
        face: { expression: "shock", timeSec: t, seed: 5 },
        cameraWorldPos: _camWorldPos,
      });
      break;
    }

    case 3: {
      world.bob.animate({
        state: "SNEAK",
        timeSec: t,
        face: { expression: "nervous", timeSec: t, seed: 1 },
        cameraWorldPos: _camWorldPos,
      });
      world.jack.animate({
        state: "SNEAK",
        timeSec: t + 0.2,
        face: { expression: "deadpan", timeSec: t, seed: 2 },
        cameraWorldPos: _camWorldPos,
      });
      world.cal.animate({
        state: "SNEAK",
        timeSec: t + 0.4,
        face: { expression: "smug", timeSec: t, seed: 3 },
        cameraWorldPos: _camWorldPos,
      });
      world.maya.animate({
        state: "SNEAK",
        timeSec: t + 0.6,
        face: { expression: "wink", timeSec: t, seed: 4 },
        cameraWorldPos: _camWorldPos,
      });
      world.chef.animate({
        state: "SNEAK",
        timeSec: t + 0.8,
        face: { expression: "worried", timeSec: t, seed: 5 },
        cameraWorldPos: _camWorldPos,
      });
      break;
    }

    case 4: {
      const sitProg = Math.min(1, localF / 26);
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
      world.maya.animate({
        state: "SIT",
        sitVariant: "ground_lean",
        standToSitProgress: sitProg,
        timeSec: t,
        face: { expression: "grin", timeSec: t, seed: 4 },
        cameraWorldPos: _camWorldPos,
      });
      world.chef.animate({
        state: "SIT",
        sitVariant: "slumped",
        standToSitProgress: sitProg,
        timeSec: t,
        face: { expression: "sleep", timeSec: t, seed: 5 },
        cameraWorldPos: _camWorldPos,
      });
      break;
    }

    case 5: {
      const sub = Math.floor(localF / 30);
      world.bob.animate({
        state: "IDLE",
        timeSec: t,
        gesture: sub === 0 ? "clap" : sub === 1 ? "shrug" : "arms_up_panic",
        face: { expression: sub === 2 ? "panic" : "grin", timeSec: t, seed: 1 },
        cameraWorldPos: _camWorldPos,
      });
      world.jack.animate({
        state: "IDLE",
        timeSec: t,
        gesture: sub === 0 ? "facepalm" : sub === 1 ? "arms_crossed" : "point",
        face: { expression: sub === 0 ? "wince" : "deadpan", timeSec: t, seed: 2 },
        cameraWorldPos: _camWorldPos,
      });
      world.cal.animate({
        state: "IDLE",
        timeSec: t,
        gesture: sub === 0 ? "point" : sub === 1 ? "hands_on_hips" : "clap",
        face: { expression: "smug", timeSec: t, seed: 3 },
        cameraWorldPos: _camWorldPos,
      });
      world.maya.animate({
        state: "IDLE",
        timeSec: t,
        gesture: "wave",
        face: { expression: "happy", timeSec: t, seed: 4 },
        cameraWorldPos: _camWorldPos,
      });
      world.chef.animate({
        state: "IDLE",
        timeSec: t,
        gesture: "cheer",
        face: { expression: "grin", timeSec: t, seed: 5 },
        cameraWorldPos: _camWorldPos,
      });
      break;
    }

    case 6: {
      const sub = Math.floor(localF / 30);
      const subT = (localF % 30) / 30;
      world.bob.animate({
        state: "IDLE",
        timeSec: t,
        gesture: sub === 0 ? "arms_up_panic" : "wave",
        face: {
          expression: sub === 0 ? "shock" : sub === 1 ? "blowing" : "talking",
          fx: sub === 0 ? "head_shake" : "none",
          isSpeaking: sub === 2,
          timeSec: t,
          seed: 1,
        },
        headBeatTimeSec: subT,
        cameraWorldPos: _camWorldPos,
      });
      world.jack.animate({
        state: "IDLE",
        timeSec: t,
        gesture: "hands_on_hips",
        face: {
          expression: sub === 0 ? "wince" : sub === 1 ? "hypno" : "wink",
          fx: sub === 0 ? "sweat" : "none",
          timeSec: t,
          seed: 2,
        },
        headBeatTimeSec: subT,
        cameraWorldPos: _camWorldPos,
      });
      world.cal.animate({
        state: "IDLE",
        timeSec: t,
        gesture: "arms_crossed",
        face: {
          expression: sub === 0 ? "rage" : sub === 1 ? "angry" : "grin",
          fx: sub < 2 ? "anger_sparks" : "none",
          timeSec: t,
          seed: 3,
        },
        headBeatTimeSec: subT,
        cameraWorldPos: _camWorldPos,
      });
      world.maya.animate({
        state: "IDLE",
        timeSec: t,
        face: { expression: "happy", timeSec: t, seed: 4 },
        cameraWorldPos: _camWorldPos,
      });
      world.chef.animate({
        state: "IDLE",
        timeSec: t,
        face: { expression: "grin", timeSec: t, seed: 5 },
        cameraWorldPos: _camWorldPos,
      });
      break;
    }

    case 7: {
      world.bob.animate({
        state: "CRAWL",
        timeSec: t,
        face: { expression: "nervous", timeSec: t, seed: 1 },
        cameraWorldPos: _camWorldPos,
      });
      world.jack.animate({
        state: "LADDER",
        timeSec: t,
        face: { expression: "wince", timeSec: t, seed: 2 },
        cameraWorldPos: _camWorldPos,
      });
      world.cal.animate({
        state: "LADDER",
        timeSec: t + 0.35,
        face: { expression: "smug", timeSec: t, seed: 3 },
        cameraWorldPos: _camWorldPos,
      });
      world.maya.animate({
        state: "WALK",
        timeSec: t,
        face: { expression: "happy", timeSec: t, seed: 4 },
        cameraWorldPos: _camWorldPos,
      });
      world.chef.animate({
        state: "CRAWL",
        timeSec: t + 0.25,
        face: { expression: "shock", timeSec: t, seed: 5 },
        cameraWorldPos: _camWorldPos,
      });
      break;
    }

    case 8: {
      const landed = localF >= 60;
      const impT = landed ? (localF - 60) / 30 : undefined;
      const st = landed ? "IDLE" : "ZERO_G";
      world.bob.animate({
        state: st,
        timeSec: t,
        squashImpulseTimeSec: impT,
        squashImpulseAmp: -0.14,
        face: { expression: landed ? "shock" : "hypno", timeSec: t, seed: 1 },
        cameraWorldPos: _camWorldPos,
      });
      world.jack.animate({
        state: st,
        timeSec: t + 0.2,
        squashImpulseTimeSec: impT,
        squashImpulseAmp: -0.12,
        face: { expression: landed ? "wince" : "deadpan", timeSec: t, seed: 2 },
        cameraWorldPos: _camWorldPos,
      });
      world.cal.animate({
        state: st,
        timeSec: t + 0.4,
        squashImpulseTimeSec: impT,
        squashImpulseAmp: -0.12,
        face: { expression: "smug", timeSec: t, seed: 3 },
        cameraWorldPos: _camWorldPos,
      });
      world.maya.animate({
        state: st,
        timeSec: t + 0.6,
        squashImpulseTimeSec: impT,
        squashImpulseAmp: -0.12,
        face: { expression: "happy", timeSec: t, seed: 4 },
        cameraWorldPos: _camWorldPos,
      });
      world.chef.animate({
        state: st,
        timeSec: t + 0.8,
        squashImpulseTimeSec: impT,
        squashImpulseAmp: -0.14,
        face: { expression: "panic", timeSec: t, seed: 5 },
        cameraWorldPos: _camWorldPos,
      });
      break;
    }

    default: {
      world.bob.animate({
        state: "IDLE",
        timeSec: t,
        gesture: "cheer",
        face: { expression: "grin", timeSec: t, seed: 1 },
        cameraWorldPos: _camWorldPos,
      });
      world.jack.animate({
        state: "IDLE",
        timeSec: t,
        gesture: "clap",
        face: { expression: "happy", timeSec: t, seed: 2 },
        cameraWorldPos: _camWorldPos,
      });
      world.cal.animate({
        state: "IDLE",
        timeSec: t,
        gesture: "wave",
        face: { expression: "wink", timeSec: t, seed: 3 },
        cameraWorldPos: _camWorldPos,
      });
      world.maya.animate({
        state: "IDLE",
        timeSec: t,
        gesture: "cheer",
        face: { expression: "grin", timeSec: t, seed: 4 },
        cameraWorldPos: _camWorldPos,
      });
      world.chef.animate({
        state: "IDLE",
        timeSec: t,
        gesture: "clap",
        face: { expression: "happy", timeSec: t, seed: 5 },
        cameraWorldPos: _camWorldPos,
      });
      break;
    }
  }

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline
        focus={focusDistance}
        cInf={cInf}
        lightMode={lighting.gradeMode}
      />
    </>
  );
};

const DEMO_BEAT_LABELS = [
  "01 • 3D CAST LINEUP & IDLE",
  "02 • 360° ORBIT WALK",
  "03 • RUN CYCLE (AERIAL PHASE)",
  "04 • SNEAK & TIPTOE",
  "05 • STAND-TO-SIT & 5 SIT VARIANTS",
  "06 • COMIC ACTING & GESTURES",
  "07 • SNAPPY EXPRESSIONS & 2D FX",
  "08 • CRAWL & LADDER CLIMB",
  "09 • ZERO-G FLOAT & LANDING SQUASH",
  "10 • BOB SAYS SO — 3D PIPELINE",
];

export const Bob3DDemo30s: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const beat = Math.min(9, Math.floor(f / 90));
  const callouts: StudioCalloutItem[] = [
    {
      text: DEMO_BEAT_LABELS[beat],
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
        <Bob3DDemoInner kit={kit} />
      </ThreeCanvas>
      <StudioCaptionsOverlay wordTimings={[]} callouts={callouts} />
    </AbsoluteFill>
  );
};
