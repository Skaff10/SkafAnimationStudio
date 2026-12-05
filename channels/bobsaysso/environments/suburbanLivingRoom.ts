// Reusable 3D Suburban Living Room & Hallway set for Bob Says So Episode 2 ("The One-Sock Hostage Siege").
import * as THREE from "three";
import { twoTone, untone, TONE, CHAR } from "../../../apps/renderer/src/videos/bridge/shade";
import { ctex } from "../../../apps/renderer/src/videos/bridge/paint";
import { LIGHTS, LOOK, LightPreset } from "../../../apps/renderer/src/videos/bridge/lights";
import { NOINK } from "../../../apps/renderer/src/videos/bridge/ink";
import { createTacticalVan } from "../props/siegeProps";

export type SiegeMood = "day" | "tactical" | "dusk";

const TACTICAL_PRESET: LightPreset = {
  ...LIGHTS.day,
  az: 42,
  el: 38,
  lit: [1.18, 1.24, 1.38],
  shade: [0.22, 0.26, 0.40],
  lift: [0.06, 0.08, 0.14],
  charTint: [0.95, 0.97, 1.0],
  charShade: 0.85,
  charGrad: 0.08,
  bodyGrad: 0.20,
  sideTint: [0.90, 0.94, 1.0],
  top: "#1e293b",
  hor: "#64748b",
  fog: "#334155",
  fogNear: 24,
  fogFar: 180,
  sunCol: "#e2e8f0",
  sunI: 2.0,
  sky: "#94a3b8",
  ground: "#475569",
  hemiI: 0.65,
};

const DUSK_PRESET: LightPreset = {
  ...LIGHTS.golden,
  az: 50,
  el: 22,
  lit: [1.45, 1.08, 0.78],
  shade: [0.28, 0.22, 0.36],
  lift: [0.08, 0.05, 0.06],
  charTint: [1.0, 0.90, 0.80],
  charShade: 0.82,
  charGrad: 0.10,
  bodyGrad: 0.24,
  sideTint: [1.0, 0.88, 0.74],
  top: "#4338ca",
  hor: "#fb923c",
  fog: "#fdba74",
  fogNear: 28,
  fogFar: 200,
  sunCol: "#ffb26b",
  sunI: 2.2,
  sky: "#fed7aa",
  ground: "#7c5c4a",
  hemiI: 0.58,
};

const mat = (color: string, shininess = 0) =>
  shininess > 0
    ? twoTone(new THREE.MeshPhongMaterial({ color, specular: "#ffe8cc", shininess }), 0.25)
    : twoTone(new THREE.MeshLambertMaterial({ color }));

const hardwoodTex = () => {
  const t = ctex("suburbanHardwood", 512, 512, (g) => {
    g.fillStyle = "#b88456";
    g.fillRect(0, 0, 512, 512);
    const tones = ["#c28d5e", "#ad794c", "#ba8556", "#a47145"];
    for (let r = 0; r < 8; r++) {
      g.fillStyle = tones[r % tones.length];
      g.fillRect(0, r * 64 + 2, 512, 60);
      g.fillStyle = "rgba(60, 35, 15, 0.22)";
      g.fillRect(0, r * 64, 512, 3);
      const splitX = ((r * 173) % 420) + 40;
      g.fillRect(splitX, r * 64, 3, 64);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  return t;
};

const familyPhotoTex = (idx: number) =>
  ctex(`familyPhoto_${idx}`, 256, 320, (g) => {
    g.fillStyle = ["#dbeafe", "#fef3c7", "#dcfce7", "#fce7f3"][idx % 4];
    g.fillRect(0, 0, 256, 320);
    // Simple cheerful family portrait silhouette
    g.fillStyle = "#334155";
    g.beginPath();
    g.arc(92, 128, 30, 0, Math.PI * 2);
    g.arc(164, 134, 28, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#f97316";
    g.beginPath();
    g.arc(128, 195, 22, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#475569";
    g.fillRect(58, 165, 68, 110);
    g.fillRect(132, 168, 64, 110);
  });

export interface SuburbanLivingRoomEnv {
  root: THREE.Group;
  couchFortress: THREE.Group;
  coffeeTable: THREE.Group;
  chopperBeam: THREE.Mesh;
  redBeacon: THREE.PointLight;
  blueBeacon: THREE.PointLight;
  applyLighting: (
    mood: SiegeMood,
    camPos: THREE.Vector3,
    target: THREE.Vector3,
    scene: THREE.Scene,
    frame: number
  ) => void;
}

export function createSuburbanLivingRoom(): SuburbanLivingRoomEnv {
  const root = new THREE.Group();

  // Hardwood floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    twoTone(new THREE.MeshLambertMaterial({ map: hardwoodTex() }))
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Woven living-room rug
  const rug = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.025, 4.4), mat("#dfd5c3"));
  rug.position.set(0, 0.012, 0.4);
  rug.receiveShadow = true;
  const rugBorder = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.028, 3.8), mat("#64748b"));
  rugBorder.position.set(0, 0.014, 0.4);
  rugBorder.receiveShadow = true;
  root.add(rug, rugBorder);

  // Back wall (with window opening) & Hallway side wall
  const wallMat = mat("#e8dfd1");
  const trimMat = mat("#f8fafc");

  const backWallLeft = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.2, 0.25), wallMat);
  backWallLeft.position.set(-4.9, 2.1, -3.4);
  const backWallRight = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.2, 0.25), wallMat);
  backWallRight.position.set(4.9, 2.1, -3.4);
  const backWallTop = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.1, 0.25), wallMat);
  backWallTop.position.set(0, 3.65, -3.4);
  const backWallBot = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.95, 0.25), wallMat);
  backWallBot.position.set(0, 0.475, -3.4);
  root.add(backWallLeft, backWallRight, backWallTop, backWallBot);

  // Window frame + Venetian blinds
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.12, 0.3), trimMat);
  winFrame.position.set(0, 0.96, -3.4);
  root.add(winFrame);
  for (let i = 0; i < 12; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.03, 0.14), mat("#f1f5f9"));
    slat.position.set(0, 1.12 + i * 0.17, -3.38);
    slat.rotation.x = 0.35;
    root.add(slat);
  }

  // Hallway right wall with framed family photos
  const hallWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.2, 12), wallMat);
  hallWall.position.set(5.2, 2.1, 1.2);
  hallWall.receiveShadow = true;
  root.add(hallWall);

  for (let i = 0; i < 4; i++) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.56), mat("#78350f"));
    frame.position.set(5.05, 2.15, -1.5 + i * 1.45);
    const pic = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.62),
      twoTone(new THREE.MeshLambertMaterial({ map: familyPhotoTex(i) }))
    );
    pic.rotation.y = -Math.PI / 2;
    pic.position.set(5.01, 2.15, -1.5 + i * 1.45);
    root.add(frame, pic);
  }

  // Exterior lawn & 2 SWAT tactical vans visible through the window
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(28, 18), mat("#2d4a35"));
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, -0.05, -11);
  root.add(lawn);

  const van1 = createTacticalVan();
  van1.position.set(-2.2, 0, -7.8);
  van1.rotation.y = 0.25;
  const van2 = createTacticalVan();
  van2.position.set(2.4, 0, -8.8);
  van2.rotation.y = -0.35;
  root.add(van1, van2);

  // Sweeping helicopter spotlight cone
  const beamMat = new THREE.MeshBasicMaterial({
    color: "#fef9c3",
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const chopperBeam = new THREE.Mesh(new THREE.ConeGeometry(1.7, 9.5, 18, 1, true), beamMat);
  chopperBeam.position.set(0, 3.6, -4.6);
  chopperBeam.rotation.x = Math.PI / 2.6;
  chopperBeam.layers.set(NOINK);
  root.add(chopperBeam);

  // Hero sectional couch fortress (angled slightly for strong silhouette)
  const couchFortress = new THREE.Group();
  const couchMat = mat("#475569");
  const cushionMat = mat("#64748b");
  const pillowA = mat("#f59e0b");
  const pillowB = mat("#dc2626");

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.42, 1.15), couchMat);
  base.position.set(0, 0.24, 0);
  base.castShadow = true;
  base.receiveShadow = true;

  const backRest = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 0.28), couchMat);
  backRest.position.set(0, 0.65, -0.44);
  backRest.castShadow = true;

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 1.15), couchMat);
  leftArm.position.set(-1.54, 0.52, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 1.15), couchMat);
  rightArm.position.set(1.54, 0.52, 0);

  // Stacked fort cushions on top of the backrest
  for (let i = -1; i <= 1; i++) {
    const cush = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 0.26), cushionMat);
    cush.position.set(i * 0.96, 1.06, -0.34);
    cush.rotation.z = i * 0.08;
    cush.castShadow = true;
    couchFortress.add(cush);
  }
  const fortPillow1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.22), pillowA);
  fortPillow1.position.set(-0.62, 1.25, -0.18);
  fortPillow1.rotation.set(-0.2, 0, 0.15);
  const fortPillow2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.22), pillowB);
  fortPillow2.position.set(0.65, 1.24, -0.18);
  fortPillow2.rotation.set(-0.2, 0, -0.14);

  couchFortress.add(base, backRest, leftArm, rightArm, fortPillow1, fortPillow2);
  couchFortress.position.set(-0.2, 0, -1.15);
  root.add(couchFortress);

  // Wooden coffee table in foreground
  const coffeeTable = new THREE.Group();
  const wood = mat("#78350f", 35);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.95), wood);
  top.position.y = 0.46;
  top.castShadow = true;
  top.receiveShadow = true;
  coffeeTable.add(top);
  for (const lx of [-0.82, 0.82]) {
    for (const lz of [-0.38, 0.38]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.08), wood);
      leg.position.set(lx, 0.22, lz);
      coffeeTable.add(leg);
    }
  }
  coffeeTable.position.set(-0.1, 0, 0.85);
  root.add(coffeeTable);

  // Lights
  const sun = new THREE.DirectionalLight("#ffffff", 2.0);
  sun.position.set(5, 8, 6);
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

  const hemi = new THREE.HemisphereLight("#cbd5e1", "#475569", 0.65);
  root.add(hemi);

  const redBeacon = new THREE.PointLight("#ef4444", 0, 14);
  redBeacon.position.set(-2.4, 2.2, -3.2);
  const blueBeacon = new THREE.PointLight("#3b82f6", 0, 14);
  blueBeacon.position.set(2.4, 2.2, -3.2);
  root.add(redBeacon, blueBeacon);

  const applyLighting = (
    mood: SiegeMood,
    camPos: THREE.Vector3,
    target: THREE.Vector3,
    scene: THREE.Scene,
    frame: number
  ) => {
    const p = mood === "dusk" ? DUSK_PRESET : mood === "tactical" ? TACTICAL_PRESET : LIGHTS.day;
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
    void camPos;
    void target;

    sun.color.set(p.sunCol);
    sun.intensity = p.sunI;
    hemi.color.set(p.sky);
    hemi.groundColor.set(p.ground);
    hemi.intensity = p.hemiI;
    scene.background = new THREE.Color(p.hor);
    scene.fog = new THREE.Fog(p.fog, p.fogNear, p.fogFar);

    // Tactical strobe & chopper beam sweep
    const tacticalOn = mood === "tactical";
    chopperBeam.visible = tacticalOn;
    if (tacticalOn) {
      const sweep = Math.sin(frame * 0.055);
      chopperBeam.position.x = sweep * 2.2;
      chopperBeam.rotation.z = sweep * 0.35;
      const pulse = Math.sin(frame * 0.35);
      redBeacon.intensity = pulse > 0 ? 4.5 : 0.4;
      blueBeacon.intensity = pulse <= 0 ? 4.5 : 0.4;
    } else {
      redBeacon.intensity = 0;
      blueBeacon.intensity = 0;
    }
    void untone;
    void LOOK;
  };

  return {
    root,
    couchFortress,
    coffeeTable,
    chopperBeam,
    redBeacon,
    blueBeacon,
    applyLighting,
  };
}
