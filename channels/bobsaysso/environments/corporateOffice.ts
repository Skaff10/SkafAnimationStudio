// Reusable 3D Corporate Office set for Bob Says So Episode 3 ("Rex the Office Intern").
import * as THREE from "three";
import { twoTone, TONE, CHAR } from "../../../apps/renderer/src/videos/bridge/shade";
import { ctex } from "../../../apps/renderer/src/videos/bridge/paint";
import { LIGHTS, LightPreset } from "../../../apps/renderer/src/videos/bridge/lights";

export type OfficeMood = "day" | "alarm" | "golden";

const ALARM_PRESET: LightPreset = {
  ...LIGHTS.day,
  az: 45,
  el: 40,
  lit: [1.35, 1.05, 1.05],
  shade: [0.35, 0.18, 0.24],
  lift: [0.08, 0.04, 0.05],
  charTint: [1.0, 0.92, 0.92],
  charShade: 0.84,
  charGrad: 0.08,
  bodyGrad: 0.20,
  sideTint: [1.0, 0.86, 0.86],
  top: "#450a0a",
  hor: "#991b1b",
  fog: "#7f1d1d",
  fogNear: 26,
  fogFar: 180,
  sunCol: "#fecaca",
  sunI: 1.9,
  sky: "#fca5a5",
  ground: "#475569",
  hemiI: 0.6,
};

const mat = (color: string, shininess = 0) =>
  shininess > 0
    ? twoTone(new THREE.MeshPhongMaterial({ color, specular: "#ffffff", shininess }), 0.25)
    : twoTone(new THREE.MeshLambertMaterial({ color }));

const carpetTex = () => {
  const t = ctex("officeCarpet", 512, 512, (g) => {
    g.fillStyle = "#64748b";
    g.fillRect(0, 0, 512, 512);
    const tones = ["#64748b", "#5c6c82", "#6d7d94", "#556478"];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        g.fillStyle = tones[(r * 3 + c * 5) % tones.length];
        g.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 5);
  return t;
};

export interface CorporateOfficeEnv {
  root: THREE.Group;
  alarmLight: THREE.PointLight;
  applyLighting: (
    mood: OfficeMood,
    camPos: THREE.Vector3,
    target: THREE.Vector3,
    scene: THREE.Scene,
    frame: number
  ) => void;
}

export function createCorporateOffice(): CorporateOfficeEnv {
  const root = new THREE.Group();

  // Carpet floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    twoTone(new THREE.MeshLambertMaterial({ map: carpetTex() }))
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Office walls with corporate blue stripe
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14, 4.2, 0.25), mat("#f1f5f9"));
  backWall.position.set(0, 2.1, -3.5);
  backWall.receiveShadow = true;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(14, 0.22, 0.28), mat("#2563eb"));
  stripe.position.set(0, 1.35, -3.48);
  root.add(backWall, stripe);

  // Red wall fire alarm strobe box
  const alarmBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.14), mat("#dc2626", 80));
  alarmBox.position.set(-1.6, 2.65, -3.32);
  root.add(alarmBox);

  // Background cubicle partition & desk
  const cubWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.35, 0.12), mat("#94a3b8"));
  cubWall.position.set(0, 0.675, -1.65);
  cubWall.castShadow = true;
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.85), mat("#d97706", 20));
  desk.position.set(0, 0.74, -1.05);
  desk.castShadow = true;
  desk.receiveShadow = true;
  const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.06), mat("#1e293b", 40));
  monitor.position.set(0, 1.05, -1.25);
  const monStand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.08), mat("#475569"));
  monStand.position.set(0, 0.84, -1.25);
  root.add(cubWall, desk, monitor, monStand);

  // Lights
  const sun = new THREE.DirectionalLight("#ffffff", 2.0);
  sun.position.set(4, 8, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 30;
  sun.shadow.camera.left = -7;
  sun.shadow.camera.right = 7;
  sun.shadow.camera.top = 7;
  sun.shadow.camera.bottom = -7;
  sun.shadow.bias = -0.0005;
  root.add(sun);

  const hemi = new THREE.HemisphereLight("#e2e8f0", "#64748b", 0.7);
  root.add(hemi);

  const alarmLight = new THREE.PointLight("#ef4444", 0, 16);
  alarmLight.position.set(-1.6, 2.6, -2.5);
  root.add(alarmLight);

  const applyLighting = (
    mood: OfficeMood,
    _camPos: THREE.Vector3,
    _target: THREE.Vector3,
    scene: THREE.Scene,
    frame: number
  ) => {
    const p = mood === "golden" ? LIGHTS.golden : mood === "alarm" ? ALARM_PRESET : LIGHTS.day;
    const azR = p.az * (Math.PI / 180);
    const elR = p.el * (Math.PI / 180);
    sun.position.set(
      Math.cos(elR) * Math.sin(azR) * 12,
      Math.sin(elR) * 12,
      Math.cos(elR) * Math.cos(azR) * 12
    );
    TONE.uLitCol.value.set(...p.lit);
    TONE.uShadeCol.value.set(...p.shade);
    TONE.uShadeLift.value.set(...p.lift);
    CHAR.uCharTint.value.set(...p.charTint);
    CHAR.uCharShade.value = p.charShade;
    CHAR.uGrad.value = p.charGrad;
    CHAR.uBodyGrad.value = p.bodyGrad;
    CHAR.uSideTint.value.set(...p.sideTint);

    sun.color.set(p.sunCol);
    sun.intensity = p.sunI;
    hemi.color.set(p.sky);
    hemi.groundColor.set(p.ground);
    hemi.intensity = p.hemiI;
    scene.background = new THREE.Color(p.hor);
    scene.fog = new THREE.Fog(p.fog, p.fogNear, p.fogFar);

    alarmLight.intensity = mood === "alarm" && Math.sin(frame * 0.55) > 0 ? 6.5 : 0;
  };

  return { root, alarmLight, applyLighting };
}
