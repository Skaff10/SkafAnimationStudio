// Grounded Concrete Underground Parking Garage Environment for Bob Says So Episode 008 (Scene 6).
import * as THREE from "three";
import { twoTone, TONE, CHAR } from "../../../apps/renderer/src/videos/bridge/shade";
import { LIGHTS, LightPreset } from "../../../apps/renderer/src/videos/bridge/lights";
import { createWhiteDoor, type WhiteDoorHandle } from "./dreamField";

export type GarageSceneMood = "fluorescentMidnight";

const GARAGE_PRESET: LightPreset = {
  ...LIGHTS.day,
  az: 12,
  el: 42,
  lit: [0.95, 1.0, 1.04],
  shade: [0.16, 0.19, 0.24],
  lift: [0.05, 0.06, 0.08],
  charTint: [0.9, 0.94, 0.98],
  charShade: 0.78,
  charGrad: 0.1,
  bodyGrad: 0.22,
  sideTint: [0.85, 0.9, 0.96],
  top: "#0f172a",
  hor: "#1e293b",
  fog: "#0f141c",
  fogNear: 12,
  fogFar: 38,
  sunCol: "#e2e8f0",
  sunI: 1.35,
  sky: "#64748b",
  ground: "#1e293b",
  hemiI: 0.55,
};

function makeConcreteTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#525864";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3600; i++) {
    const x = (i * 89) % 512;
    const y = (i * 151 + Math.floor(i / 5) * 13) % 512;
    g.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.07)";
    g.fillRect(x, y, 3, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

export interface ParkingGarageEnv {
  root: THREE.Group;
  door: WhiteDoorHandle;
  setClockText: (txt: string) => void;
  applyLighting: (
    mood: GarageSceneMood,
    camPos: THREE.Vector3,
    target: THREE.Vector3,
    scene: THREE.Scene,
    f: number
  ) => void;
}

const mat = (color: string, shininess = 0) =>
  twoTone(new THREE.MeshLambertMaterial({ color }), shininess);

export function createParkingGarage(): ParkingGarageEnv {
  const root = new THREE.Group();

  const concreteTex = makeConcreteTexture();
  const floorMat = mat("#475569", 0.08);
  floorMat.map = concreteTex;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 36), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const wallMat = mat("#64748b", 0.04);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(32, 4.8, 0.4), wallMat);
  backWall.position.set(0, 2.4, -11);
  backWall.receiveShadow = true;
  root.add(backWall);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(32, 36), mat("#334155", 0.02));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.8, 0);
  root.add(ceiling);

  // Structural concrete pillars
  const pillarMat = mat("#57606f", 0.05);
  const stripeMat = mat("#eab308", 0.1);
  for (const px of [-5.2, 5.2]) {
    for (const pz of [-6.5, 1.5]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.8, 0.75), pillarMat);
      pillar.position.set(px, 2.4, pz);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.77, 0.22, 0.77), stripeMat);
      stripe.position.set(px, 1.05, pz);
      root.add(pillar, stripe);
    }
  }

  // Subtle painted parking bay lines on floor
  const lineMat = mat("#cbd5e1", 0.05);
  for (const lx of [-3.6, 3.6]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.01, 7.5), lineMat);
    line.position.set(lx, 0.01, -3.5);
    root.add(line);
  }

  // Overhead fluorescent light tubes
  const tubeMat = new THREE.MeshBasicMaterial({ color: "#f1f5f9" });
  const housingMat = mat("#1e293b", 0.2);
  for (const lz of [-5.5, -0.5, 4.5]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.26), housingMat);
    housing.position.set(0, 4.72, lz);
    const tube = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.18), tubeMat);
    tube.position.set(0, 4.66, lz);
    root.add(housing, tube);
  }

  // Digital wall clock (11:59 PM -> 12:00 AM)
  const clockCanvas = document.createElement("canvas");
  clockCanvas.width = 512;
  clockCanvas.height = 192;
  const clockCtx = clockCanvas.getContext("2d")!;
  const clockTex = new THREE.CanvasTexture(clockCanvas);
  let lastClockText = "";

  const setClockText = (txt: string) => {
    if (txt === lastClockText) return;
    lastClockText = txt;
    clockCtx.fillStyle = "#090d14";
    clockCtx.fillRect(0, 0, 512, 192);
    clockCtx.strokeStyle = "#334155";
    clockCtx.lineWidth = 8;
    clockCtx.strokeRect(6, 6, 500, 180);
    clockCtx.fillStyle = "#ef4444";
    clockCtx.font = "bold 92px monospace";
    clockCtx.textAlign = "center";
    clockCtx.textBaseline = "middle";
    clockCtx.fillText(txt, 256, 98);
    clockTex.needsUpdate = true;
  };
  setClockText("11:59 PM");

  const clockFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.58, 0.12), housingMat);
  clockFrame.position.set(-2.2, 2.75, -10.75);
  const clockFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.38, 0.48),
    new THREE.MeshBasicMaterial({ map: clockTex })
  );
  clockFace.position.set(-2.2, 2.75, -10.68);
  root.add(clockFrame, clockFace);

  // The exact same white door standing physically in the empty concrete space (no glow, no wall)
  const door = createWhiteDoor(0.0);
  door.root.position.set(0, 0, -2.5);
  door.setOpenAngle(0);
  door.setHandleVisible(true);
  root.add(door.root);

  const overheadSpot = new THREE.PointLight("#e2e8f0", 3.2, 18, 1.4);
  overheadSpot.position.set(0, 4.4, -2.0);
  overheadSpot.castShadow = true;

  const sun = new THREE.DirectionalLight("#e2e8f0", 1.2);
  sun.position.set(2, 6, 4);
  const hemi = new THREE.HemisphereLight("#64748b", "#1e293b", 0.55);
  root.add(overheadSpot, sun, hemi);

  let applied = false;

  return {
    root,
    door,
    setClockText,
    applyLighting: (_mood, _camPos, _target, scene, f) => {
      const p = GARAGE_PRESET;
      if (!applied) {
        applied = true;
        scene.background = new THREE.Color("#0f141c");
        scene.fog = new THREE.Fog("#0f141c", p.fogNear, p.fogFar);
        sun.color.set(p.sunCol);
        sun.intensity = p.sunI;
        hemi.color.set(p.sky);
        hemi.groundColor.set(p.ground);
        hemi.intensity = p.hemiI;
      }
      // Subtle realistic fluorescent hum flicker
      overheadSpot.intensity = 3.1 + Math.sin(f * 0.7) * 0.08;
      TONE.uLitCol.value.set(...p.lit);
      TONE.uShadeCol.value.set(...p.shade);
      TONE.uShadeLift.value.set(...p.lift);
      CHAR.uCharTint.value.set(...p.charTint);
      CHAR.uCharShade.value = p.charShade;
      CHAR.uGrad.value = p.charGrad;
      CHAR.uBodyGrad.value = p.bodyGrad;
      CHAR.uSideTint.value.set(...p.sideTint);
    },
  };
}
