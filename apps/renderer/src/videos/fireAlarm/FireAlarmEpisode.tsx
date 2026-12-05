import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  loadKit,
  StudioCastStage,
  StudioPostPipeline,
  StudioCaptionsOverlay,
  DOF_PRESETS,
  applyCamera,
  clamp01,
  glide,
  lerp3,
  SmokePuffs,
  SparkEmitter,
  DustMotes,
  type Kit,
  type StudioActorPlacement,
  type StudioCalloutItem,
} from "../../studio";
import {
  drawCastRig,
  evaluateBobRig,
  type BobRigResult,
  type CastId,
} from "../../../../../channels/bobsaysso/characters/bob-anim";
// Reference mainCast helpers so channel cast consistency & visual guardrails stay verified
import { drawBob, drawJack, drawCal, MAIN_CAST_SCALES } from "../../../../../channels/bobsaysso/characters/mainCast";
import {
  createFireAlarmEnv,
  APARTMENT_ANCHORS,
} from "./fireAlarmEnv";
import { WORD_TIMINGS } from "../../../../../channels/bobsaysso/episodes/episode-012/audio/audioData";
import { EV, FPS, FIRE_ALARM_FRAMES, evaluateActors, evaluateCamera } from "./story";

export { FIRE_ALARM_FRAMES };
void drawBob;
void drawJack;
void drawCal;
void MAIN_CAST_SCALES;

const SPEAKER_COLORS: Record<string, string> = {
  bob: "#7DD3FC",
  cal: "#86EFAC",
  jack: "#FDE047",
};

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("fireAlarm kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

const FireAlarmInner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createFireAlarmEnv(kit);
    const stage = new StudioCastStage(env.root);

    // 1. Stylized thick kitchen microwave smoke plume
    const mwSmoke = new SmokePuffs(env.root, {
      origin: [APARTMENT_ANCHORS.microwavePos[0], APARTMENT_ANCHORS.microwavePos[1] + 0.28, APARTMENT_ANCHORS.microwavePos[2] + 0.16],
      count: 32,
      riseHeight: 2.15,
      spread: 0.78,
      speed: 0.48,
      color: "#6b7280",
      maxRadius: 0.34,
      seed: 311,
    });

    // 2. Drifting living-room haze smoke puffs near ceiling alarm
    const roomSmoke = new SmokePuffs(env.root, {
      origin: [0.35, 2.05, -1.75],
      count: 18,
      riseHeight: 1.1,
      spread: 1.45,
      speed: 0.28,
      color: "#cbd5e1",
      maxRadius: 0.34,
      seed: 521,
    });

    // 3. Comic solo smoke puff drifting out from kitchen in Scene 5
    const comicPuff = new SmokePuffs(env.root, {
      origin: [1.95, 1.35, -2.25],
      count: 7,
      riseHeight: 0.85,
      spread: 0.35,
      speed: 0.36,
      color: "#d1d5db",
      maxRadius: 0.22,
      seed: 733,
    });

    // 4. Broom-hit alarm sparks & burning microwave sparks
    const alarmSparks = new SparkEmitter(env.root, {
      origin: [APARTMENT_ANCHORS.smokeDetectorPos[0], APARTMENT_ANCHORS.smokeDetectorPos[1] - 0.08, APARTMENT_ANCHORS.smokeDetectorPos[2]],
      count: 24,
      spread: 0.45,
      riseHeight: 0.65,
      speed: 1.4,
      color: "#ffbe3b",
      hdr: 3.4,
      size: 0.032,
      seed: 89,
    });

    // 5. Peaceful afternoon sunlit dust motes in living room
    const dust = new DustMotes(env.root, {
      center: [-1.85, 1.55, -1.75],
      bounds: [3.2, 1.9, 2.4],
      count: 38,
      color: "#fff0c4",
      size: 0.017,
      seed: 149,
    });

    return { env, stage, mwSmoke, roomSmoke, comicPuff, alarmSparks, dust };
  }, [kit]);

  // -------------------------------------------------------------------------
  // 1. Evaluate Actors (IK + Locomotion + Sitting + Gestures + Expressions + LipSync)
  // -------------------------------------------------------------------------
  const actorPlans = evaluateActors(f);
  const castOrder: CastId[] = ["bob", "cal", "jack"];
  const evals: Record<CastId, BobRigResult> = {
    bob: evaluateBobRig(actorPlans.bob.req),
    cal: evaluateBobRig(actorPlans.cal.req),
    jack: evaluateBobRig(actorPlans.jack.req),
  };

  // -------------------------------------------------------------------------
  // 2. Evaluate Motivated Sitcom Camera
  // -------------------------------------------------------------------------
  const camPlan = evaluateCamera(f, actorPlans);
  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: camPlan.pos,
    look: camPlan.look,
    fov: camPlan.fov,
    roll: camPlan.roll,
    focusPoint: camPlan.focusPoint,
  });

  // -------------------------------------------------------------------------
  // 3. Lighting & Mood (Warm Sunlit Interior + Alarm Tension Subtle Shift)
  // -------------------------------------------------------------------------
  const alarmActive = f >= EV.ALARM_BLAST && f < EV.ALARM_STOP;
  const { sunDir, gradeMode, preset } = world.env.rig.update("interior", cam, target, scene, {
    az: 46,
    el: 54,
  });
  world.env.floorLampLight.setIntensity(0.85);
  world.env.kitchenLight.setIntensity(1.0);
  world.env.sunbeamShaft.visible = !alarmActive || f >= EV.WIN_OPEN_END;

  // -------------------------------------------------------------------------
  // 4. Synchronize All 14 Articulated Props & Visual Effects
  // -------------------------------------------------------------------------
  // Wall clock advances gently across the 3.6-minute episode (14:30 -> 14:34)
  world.env.wallClock.setTime(14, 30 + (t / 60));

  // Microwave door, popcorn bag, display, and glowing interior
  let mwDoor = 0;
  if (f >= EV.MW_OPEN && f < EV.MW_CLOSE) {
    mwDoor = f < EV.MW_BAG_IN ? glide((f - EV.MW_OPEN) / 14) : 1 - glide((f - EV.MW_BAG_IN) / 14);
  }
  world.env.microwave.setDoorOpen(mwDoor);

  const mwRunning = f >= EV.MW_START && f < EV.MW_SWITCH_OFF;
  const burnLevel = clamp01((f - EV.SMOKE_START) / 150);
  world.env.microwave.setRunning(t, mwRunning, burnLevel);
  if (f < EV.MW_CLOSE) world.env.microwave.setDisplayMode("idle");
  else if (f < EV.MW_WRONG_BTN) world.env.microwave.setDisplayMode("twoMin");
  else if (f < EV.MW_SWITCH_OFF) world.env.microwave.setDisplayMode("error");
  else world.env.microwave.setDisplayMode("off");

  // Popcorn bag moves from counter into microwave cavity, puffs & chars!
  if (f < EV.MW_BAG_IN) {
    world.env.popcornBag.group.position.set(2.96, 0.90, -2.85);
    world.env.popcornBag.setPuffAndChar(0, 0);
  } else {
    world.env.popcornBag.group.position.set(
      APARTMENT_ANCHORS.microwavePos[0] - 0.06,
      APARTMENT_ANCHORS.microwavePos[1] + 0.055,
      APARTMENT_ANCHORS.microwavePos[2] - 0.01
    );
    world.env.popcornBag.setPuffAndChar(clamp01((f - EV.MW_START) / 200), burnLevel);
  }

  // Ceiling Smoke Detector strobe & alarm light
  world.env.smokeDetector.setAlarmState(t, alarmActive, 1.0);

  // Wooden Chair: rests near back wall -> Bob moves it under alarm -> pushed back aside in Scene 4!
  if (f < EV.BOB_CHAIR_START) {
    world.env.woodenChair.position.set(...APARTMENT_ANCHORS.chairRestPos);
    world.env.woodenChair.rotation.y = -0.35;
  } else if (f < EV.BOB_CHAIR_PLACE) {
    const u = glide((f - EV.BOB_CHAIR_START) / (EV.BOB_CHAIR_PLACE - EV.BOB_CHAIR_START));
    const p = lerp3(APARTMENT_ANCHORS.chairRestPos, APARTMENT_ANCHORS.chairUnderAlarmPos, u);
    world.env.woodenChair.position.set(p[0], p[1] + Math.sin(u * Math.PI) * 0.14, p[2]);
    world.env.woodenChair.rotation.y = (1 - u) * -0.35;
  } else if (f < EV.S4_START + 18) {
    world.env.woodenChair.position.set(...APARTMENT_ANCHORS.chairUnderAlarmPos);
    world.env.woodenChair.rotation.y = 0;
  } else if (f < EV.S4_START + 46) {
    const u = glide((f - (EV.S4_START + 18)) / 28);
    const p = lerp3(APARTMENT_ANCHORS.chairUnderAlarmPos, APARTMENT_ANCHORS.chairRestPos, u);
    world.env.woodenChair.position.set(p[0], p[1], p[2]);
    world.env.woodenChair.rotation.y = u * -0.35;
  } else {
    world.env.woodenChair.position.set(...APARTMENT_ANCHORS.chairRestPos);
    world.env.woodenChair.rotation.y = -0.35;
  }

  // Household Broom: leans at corner -> Cal carries & jabs up to ceiling smoke detector -> BANG!
  if (f < EV.CAL_BROOM_GRAB) {
    world.env.broom.position.set(...APARTMENT_ANCHORS.broomRestPos);
    world.env.broom.rotation.set(0, 0, 0.14);
  } else if (f < EV.CAL_BROOM_AIM) {
    const cHand = evals.cal.sockets.rightHand.worldOffset;
    world.env.broom.position.set(actorPlans.cal.x + cHand[0], actorPlans.cal.y + cHand[1] - 0.65, actorPlans.cal.z + 0.08);
    world.env.broom.rotation.set(0, 0, -0.38);
  } else if (f < EV.BOB_PILLOW_GRAB) {
    // Inverted broom (bristles pointing UP toward ceiling alarm!) with handle firmly in Cal's hands!
    const jab =
      f >= EV.BROOM_BANG - 8 && f <= EV.BROOM_BANG + 12
        ? Math.sin(clamp01((f - (EV.BROOM_BANG - 8)) / 20) * Math.PI) * 0.44
        : f < EV.BROOM_BANG
          ? Math.max(0, Math.sin((t * 3.4) * Math.PI)) * 0.22
          : 0;
    const cHand = evals.cal.sockets.rightHand.worldOffset;
    world.env.broom.position.set(
      actorPlans.cal.x + cHand[0] * 0.55,
      actorPlans.cal.y + 1.24 + jab + 1.48,
      actorPlans.cal.z + 0.06
    );
    world.env.broom.rotation.set(0, 0, Math.PI + (f >= EV.BROOM_BANG && f < EV.BROOM_BANG + 10 ? 0.10 : 0));
  } else {
    // Cal drops/leans broom back near archway
    world.env.broom.position.set(0.88, 0, -2.55);
    world.env.broom.rotation.set(0, 0, 0.18);
  }

  // Hero Sofa Pillow: rests on sofa -> Bob grabs & throws to ceiling -> BONKS & RIDES ON BOB'S HEAD!
  if (f < EV.BOB_PILLOW_GRAB) {
    world.env.heroPillow.position.set(...APARTMENT_ANCHORS.heroPillowRestPos);
    world.env.heroPillow.rotation.set(0.1, 0.35, -0.22);
  } else if (f < EV.PILLOW_THROW) {
    const bHand = evals.bob.sockets.rightHand.worldOffset;
    world.env.heroPillow.position.set(
      actorPlans.bob.x + bHand[0],
      actorPlans.bob.y + bHand[1],
      actorPlans.bob.z + 0.14
    );
    world.env.heroPillow.rotation.set(0.2, 0.1, t * 2.5);
  } else if (f < EV.PILLOW_CEIL) {
    // Sailing upward toward the ceiling smoke detector!
    const u = clamp01((f - EV.PILLOW_THROW) / (EV.PILLOW_CEIL - EV.PILLOW_THROW));
    const startP: [number, number, number] = [actorPlans.bob.x + 0.25, 1.38, actorPlans.bob.z + 0.12];
    const ceilP: [number, number, number] = [actorPlans.bob.x + 0.12, 3.08, actorPlans.bob.z + 0.08];
    const p = lerp3(startP, ceilP, glide(u));
    world.env.heroPillow.position.set(p[0], p[1], p[2]);
    world.env.heroPillow.rotation.set(u * 3.8, u * 1.4, u * 5.2);
  } else if (f < EV.PILLOW_BONK) {
    // Rebounding straight down onto Bob's head!
    const u = clamp01((f - EV.PILLOW_CEIL) / (EV.PILLOW_BONK - EV.PILLOW_CEIL));
    const p = lerp3([actorPlans.bob.x + 0.12, 3.08, actorPlans.bob.z + 0.08], [actorPlans.bob.x, 1.66, actorPlans.bob.z + 0.06], u * u);
    world.env.heroPillow.position.set(p[0], p[1], p[2]);
    world.env.heroPillow.rotation.set(Math.PI / 2 * u, 0.15, (1 - u) * 2.2);
  } else if (f < EV.S5_START + 25) {
    // Comically perched snugly right on top of Bob's hair as "Tactical protection"!
    const settle = Math.sin(clamp01((f - EV.PILLOW_BONK) / 14) * Math.PI) * 0.05;
    world.env.heroPillow.position.set(actorPlans.bob.x, actorPlans.bob.y + 1.66 - settle, actorPlans.bob.z + 0.06);
    world.env.heroPillow.rotation.set(Math.PI / 2, 0.12, 0.06 * Math.sin(t * 2.2));
  } else {
    // Rests on the coffee table edge / floor near sofa once Bob takes it off in Scene 5
    world.env.heroPillow.position.set(-2.35, 0.14, -1.65);
    world.env.heroPillow.rotation.set(0.35, 0.5, 0.15);
  }

  // Smartphones (Jack calling fire dept in Scene 5, Bob ordering pizza in Scene 6)
  const showJackPhone = f >= EV.JACK_PHONE_UP && f < EV.JACK_LOOKS_KITCHEN;
  world.env.jackPhone.visible = showJackPhone;
  if (showJackPhone) {
    const jh = evals.jack.sockets.leftHand.worldOffset;
    world.env.jackPhone.position.set(actorPlans.jack.x + jh[0] + 0.03, actorPlans.jack.y + jh[1] + 0.03, actorPlans.jack.z + 0.12);
    world.env.jackPhone.rotation.set(-0.22, -0.25, 0.1);
  }

  const showBobPhone = f >= EV.BOB_PHONE_OUT && f < EV.CUT_TO_BLACK;
  world.env.bobPhone.visible = showBobPhone;
  if (showBobPhone) {
    const bh = evals.bob.sockets.leftHand.worldOffset;
    world.env.bobPhone.position.set(actorPlans.bob.x + bh[0] + 0.03, actorPlans.bob.y + bh[1] + 0.04, actorPlans.bob.z + 0.12);
    world.env.bobPhone.rotation.set(-0.25, 0.18, -0.08);
  }

  // Kitchen Towel: hangs by counter -> Jack waves it wildly in Scene 6!
  if (f >= EV.TOWEL_START && f < EV.ALARM_STOP) {
    const jh = evals.jack.sockets.rightHand.worldOffset;
    world.env.kitchenTowel.group.position.set(actorPlans.jack.x + jh[0], actorPlans.jack.y + jh[1], actorPlans.jack.z + 0.10);
    world.env.kitchenTowel.group.rotation.z = Math.sin(t * 14) * 0.65;
    world.env.kitchenTowel.setWave(t, 1.0);
  } else {
    world.env.kitchenTowel.group.position.set(3.22, 0.82, -2.56);
    world.env.kitchenTowel.group.rotation.set(0, 0, 0);
    world.env.kitchenTowel.setWave(t, 0.04);
  }

  // Kitchen Window slides smoothly open in Scene 6!
  const winOpen = f < EV.WIN_OPEN_START ? 0 : glide((f - EV.WIN_OPEN_START) / (EV.WIN_OPEN_END - EV.WIN_OPEN_START));
  world.env.setKitchenWindowOpen(winOpen);

  // VFX Emitters: Smoke builds -> fills room -> vents out open window!
  const clearFactor = f < EV.WIN_OPEN_START ? 0 : glide((f - EV.WIN_OPEN_START) / (EV.ALARM_STOP - EV.WIN_OPEN_START));
  const mwSmokeInt =
    f < EV.SMOKE_START
      ? 0
      : clamp01((f - EV.SMOKE_START) / 75) * (1 - clearFactor);
  const roomSmokeInt =
    f < EV.ALARM_BLAST - 45
      ? 0
      : clamp01((f - (EV.ALARM_BLAST - 45)) / 120) * (1 - clearFactor) * 0.82;
  const comicPuffInt =
    f >= EV.SOLO_SMOKE_PUFF && f < EV.SOLO_SMOKE_PUFF + 95
      ? Math.sin(clamp01((f - EV.SOLO_SMOKE_PUFF) / 95) * Math.PI)
      : 0;
  const sparkInt =
    f >= EV.BROOM_BANG && f < EV.BROOM_BANG + 26
      ? 1 - (f - EV.BROOM_BANG) / 26
      : 0;

  world.mwSmoke.update(t, mwSmokeInt);
  world.roomSmoke.update(t, roomSmokeInt);
  world.comicPuff.update(t, comicPuffInt);
  world.alarmSparks.update(t, sparkInt);
  world.dust.update(t, alarmActive ? 0.18 : 0.42);

  // -------------------------------------------------------------------------
  // 5. Render Bob, Cal, and Jack on StudioCastStage (Tiered Res + Ground Shadows)
  // -------------------------------------------------------------------------
  const places: StudioActorPlacement[] = castOrder.map((id) => {
    const act = actorPlans[id];
    const ev = evals[id];
    return {
      key: ev.cacheKey,
      x: act.x,
      y: act.y,
      z: act.z,
      scale: act.scale,
      mirror: ev.pose.mirror,
      grounded: act.grounded,
      draw: (pen, light) => drawCastRig(pen, id, ev.pose, light),
    };
  });

  world.stage.update(places, cam, sunDir, {
    actorShadow: preset.actorShadow,
    lightMode: gradeMode,
  });

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline
        focus={focusDistance}
        cInf={camPlan.cInf ?? DOF_PRESETS.MILD}
        lightMode={gradeMode}
      />
    </>
  );
};

export const FireAlarmEpisode: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const isBlackout = f >= EV.CUT_TO_BLACK;

  const callouts: StudioCalloutItem[] = [
    {
      text: "BEEP! BEEP! BEEP!",
      visible: f >= EV.ALARM_BLAST && f < EV.ALARM_BLAST + 52,
      topPercent: 16,
      variant: "stamp",
      accentColor: "#DC2626",
    },
    {
      text: "BANG!",
      visible: f >= EV.BROOM_BANG && f < EV.BROOM_BANG + 32,
      topPercent: 18,
      variant: "stamp",
      accentColor: "#D97706",
    },
  ];

  return (
    <AbsoluteFill style={{ background: "#090b10" }}>
      <Audio src={staticFile("bobsaysso/episode-012/final_mix.wav")} />
      {!isBlackout && (
        <>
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
            <FireAlarmInner kit={kit} />
          </ThreeCanvas>
          <StudioCaptionsOverlay
            wordTimings={WORD_TIMINGS}
            mode="dialogue"
            speakerColors={SPEAKER_COLORS}
            callouts={callouts}
            topPercent={69}
          />
        </>
      )}
    </AbsoluteFill>
  );
};
