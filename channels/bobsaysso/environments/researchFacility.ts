// Reusable 3D Abandoned & Alternate Research Facility Environment for Bob Says So Episode 007.
// Strict metric scale: 1 Three.js unit = 1 meter (calibrated to a 1.72 m security guard billboard).
import * as THREE from "three";
import { twoTone, TONE, CHAR } from "../../../apps/renderer/src/videos/bridge/shade";
import { ctex } from "../../../apps/renderer/src/videos/bridge/paint";
import { LIGHTS, LightPreset } from "../../../apps/renderer/src/videos/bridge/lights";
import { NOINK } from "../../../apps/renderer/src/videos/bridge/ink";
import { createFrozenSteamCluster } from "../props/timeMachineProps";

export type FacilityMood = "abandonedDim" | "clockAnomaly" | "doorTwentyFive" | "mirrorCold" | "watcherShadow";

const FACILITY_PRESETS: Record<FacilityMood, LightPreset> = {
  abandonedDim: {
    ...LIGHTS.day,
    az: 30,
    el: 52,
    lit: [1.05, 1.12, 1.18],
    shade: [0.22, 0.26, 0.34],
    lift: [0.05, 0.06, 0.09],
    charTint: [0.95, 0.96, 1.0],
    charShade: 0.84,
    charGrad: 0.07,
    bodyGrad: 0.19,
    sideTint: [0.85, 0.90, 0.98],
    top: "#0b1120",
    hor: "#1e293b",
    fog: "#0f172a",
    fogNear: 7,
    fogFar: 26,
    sunCol: "#e2e8f0",
    sunI: 1.45,
    sky: "#94a3b8",
    ground: "#1e293b",
    hemiI: 0.62,
  },
  clockAnomaly: {
    ...LIGHTS.day,
    az: 24,
    el: 48,
    lit: [1.08, 1.18, 1.28],
    shade: [0.20, 0.25, 0.38],
    lift: [0.05, 0.07, 0.11],
    charTint: [0.96, 0.97, 1.02],
    charShade: 0.85,
    charGrad: 0.07,
    bodyGrad: 0.18,
    sideTint: [0.86, 0.92, 1.02],
    top: "#090f1e",
    hor: "#172554",
    fog: "#0c1428",
    fogNear: 7,
    fogFar: 24,
    sunCol: "#bae6fd",
    sunI: 1.55,
    sky: "#7dd3fc",
    ground: "#1e293b",
    hemiI: 0.60,
  },
  doorTwentyFive: {
    ...LIGHTS.day,
    az: 18,
    el: 44,
    lit: [0.96, 1.12, 1.32],
    shade: [0.18, 0.22, 0.36],
    lift: [0.04, 0.06, 0.11],
    charTint: [0.92, 0.96, 1.04],
    charShade: 0.84,
    charGrad: 0.08,
    bodyGrad: 0.20,
    sideTint: [0.82, 0.90, 1.02],
    top: "#060b18",
    hor: "#0f172a",
    fog: "#081020",
    fogNear: 6,
    fogFar: 22,
    sunCol: "#7dd3fc",
    sunI: 1.5,
    sky: "#38bdf8",
    ground: "#0f172a",
    hemiI: 0.56,
  },
  mirrorCold: {
    ...LIGHTS.day,
    az: 20,
    el: 50,
    lit: [0.88, 1.16, 1.44],
    shade: [0.14, 0.24, 0.42],
    lift: [0.04, 0.08, 0.14],
    charTint: [0.86, 0.96, 1.08],
    charShade: 0.84,
    charGrad: 0.08,
    bodyGrad: 0.20,
    sideTint: [0.74, 0.92, 1.08],
    top: "#041224",
    hor: "#0c2d48",
    fog: "#071c32",
    fogNear: 6,
    fogFar: 22,
    sunCol: "#a5f3fc",
    sunI: 1.65,
    sky: "#67e8f9",
    ground: "#0f172a",
    hemiI: 0.64,
  },
  watcherShadow: {
    ...LIGHTS.day,
    az: 10,
    el: 40,
    lit: [0.76, 1.04, 1.36],
    shade: [0.10, 0.16, 0.32],
    lift: [0.03, 0.06, 0.12],
    charTint: [0.82, 0.92, 1.06],
    charShade: 0.82,
    charGrad: 0.09,
    bodyGrad: 0.22,
    sideTint: [0.70, 0.86, 1.04],
    top: "#020814",
    hor: "#081c30",
    fog: "#041122",
    fogNear: 5,
    fogFar: 18,
    sunCol: "#67e8f9",
    sunI: 1.35,
    sky: "#38bdf8",
    ground: "#020617",
    hemiI: 0.48,
  },
};

const mat = (color: string, shininess = 0) =>
  shininess > 0
    ? twoTone(new THREE.MeshPhongMaterial({ color, specular: "#ffffff", shininess }), 0.25)
    : twoTone(new THREE.MeshLambertMaterial({ color }));

export interface FacilityState {
  tSec: number;
  clockHour: number; // e.g. 12.0 .. 15.0 .. 25.0
  doorOpen: number;  // 0 (closed) .. 1 (open)
  flicker: boolean;
  mirrorMode: boolean;
}

export interface ResearchFacilityEnv {
  root: THREE.Group;
  setFacilityState: (state: FacilityState) => void;
  applyLighting: (
    mood: FacilityMood,
    camPos: THREE.Vector3,
    target: THREE.Vector3,
    scene: THREE.Scene,
    frame: number
  ) => void;
}

export function createResearchFacility(): ResearchFacilityEnv {
  const root = new THREE.Group();

  // -------------------------------------------------------------------------
  // 1. Long Corridor Architecture (x: -2.4..+2.4, z: -11.5..+4.0, h = 3.6 m)
  // -------------------------------------------------------------------------
  const floorTex = ctex("facilityFloor", 512, 512, (g) => {
    g.fillStyle = "#94a3b8";
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#64748b";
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
  floorTex.repeat.set(3, 10);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(5.0, 16.0),
    twoTone(new THREE.MeshLambertMaterial({ map: floorTex }))
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -3.75);
  floor.receiveShadow = true;
  root.add(floor);

  const wallMat = mat("#64748b");
  const wainscotMat = mat("#334155", 16);
  const ceilingMat = mat("#1e293b");

  // Left corridor wall with recessed lab window (z: -2.6..-0.6, y: 1.05..2.55)
  const leftBack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 9.0), wallMat);
  leftBack.position.set(-2.45, 1.8, -7.1);
  const leftFront = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 4.6), wallMat);
  leftFront.position.set(-2.45, 1.8, 1.7);
  const leftWinBot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.05, 2.0), wainscotMat);
  leftWinBot.position.set(-2.45, 0.525, -1.6);
  const leftWinTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.05, 2.0), wallMat);
  leftWinTop.position.set(-2.45, 3.075, -1.6);
  root.add(leftBack, leftFront, leftWinBot, leftWinTop);

  // Right corridor wall
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 16.0), wallMat);
  rightWall.position.set(2.45, 1.8, -3.75);
  rightWall.receiveShadow = true;
  root.add(rightWall);

  // Far back wall at z = -11.5
  const farWall = new THREE.Mesh(new THREE.BoxGeometry(5.0, 3.6, 0.25), wallMat);
  farWall.position.set(0, 1.8, -11.5);
  root.add(farWall);

  // Ceiling + Upper Conduits + Fluorescent Tubes
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 16.0), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 3.6, -3.75);
  root.add(ceiling);

  const conduitMat = mat("#1e293b", 25);
  for (const cx of [-1.75, 1.75]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 15.5, 8), conduitMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(cx, 3.32, -3.75);
    root.add(pipe);
  }

  const tubeMats: THREE.MeshBasicMaterial[] = [];
  for (const tz of [1.2, -1.5, -5.5, -8.5]) {
    const tMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.5, 1.6), toneMapped: false });
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.24), mat("#0f172a"));
    housing.position.set(0, 3.55, tz);
    const tube = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.04, 0.16), tMat);
    tube.position.set(0, 3.51, tz);
    root.add(housing, tube);
    tubeMats.push(tMat);
  }

  // -------------------------------------------------------------------------
  // 2. Dusty Experimental Lab Alcove behind Left Window (x: -4.4..-2.6)
  // -------------------------------------------------------------------------
  const alcoveBack = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.6, 4.2), mat("#334155"));
  alcoveBack.position.set(-4.5, 1.8, -1.6);
  const alcoveFloor = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.2), mat("#475569"));
  alcoveFloor.rotation.x = -Math.PI / 2;
  alcoveFloor.position.set(-3.5, 0.01, -1.6);
  root.add(alcoveBack, alcoveFloor);

  // Dusty lab bench + beakers + server rack inside alcove
  const labBench = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 1.8), mat("#475569", 15));
  labBench.position.set(-3.65, 0.425, -1.5);
  const glassMat = new THREE.MeshBasicMaterial({ color: "#7dd3fc", transparent: true, opacity: 0.45 });
  const beaker1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 12), glassMat);
  beaker1.position.set(-3.6, 0.96, -1.2);
  beaker1.layers.set(NOINK);
  const beaker2 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.18, 12), glassMat);
  beaker2.position.set(-3.65, 0.94, -1.55);
  beaker2.layers.set(NOINK);
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.0, 0.6), mat("#1e293b", 20));
  rack.position.set(-3.8, 1.0, -2.55);
  root.add(labBench, beaker1, beaker2, rack);

  // -------------------------------------------------------------------------
  // 3. Corridor Bulkhead at z = -4.2 with Door Marked "25" & Hero Wall Clock
  // -------------------------------------------------------------------------
  // Left wall segment: x: -2.45 .. -1.10
  const bhLeft = new THREE.Mesh(new THREE.BoxGeometry(1.35, 3.6, 0.24), wallMat);
  bhLeft.position.set(-1.775, 1.8, -4.2);
  // Right wall segment: x: +0.10 .. +2.45 (holds the big wall clock!)
  const bhRight = new THREE.Mesh(new THREE.BoxGeometry(2.35, 3.6, 0.24), wallMat);
  bhRight.position.set(1.275, 1.8, -4.2);
  // Header above Door 25 (x: -0.50, y: 2.35..3.6)
  const bhTop = new THREE.Mesh(new THREE.BoxGeometry(1.20, 1.25, 0.24), wallMat);
  bhTop.position.set(-0.50, 2.975, -4.2);
  root.add(bhLeft, bhRight, bhTop);

  // Door frame & hinged Door "25" (x: -1.10..+0.10, y: 0..2.35, pivot at x = -1.10)
  const doorFrameMat = mat("#1e293b", 28);
  const dfL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.38, 0.28), doorFrameMat);
  dfL.position.set(-1.10, 1.19, -4.2);
  const dfR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.38, 0.28), doorFrameMat);
  dfR.position.set(0.10, 1.19, -4.2);
  const dfT = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 0.28), doorFrameMat);
  dfT.position.set(-0.50, 2.38, -4.2);
  root.add(dfL, dfR, dfT);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.06, 0, -4.2);
  root.add(doorPivot);

  const doorSlab = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.32, 0.08), mat("#334155", 22));
  doorSlab.position.set(0.56, 1.16, 0);
  doorSlab.castShadow = true;
  doorPivot.add(doorSlab);

  // Glowing "25" Plaque on Door
  const plaqueTex = ctex("door25Plaque", 256, 160, (g) => {
    g.fillStyle = "#0f172a";
    g.fillRect(0, 0, 256, 160);
    g.strokeStyle = "#38bdf8";
    g.lineWidth = 8;
    g.strokeRect(8, 8, 240, 144);
    g.fillStyle = "#e0f2fe";
    g.font = "bold 96px monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("25", 128, 84);
  });
  const doorPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.28),
    new THREE.MeshBasicMaterial({ map: plaqueTex, toneMapped: false })
  );
  doorPlaque.position.set(0.56, 1.62, 0.045);
  doorPivot.add(doorPlaque);

  // Door handle
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.12), mat("#cbd5e1", 70));
  handle.position.set(0.96, 1.05, 0.04);
  doorPivot.add(handle);

  // -------------------------------------------------------------------------
  // 4. Hero Analog Wall Clock (Mounted on bulkhead at x = 1.18, y = 2.25, z = -4.06)
  // -------------------------------------------------------------------------
  const makeClock = (cx: number, cy: number, cz: number, radius = 0.42) => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d")!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius + 0.04, radius + 0.04, 0.06, 32),
      mat("#0f172a", 40)
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(cx, cy, cz);
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 32),
      new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    );
    face.position.set(cx, cy, cz + 0.032);
    root.add(rim, face);

    const draw = (hourVal: number) => {
      const is25 = hourVal >= 24.5;
      ctx.fillStyle = is25 ? "#0c1e32" : "#f8fafc";
      ctx.fillRect(0, 0, 512, 512);

      // Outer ring
      ctx.strokeStyle = is25 ? "#38bdf8" : "#1e293b";
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(256, 256, 232, 0, Math.PI * 2);
      ctx.stroke();

      // Tick marks
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6 - Math.PI / 2;
        ctx.strokeStyle = is25 ? "#7dd3fc" : "#334155";
        ctx.lineWidth = i % 3 === 0 ? 8 : 4;
        ctx.beginPath();
        ctx.moveTo(256 + Math.cos(a) * 195, 256 + Math.sin(a) * 195);
        ctx.lineTo(256 + Math.cos(a) * 218, 256 + Math.sin(a) * 218);
        ctx.stroke();
      }

      // Digital counter window in upper dial ("12:00" -> "13:00" -> "14:00" -> "15:00" -> "25:00")
      const wholeH = Math.floor(hourVal);
      const mins = Math.floor((hourVal - wholeH) * 60);
      const label = `${String(wholeH).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;

      ctx.fillStyle = is25 ? "#0284c7" : "#0f172a";
      ctx.fillRect(146, 118, 220, 74);
      ctx.strokeStyle = is25 ? "#e0f2fe" : "#38bdf8";
      ctx.lineWidth = 4;
      ctx.strokeRect(146, 118, 220, 74);

      ctx.fillStyle = is25 ? "#ffffff" : wholeH >= 13 ? "#f87171" : "#38bdf8";
      ctx.font = "bold 52px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 256, 156);

      // Analog hands
      const hAng = ((hourVal % 12) / 12) * Math.PI * 2 - Math.PI / 2;
      const mAng = (hourVal - wholeH) * Math.PI * 2 - Math.PI / 2;

      ctx.strokeStyle = is25 ? "#e0f2fe" : "#0f172a";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(256, 256);
      ctx.lineTo(256 + Math.cos(hAng) * 110, 256 + Math.sin(hAng) * 110);
      ctx.stroke();

      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(256, 256);
      ctx.lineTo(256 + Math.cos(mAng) * 165, 256 + Math.sin(mAng) * 165);
      ctx.stroke();

      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(256, 256, 14, 0, Math.PI * 2);
      ctx.fill();

      tex.needsUpdate = true;
    };

    return { draw };
  };

  const mainClock = makeClock(1.22, 2.22, -4.06, 0.44);
  const mirrorClock = makeClock(1.35, 2.22, -11.34, 0.42);

  // -------------------------------------------------------------------------
  // 5. Original Security Guard Desk (x = -1.55, z = -0.6) — keeps center clear
  // -------------------------------------------------------------------------
  const makeDesk = (dx: number, dz: number, isMirror: boolean) => {
    const g = new THREE.Group();
    g.position.set(dx, 0, dz);
    root.add(g);

    const top = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.68), mat("#1e293b", 28));
    top.position.y = 0.82;
    top.castShadow = true;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.79, 0.60), mat("#334155", 16));
    base.position.y = 0.395;
    base.castShadow = true;
    g.add(top, base);

    // CCTV Monitor angled toward camera
    const scrCanvas = document.createElement("canvas");
    scrCanvas.width = 256;
    scrCanvas.height = 160;
    const sctx = scrCanvas.getContext("2d")!;
    sctx.fillStyle = "#041624";
    sctx.fillRect(0, 0, 256, 160);
    sctx.strokeStyle = "#38bdf8";
    sctx.lineWidth = 4;
    sctx.strokeRect(6, 6, 244, 148);
    sctx.fillStyle = "#38bdf8";
    sctx.font = "bold 22px monospace";
    sctx.fillText(isMirror ? "SECTOR 25" : "CAM-01", 20, 42);
    sctx.fillStyle = "#e0f2fe";
    sctx.font = "bold 56px monospace";
    sctx.fillText("25:00", 36, 112);
    const scrTex = new THREE.CanvasTexture(scrCanvas);
    scrTex.colorSpace = THREE.SRGBColorSpace;

    const monBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.30, 0.24), mat("#0f172a", 25));
    monBox.position.set(-0.22, 1.00, -0.10);
    monBox.rotation.y = 0.35;
    const monScr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.38, 0.24),
      new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false })
    );
    monScr.position.set(-0.18, 1.00, 0.02);
    monScr.rotation.y = 0.35;
    g.add(monBox, monScr);

    if (isMirror) {
      // Fresh coffee mug + steaming curls on mirror desk
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.10, 14), mat("#f8fafc", 45));
      mug.position.set(0.36, 0.90, 0.06);
      const steam = createFrozenSteamCluster();
      steam.root.position.set(0.36, 0.96, 0.06);
      g.add(mug, steam.root);

      // Open Security Logbook with tonight's date & 25:00 entry
      const logTex = ctex("securityLog25", 256, 192, (lg) => {
        lg.fillStyle = "#f8fafc";
        lg.fillRect(0, 0, 256, 192);
        lg.strokeStyle = "#94a3b8";
        lg.lineWidth = 3;
        lg.strokeRect(4, 4, 248, 184);
        lg.fillStyle = "#0f172a";
        lg.font = "bold 22px monospace";
        lg.fillText("SECURITY LOG", 18, 34);
        lg.fillStyle = "#0284c7";
        lg.font = "bold 20px monospace";
        lg.fillText("SHIFT: 25:00", 18, 72);
        lg.fillStyle = "#ef4444";
        lg.font = "bold 22px monospace";
        lg.fillText("SIGNED: OK", 18, 112);
        lg.strokeStyle = "#334155";
        lg.beginPath();
        lg.moveTo(18, 148);
        lg.lineTo(220, 148);
        lg.stroke();
      });
      const logBook = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.025, 0.24),
        new THREE.MeshBasicMaterial({ map: logTex, toneMapped: false })
      );
      logBook.position.set(0.10, 0.865, 0.14);
      logBook.rotation.y = 0.12;
      g.add(logBook);
    }

    return g;
  };

  makeDesk(-1.58, -0.55, false);
  makeDesk(-1.45, -6.55, true);

  // -------------------------------------------------------------------------
  // 6. Solitary Chair at End of Alternate Corridor (x = 0, z = -10.1)
  // -------------------------------------------------------------------------
  const chair = new THREE.Group();
  chair.position.set(0, 0, -10.1);
  root.add(chair);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.52), mat("#0f172a", 20));
  seat.position.y = 0.46;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.06), mat("#0f172a", 20));
  back.position.set(0, 0.78, -0.23);
  for (const [lx, lz] of [[-0.24, -0.22], [0.24, -0.22], [-0.24, 0.22], [0.24, 0.22]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.45, 8), mat("#334155", 30));
    leg.position.set(lx, 0.225, lz);
    chair.add(leg);
  }
  chair.add(seat, back);

  // -------------------------------------------------------------------------
  // 7. Lighting
  // -------------------------------------------------------------------------
  const sun = new THREE.DirectionalLight("#e2e8f0", 1.5);
  sun.position.set(2.2, 5.2, 4.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 25;
  sun.shadow.camera.left = -6;
  sun.shadow.camera.right = 6;
  sun.shadow.camera.top = 6;
  sun.shadow.camera.bottom = -6;
  sun.shadow.bias = -0.0004;
  root.add(sun);

  const hemi = new THREE.HemisphereLight("#94a3b8", "#1e293b", 0.62);
  const doorGlow = new THREE.PointLight("#38bdf8", 1.4, 7);
  doorGlow.position.set(-0.5, 1.9, -4.85);
  const watcherRim = new THREE.PointLight("#67e8f9", 2.2, 6);
  watcherRim.position.set(0.8, 1.9, -10.6);
  root.add(hemi, doorGlow, watcherRim);

  const setFacilityState = ({ tSec, clockHour, doorOpen, flicker, mirrorMode }: FacilityState) => {
    mainClock.draw(clockHour);
    mirrorClock.draw(25.0);
    doorPivot.rotation.y = -doorOpen * 1.38;

    tubeMats.forEach((tm, idx) => {
      let lum = mirrorMode ? 1.5 : 1.15;
      if (flicker && idx === 1) {
        const pulse = Math.sin(tSec * 27.0) * Math.sin(tSec * 11.3);
        lum = pulse > 0.25 ? 0.2 : 1.35;
      }
      if (mirrorMode) {
        tm.color.setRGB(0.75 * lum, 1.25 * lum, 1.55 * lum);
      } else {
        tm.color.setRGB(1.1 * lum, 1.25 * lum, 1.35 * lum);
      }
    });
  };

  const applyLighting = (
    mood: FacilityMood,
    _camPos: THREE.Vector3,
    _target: THREE.Vector3,
    scene: THREE.Scene,
    _frame: number
  ) => {
    const p = FACILITY_PRESETS[mood];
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

    doorGlow.intensity = mood === "doorTwentyFive" ? 2.4 : 1.2;
    watcherRim.intensity = mood === "watcherShadow" ? 2.8 : 1.4;
  };

  return { root, setFacilityState, applyLighting };
}
