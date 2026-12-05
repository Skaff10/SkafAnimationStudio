// Shared Dream Field & Iconic White Door for Bob Says So Episode 008 ("Shared White Door Dream").
import * as THREE from "three";
import { twoTone, TONE, CHAR } from "../../../apps/renderer/src/videos/bridge/shade";
import { LIGHTS, LightPreset } from "../../../apps/renderer/src/videos/bridge/lights";

export type DreamFieldMood = "night1" | "night2" | "night3";

const DREAM_PRESETS: Record<DreamFieldMood, LightPreset> = {
  night1: {
    ...LIGHTS.day,
    az: -15,
    el: 48,
    lit: [1.1, 1.12, 1.18],
    shade: [0.06, 0.07, 0.1],
    lift: [0.02, 0.02, 0.04],
    charTint: [0.92, 0.94, 0.98],
    charShade: 0.72,
    charGrad: 0.12,
    bodyGrad: 0.25,
    sideTint: [0.82, 0.86, 0.95],
    top: "#000000",
    hor: "#030406",
    fog: "#000000",
    fogNear: 18,
    fogFar: 68,
    sunCol: "#ffffff",
    sunI: 1.45,
    sky: "#141820",
    ground: "#030406",
    hemiI: 0.32,
  },
  night2: {
    ...LIGHTS.day,
    az: -12,
    el: 44,
    lit: [1.05, 1.08, 1.16],
    shade: [0.05, 0.06, 0.09],
    lift: [0.01, 0.02, 0.03],
    charTint: [0.88, 0.92, 0.98],
    charShade: 0.7,
    charGrad: 0.12,
    bodyGrad: 0.26,
    sideTint: [0.78, 0.84, 0.94],
    top: "#000000",
    hor: "#020305",
    fog: "#000000",
    fogNear: 16,
    fogFar: 62,
    sunCol: "#f8fafc",
    sunI: 1.38,
    sky: "#0f172a",
    ground: "#020305",
    hemiI: 0.28,
  },
  night3: {
    ...LIGHTS.day,
    az: -10,
    el: 40,
    lit: [1.0, 1.04, 1.14],
    shade: [0.03, 0.04, 0.07],
    lift: [0.01, 0.01, 0.02],
    charTint: [0.84, 0.88, 0.96],
    charShade: 0.66,
    charGrad: 0.14,
    bodyGrad: 0.28,
    sideTint: [0.74, 0.8, 0.92],
    top: "#000000",
    hor: "#010102",
    fog: "#000000",
    fogNear: 14,
    fogFar: 54,
    sunCol: "#f1f5f9",
    sunI: 1.32,
    sky: "#090d16",
    ground: "#010102",
    hemiI: 0.24,
  },
};

export interface WhiteDoorHandle {
  root: THREE.Group;
  doorPivot: THREE.Group;
  handleMesh: THREE.Mesh;
  setOpenAngle: (rad: number) => void;
  setHandleVisible: (visible: boolean) => void;
}

/**
 * Creates the iconic standalone white door with identical proportions,
 * crisp white finish, and recessed panel bevels for both dream and real-world scenes.
 */
export function createWhiteDoor(emissiveLift = 0.0): WhiteDoorHandle {
  const root = new THREE.Group();

  const whiteMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.42,
    metalness: 0.04,
    emissive: new THREE.Color("#ffffff"),
    emissiveIntensity: emissiveLift,
  });

  const panelAccentMat = new THREE.MeshStandardMaterial({
    color: "#e2e8f0",
    roughness: 0.5,
    metalness: 0.04,
    emissive: new THREE.Color("#f8fafc"),
    emissiveIntensity: emissiveLift * 0.7,
  });

  // Self-contained freestanding thin white frame (no surrounding wall)
  const W = 0.98;
  const H = 2.22;
  const T = 0.09;
  const frameThick = 0.045;

  const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(frameThick, H, T + 0.02), whiteMat);
  leftJamb.position.set(-W / 2 - frameThick / 2, H / 2, 0);
  leftJamb.castShadow = true;
  leftJamb.receiveShadow = true;

  const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(frameThick, H, T + 0.02), whiteMat);
  rightJamb.position.set(W / 2 + frameThick / 2, H / 2, 0);
  rightJamb.castShadow = true;
  rightJamb.receiveShadow = true;

  const topHeader = new THREE.Mesh(new THREE.BoxGeometry(W + frameThick * 2, frameThick, T + 0.02), whiteMat);
  topHeader.position.set(0, H + frameThick / 2, 0);
  topHeader.castShadow = true;
  topHeader.receiveShadow = true;

  root.add(leftJamb, rightJamb, topHeader);

  // Door leaf pivoted on left jamb
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-W / 2, 0, 0);
  root.add(doorPivot);

  const leaf = new THREE.Mesh(new THREE.BoxGeometry(W, H, T * 0.72), whiteMat);
  leaf.position.set(W / 2, H / 2, 0);
  leaf.castShadow = true;
  leaf.receiveShadow = true;
  doorPivot.add(leaf);

  // Subtle recessed architectural panels on front and back
  for (const zSign of [1, -1]) {
    const upperPanel = new THREE.Mesh(new THREE.BoxGeometry(W * 0.66, H * 0.34, 0.014), panelAccentMat);
    upperPanel.position.set(W / 2, H * 0.68, zSign * (T * 0.36));
    const lowerPanel = new THREE.Mesh(new THREE.BoxGeometry(W * 0.66, H * 0.34, 0.014), panelAccentMat);
    lowerPanel.position.set(W / 2, H * 0.25, zSign * (T * 0.36));
    doorPivot.add(upperPanel, lowerPanel);
  }

  // Minimalist white-silver handle (hidden from distance in Night 1)
  const handleMat = new THREE.MeshStandardMaterial({
    color: "#cbd5e1",
    roughness: 0.35,
    metalness: 0.4,
  });
  const handleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.06), handleMat);
  handleMesh.position.set(W - 0.11, H * 0.46, T * 0.45);
  doorPivot.add(handleMesh);

  return {
    root,
    doorPivot,
    handleMesh,
    setOpenAngle: (rad: number) => {
      // Negative Y rotation swings the right edge inward/away from the viewer
      doorPivot.rotation.y = -rad;
    },
    setHandleVisible: (visible: boolean) => {
      handleMesh.visible = visible;
    },
  };
}

function makeSubtleGroundTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#2b303a";
  g.fillRect(0, 0, 512, 512);

  // Subtle organic ground grain / soil texture
  for (let i = 0; i < 4200; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137 + Math.floor(i / 7) * 19) % 512;
    const shade = i % 3 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.08)";
    g.fillStyle = shade;
    g.fillRect(x, y, 2 + (i % 3), 2 + ((i * 3) % 2));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  return tex;
}

export interface DreamFieldState {
  doorOpenAngle: number;
  figureVisible: boolean;
  figureShift: number;
  hasHandle: boolean;
}

export interface DreamFieldEnv {
  root: THREE.Group;
  door: WhiteDoorHandle;
  setState: (s: DreamFieldState) => void;
  applyLighting: (
    mood: DreamFieldMood,
    camPos: THREE.Vector3,
    target: THREE.Vector3,
    scene: THREE.Scene,
    f: number
  ) => void;
}

export function createDreamField(): DreamFieldEnv {
  const root = new THREE.Group();

  // Endless dark gray textured field
  const groundTex = makeSubtleGroundTexture();
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    color: "#333945",
    roughness: 0.96,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // The single white door in the exact center (brightest object in the scene)
  const door = createWhiteDoor(0.28);
  door.root.position.set(0, 0, 0);
  root.add(door.root);

  // Pure black void backdrop directly behind the doorway opening
  const voidMat = new THREE.MeshBasicMaterial({ color: "#000000" });
  const voidBox = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.2, 0.02), voidMat);
  voidBox.position.set(0, 1.1, -0.04);
  root.add(voidBox);

  // Night 3: Tall, completely featureless black human silhouette standing behind the gap
  const figureGroup = new THREE.Group();
  figureGroup.position.set(0.18, 0, -0.45);
  const blackSilMat = new THREE.MeshBasicMaterial({ color: "#020204" });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.82, 6, 12), blackSilMat);
  torso.position.set(0, 1.18, 0);
  torso.scale.set(1.0, 1.0, 0.55);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 16), blackSilMat);
  head.position.set(0, 1.84, 0);
  head.scale.set(0.88, 1.12, 0.92);

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 0.16), blackSilMat);
  legs.position.set(0, 0.42, 0);

  figureGroup.add(torso, head, legs);
  figureGroup.visible = false;
  root.add(figureGroup);

  // Key spotlight illuminating the white door cleanly against the darkness
  const doorSpot = new THREE.SpotLight("#ffffff", 4.5, 22, Math.PI / 4.5, 0.55, 1.2);
  doorSpot.position.set(0.6, 4.5, 5.2);
  doorSpot.target.position.set(0, 1.1, 0);
  doorSpot.castShadow = true;
  root.add(doorSpot, doorSpot.target);

  const sun = new THREE.DirectionalLight("#ffffff", 1.2);
  const hemi = new THREE.HemisphereLight("#1e293b", "#020305", 0.3);
  root.add(sun, hemi);

  let lastMood: DreamFieldMood | null = null;

  return {
    root,
    door,
    setState: (s) => {
      door.setOpenAngle(s.doorOpenAngle);
      door.setHandleVisible(s.hasHandle);
      figureGroup.visible = s.figureVisible;
      // Subtle eerie shift of head & shoulder toward the gap
      figureGroup.position.x = 0.34 - s.figureShift * 0.12;
      head.rotation.y = -s.figureShift * 0.28;
      torso.rotation.y = -s.figureShift * 0.16;
    },
    applyLighting: (mood, _camPos, _target, scene) => {
      const p = DREAM_PRESETS[mood];
      if (lastMood !== mood) {
        lastMood = mood;
        scene.background = new THREE.Color("#000000");
        scene.fog = new THREE.Fog("#000000", p.fogNear, p.fogFar);
        sun.color.set(p.sunCol);
        sun.intensity = p.sunI;
        hemi.color.set(p.sky);
        hemi.groundColor.set(p.ground);
        hemi.intensity = p.hemiI;
      }
      TONE.uLitCol.value.set(...p.lit);
      TONE.uShadeCol.value.set(...p.shade);
      TONE.uShadeLift.value.set(...p.lift);
      CHAR.uCharTint.value.set(...p.charTint);
      CHAR.uCharShade.value = p.charShade;
      CHAR.uGrad.value = p.charGrad;
      CHAR.uBodyGrad.value = p.bodyGrad;
      CHAR.uSideTint.value.set(...p.sideTint);
      void twoTone;
    },
  };
}
