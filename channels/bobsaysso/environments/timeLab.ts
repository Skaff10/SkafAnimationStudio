// Reusable 3D Private Scientific Laboratory Environment for Bob Says So Episode 006.
// Strict metric scale: 1 Three.js unit = 1 meter (calibrated to a 1.72 m scientist billboard).
import * as THREE from "three";
import { twoTone, TONE, CHAR } from "../../../apps/renderer/src/videos/bridge/shade";
import { ctex } from "../../../apps/renderer/src/videos/bridge/paint";
import { LIGHTS, LightPreset } from "../../../apps/renderer/src/videos/bridge/lights";
import { NOINK } from "../../../apps/renderer/src/videos/bridge/ink";
import { createFrozenSteamCluster } from "../props/timeMachineProps";

export type TimeLabMood =
  | "labNormal"
  | "labFreezeFlash"
  | "labFrozen"
  | "labPanicRed"
  | "labDeadCold";

const LAB_PRESETS: Record<TimeLabMood, LightPreset> = {
  labNormal: {
    ...LIGHTS.day,
    az: 35,
    el: 55,
    lit: [1.34, 1.32, 1.26],
    shade: [0.34, 0.36, 0.46],
    lift: [0.06, 0.07, 0.10],
    charTint: [1.0, 0.98, 0.96],
    charShade: 0.85,
    charGrad: 0.07,
    bodyGrad: 0.18,
    sideTint: [0.92, 0.94, 1.0],
    top: "#1e293b",
    hor: "#334155",
    fog: "#1e293b",
    fogNear: 14,
    fogFar: 65,
    sunCol: "#f8fafc",
    sunI: 2.0,
    sky: "#cbd5e1",
    ground: "#475569",
    hemiI: 0.72,
  },
  labFreezeFlash: {
    ...LIGHTS.day,
    az: 20,
    el: 45,
    lit: [1.05, 1.50, 1.85],
    shade: [0.16, 0.28, 0.48],
    lift: [0.06, 0.14, 0.24],
    charTint: [0.85, 0.98, 1.1],
    charShade: 0.84,
    charGrad: 0.08,
    bodyGrad: 0.20,
    sideTint: [0.78, 0.94, 1.08],
    top: "#082f49",
    hor: "#0c4a6e",
    fog: "#082f49",
    fogNear: 12,
    fogFar: 55,
    sunCol: "#7dd3fc",
    sunI: 2.4,
    sky: "#38bdf8",
    ground: "#1e293b",
    hemiI: 0.85,
  },
  labFrozen: {
    ...LIGHTS.day,
    az: 25,
    el: 48,
    lit: [1.02, 1.18, 1.38],
    shade: [0.22, 0.28, 0.42],
    lift: [0.05, 0.08, 0.14],
    charTint: [0.90, 0.96, 1.04],
    charShade: 0.83,
    charGrad: 0.08,
    bodyGrad: 0.19,
    sideTint: [0.82, 0.90, 1.0],
    top: "#0f172a",
    hor: "#1e293b",
    fog: "#0f172a",
    fogNear: 12,
    fogFar: 58,
    sunCol: "#bae6fd",
    sunI: 1.75,
    sky: "#94a3b8",
    ground: "#334155",
    hemiI: 0.65,
  },
  labPanicRed: {
    ...LIGHTS.day,
    az: -25,
    el: 42,
    lit: [1.36, 0.82, 0.84],
    shade: [0.24, 0.12, 0.18],
    lift: [0.08, 0.03, 0.05],
    charTint: [1.04, 0.86, 0.86],
    charShade: 0.80,
    charGrad: 0.09,
    bodyGrad: 0.22,
    sideTint: [1.05, 0.72, 0.75],
    top: "#1f0910",
    hor: "#450a0a",
    fog: "#2a080d",
    fogNear: 10,
    fogFar: 50,
    sunCol: "#fca5a5",
    sunI: 1.65,
    sky: "#7f1d1d",
    ground: "#1e293b",
    hemiI: 0.58,
  },
  labDeadCold: {
    ...LIGHTS.day,
    az: 18,
    el: 40,
    lit: [0.76, 0.88, 1.08],
    shade: [0.14, 0.18, 0.28],
    lift: [0.03, 0.05, 0.09],
    charTint: [0.84, 0.90, 1.0],
    charShade: 0.80,
    charGrad: 0.08,
    bodyGrad: 0.20,
    sideTint: [0.78, 0.86, 0.98],
    top: "#020617",
    hor: "#0f172a",
    fog: "#090d16",
    fogNear: 10,
    fogFar: 48,
    sunCol: "#94a3b8",
    sunI: 1.25,
    sky: "#475569",
    ground: "#0f172a",
    hemiI: 0.45,
  },
};

const mat = (color: string, shininess = 0) =>
  shininess > 0
    ? twoTone(new THREE.MeshPhongMaterial({ color, specular: "#ffffff", shininess }), 0.25)
    : twoTone(new THREE.MeshLambertMaterial({ color }));

export interface TimeLabEnv {
  root: THREE.Group;
  setLabState: (tSec: number, frozen: boolean, panicLevel: number) => void;
  applyLighting: (
    mood: TimeLabMood,
    camPos: THREE.Vector3,
    target: THREE.Vector3,
    scene: THREE.Scene,
    frame: number,
    coreIntensity?: number
  ) => void;
}

export function createTimeLab(): TimeLabEnv {
  const root = new THREE.Group();

  // Tiled epoxy lab floor (0.6 m tiles)
  const floorTex = ctex("timeLabFloor", 512, 512, (g) => {
    g.fillStyle = "#cbd5e1";
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#94a3b8";
    g.lineWidth = 4;
    for (let i = 0; i <= 512; i += 128) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 512);
      g.moveTo(0, i);
      g.lineTo(512, i);
      g.stroke();
    }
  });
  floorTex.repeat.set(3.2, 3.0);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 7.2),
    twoTone(new THREE.MeshLambertMaterial({ map: floorTex }))
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Steel-and-concrete paneled walls + wainscoting (y = 0..1.1 m)
  const wallMat = mat("#94a3b8");
  const wainscotMat = mat("#475569", 18);

  // Back wall with panoramic window opening (x: 0.65..3.15, y: 1.05..2.75, z: -3.2)
  const backLeft = new THREE.Mesh(new THREE.BoxGeometry(4.45, 3.6, 0.22), wallMat);
  backLeft.position.set(-1.575, 1.8, -3.2);
  backLeft.receiveShadow = true;

  const backRight = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 0.22), wallMat);
  backRight.position.set(3.475, 1.8, -3.2);

  const backBottom = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.05, 0.22), wainscotMat);
  backBottom.position.set(1.9, 0.525, -3.2);

  const backTop = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.85, 0.22), wallMat);
  backTop.position.set(1.9, 3.175, -3.2);
  root.add(backLeft, backRight, backBottom, backTop);

  // Side walls & ceiling
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 7.2), wallMat);
  leftWall.position.set(-3.8, 1.8, 0);
  leftWall.receiveShadow = true;
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 7.2), wallMat);
  rightWall.position.set(3.8, 1.8, 0);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.2), mat("#334155"));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 3.6;
  root.add(leftWall, rightWall, ceiling);

  // Upper cable conduits (y = 3.15 m) & overhead LED panels (y = 3.54 m)
  for (const cz of [-2.95, -0.8, 1.2]) {
    const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 7.4, 8), mat("#1e293b", 25));
    conduit.rotation.z = Math.PI / 2;
    conduit.position.set(0, 3.15, cz);
    root.add(conduit);
  }
  const ledPanelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.5, 1.6), toneMapped: false });
  for (const lx of [-1.6, 1.4]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.42), ledPanelMat);
    panel.position.set(lx, 3.55, -0.8);
    root.add(panel);
  }

  // Panoramic window mullions + recessed rainy city diorama + raindrop plane outside
  const frameMat = mat("#1e293b", 30);
  const winTop = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.09, 0.28), frameMat);
  winTop.position.set(1.9, 2.75, -3.2);
  const winBot = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.09, 0.28), frameMat);
  winBot.position.set(1.9, 1.05, -3.2);
  const winMul1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.70, 0.26), frameMat);
  winMul1.position.set(1.48, 1.9, -3.2);
  const winMul2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.70, 0.26), frameMat);
  winMul2.position.set(2.32, 1.9, -3.2);
  root.add(winTop, winBot, winMul1, winMul2);

  // Recessed rainy city sky backdrop outside window
  const skyTex = ctex("labWindowCity", 512, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "#0f172a");
    gr.addColorStop(1, "#334155");
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#1e293b";
    const heights = [220, 300, 180, 340, 260, 290, 210];
    heights.forEach((h, i) => {
      g.fillRect(i * 74, 512 - h, 68, h);
      g.fillStyle = "#fde68a";
      for (let wy = 512 - h + 18; wy < 490; wy += 26) {
        for (let wx = i * 74 + 10; wx < i * 74 + 58; wx += 18) {
          if ((wx + wy) % 3 !== 0) g.fillRect(wx, wy, 8, 12);
        }
      }
      g.fillStyle = "#1e293b";
    });
  });
  const skyPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 3.0),
    new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false })
  );
  skyPlane.position.set(1.9, 1.95, -5.2);
  skyPlane.layers.set(NOINK);
  root.add(skyPlane);

  // Raindrop streaks outside window (animated pre-freeze, frozen solid after)
  const winRainDrops: Array<{ mesh: THREE.Mesh; x: number; baseY: number }> = [];
  const dropGeo = new THREE.ConeGeometry(0.016, 0.065, 6);
  dropGeo.rotateX(Math.PI);
  const dropMat = new THREE.MeshBasicMaterial({ color: "#bae6fd", transparent: true, opacity: 0.85 });
  for (let i = 0; i < 36; i++) {
    const x = 0.78 + ((i * 37) % 23) * 0.1;
    const baseY = 1.15 + ((i * 53) % 15) * 0.1;
    const m = new THREE.Mesh(dropGeo, dropMat);
    m.position.set(x, baseY, -3.55);
    m.layers.set(NOINK);
    root.add(m);
    winRainDrops.push({ mesh: m, x, baseY });
  }

  // Analog Wall Clock (0.42 m diameter at x = -1.65, y = 2.42, z = -3.08)
  const clockCanvas = document.createElement("canvas");
  clockCanvas.width = 256;
  clockCanvas.height = 256;
  const clockCtx = clockCanvas.getContext("2d")!;
  const clockTex = new THREE.CanvasTexture(clockCanvas);
  clockTex.colorSpace = THREE.SRGBColorSpace;

  const clockRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.05, 24),
    mat("#1e293b", 40)
  );
  clockRim.rotation.x = Math.PI / 2;
  clockRim.position.set(-1.65, 2.42, -3.08);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.19, 24),
    new THREE.MeshBasicMaterial({ map: clockTex, toneMapped: false })
  );
  clockFace.position.set(-1.65, 2.42, -3.05);
  root.add(clockRim, clockFace);

  // Scientific Whiteboard (1.55 m x 1.02 m at x = -0.35, y = 1.75 m, z = -3.08)
  const wbTex = ctex("timeWhiteboard", 512, 336, (g) => {
    g.fillStyle = "#f8fafc";
    g.fillRect(0, 0, 512, 336);
    g.strokeStyle = "#334155";
    g.lineWidth = 6;
    g.strokeRect(6, 6, 500, 324);
    g.fillStyle = "#0f172a";
    g.font = "bold 26px monospace";
    g.fillText("CHRONO-CHAMBER v4", 26, 48);
    g.fillStyle = "#0284c7";
    g.font = "bold 36px monospace";
    g.fillText("Δt = 0", 26, 102);
    g.strokeStyle = "#0284c7";
    g.lineWidth = 4;
    g.beginPath();
    g.arc(340, 175, 88, 0, Math.PI * 2);
    g.arc(340, 175, 48, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = "#ef4444";
    g.beginPath();
    g.moveTo(28, 175);
    g.lineTo(200, 175);
    g.moveTo(114, 120);
    g.lineTo(114, 240);
    g.stroke();
  });
  const whiteboard = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 1.02, 0.04),
    twoTone(new THREE.MeshLambertMaterial({ map: wbTex }))
  );
  whiteboard.position.set(-0.35, 1.75, -3.08);
  root.add(whiteboard);

  // Server / Equipment Racks (0.72 x 2.10 x 0.65 m) on back-left
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.10, 0.65), mat("#1e293b", 25));
  rack.position.set(-3.15, 1.05, -2.55);
  rack.castShadow = true;
  root.add(rack);
  const rackLedMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 1.8, 0.9), toneMapped: false });
  for (let i = 0; i < 6; i++) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.025, 0.02), rackLedMat);
    led.position.set(-3.15, 0.45 + i * 0.28, -2.22);
    root.add(led);
  }

  // Lab Workbench (1.90 m W x 0.86 m H x 0.78 m D at x = -2.45, z = 0.25)
  const benchGroup = new THREE.Group();
  benchGroup.position.set(-2.45, 0, 0.25);
  benchGroup.rotation.y = Math.PI / 2;
  root.add(benchGroup);

  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.07, 0.78), mat("#1e293b", 35));
  benchTop.position.y = 0.825;
  benchTop.castShadow = true;
  benchTop.receiveShadow = true;
  const benchCabinet = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.79, 0.70), mat("#475569", 18));
  benchCabinet.position.y = 0.395;
  benchCabinet.castShadow = true;
  benchGroup.add(benchTop, benchCabinet);

  // Ceramic Coffee Mug (0.095 m H, 0.08 m D) + Frozen Steam Curls on Workbench
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.038, 0.095, 14), mat("#f8fafc", 45));
  mug.position.set(0.62, 0.908, 0.14);
  mug.castShadow = true;
  benchGroup.add(mug);
  const benchSteam = createFrozenSteamCluster();
  benchSteam.root.position.set(0.62, 0.96, 0.14);
  benchGroup.add(benchSteam.root);

  // Glass Beakers & Pouring Flask with Frozen Liquid Stream (0.14-0.21 m H)
  const glassPropMat = new THREE.MeshBasicMaterial({
    color: "#7dd3fc",
    transparent: true,
    opacity: 0.45,
  });
  const beaker = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.15, 14), glassPropMat);
  beaker.position.set(0.24, 0.935, 0.08);
  beaker.layers.set(NOINK);
  const liquidBase = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.06, 12), mat("#0284c7", 40));
  liquidBase.position.set(0.24, 0.895, 0.08);

  const tiltedFlask = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 12), glassPropMat);
  tiltedFlask.position.set(0.08, 1.12, 0.08);
  tiltedFlask.rotation.z = -1.15;
  tiltedFlask.layers.set(NOINK);

  const pourStream = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.19, 8), mat("#38bdf8", 50));
  pourStream.position.set(0.19, 1.01, 0.08);
  pourStream.rotation.z = -0.18;
  benchGroup.add(beaker, liquidBase, tiltedFlask, pourStream);

  // Dual Diagnostic Monitors (0.46 x 0.28 m each) on Workbench
  const monCanvas = document.createElement("canvas");
  monCanvas.width = 256;
  monCanvas.height = 160;
  const monCtx = monCanvas.getContext("2d")!;
  const monTex = new THREE.CanvasTexture(monCanvas);
  monTex.colorSpace = THREE.SRGBColorSpace;

  for (const [mx, rot] of [[-0.56, 0.18], [-0.08, -0.05]] as const) {
    const monBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.04), mat("#0f172a", 30));
    monBox.position.set(mx, 1.06, -0.20);
    monBox.rotation.y = rot;
    monBox.castShadow = true;
    const monScr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.41, 0.23),
      new THREE.MeshBasicMaterial({ map: monTex, toneMapped: false })
    );
    monScr.position.set(mx, 1.06, -0.175);
    monScr.rotation.y = rot;
    benchGroup.add(monBox, monScr);
  }

  // Open Lab Notebook (0.28 x 0.21 m)
  const notebook = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.21), mat("#f1f5f9"));
  notebook.position.set(-0.42, 0.87, 0.12);
  notebook.rotation.y = 0.22;
  benchGroup.add(notebook);

  const drawClock = (tSec: number, frozen: boolean) => {
    const secAngle = frozen ? -Math.PI * 0.35 : (tSec * Math.PI * 2) / 60 - Math.PI / 2;
    clockCtx.fillStyle = "#f8fafc";
    clockCtx.fillRect(0, 0, 256, 256);
    clockCtx.strokeStyle = "#1e293b";
    clockCtx.lineWidth = 8;
    clockCtx.beginPath();
    clockCtx.arc(128, 128, 114, 0, Math.PI * 2);
    clockCtx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      clockCtx.beginPath();
      clockCtx.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92);
      clockCtx.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106);
      clockCtx.stroke();
    }
    // Hour & Minute hands
    clockCtx.strokeStyle = "#0f172a";
    clockCtx.lineWidth = 8;
    clockCtx.beginPath();
    clockCtx.moveTo(128, 128);
    clockCtx.lineTo(128 + Math.cos(-1.1) * 58, 128 + Math.sin(-1.1) * 58);
    clockCtx.stroke();
    clockCtx.lineWidth = 5;
    clockCtx.beginPath();
    clockCtx.moveTo(128, 128);
    clockCtx.lineTo(128 + Math.cos(0.4) * 82, 128 + Math.sin(0.4) * 82);
    clockCtx.stroke();
    // Red second hand
    clockCtx.strokeStyle = "#ef4444";
    clockCtx.lineWidth = 3;
    clockCtx.beginPath();
    clockCtx.moveTo(128, 128);
    clockCtx.lineTo(128 + Math.cos(secAngle) * 94, 128 + Math.sin(secAngle) * 94);
    clockCtx.stroke();
    clockTex.needsUpdate = true;
  };

  const setLabState = (tSec: number, frozen: boolean, panicLevel: number) => {
    drawClock(tSec, frozen);
    benchSteam.update(tSec, frozen);

    // Window rain streaks
    winRainDrops.forEach((d, idx) => {
      if (frozen) {
        d.mesh.position.set(d.x, d.baseY, -3.55);
      } else {
        const y = 2.75 - (((2.75 - d.baseY) + tSec * (5.5 + (idx % 3))) % 1.7);
        d.mesh.position.set(d.x, y, -3.55);
      }
    });

    // Diagnostic monitor screen
    monCtx.fillStyle = panicLevel > 0.3 ? "#1f060a" : "#041624";
    monCtx.fillRect(0, 0, 256, 160);
    if (panicLevel > 0.3) {
      monCtx.fillStyle = "#ef4444";
      monCtx.font = "bold 22px monospace";
      monCtx.fillText("TEMPORAL LOCK", 32, 68);
      monCtx.fillStyle = "#fca5a5";
      monCtx.font = "bold 20px monospace";
      monCtx.fillText("CRITICAL", 74, 108);
    } else {
      monCtx.strokeStyle = frozen ? "#7dd3fc" : "#38bdf8";
      monCtx.lineWidth = 4;
      monCtx.beginPath();
      const phase = frozen ? 1.2 : tSec * 6.0;
      for (let x = 0; x <= 256; x += 8) {
        const y = 80 + Math.sin(x * 0.06 + phase) * (frozen ? 8 : 34);
        if (x === 0) monCtx.moveTo(x, y);
        else monCtx.lineTo(x, y);
      }
      monCtx.stroke();
    }
    monTex.needsUpdate = true;
  };

  // Lighting
  const sun = new THREE.DirectionalLight("#f8fafc", 2.0);
  sun.position.set(2.8, 5.2, 3.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 20;
  sun.shadow.camera.left = -5;
  sun.shadow.camera.right = 5;
  sun.shadow.camera.top = 5;
  sun.shadow.camera.bottom = -5;
  sun.shadow.bias = -0.0004;
  root.add(sun);

  const hemi = new THREE.HemisphereLight("#cbd5e1", "#334155", 0.72);
  const chamberLight = new THREE.PointLight("#38bdf8", 1.8, 8);
  chamberLight.position.set(-0.35, 1.4, -0.75);
  const redWarningLight = new THREE.PointLight("#ef4444", 0, 7);
  redWarningLight.position.set(0.9, 1.3, 0.3);
  root.add(hemi, chamberLight, redWarningLight);

  const applyLighting = (
    mood: TimeLabMood,
    _camPos: THREE.Vector3,
    _target: THREE.Vector3,
    scene: THREE.Scene,
    frame: number,
    coreIntensity = 1.0
  ) => {
    const p = LAB_PRESETS[mood];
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

    if (mood === "labPanicRed") {
      chamberLight.color.set("#ef4444");
      chamberLight.intensity = 3.2 * coreIntensity;
      redWarningLight.intensity = 2.8 + Math.sin(frame * 0.55) * 1.6;
    } else if (mood === "labDeadCold") {
      chamberLight.color.set("#38bdf8");
      chamberLight.intensity = 0.15;
      redWarningLight.intensity = 0;
    } else {
      chamberLight.color.set("#38bdf8");
      chamberLight.intensity = (mood === "labFreezeFlash" ? 4.8 : 1.9) * coreIntensity;
      redWarningLight.intensity = 0;
    }
  };

  return { root, setLabState, applyLighting };
}
