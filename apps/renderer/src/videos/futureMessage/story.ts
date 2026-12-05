// Timeline & shot choreography for Bob Says So Episode 005 ("The Day Every Human Received a Message From the Future").
import {
  EPISODE_TIMINGS,
  WORD_TIMINGS,
} from "../../../../../channels/bobsaysso/episodes/episode-005/audio/audioData";
import {
  drawProtagonist,
  drawCommuter,
  drawOfficeWorker,
  drawCrowdCitizen,
  drawBreakingAnchor,
  drawNotificationBubble,
  type Viseme,
} from "../../../../../channels/bobsaysso/characters/futureCast";
import {
  type ModernCityEnv,
  type CityZone,
  type CityMood,
} from "../../../../../channels/bobsaysso/environments/modernCity";
import {
  type NightApartmentEnv,
  type ApartmentMood,
} from "../../../../../channels/bobsaysso/environments/nightApartment";
import {
  type HeroPhoneHandle,
  type TransmissionWavesHandle,
  type FloatingAlertsHandle,
} from "../../../../../channels/bobsaysso/props/futureProps";
import type { StudioCalloutItem } from "../../studio";

export const TOTAL_FRAMES = EPISODE_TIMINGS.total_frames;

export interface ActorPlacement {
  key: string;
  x: number;
  y: number;
  z: number;
  scale?: number;
  mirror?: boolean;
  roll?: number;
  size?: [number, number, number];
  draw: (ctx: CanvasRenderingContext2D) => void;
}

export interface FxPlacement {
  key: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  cw: number;
  ch: number;
  soft?: boolean;
  flat?: boolean;
  rot?: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

export interface ScenePose {
  envMode: "city" | "apartment";
  cityZone: CityZone;
  cityMood: CityMood;
  aptMood: ApartmentMood;
  gradeMode: "day" | "golden";
  bloomIntensity: number;
  enableInk: boolean;
  cInf: number;
  pulse: number;
  camPos: [number, number, number];
  camTarget: [number, number, number];
  fov: number;
  places: ActorPlacement[];
  fx: FxPlacement[];
  callouts: StudioCalloutItem[];
}

export interface FutureSceneRefs {
  city: ModernCityEnv;
  apartment: NightApartmentEnv;
  phone: HeroPhoneHandle;
  waves: TransmissionWavesHandle;
  alerts: FloatingAlertsHandle;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp01(t);
const ease = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const lerp3 = (
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const lidAt = (f: number, period = 105, offset = 0): number => {
  const m = (f + offset) % period;
  return m < 4 ? 1 : 0;
};

function mouthForSpeaker(f: number, speaker: string): Viseme {
  const active = WORD_TIMINGS.find(
    (w) => w.speaker === speaker && f >= w.startFrame && f <= w.endFrame
  );
  if (!active) return "closed";
  const phase = (f - active.startFrame) % 6;
  if (phase < 2) return "open";
  if (phase < 4) return "mid";
  return "o";
}

export function evaluateFrame(f: number, refs: FutureSceneRefs): ScenePose {
  const tSec = f / 30;
  const breath = Math.sin(tSec * 2.2) * 0.5 + 0.5;

  // Defaults
  let envMode: "city" | "apartment" = "city";
  let cityZone: CityZone = "street";
  let cityMood: CityMood = "midday";
  let aptMood: ApartmentMood = "isolated";
  let gradeMode: "day" | "golden" = "day";
  let bloomIntensity = 0.55;
  const enableInk = true;
  let cInf = 1.0;
  let pulse = 0;

  let camPos: [number, number, number] = [0, 2.0, 5.2];
  let camTarget: [number, number, number] = [0, 1.5, -1.5];
  let fov = 42;

  const places: ActorPlacement[] = [];
  const fx: FxPlacement[] = [];
  const callouts: StudioCalloutItem[] = [];

  refs.phone.root.visible = false;
  refs.waves.updateWaves(tSec, false, [0, 0, 0]);
  refs.alerts.updateAlerts(tSec, false);

  // =========================================================================
  // SHOT 01A (0..126): Midday Street -> 12:00 PM Simultaneous Activation
  // =========================================================================
  if (f < 127) {
    const activated = f >= 42;
    cityZone = "street";
    cityMood = activated ? "activation" : "midday";
    refs.city.setBillboardMode(activated ? "futureMsg" : "ads", f);

    const p = ease(f / 126);
    camPos = lerp3([0, 2.35, 6.6], [0, 1.95, 5.55], p);
    camTarget = lerp3([0, 1.8, -2.5], [0, 1.65, -1.0], p);

    const lookMood = activated ? "confused" : "calm";
    const commBlink = lidAt(f, 95, 10);
    const workBlink = lidAt(f, 110, 40);

    places.push(
      {
        key: `comm_s1a_${lookMood}_${commBlink}_${Math.round(breath * 4)}`,
        x: -0.72,
        y: 0.92,
        z: 0.25,
        scale: 0.96,
        draw: (c) =>
          drawCommuter(c, {
            mood: lookMood,
            blink: commBlink,
            breath,
            pose: activated ? "check_phone" : "stand",
            phoneAlert: activated ? "blue" : "none",
            screenGlow: activated ? 0.6 : 0.1,
            headTilt: activated ? -6 : 0,
          }),
      },
      {
        key: `work_s1a_${lookMood}_${workBlink}_${Math.round(breath * 4)}`,
        x: 0.74,
        y: 0.92,
        z: -0.25,
        scale: 0.94,
        mirror: true,
        draw: (c) =>
          drawOfficeWorker(c, {
            mood: lookMood,
            blink: workBlink,
            breath,
            pose: activated ? "check_phone" : "hold_phone",
            phoneAlert: activated ? "blue" : "none",
            screenGlow: activated ? 0.6 : 0.1,
            headTilt: activated ? 5 : 0,
          }),
      }
    );

    if (activated) {
      callouts.push({
        text: "12:00 PM · TOMORROW",
        topPercent: 12,
        visible: true,
        accentColor: "#38BDF8",
      });
    }
  }
  // =========================================================================
  // SHOT 01B (127..235): Office -> Global Devices Lit Up
  // =========================================================================
  else if (f < 235) {
    cityZone = "office";
    cityMood = "activation";
    refs.city.setBillboardMode("futureMsg", f);
    const p = ease((f - 127) / 108);
    camPos = lerp3([-1.1, 1.9, 2.8], [0.4, 1.75, 2.1], p);
    camTarget = lerp3([0, 1.45, -1.2], [0, 1.45, -1.3], p);
    const workBlink = lidAt(f, 90, 20);

    places.push({
      key: `work_s1b_${workBlink}_${Math.round(breath * 4)}`,
      x: 0.35,
      y: 0.92,
      z: -0.35,
      scale: 0.98,
      draw: (c) =>
        drawOfficeWorker(c, {
          mood: "confused",
          blink: workBlink,
          breath,
          pose: "check_phone",
          phoneAlert: "blue",
          screenGlow: 0.7,
          headTilt: -5,
        }),
    });

    fx.push({
      key: "fx_s1b_msg",
      x: -0.85,
      y: 2.35,
      z: -0.4,
      w: 1.55,
      h: 0.68,
      cw: 420,
      ch: 184,
      draw: (c) =>
        drawNotificationBubble(c, {
          title: "SENT: TOMORROW",
          subtitle: "12:00 PM · +24 HOURS",
          tone: "blue",
        }),
    });
  }
  // =========================================================================
  // SHOT 01C (235..360): Subway Car -> Commuter Laughs It Off ("Ha, cute prank...")
  // =========================================================================
  else if (f < 360) {
    cityZone = "subway";
    cityMood = "activation";
    refs.city.setBillboardMode("futureMsg", f);
    const p = ease((f - 235) / 125);
    camPos = lerp3([0.55, 1.88, 3.65], [0.15, 1.82, 2.95], p);
    camTarget = [0, 1.65, -0.5];

    const speaking = f >= 298 && f <= 355;
    const commMouth = mouthForSpeaker(f, "commuter");
    const commBlink = lidAt(f, 88, 12);
    const mood = speaking ? "amused" : "skeptical";

    places.push({
      key: `comm_s1c_${mood}_${commMouth}_${commBlink}_${Math.round(breath * 4)}`,
      x: 0.0,
      y: 0.92,
      z: -0.25,
      scale: 1.02,
      draw: (c) =>
        drawCommuter(c, {
          mood,
          mouth: commMouth,
          blink: commBlink,
          breath,
          pose: "hold_phone",
          phoneAlert: "blue",
          screenGlow: 0.55,
          headTilt: speaking ? 6 : -4,
        }),
    });
  }
  // =========================================================================
  // SHOT 02 (360..572): Next Day — Prediction Confirmed -> Personal Warnings
  // =========================================================================
  else if (f < 572) {
    cityZone = "street";
    cityMood = "overcastShock";
    const personalPhase = f >= 490;
    refs.city.setBillboardMode(personalPhase ? "flood" : "confirmed", f);
    const p = ease((f - 360) / 212);
    camPos = lerp3([0, 2.05, 5.8], [0, 1.92, 5.1], p);
    camTarget = [0, 1.72, -1.6];

    const commBlink = lidAt(f, 102, 5);
    const workBlink = lidAt(f, 96, 35);

    places.push(
      {
        key: `comm_s2_${personalPhase}_${commBlink}`,
        x: -0.72,
        y: 0.92,
        z: 0.2,
        scale: 0.95,
        draw: (c) =>
          drawCommuter(c, {
            mood: "shocked",
            blink: commBlink,
            breath,
            pose: personalPhase ? "panic" : "check_phone",
            phoneAlert: "red",
            sweat: true,
            shockLines: f >= 365 && f < 430,
            screenGlow: 0.65,
          }),
      },
      {
        key: `work_s2_${personalPhase}_${workBlink}`,
        x: 0.72,
        y: 0.92,
        z: 0.1,
        scale: 0.94,
        mirror: true,
        draw: (c) =>
          drawOfficeWorker(c, {
            mood: "horrified",
            blink: workBlink,
            breath,
            pose: "check_phone",
            phoneAlert: "red",
            sweat: true,
            screenGlow: 0.65,
          }),
      }
    );

    if (personalPhase) {
      fx.push(
        {
          key: "fx_s2_warn1",
          x: -0.68,
          y: 2.95,
          z: 0.25,
          w: 1.05,
          h: 0.44,
          cw: 420,
          ch: 180,
          draw: (c) =>
            drawNotificationBubble(c, {
              title: "DON'T BOARD TRAIN",
              subtitle: "PERSONAL · TOMORROW",
              tone: "red",
            }),
        },
        {
          key: "fx_s2_warn2",
          x: 0.68,
          y: 2.95,
          z: 0.15,
          w: 1.05,
          h: 0.44,
          cw: 420,
          ch: 180,
          draw: (c) =>
            drawNotificationBubble(c, {
              title: "PULL OVER NOW",
              subtitle: "PERSONAL · TOMORROW",
              tone: "red",
            }),
        }
      );
    }

    callouts.push({
      text: personalPhase ? "PERSONAL WARNINGS" : "EXACT TO THE SECOND",
      topPercent: 12,
      visible: true,
      accentColor: "#EF4444",
    });
  }
  // =========================================================================
  // SHOT 03 (572..910): Worldwide Panic + Emergency Broadcast Anchor
  // =========================================================================
  else if (f < 910) {
    const anchorBeat = f >= 788;
    cityZone = "street";
    cityMood = "panicChaos";
    refs.city.setBillboardMode("emergency", f);
    refs.alerts.updateAlerts(tSec, !anchorBeat);

    if (!anchorBeat) {
      const p = ease((f - 572) / 216);
      camPos = lerp3([-0.7, 2.05, 5.6], [0.7, 1.95, 4.7], p);
      camTarget = [0, 1.65, -1.2];

      for (const [idx, cx, cz, mir] of [
        [0, -1.65, 0.35, false],
        [1, -0.52, -0.4, false],
        [2, 0.58, 0.2, true],
        [3, 1.65, -0.3, true],
      ] as const) {
        const b = lidAt(f, 92, idx * 21);
        const shake = Math.sin(f * 0.4 + idx) * 2.5;
        places.push({
          key: `crowd_${idx}_${b}_${Math.round(shake)}`,
          x: cx,
          y: 0.92,
          z: cz,
          scale: 0.95,
          mirror: mir,
          draw: (c) =>
            drawCrowdCitizen(c, {
              variant: idx,
              mood: idx % 2 === 0 ? "horrified" : "shocked",
              blink: b,
              breath,
              pose: "panic",
              phoneAlert: "red",
              sweat: true,
              headTilt: shake,
              screenGlow: 0.75,
            }),
        });
      }

      callouts.push({
        text: "WORLDWIDE PANIC",
        topPercent: 16,
        visible: true,
        accentColor: "#EF4444",
      });
    } else {
      // Anchor Emergency Broadcast Beat (788..910)
      const p = ease((f - 788) / 122);
      camPos = lerp3([0, 1.95, 4.1], [0, 1.85, 3.3], p);
      camTarget = [0, 1.75, -0.5];
      const anchorMouth = mouthForSpeaker(f, "news_anchor");
      const anchorBlink = lidAt(f, 85, 8);

      places.push({
        key: `anchor_${anchorMouth}_${anchorBlink}_${Math.round(breath * 4)}`,
        x: 0,
        y: 0.92,
        z: -0.45,
        scale: 1.0,
        draw: (c) =>
          drawBreakingAnchor(c, {
            mood: "urgent",
            mouth: anchorMouth,
            blink: anchorBlink,
            breath,
            sweat: true,
          }),
      });

      fx.push({
        key: "fx_breaking_banner",
        x: 0,
        y: 2.95,
        z: -0.4,
        w: 1.72,
        h: 0.5,
        cw: 560,
        ch: 160,
        draw: (c) =>
          drawNotificationBubble(c, {
            title: "SOURCE UNKNOWN",
            subtitle: "EMERGENCY BROADCAST",
            tone: "red",
          }),
      });
    }
  }
  // =========================================================================
  // SHOT 04 (910..1094): Isolated Night Apartment -> "Do not send this message."
  // =========================================================================
  else if (f < 1094) {
    envMode = "apartment";
    aptMood = "isolated";
    refs.apartment.setScreenState("idle", f);
    bloomIntensity = 0.72;

    const closePhone = f >= 1030;
    const p = ease((f - 910) / 184);
    camPos = closePhone
      ? lerp3([0.1, 1.72, 2.3], [0.55, 1.56, 1.45], ease((f - 1030) / 64))
      : lerp3([-0.55, 1.85, 3.2], [0.1, 1.72, 2.3], p);
    camTarget = closePhone ? [0.68, 1.48, -0.15] : [0.0, 1.55, -0.75];

    const pBlink = lidAt(f, 98, 15);
    places.push({
      key: `protag_s4_${closePhone}_${pBlink}_${Math.round(breath * 4)}`,
      x: -0.28,
      y: 0.92,
      z: -0.55,
      scale: 0.98,
      draw: (c) =>
        drawProtagonist(c, {
          mood: closePhone ? "confused" : "calm",
          blink: pBlink,
          breath,
          pose: "check_phone",
          phoneAlert: "blue",
          screenGlow: 0.85,
          headTilt: closePhone ? -7 : -2,
        }),
    });

    // Hero 3D Phone visible clearly on right side of frame
    refs.phone.root.visible = true;
    refs.phone.root.position.set(0.68, 1.48, -0.15);
    refs.phone.root.rotation.set(-0.08, -0.25, 0.03);
    refs.phone.root.scale.setScalar(0.88);
    refs.phone.setScreen("doNotSend", 0, f);
  }
  // =========================================================================
  // SHOT 05 (1094..1343): Timestamp Reveal -> Violent Vibration & Transmission
  // =========================================================================
  else if (f < 1343) {
    envMode = "apartment";
    const transmitting = f >= 1200;
    aptMood = transmitting ? "redWarning" : "isolated";
    refs.apartment.setScreenState(transmitting ? "alert" : "idle", f);
    bloomIntensity = transmitting ? 0.92 : 0.75;
    pulse = transmitting ? 0.5 + 0.5 * Math.sin(f * 0.65) : 0;

    if (!transmitting) {
      // Macro push-in on Timestamp ("TOMORROW · 12:00 PM")
      const p = ease((f - 1094) / 106);
      camPos = lerp3([0.55, 1.56, 1.45], [0.58, 1.58, 0.92], p);
      camTarget = [0.68, 1.54, -0.15];
      refs.phone.root.visible = true;
      refs.phone.root.position.set(0.68, 1.48, -0.15);
      refs.phone.root.rotation.set(-0.04, -0.12, 0.0);
      refs.phone.root.scale.setScalar(0.95);
      refs.phone.setScreen("timestampZoom", 0, f);
    } else {
      // Violent phone vibration + horrified protagonist + blue signal rings erupting!
      const p = ease((f - 1200) / 143);
      camPos = lerp3([0.0, 1.72, 2.95], [0.0, 1.78, 3.45], p);
      camTarget = [0.0, 1.58, -0.3];

      const vibX = Math.sin(f * 2.4) * 0.03;
      const vibY = Math.cos(f * 2.9) * 0.02;
      refs.phone.root.visible = true;
      refs.phone.root.position.set(0.46 + vibX, 1.52 + vibY, -0.15);
      refs.phone.root.rotation.set(-0.06, -0.22, Math.sin(f * 2.1) * 0.08);
      refs.phone.root.scale.setScalar(0.74);
      refs.phone.setScreen("transmitting", p, f);

      refs.waves.updateWaves(tSec, true, [0.46, 1.52, -0.15], 3.4);

      const pBlink = lidAt(f, 120, 4);
      places.push({
        key: `protag_s5_${pBlink}_${Math.round(breath * 4)}`,
        x: -0.52,
        y: 0.92,
        z: -0.45,
        scale: 0.94,
        draw: (c) =>
          drawProtagonist(c, {
            mood: "horrified",
            blink: pBlink,
            breath,
            pose: "panic",
            phoneAlert: "red",
            sweat: true,
            shockLines: f >= 1205 && f < 1265,
            screenGlow: 0.95,
          }),
      });

      callouts.push({
        text: "AUTO-TRANSMITTING",
        topPercent: 12,
        visible: true,
        accentColor: "#EF4444",
      });
    }
  }
  // =========================================================================
  // SHOT 06 (1343..1568): Global Night Skyline Payoff — Causal Loop
  // =========================================================================
  else {
    envMode = "city";
    cityZone = "skyline";
    cityMood = "nightSkyline";
    bloomIntensity = 0.95;
    cInf = 0.7;

    const p = ease((f - 1343) / Math.max(1, TOTAL_FRAMES - 1343));
    refs.city.setSkylineWave(p, f);
    refs.waves.updateWaves(tSec, true, [0, 16.5, -12], 18);

    camPos = lerp3([0, 9.5, 4.5], [0, 13.5, 13.5], p);
    camTarget = [0, 11.5, -12];

    callouts.push({
      text: "THE LOOP BEGINS",
      topPercent: 16,
      visible: f >= 1455,
      accentColor: "#38BDF8",
    });
  }

  return {
    envMode,
    cityZone,
    cityMood,
    aptMood,
    gradeMode,
    bloomIntensity,
    enableInk,
    cInf,
    pulse,
    camPos,
    camTarget,
    fov,
    places,
    fx,
    callouts,
  };
}
