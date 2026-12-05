// Isolated Night Apartment Environment for Bob Says So Episode 005 ("The Day Every Human Received a Message From the Future").
import * as THREE from "three";
import { twoTone, TONE, CHAR } from "../../../apps/renderer/src/videos/bridge/shade";
import { LIGHTS, LightPreset } from "../../../apps/renderer/src/videos/bridge/lights";

export type ApartmentMood = "isolated" | "redWarning" | "surge";

const APT_PRESETS: Record<ApartmentMood, LightPreset> = {
  isolated: {
    ...LIGHTS.day,
    az: -20,
    el: 32,
    lit: [0.76, 1.06, 1.48],
    shade: [0.08, 0.12, 0.24],
    lift: [0.02, 0.04, 0.1],
    charTint: [0.78, 0.92, 1.08],
    charShade: 0.78,
    charGrad: 0.09,
    bodyGrad: 0.22,
    sideTint: [0.72, 0.88, 1.06],
    top: "#020617",
    hor: "#0f172a",
    fog: "#020617",
    fogNear: 12,
    fogFar: 42,
    sunCol: "#38bdf8",
    sunI: 1.25,
    sky: "#1e3a8a",
    ground: "#020617",
    hemiI: 0.42,
  },
  redWarning: {
    ...LIGHTS.day,
    az: 18,
    el: 30,
    lit: [1.18, 0.82, 1.12],
    shade: [0.16, 0.08, 0.18],
    lift: [0.05, 0.02, 0.07],
    charTint: [0.94, 0.84, 0.96],
    charShade: 0.78,
    charGrad: 0.1,
    bodyGrad: 0.24,
    sideTint: [1.05, 0.74, 0.82],
    top: "#090617",
    hor: "#2d0a1a",
    fog: "#090617",
    fogNear: 10,
    fogFar: 38,
    sunCol: "#7dd3fc",
    sunI: 1.3,
    sky: "#1e3a8a",
    ground: "#090617",
    hemiI: 0.45,
  },
  surge: {
    ...LIGHTS.day,
    az: 0,
    el: 26,
    lit: [0.88, 1.28, 1.65],
    shade: [0.1, 0.18, 0.34],
    lift: [0.04, 0.09, 0.18],
    charTint: [0.82, 0.96, 1.12],
    charShade: 0.8,
    charGrad: 0.09,
    bodyGrad: 0.22,
    sideTint: [0.78, 0.94, 1.12],
    top: "#082f49",
    hor: "#0c4a6e",
    fog: "#082f49",
    fogNear: 10,
    fogFar: 40,
    sunCol: "#38bdf8",
    sunI: 1.85,
    sky: "#38bdf8",
    ground: "#020617",
    hemiI: 0.62,
  },
};

const mat = (color: string, shininess = 0) =>
  shininess > 0
    ? twoTone(new THREE.MeshPhongMaterial({ color, specular: "#ffffff", shininess }), 0.28)
    : twoTone(new THREE.MeshLambertMaterial({ color }));

export interface NightApartmentEnv {
  root: THREE.Group;
  setScreenState: (state: "idle" | "alert" | "flood", frame: number) => void;
  applyLighting: (
    mood: ApartmentMood,
    camPos: THREE.Vector3,
    target: THREE.Vector3,
    scene: THREE.Scene,
    frame: number,
    pulse?: number
  ) => void;
}

export function createNightApartment(): NightApartmentEnv {
  const root = new THREE.Group();

  const sun = new THREE.DirectionalLight("#38bdf8", 1.25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const hemi = new THREE.HemisphereLight("#1e3a8a", "#020617", 0.45);
  const screenGlow = new THREE.PointLight("#38bdf8", 3.5, 10, 1.5);
  screenGlow.position.set(0, 1.8, -0.8);
  const redPulse = new THREE.PointLight("#ef4444", 0, 10, 1.5);
  redPulse.position.set(0.4, 1.6, 0.4);
  root.add(sun, hemi, screenGlow, redPulse);

  // Floor & walls
  const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 10), mat("#1e293b"));
  floor.position.y = -0.1;
  floor.receiveShadow = true;

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 6.5, 0.25), mat("#0f172a"));
  backWall.position.set(0, 3.25, -3.5);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 6.5, 10), mat("#1e293b"));
  leftWall.position.set(-4.5, 3.25, 0);

  // Night city window with distant glowing skyline
  const winBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 2.8),
    new THREE.MeshBasicMaterial({ color: "#08203e" })
  );
  winBackdrop.position.set(-1.3, 3.0, -3.36);

  // Distant towers visible through window
  for (const [bx, bh, bw] of [
    [-2.4, 1.8, 0.55],
    [-1.6, 2.3, 0.6],
    [-0.7, 1.6, 0.5],
    [0.0, 2.1, 0.55],
  ]) {
    const b = new THREE.Mesh(
      new THREE.PlaneGeometry(bw, bh),
      new THREE.MeshBasicMaterial({ color: "#020617" })
    );
    b.position.set(bx, 1.6 + bh / 2, -3.34);
    root.add(b);
  }

  // Window frame mullions
  const frameMat = mat("#334155");
  for (const fx of [-3.1, -1.3, 0.5]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.9, 0.14), frameMat);
    bar.position.set(fx, 3.0, -3.3);
    root.add(bar);
  }
  for (const fy of [1.55, 3.0, 4.45]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.1, 0.14), frameMat);
    bar.position.set(-1.3, fy, -3.3);
    root.add(bar);
  }

  // Desk & Dual Monitors
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 1.45), mat("#334155"));
  deskTop.position.set(0, 1.0, -1.55);
  deskTop.receiveShadow = true;

  const scrCanvas = document.createElement("canvas");
  scrCanvas.width = 512;
  scrCanvas.height = 320;
  const scrCtx = scrCanvas.getContext("2d")!;
  const scrTex = new THREE.CanvasTexture(scrCanvas);
  scrTex.colorSpace = THREE.SRGBColorSpace;
  const scrMat = new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false });

  for (const [mx, my, mz, ry] of [
    [-0.7, 1.62, -1.9, 0.15],
    [0.72, 1.62, -1.9, -0.15],
  ]) {
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.78, 0.06), mat("#020617"));
    bezel.position.set(mx, my, mz);
    bezel.rotation.y = ry;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.68), scrMat);
    scr.position.set(mx, my, mz + 0.036);
    scr.rotation.y = ry;
    root.add(bezel, scr);
  }

  // Desk lamp & coffee mug
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.18, 12), mat("#e2e8f0"));
  mug.position.set(-1.25, 1.16, -1.25);

  root.add(floor, backWall, leftWall, winBackdrop, deskTop, mug);

  let lastKey = "";
  const setScreenState = (state: "idle" | "alert" | "flood", frame: number) => {
    const blink = Math.floor(frame / 8) % 2 === 0;
    const key = `${state}|${blink ? 1 : 0}`;
    if (key === lastKey) return;
    lastKey = key;

    scrCtx.fillStyle = state === "alert" ? "#2d0a1a" : "#061428";
    scrCtx.fillRect(0, 0, 512, 320);
    scrCtx.strokeStyle = state === "alert" && blink ? "#ef4444" : "#38bdf8";
    scrCtx.lineWidth = 10;
    scrCtx.strokeRect(8, 8, 496, 304);

    scrCtx.textAlign = "center";
    if (state === "idle") {
      scrCtx.fillStyle = "#7dd3fc";
      scrCtx.font = "900 28px 'Arial Black', sans-serif";
      scrCtx.fillText("1 NEW MESSAGE · TOMORROW", 256, 130);
      scrCtx.fillStyle = "#ffffff";
      scrCtx.font = "bold 24px 'Segoe UI', sans-serif";
      scrCtx.fillText("WAITING FOR INPUT...", 256, 195);
    } else if (state === "alert") {
      scrCtx.fillStyle = "#ef4444";
      scrCtx.font = "900 32px 'Arial Black', sans-serif";
      scrCtx.fillText("OUTBOUND SIGNAL ACTIVE", 256, 130);
      scrCtx.fillStyle = "#fecaca";
      scrCtx.font = "900 26px 'Arial Black', sans-serif";
      scrCtx.fillText("DO NOT SEND THIS MESSAGE", 256, 195);
    } else {
      scrCtx.fillStyle = "#38bdf8";
      scrCtx.font = "900 32px 'Arial Black', sans-serif";
      scrCtx.fillText("TRANSMITTING GLOBALLY", 256, 125);
      scrCtx.fillStyle = "#ffffff";
      scrCtx.font = "900 26px 'Arial Black', sans-serif";
      scrCtx.fillText("7,900,000,000 DEVICES", 256, 195);
    }
    scrTex.needsUpdate = true;
  };

  const applyLighting = (
    mood: ApartmentMood,
    camPos: THREE.Vector3,
    target: THREE.Vector3,
    scene: THREE.Scene,
    frame: number,
    pulse = 0
  ) => {
    const p = APT_PRESETS[mood];
    TONE.uLitCol.value.set(...p.lit);
    TONE.uShadeCol.value.set(...p.shade);
    TONE.uShadeLift.value.set(...p.lift);
    CHAR.uCharTint.value.set(...p.charTint);
    CHAR.uCharShade.value = p.charShade;
    CHAR.uGrad.value = p.charGrad;
    CHAR.uBodyGrad.value = p.bodyGrad;
    CHAR.uSideTint.value.set(...p.sideTint);
    void camPos;

    scene.background = new THREE.Color(p.top);
    scene.fog = new THREE.Fog(p.fog, p.fogNear, p.fogFar);

    const az = (p.az * Math.PI) / 180;
    const el = (p.el * Math.PI) / 180;
    sun.position.set(
      target.x + Math.cos(el) * Math.sin(az) * 14,
      target.y + Math.sin(el) * 14,
      target.z + Math.cos(el) * Math.cos(az) * 14
    );
    sun.target.position.copy(target);
    sun.target.updateMatrixWorld();
    sun.color.set(p.sunCol);
    sun.intensity = p.sunI;

    hemi.color.set(p.sky);
    hemi.groundColor.set(p.ground);
    hemi.intensity = p.hemiI;

    screenGlow.intensity = mood === "surge" ? 5.2 : 3.5;
    redPulse.intensity = mood === "redWarning" ? 3.5 * (0.5 + 0.5 * Math.sin(frame * 0.5)) : pulse * 2.8;
  };

  return { root, setScreenState, applyLighting };
}
