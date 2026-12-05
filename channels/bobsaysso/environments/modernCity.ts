// Reusable 3D Modern City Environment (Street Plaza, Office, Subway, Night Skyline) for Bob Says So Episode 005.
import * as THREE from "three";
import { twoTone, TONE, CHAR } from "../../../apps/renderer/src/videos/bridge/shade";
import { LIGHTS, LightPreset } from "../../../apps/renderer/src/videos/bridge/lights";
import { NOINK } from "../../../apps/renderer/src/videos/bridge/ink";

export type CityZone = "street" | "office" | "subway" | "skyline";
export type BillboardMode = "ads" | "futureMsg" | "confirmed" | "emergency" | "flood";
export type CityMood = "midday" | "activation" | "overcastShock" | "panicChaos" | "nightSkyline";

const CITY_PRESETS: Record<CityMood, LightPreset> = {
  midday: {
    ...LIGHTS.day,
    az: 36,
    el: 58,
    lit: [1.38, 1.32, 1.24],
    shade: [0.38, 0.42, 0.56],
    lift: [0.06, 0.08, 0.12],
    charTint: [1.0, 0.98, 0.94],
    charShade: 0.86,
    charGrad: 0.06,
    bodyGrad: 0.18,
    sideTint: [0.92, 0.95, 1.0],
    top: "#38bdf8",
    hor: "#bae6fd",
    fog: "#bae6fd",
    fogNear: 20,
    fogFar: 95,
    sunCol: "#fffbeb",
    sunI: 2.2,
    sky: "#bae6fd",
    ground: "#64748b",
    hemiI: 0.72,
  },
  activation: {
    ...LIGHTS.day,
    az: 24,
    el: 44,
    lit: [0.96, 1.26, 1.62],
    shade: [0.16, 0.24, 0.44],
    lift: [0.04, 0.09, 0.18],
    charTint: [0.84, 0.95, 1.08],
    charShade: 0.82,
    charGrad: 0.08,
    bodyGrad: 0.2,
    sideTint: [0.76, 0.92, 1.08],
    top: "#0f172a",
    hor: "#1e3a5f",
    fog: "#1e3a5f",
    fogNear: 16,
    fogFar: 80,
    sunCol: "#7dd3fc",
    sunI: 1.9,
    sky: "#38bdf8",
    ground: "#1e293b",
    hemiI: 0.65,
  },
  overcastShock: {
    ...LIGHTS.day,
    az: -28,
    el: 42,
    lit: [1.04, 1.12, 1.26],
    shade: [0.24, 0.28, 0.4],
    lift: [0.05, 0.06, 0.1],
    charTint: [0.9, 0.94, 1.0],
    charShade: 0.84,
    charGrad: 0.07,
    bodyGrad: 0.2,
    sideTint: [0.84, 0.9, 0.98],
    top: "#475569",
    hor: "#94a3b8",
    fog: "#94a3b8",
    fogNear: 16,
    fogFar: 75,
    sunCol: "#e2e8f0",
    sunI: 1.65,
    sky: "#94a3b8",
    ground: "#475569",
    hemiI: 0.6,
  },
  panicChaos: {
    ...LIGHTS.day,
    az: -30,
    el: 35,
    lit: [1.1, 0.92, 1.22],
    shade: [0.18, 0.16, 0.34],
    lift: [0.06, 0.04, 0.1],
    charTint: [0.92, 0.88, 1.0],
    charShade: 0.8,
    charGrad: 0.09,
    bodyGrad: 0.22,
    sideTint: [0.95, 0.78, 0.86],
    top: "#0f172a",
    hor: "#31102f",
    fog: "#1e1b4b",
    fogNear: 14,
    fogFar: 70,
    sunCol: "#93c5fd",
    sunI: 1.45,
    sky: "#38bdf8",
    ground: "#1e293b",
    hemiI: 0.58,
  },
  nightSkyline: {
    ...LIGHTS.day,
    az: 20,
    el: 28,
    lit: [0.82, 1.12, 1.56],
    shade: [0.08, 0.12, 0.26],
    lift: [0.02, 0.05, 0.12],
    charTint: [0.8, 0.92, 1.05],
    charShade: 0.8,
    charGrad: 0.08,
    bodyGrad: 0.2,
    sideTint: [0.75, 0.88, 1.04],
    top: "#020617",
    hor: "#0c1e3e",
    fog: "#071329",
    fogNear: 20,
    fogFar: 110,
    sunCol: "#38bdf8",
    sunI: 1.3,
    sky: "#1d4ed8",
    ground: "#020617",
    hemiI: 0.45,
  },
};

const mat = (color: string, shininess = 0) =>
  shininess > 0
    ? twoTone(new THREE.MeshPhongMaterial({ color, specular: "#ffffff", shininess }), 0.28)
    : twoTone(new THREE.MeshLambertMaterial({ color }));

function makeWindowTex(litColor: string, bgColor: string, rows = 8, cols = 4, density = 0.65) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = bgColor;
  g.fillRect(0, 0, 256, 512);
  const padX = 24;
  const padY = 20;
  const cellW = (256 - padX * 2) / cols;
  const cellH = (512 - padY * 2) / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const on = ((r * 7 + col * 13) % 10) / 10 < density;
      g.fillStyle = on ? litColor : "#0f172a";
      g.fillRect(padX + col * cellW + 5, padY + r * cellH + 5, cellW - 10, cellH - 12);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface ModernCityEnv {
  root: THREE.Group;
  setZone: (zone: CityZone) => void;
  setBillboardMode: (mode: BillboardMode, frame: number) => void;
  setSkylineWave: (progress: number, frame: number) => void;
  applyLighting: (
    mood: CityMood,
    camPos: THREE.Vector3,
    target: THREE.Vector3,
    scene: THREE.Scene,
    frame: number,
    pulse?: number
  ) => void;
}

export function createModernCity(): ModernCityEnv {
  const root = new THREE.Group();

  const streetGroup = new THREE.Group();
  const officeGroup = new THREE.Group();
  const subwayGroup = new THREE.Group();
  const skylineGroup = new THREE.Group();
  root.add(streetGroup, officeGroup, subwayGroup, skylineGroup);

  // Shared lights
  const sun = new THREE.DirectionalLight("#fffbeb", 2.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const hemi = new THREE.HemisphereLight("#bae6fd", "#475569", 0.65);
  const sirenRed = new THREE.PointLight("#ef4444", 0, 14, 1.5);
  sirenRed.position.set(-2.5, 3.6, 1.5);
  const screenBlue = new THREE.PointLight("#38bdf8", 0, 16, 1.5);
  screenBlue.position.set(1.8, 3.0, 2.2);
  root.add(sun, hemi, sirenRed, screenBlue);

  // Dynamic Billboard CanvasTexture
  const bbCanvas = document.createElement("canvas");
  bbCanvas.width = 768;
  bbCanvas.height = 448;
  const bbCtx = bbCanvas.getContext("2d")!;
  const bbTex = new THREE.CanvasTexture(bbCanvas);
  bbTex.colorSpace = THREE.SRGBColorSpace;
  const bbMat = new THREE.MeshBasicMaterial({ map: bbTex, toneMapped: false });

  // ======================== 1. STREET PLAZA ========================
  const road = new THREE.Mesh(new THREE.BoxGeometry(26, 0.2, 26), mat("#334155"));
  road.position.y = -0.1;
  road.receiveShadow = true;
  streetGroup.add(road);

  // Sidewalks
  for (const sx of [-4.2, 4.2]) {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 22), mat("#94a3b8"));
    walk.position.set(sx, 0.05, -2);
    walk.receiveShadow = true;
    streetGroup.add(walk);
  }

  // Crosswalk stripes
  for (let i = -3; i <= 3; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.02, 2.2), mat("#f8fafc"));
    stripe.position.set(i * 0.85, 0.015, 1.2);
    streetGroup.add(stripe);
  }

  // Flanking city buildings with window grids + giant billboards
  const dayWinTex = makeWindowTex("#bae6fd", "#475569", 8, 4, 0.72);
  const buildingSpecs = [
    { x: -5.2, z: -6.5, w: 4.5, h: 11, d: 4.5, col: "#475569" },
    { x: 5.2, z: -6.5, w: 4.5, h: 12, d: 4.5, col: "#334155" },
    { x: -4.8, z: -12.5, w: 5.5, h: 14, d: 5, col: "#64748b" },
    { x: 4.8, z: -12.5, w: 5.5, h: 15, d: 5, col: "#475569" },
    { x: 0, z: -16.5, w: 12, h: 16, d: 4, col: "#1e293b" },
  ];
  buildingSpecs.forEach((b) => {
    const bMesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat(b.col));
    bMesh.position.set(b.x, b.h / 2, b.z);
    bMesh.castShadow = true;
    streetGroup.add(bMesh);

    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(b.w * 0.82, b.h * 0.82),
      new THREE.MeshBasicMaterial({ map: dayWinTex })
    );
    win.position.set(b.x, b.h * 0.52, b.z + b.d / 2 + 0.03);
    streetGroup.add(win);
  });

  // 3 Hero Billboards
  const bbPositions: Array<[number, number, number, number, number]> = [
    [-3.1, 4.1, -4.1, 3.6, 2.1],
    [3.1, 4.4, -4.1, 3.6, 2.1],
    [0, 6.2, -14.3, 6.4, 3.6],
  ];
  bbPositions.forEach(([x, y, z, w, h]) => {
    const frameBox = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, h + 0.24, 0.22), mat("#0f172a"));
    frameBox.position.set(x, y, z);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), bbMat);
    screen.position.set(x, y, z + 0.12);
    streetGroup.add(frameBox, screen);
  });

  // Stylized low-poly cars
  for (const [cx, cz, col, ry] of [
    [-1.4, -4.5, "#ef4444", 0],
    [1.6, -7.2, "#3b82f6", Math.PI],
  ] as const) {
    const car = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.5, 2.4), mat(col, 25));
    chassis.position.y = 0.42;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 1.3), mat("#e2e8f0", 30));
    cabin.position.set(0, 0.86, -0.1);
    car.add(chassis, cabin);
    car.position.set(cx, 0, cz);
    car.rotation.y = ry;
    streetGroup.add(car);
  }

  // Street lamps
  for (const lx of [-2.4, 2.4]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 8), mat("#1e293b"));
    pole.position.set(lx, 1.8, -2.6);
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshBasicMaterial({ color: "#fef08a", toneMapped: false })
    );
    lamp.position.set(lx, 3.65, -2.6);
    streetGroup.add(pole, lamp);
  }

  // ======================== 2. MODERN OFFICE ========================
  const offFloor = new THREE.Mesh(new THREE.BoxGeometry(12, 0.2, 12), mat("#cbd5e1"));
  offFloor.position.y = -0.1;
  offFloor.receiveShadow = true;
  const offBack = new THREE.Mesh(new THREE.BoxGeometry(12, 7, 0.3), mat("#e2e8f0"));
  offBack.position.set(0, 3.5, -4.5);
  // Large city view window
  const offWindow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 3.2),
    new THREE.MeshBasicMaterial({ color: "#7dd3fc" })
  );
  offWindow.position.set(0, 3.2, -4.32);
  const offDesk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 1.4), mat("#b45309"));
  offDesk.position.set(0, 1.0, -1.2);
  const offDeskLegL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 1.2), mat("#334155"));
  offDeskLegL.position.set(-1.5, 0.5, -1.2);
  const offDeskLegR = offDeskLegL.clone();
  offDeskLegR.position.x = 1.5;

  // Dual office monitors sharing bbMat so they flip simultaneously at 12:00 PM!
  const monStand = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.35, 0.18), mat("#1e293b"));
  monStand.position.set(-0.55, 1.22, -1.45);
  const monBody = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.78, 0.08), mat("#0f172a"));
  monBody.position.set(-0.55, 1.65, -1.45);
  const monScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.68), bbMat);
  monScreen.position.set(-0.55, 1.65, -1.4);

  const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.04, 0.5), mat("#475569"));
  laptopBase.position.set(0.65, 1.09, -1.1);
  const laptopScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.44), bbMat);
  laptopScreen.position.set(0.65, 1.32, -1.32);
  laptopScreen.rotation.x = -0.18;

  // Wall clock (12:00)
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 24), mat("#1e293b"));
  clockRim.rotation.x = Math.PI / 2;
  clockRim.position.set(-3.4, 3.6, -4.3);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.38, 24),
    new THREE.MeshBasicMaterial({ color: "#f8fafc" })
  );
  clockFace.position.set(-3.4, 3.6, -4.25);

  officeGroup.add(
    offFloor,
    offBack,
    offWindow,
    offDesk,
    offDeskLegL,
    offDeskLegR,
    monStand,
    monBody,
    monScreen,
    laptopBase,
    laptopScreen,
    clockRim,
    clockFace
  );

  // ======================== 3. SUBWAY CAR ========================
  const subFloor = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.2, 16), mat("#475569"));
  subFloor.position.y = -0.1;
  const subRoof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.25, 16), mat("#e2e8f0"));
  subRoof.position.y = 4.2;
  const subWallL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.2, 16), mat("#cbd5e1"));
  subWallL.position.set(-2.5, 2.1, 0);
  const subWallR = subWallL.clone();
  subWallR.position.x = 2.5;
  const subBack = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.2, 0.25), mat("#94a3b8"));
  subBack.position.set(0, 2.1, -6.5);

  // Subway benches & poles
  for (const bx of [-1.95, 1.95]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 12), mat("#0284c7"));
    bench.position.set(bx, 0.35, -0.5);
    subwayGroup.add(bench);
  }
  for (const pz of [-4, -1.2, 1.6]) {
    for (const px of [-1.35, 1.35]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 4.2, 10), mat("#f8fafc", 40));
      pole.position.set(px, 2.1, pz);
      subwayGroup.add(pole);
    }
  }
  // Overhead subway LED display
  const subSignFrame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.72, 0.16), mat("#0f172a"));
  subSignFrame.position.set(0, 3.45, -5.8);
  const subSignScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.58), bbMat);
  subSignScreen.position.set(0, 3.45, -5.7);

  subwayGroup.add(subFloor, subRoof, subWallL, subWallR, subBack, subSignFrame, subSignScreen);

  // ======================== 4. NIGHT SKYLINE ========================
  const skyGround = new THREE.Mesh(new THREE.BoxGeometry(80, 0.5, 80), mat("#020617"));
  skyGround.position.y = -0.25;
  skylineGroup.add(skyGround);

  const skyWinTex = makeWindowTex("#38bdf8", "#0f172a", 12, 4, 0.45);
  const skyWinMat = new THREE.MeshBasicMaterial({ map: skyWinTex, toneMapped: false });
  const towerMats: THREE.MeshBasicMaterial[] = [];

  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 1.4 - Math.PI * 0.7;
    const dist = 14 + (i % 3) * 5.5;
    const bx = Math.sin(angle) * dist;
    const bz = -Math.cos(angle) * dist - 4;
    const bh = 8 + ((i * 5) % 11);
    const bw = 2.4 + (i % 2) * 1.1;

    const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), mat("#0f172a"));
    bldg.position.set(bx, bh / 2, bz);
    skylineGroup.add(bldg);

    const wMat = skyWinMat.clone();
    towerMats.push(wMat);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.8, bh * 0.85), wMat);
    face.position.set(bx, bh / 2, bz + bw / 2 + 0.04);
    skylineGroup.add(face);
  }

  // Central Hero Broadcast Tower
  const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.1, 18, 6), mat("#334155"));
  towerBase.position.set(0, 9, -12);
  const towerBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 12, 12),
    new THREE.MeshBasicMaterial({ color: "#ef4444", toneMapped: false })
  );
  towerBeacon.position.set(0, 18.4, -12);
  const towerDish = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.12, 8, 24),
    new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false })
  );
  towerDish.position.set(0, 16.5, -12);
  towerDish.userData[NOINK] = true;
  skylineGroup.add(towerBase, towerBeacon, towerDish);

  const setZone = (zone: CityZone) => {
    streetGroup.visible = zone === "street";
    officeGroup.visible = zone === "office";
    subwayGroup.visible = zone === "subway";
    skylineGroup.visible = zone === "skyline";
  };

  let lastBbKey = "";
  const setBillboardMode = (mode: BillboardMode, frame: number) => {
    const pulse = Math.floor(frame / 10) % 2 === 0;
    const key = `${mode}|${pulse ? 1 : 0}`;
    if (key === lastBbKey) return;
    lastBbKey = key;

    const w = 768;
    const h = 448;
    bbCtx.fillStyle = mode === "ads" ? "#fef3c7" : mode === "emergency" ? "#450a0a" : "#071329";
    bbCtx.fillRect(0, 0, w, h);

    if (mode === "ads") {
      bbCtx.fillStyle = "#0284c7";
      bbCtx.fillRect(0, 0, w, 120);
      bbCtx.fillStyle = "#ffffff";
      bbCtx.font = "900 44px 'Arial Black', sans-serif";
      bbCtx.textAlign = "center";
      bbCtx.fillText("METRO 5G · ALWAYS CONNECTED", w / 2, 76);
      bbCtx.fillStyle = "#0f172a";
      bbCtx.font = "bold 54px 'Arial Black', sans-serif";
      bbCtx.fillText("12:00 PM · ALL SYSTEMS NORMAL", w / 2, 265);
    } else if (mode === "futureMsg") {
      bbCtx.strokeStyle = "#38bdf8";
      bbCtx.lineWidth = 14;
      bbCtx.strokeRect(14, 14, w - 28, h - 28);
      bbCtx.fillStyle = "#7dd3fc";
      bbCtx.font = "900 32px 'Arial Black', sans-serif";
      bbCtx.textAlign = "center";
      bbCtx.fillText("SENT: TOMORROW · 12:00 PM", w / 2, 110);
      bbCtx.fillStyle = "#ffffff";
      bbCtx.font = "900 48px 'Arial Black', sans-serif";
      bbCtx.fillText("THE POWER GRID FAILS AT 12:00.", w / 2, 245);
    } else if (mode === "confirmed") {
      bbCtx.strokeStyle = "#ef4444";
      bbCtx.lineWidth = 14;
      bbCtx.strokeRect(14, 14, w - 28, h - 28);
      bbCtx.fillStyle = "#ef4444";
      bbCtx.fillRect(40, 44, w - 80, 74);
      bbCtx.fillStyle = "#ffffff";
      bbCtx.font = "900 36px 'Arial Black', sans-serif";
      bbCtx.textAlign = "center";
      bbCtx.fillText("PREDICTION CONFIRMED", w / 2, 94);
      bbCtx.fillStyle = "#fde047";
      bbCtx.font = "900 44px 'Arial Black', sans-serif";
      bbCtx.fillText("EXACT TO THE SECOND", w / 2, 250);
    } else if (mode === "emergency") {
      bbCtx.strokeStyle = pulse ? "#ef4444" : "#f87171";
      bbCtx.lineWidth = 16;
      bbCtx.strokeRect(14, 14, w - 28, h - 28);
      bbCtx.fillStyle = "#dc2626";
      bbCtx.fillRect(36, 36, w - 72, 96);
      bbCtx.fillStyle = "#ffffff";
      bbCtx.font = "900 42px 'Arial Black', sans-serif";
      bbCtx.textAlign = "center";
      bbCtx.fillText("BREAKING: EMERGENCY ALERT", w / 2, 98);
      bbCtx.fillStyle = "#fecaca";
      bbCtx.font = "900 36px 'Arial Black', sans-serif";
      bbCtx.fillText("SOURCE UNKNOWN · DO NOT PANIC", w / 2, 270);
    } else {
      bbCtx.strokeStyle = "#38bdf8";
      bbCtx.lineWidth = 14;
      bbCtx.strokeRect(14, 14, w - 28, h - 28);
      bbCtx.fillStyle = "#38bdf8";
      bbCtx.font = "900 42px 'Arial Black', sans-serif";
      bbCtx.textAlign = "center";
      bbCtx.fillText("TRANSMITTING TO ALL DEVICES", w / 2, 180);
      bbCtx.fillStyle = "#ffffff";
      bbCtx.font = "900 34px 'Arial Black', sans-serif";
      bbCtx.fillText("TOMORROW · 12:00 PM", w / 2, 270);
    }
    bbTex.needsUpdate = true;
  };

  const setSkylineWave = (progress: number, frame: number) => {
    towerMats.forEach((m, i) => {
      const threshold = (i % 6) / 6;
      const lit = progress > threshold ? 1.0 : 0.25;
      m.color.setRGB(lit, lit, lit);
    });
    const beaconMat = towerBeacon.material as THREE.MeshBasicMaterial;
    const pulse = 0.6 + 0.4 * Math.sin(frame * 0.45);
    beaconMat.color.setRGB(1.4 * pulse, 0.15, 0.15);
  };

  const applyLighting = (
    mood: CityMood,
    camPos: THREE.Vector3,
    target: THREE.Vector3,
    scene: THREE.Scene,
    frame: number,
    pulse = 0
  ) => {
    const p = CITY_PRESETS[mood];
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
      target.x + Math.cos(el) * Math.sin(az) * 18,
      target.y + Math.sin(el) * 18,
      target.z + Math.cos(el) * Math.cos(az) * 18
    );
    sun.target.position.copy(target);
    sun.target.updateMatrixWorld();
    sun.color.set(p.sunCol);
    sun.intensity = p.sunI;

    hemi.color.set(p.sky);
    hemi.groundColor.set(p.ground);
    hemi.intensity = p.hemiI;

    if (mood === "panicChaos") {
      const s = 0.5 + 0.5 * Math.sin(frame * 0.45);
      sirenRed.intensity = 4.5 * s;
      screenBlue.intensity = 4.5 * (1 - s);
    } else if (mood === "activation" || mood === "nightSkyline") {
      sirenRed.intensity = pulse * 2.5;
      screenBlue.intensity = 3.2;
    } else {
      sirenRed.intensity = 0;
      screenBlue.intensity = 0;
    }
  };

  return { root, setZone, setBillboardMode, setSkylineWave, applyLighting };
}
