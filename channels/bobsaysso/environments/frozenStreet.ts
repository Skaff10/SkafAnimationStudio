// Reusable 3D Rain-Slicked Frozen City Street & Sidewalk Cafe for Bob Says So Episode 006.
// Strict metric scale: 1 Three.js unit = 1 meter (calibrated to a 1.72 m scientist billboard).
import * as THREE from "three";
import { twoTone, TONE, CHAR } from "../../../apps/renderer/src/videos/bridge/shade";
import { ctex } from "../../../apps/renderer/src/videos/bridge/paint";
import { LIGHTS, LightPreset } from "../../../apps/renderer/src/videos/bridge/lights";
import { NOINK } from "../../../apps/renderer/src/videos/bridge/ink";
import { createFrozenSteamCluster } from "../props/timeMachineProps";

export type FrozenStreetMood = "frozenOvercast" | "frozenWonder" | "frozenDesolate";

const STREET_PRESETS: Record<FrozenStreetMood, LightPreset> = {
  frozenOvercast: {
    ...LIGHTS.day,
    az: 28,
    el: 46,
    lit: [1.06, 1.18, 1.36],
    shade: [0.22, 0.28, 0.44],
    lift: [0.05, 0.08, 0.13],
    charTint: [0.92, 0.96, 1.04],
    charShade: 0.84,
    charGrad: 0.07,
    bodyGrad: 0.19,
    sideTint: [0.85, 0.92, 1.02],
    top: "#475569",
    hor: "#94a3b8",
    fog: "#64748b",
    fogNear: 16,
    fogFar: 75,
    sunCol: "#f0f9ff",
    sunI: 1.95,
    sky: "#cbd5e1",
    ground: "#475569",
    hemiI: 0.78,
  },
  frozenWonder: {
    ...LIGHTS.day,
    az: 32,
    el: 50,
    lit: [1.14, 1.28, 1.44],
    shade: [0.24, 0.30, 0.46],
    lift: [0.06, 0.09, 0.15],
    charTint: [0.95, 0.98, 1.05],
    charShade: 0.85,
    charGrad: 0.07,
    bodyGrad: 0.18,
    sideTint: [0.88, 0.95, 1.04],
    top: "#3b526b",
    hor: "#7ca1bd",
    fog: "#64748b",
    fogNear: 15,
    fogFar: 72,
    sunCol: "#f0f9ff",
    sunI: 1.9,
    sky: "#bae6fd",
    ground: "#475569",
    hemiI: 0.72,
  },
  frozenDesolate: {
    ...LIGHTS.day,
    az: 18,
    el: 34,
    lit: [0.82, 0.94, 1.18],
    shade: [0.14, 0.18, 0.32],
    lift: [0.03, 0.05, 0.10],
    charTint: [0.84, 0.90, 1.02],
    charShade: 0.80,
    charGrad: 0.08,
    bodyGrad: 0.20,
    sideTint: [0.76, 0.84, 0.98],
    top: "#0f172a",
    hor: "#1e293b",
    fog: "#1e293b",
    fogNear: 12,
    fogFar: 58,
    sunCol: "#94a3b8",
    sunI: 1.35,
    sky: "#64748b",
    ground: "#1e293b",
    hemiI: 0.52,
  },
};

const mat = (color: string, shininess = 0) =>
  shininess > 0
    ? twoTone(new THREE.MeshPhongMaterial({ color, specular: "#ffffff", shininess }), 0.25)
    : twoTone(new THREE.MeshLambertMaterial({ color }));

export interface FrozenStreetEnv {
  root: THREE.Group;
  applyLighting: (
    mood: FrozenStreetMood,
    camPos: THREE.Vector3,
    target: THREE.Vector3,
    scene: THREE.Scene,
    frame: number
  ) => void;
}

export function createFrozenStreet(): FrozenStreetEnv {
  const root = new THREE.Group();

  // Wet dark asphalt road (5.8 m W x 28 m L, centered at x = -1.3)
  const roadTex = ctex("frozenAsphalt", 512, 512, (g, r) => {
    g.fillStyle = "#1e293b";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 80; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(51,65,85,0.35)" : "rgba(15,23,42,0.35)";
      g.beginPath();
      g.ellipse(r() * 512, r() * 512, 14 + r() * 36, 8 + r() * 24, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
  });
  roadTex.repeat.set(2, 6);

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 28),
    twoTone(new THREE.MeshPhongMaterial({ map: roadTex, specular: "#94a3b8", shininess: 48 }), 0.25)
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(-1.3, 0, -4);
  road.receiveShadow = true;
  root.add(road);

  // White crosswalk stripes (0.45 m W)
  const stripeMat = mat("#e2e8f0");
  for (let i = 0; i < 5; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.012, 1.85), stripeMat);
    stripe.position.set(-3.3 + i * 0.98, 0.006, 0.8);
    stripe.receiveShadow = true;
    root.add(stripe);
  }

  // Raised granite sidewalks (y = 0.16 m curb height)
  const sidewalkTex = ctex("frozenSidewalk", 256, 256, (g) => {
    g.fillStyle = "#94a3b8";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#64748b";
    g.lineWidth = 4;
    for (let i = 0; i <= 256; i += 64) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 256);
      g.moveTo(0, i);
      g.lineTo(256, i);
      g.stroke();
    }
  });
  sidewalkTex.repeat.set(2, 10);
  const sidewalkMat = twoTone(new THREE.MeshLambertMaterial({ map: sidewalkTex }));

  const rightSidewalk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 28), sidewalkMat);
  rightSidewalk.position.set(3.3, 0.08, -4);
  rightSidewalk.receiveShadow = true;

  const leftSidewalk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 28), sidewalkMat);
  leftSidewalk.position.set(-5.9, 0.08, -4);
  leftSidewalk.receiveShadow = true;
  root.add(rightSidewalk, leftSidewalk);

  // Brick-and-glass Storefront on Right Sidewalk (x = 4.6, 4.2 m ground floor H)
  const cafeWall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.8, 12), mat("#7c2d12"));
  cafeWall.position.set(4.8, 2.9, -2.5);
  cafeWall.receiveShadow = true;
  root.add(cafeWall);

  // Warm lit cafe interior window
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 1.85),
    new THREE.MeshBasicMaterial({ color: "#fef3c7", toneMapped: false })
  );
  winGlow.rotation.y = -Math.PI / 2;
  winGlow.position.set(4.19, 1.65, -0.6);
  winGlow.layers.set(NOINK);
  root.add(winGlow);

  // Striped Cafe Awning at y = 2.75 m + "CAFE LUNA" Sign
  const awningTex = ctex("cafeLunaAwning", 256, 64, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 === 0 ? "#dc2626" : "#f8fafc";
      g.fillRect(i * 32, 0, 32, 64);
    }
  });
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.16, 3.8),
    twoTone(new THREE.MeshLambertMaterial({ map: awningTex }))
  );
  awning.position.set(3.65, 2.72, -0.6);
  awning.rotation.z = 0.25;
  awning.castShadow = true;
  root.add(awning);

  const signTex = ctex("cafeLunaSign", 256, 64, (g) => {
    g.fillStyle = "#0f172a";
    g.fillRect(0, 0, 256, 64);
    g.strokeStyle = "#f59e0b";
    g.lineWidth = 4;
    g.strokeRect(4, 4, 248, 56);
    g.fillStyle = "#fef3c7";
    g.font = "bold 30px sans-serif";
    g.textAlign = "center";
    g.fillText("CAFE LUNA", 128, 43);
  });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.44, 1.85),
    new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false })
  );
  sign.position.set(4.12, 3.22, -0.6);
  root.add(sign);

  // Outdoor Cafe Table (0.76 m H above sidewalk y=0.16, 0.72 m round top) + 2 Bistro Chairs
  const tableX = 2.45;
  const tableZ = -0.45;
  const swY = 0.16;

  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.04, 18),
    mat("#f8fafc", 35)
  );
  tableTop.position.set(tableX, swY + 0.74, tableZ);
  tableTop.castShadow = true;
  const tableLeg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.045, 0.72, 10),
    mat("#1e293b", 35)
  );
  tableLeg.position.set(tableX, swY + 0.36, tableZ);
  const tableBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.24, 0.03, 14),
    mat("#1e293b", 35)
  );
  tableBase.position.set(tableX, swY + 0.015, tableZ);
  root.add(tableTop, tableLeg, tableBase);

  for (const dz of [-0.58, 0.58]) {
    const chairSeat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.20, 0.20, 0.035, 12),
      mat("#b45309", 20)
    );
    chairSeat.position.set(tableX + 0.05, swY + 0.45, tableZ + dz);
    chairSeat.castShadow = true;
    const chairPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.03, 0.44, 8),
      mat("#1e293b", 30)
    );
    chairPost.position.set(tableX + 0.05, swY + 0.22, tableZ + dz);
    const chairBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.38, 0.03),
      mat("#b45309", 20)
    );
    chairBack.position.set(tableX + 0.05, swY + 0.65, tableZ + dz + (dz > 0 ? 0.18 : -0.18));
    root.add(chairSeat, chairPost, chairBack);
  }

  // Properly sized Ceramic Coffee Cup (0.095 m H) + Frozen 3D Steam Curls on Cafe Table
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.035, 0.095, 14),
    mat("#f8fafc", 50)
  );
  cup.position.set(tableX - 0.08, swY + 0.808, tableZ + 0.04);
  cup.castShadow = true;
  const saucer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.06, 0.015, 14),
    mat("#e2e8f0", 40)
  );
  saucer.position.set(tableX - 0.08, swY + 0.768, tableZ + 0.04);
  const cafeSteam = createFrozenSteamCluster();
  cafeSteam.root.position.set(tableX - 0.08, swY + 0.86, tableZ + 0.04);
  root.add(cup, saucer, cafeSteam.root);

  // Wrought-Iron Streetlamps (3.85 m H)
  for (const lz of [-2.8, 4.2]) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.075, 3.65, 10),
      mat("#0f172a", 30)
    );
    pole.position.set(1.85, swY + 1.825, lz);
    pole.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.05), mat("#0f172a", 30));
    arm.position.set(1.65, swY + 3.62, lz);
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.09, 0.24, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.5, 1.0), toneMapped: false })
    );
    lantern.position.set(1.48, swY + 3.48, lz);
    root.add(pole, arm, lantern);
  }

  // Frozen City Sedan (4.25 m L x 1.78 m W x 1.44 m H) stopped mid-street
  const car = new THREE.Group();
  car.position.set(-1.55, 0, -2.4);
  car.rotation.y = 0.06;
  root.add(car);

  const carBody = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 4.25), mat("#2563eb", 65));
  carBody.position.y = 0.52;
  carBody.castShadow = true;
  const carCabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 2.15), mat("#1d4ed8", 65));
  carCabin.position.set(0, 1.08, -0.15);
  carCabin.castShadow = true;
  const windshield = new THREE.Mesh(
    new THREE.PlaneGeometry(1.44, 0.46),
    mat("#0f172a", 90)
  );
  windshield.position.set(0, 1.08, 0.93);
  car.add(carBody, carCabin, windshield);

  for (const [wx, wz] of [
    [-0.86, 1.28],
    [0.86, 1.28],
    [-0.86, -1.28],
    [0.86, -1.28],
  ] as const) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16),
      mat("#0f172a", 15)
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.32, wz);
    car.add(wheel);
  }
  for (const hx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.14, 0.05),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.9, 1.4), toneMapped: false })
    );
    hl.position.set(hx, 0.56, 2.13);
    car.add(hl);
  }

  // Frozen Tire Splash Arc next to front-right wheel
  const splashMat = new THREE.MeshBasicMaterial({
    color: "#bae6fd",
    transparent: true,
    opacity: 0.78,
  });
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI * 0.7;
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.028, 7, 7), splashMat);
    drop.position.set(1.02 + Math.sin(a) * 0.24, 0.08 + Math.sin(a * 1.4) * 0.28, 1.28 - i * 0.05);
    drop.layers.set(NOINK);
    car.add(drop);
  }

  // Distant city skyline silhouettes for depth
  const skylineColors = ["#1e293b", "#334155", "#0f172a"];
  for (let i = 0; i < 8; i++) {
    const h = 8 + (i % 4) * 3.5;
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, h, 3.2),
      mat(skylineColors[i % skylineColors.length])
    );
    b.position.set(-7 + i * 2.6, h / 2, -19 - (i % 2) * 3);
    root.add(b);
  }

  // Lighting
  const sun = new THREE.DirectionalLight("#e0f2fe", 1.75);
  sun.position.set(4.5, 9.0, 5.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 30;
  sun.shadow.camera.left = -8;
  sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 8;
  sun.shadow.camera.bottom = -8;
  sun.shadow.bias = -0.0004;
  root.add(sun);

  const hemi = new THREE.HemisphereLight("#94a3b8", "#334155", 0.68);
  const cafeWarmLight = new THREE.PointLight("#fde68a", 1.6, 6);
  cafeWarmLight.position.set(2.8, 2.2, -0.5);
  root.add(hemi, cafeWarmLight);

  const applyLighting = (
    mood: FrozenStreetMood,
    _camPos: THREE.Vector3,
    _target: THREE.Vector3,
    scene: THREE.Scene,
    _frame: number
  ) => {
    const p = STREET_PRESETS[mood];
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
    scene.background = new THREE.Color(p.top);
    scene.fog = new THREE.Fog(p.fog, p.fogNear, p.fogFar);
    cafeWarmLight.intensity = mood === "frozenDesolate" ? 0.9 : 1.6;
  };

  return { root, applyLighting };
}
