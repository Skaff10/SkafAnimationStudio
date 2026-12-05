// Reusable 3D Time Machine, Frozen Raindrops, Frozen Birds, and Frozen Steam for Bob Says So Episode 006.
// Strict metric scale: 1 Three.js unit = 1 meter (calibrated to a 1.72 m scientist billboard).
import * as THREE from "three";
import { twoTone } from "../../../apps/renderer/src/videos/bridge/shade";
import { ctex } from "../../../apps/renderer/src/videos/bridge/paint";
import { NOINK } from "../../../apps/renderer/src/videos/bridge/ink";

const mat = (color: string, shininess = 0) =>
  shininess > 0
    ? twoTone(new THREE.MeshPhongMaterial({ color, specular: "#ffffff", shininess }), 0.28)
    : twoTone(new THREE.MeshLambertMaterial({ color }));

const glowMat = (r: number, g: number, b: number, opacity = 1) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(r, g, b),
    transparent: opacity < 1,
    opacity,
    toneMapped: false,
  });

export type MachineDisplayMode = "ready" | "paused" | "countdown" | "zero";

export interface TimeMachineState {
  mode: MachineDisplayMode;
  countdownSec: number;
  instability: number; // 0..1
  buttonPressed?: boolean;
  wiringOpen?: boolean;
  dead?: boolean;
  frame: number;
}

export interface TimeMachineHandle {
  root: THREE.Group;
  consoleGroup: THREE.Group;
  wiringPanelPivot: THREE.Group;
  setMachineState: (state: TimeMachineState) => void;
}

/**
 * Hero Time Machine (1 unit = 1 meter):
 * - Central Energy Chamber (2.32 m H, 1.56 m base, 0.96 m glass containment cylinder,
 *   4 steel ribs, copper-titanium coils, Chrono-Core + 2 counter-rotating gyro rings + internal arcs)
 * - Compact Control Console (x = 1.25, z = 1.05, 0.78 m W x 1.04 m H x 0.54 m D)
 *   connected via 3 braided floor power cables, sloped digital countdown display,
 *   tactile activation button, toggle switches, analog gauges, and hinged wiring access bay.
 */
export function createTimeMachine(): TimeMachineHandle {
  const root = new THREE.Group();

  // Hazard-striped steel base plinth (1.56 m diameter, 0.24 m H)
  const hazardTex = ctex("timeHazardBase", 256, 64, (g) => {
    g.fillStyle = "#f59e0b";
    g.fillRect(0, 0, 256, 64);
    g.fillStyle = "#0f172a";
    for (let i = -2; i < 10; i++) {
      g.beginPath();
      g.moveTo(i * 32, 0);
      g.lineTo(i * 32 + 16, 0);
      g.lineTo(i * 32 - 8, 64);
      g.lineTo(i * 32 - 24, 64);
      g.closePath();
      g.fill();
    }
  });

  const basePlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.80, 0.14, 16),
    mat("#1e293b", 35)
  );
  basePlinth.position.y = 0.07;
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;

  const hazardBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.77, 0.78, 0.05, 16),
    twoTone(new THREE.MeshLambertMaterial({ map: hazardTex }))
  );
  hazardBand.position.y = 0.14;

  const upperDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.72, 0.10, 16),
    mat("#334155", 45)
  );
  upperDeck.position.y = 0.21;
  upperDeck.castShadow = true;
  upperDeck.receiveShadow = true;

  const baseRingMat = glowMat(0.2, 1.4, 2.0);
  const baseGlowRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.016, 8, 32),
    baseRingMat
  );
  baseGlowRing.rotation.x = Math.PI / 2;
  baseGlowRing.position.y = 0.265;
  root.add(basePlinth, hazardBand, upperDeck, baseGlowRing);

  // Lower & Upper copper-titanium toroidal coils
  const lowerCoil = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.055, 12, 32),
    mat("#b45309", 65)
  );
  lowerCoil.rotation.x = Math.PI / 2;
  lowerCoil.position.y = 0.34;
  lowerCoil.castShadow = true;

  const upperCoil = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.055, 12, 32),
    mat("#b45309", 65)
  );
  upperCoil.rotation.x = Math.PI / 2;
  upperCoil.position.y = 2.02;
  upperCoil.castShadow = true;
  root.add(lowerCoil, upperCoil);

  // Reinforced glass containment cylinder (0.96 m diameter, 1.68 m H)
  const glassMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.45, 0.85, 1.0),
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glassCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 1.68, 28, 1, true),
    glassMat
  );
  glassCyl.position.y = 1.18;
  glassCyl.layers.set(NOINK);
  root.add(glassCyl);

  // 4 vertical machined steel ribs with bolt flanges
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const rx = Math.cos(ang) * 0.54;
    const rz = Math.sin(ang) * 0.54;
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.78, 0.10),
      mat("#64748b", 55)
    );
    rib.position.set(rx, 1.18, rz);
    rib.rotation.y = -ang;
    rib.castShadow = true;
    root.add(rib);

    for (const fy of [0.42, 1.18, 1.94]) {
      const flange = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.08, 0.13),
        mat("#1e293b", 35)
      );
      flange.position.set(rx, fy, rz);
      flange.rotation.y = -ang;
      root.add(flange);
    }
  }

  // Top emitter cap & cooling fins (total chamber height = 2.32 m)
  const topCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.58, 0.18, 16),
    mat("#334155", 45)
  );
  topCap.position.y = 2.14;
  topCap.castShadow = true;
  const topSpire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.24, 0.14, 12),
    mat("#475569", 55)
  );
  topSpire.position.y = 2.27;
  const topBeaconMat = glowMat(0.3, 1.5, 2.2);
  const topBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), topBeaconMat);
  topBeacon.position.y = 2.34;
  root.add(topCap, topSpire, topBeacon);

  // Central Chrono-Core + 2 counter-rotating gyro rings + internal spark arcs (y = 1.18 m)
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, 1.18, 0);
  root.add(coreGroup);

  const coreMat = glowMat(0.45, 1.8, 2.6);
  const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(0.20, 20, 20), coreMat);
  const auraMat = glowMat(0.25, 1.2, 2.2, 0.32);
  const auraSphere = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 18), auraMat);
  auraSphere.layers.set(NOINK);

  const gyroOuter = new THREE.Group();
  const gyroOuterMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.022, 10, 32),
    mat("#cbd5e1", 70)
  );
  gyroOuter.add(gyroOuterMesh);

  const gyroInner = new THREE.Group();
  const gyroInnerMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.30, 0.018, 10, 28),
    mat("#f59e0b", 70)
  );
  gyroInner.add(gyroInnerMesh);

  coreGroup.add(coreSphere, auraSphere, gyroOuter, gyroInner);

  // 4 internal spark arc meshes
  const sparkMat = glowMat(2.2, 0.7, 0.5);
  const sparks: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.36, 0.02), sparkMat);
    s.visible = false;
    s.layers.set(NOINK);
    coreGroup.add(s);
    sparks.push(s);
  }

  // 3 Thick braided floor power cables connecting chamber base to console (0.055 m dia)
  for (let i = 0; i < 3; i++) {
    const offset = (i - 1) * 0.09;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.55 + offset * 0.4, 0.04, 0.35 + offset),
      new THREE.Vector3(0.82 + offset * 0.3, 0.035, 0.65 + offset * 0.6),
      new THREE.Vector3(1.12 + offset * 0.2, 0.04, 0.96 + offset * 0.3),
    ]);
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.026, 8, false),
      mat(i === 1 ? "#b45309" : "#1e293b", 25)
    );
    cable.castShadow = true;
    root.add(cable);
  }

  // Compact Control Unit (0.78 m W x 1.04 m H x 0.54 m D, waist-high for 1.72 m scientist)
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(1.25, 0, 1.05);
  consoleGroup.rotation.y = -0.48;
  root.add(consoleGroup);

  const consoleBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.86, 0.54),
    mat("#334155", 28)
  );
  consoleBase.position.y = 0.43;
  consoleBase.castShadow = true;
  consoleBase.receiveShadow = true;

  // Sloped top deck (y = 0.86..1.04 m)
  const consoleTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.80, 0.14, 0.56),
    mat("#475569", 35)
  );
  consoleTop.position.set(0, 0.92, 0.02);
  consoleTop.rotation.x = 0.36;
  consoleTop.castShadow = true;
  consoleGroup.add(consoleBase, consoleTop);

  // Main Digital Display on sloped face (0.58 m W x 0.32 m H)
  const dispCanvas = document.createElement("canvas");
  dispCanvas.width = 512;
  dispCanvas.height = 288;
  const dispCtx = dispCanvas.getContext("2d")!;
  const dispTex = new THREE.CanvasTexture(dispCanvas);
  dispTex.colorSpace = THREE.SRGBColorSpace;
  const dispMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.32),
    new THREE.MeshBasicMaterial({ map: dispTex, toneMapped: false })
  );
  dispMesh.position.set(0, 1.02, -0.02);
  dispMesh.rotation.x = -Math.PI / 2 + 0.36;
  consoleGroup.add(dispMesh);

  // Tactile activation button (0.085 m dome) + metallic bezel
  const btnBezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.062, 0.025, 16),
    mat("#94a3b8", 60)
  );
  btnBezel.position.set(-0.20, 0.95, 0.19);
  btnBezel.rotation.x = 0.36;
  const btnDomeMat = glowMat(0.2, 1.5, 2.0);
  const btnDome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.036, 16),
    btnDomeMat
  );
  btnDome.position.set(-0.20, 0.965, 0.195);
  btnDome.rotation.x = 0.36;
  consoleGroup.add(btnBezel, btnDome);

  // Row of 4 toggle switches + 2 analog gauges
  for (let i = 0; i < 4; i++) {
    const sw = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.045, 0.018),
      mat("#cbd5e1", 55)
    );
    sw.position.set(0.02 + i * 0.06, 0.96, 0.19);
    sw.rotation.x = 0.36;
    consoleGroup.add(sw);
  }
  for (let i = 0; i < 2; i++) {
    const gauge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.02, 14),
      mat("#e2e8f0", 40)
    );
    gauge.position.set(-0.08 + i * 0.11, 0.95, 0.19);
    gauge.rotation.x = 0.36;
    consoleGroup.add(gauge);
  }

  // Hinged Wiring Access Bay on front face of console (y = 0.22..0.72 m)
  const bayRecess = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.46, 0.04),
    mat("#1e293b")
  );
  bayRecess.position.set(0, 0.45, 0.255);
  consoleGroup.add(bayRecess);

  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.26, 0.018),
    new THREE.MeshBasicMaterial({ color: "#065f46" })
  );
  pcb.position.set(0.11, 0.46, 0.275);
  consoleGroup.add(pcb);

  const wireColors = ["#ef4444", "#38bdf8", "#facc15", "#22c55e", "#f97316"];
  for (let i = 0; i < 5; i++) {
    const wx = -0.19 + i * 0.075;
    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.40, 8),
      new THREE.MeshBasicMaterial({ color: wireColors[i] })
    );
    wire.position.set(wx, 0.45, 0.28);
    wire.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
    consoleGroup.add(wire);
  }

  const baySparkMat = glowMat(2.5, 1.8, 0.4);
  const baySpark = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), baySparkMat);
  baySpark.position.set(0.05, 0.48, 0.28);
  baySpark.visible = false;
  baySpark.layers.set(NOINK);
  consoleGroup.add(baySpark);

  const wiringPanelPivot = new THREE.Group();
  wiringPanelPivot.position.set(-0.27, 0.45, 0.275);
  const wiringDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.48, 0.025),
    mat("#475569", 30)
  );
  wiringDoor.position.set(0.27, 0, 0);
  wiringDoor.castShadow = true;
  wiringPanelPivot.add(wiringDoor);
  consoleGroup.add(wiringPanelPivot);

  const drawDisplay = (mode: MachineDisplayMode, countdownSec: number, dead: boolean, frame: number) => {
    if (dead) {
      dispCtx.fillStyle = "#060911";
      dispCtx.fillRect(0, 0, 512, 288);
      dispCtx.strokeStyle = "#1e293b";
      dispCtx.lineWidth = 6;
      dispCtx.strokeRect(8, 8, 496, 272);
      dispCtx.fillStyle = "#475569";
      dispCtx.font = "bold 28px monospace";
      dispCtx.textAlign = "center";
      dispCtx.fillText("SYSTEM OFFLINE", 256, 152);
      dispTex.needsUpdate = true;
      return;
    }

    const isRed = mode === "countdown" || mode === "zero";
    dispCtx.fillStyle = isRed ? "#1a0408" : "#041624";
    dispCtx.fillRect(0, 0, 512, 288);

    dispCtx.strokeStyle = isRed ? "#ef4444" : "#38bdf8";
    dispCtx.lineWidth = 6;
    dispCtx.strokeRect(10, 10, 492, 268);

    dispCtx.textAlign = "center";
    if (mode === "ready") {
      dispCtx.fillStyle = "#38bdf8";
      dispCtx.font = "bold 26px monospace";
      dispCtx.fillText("CHRONO-FIELD READY", 256, 78);
      dispCtx.fillStyle = "#e0f2fe";
      dispCtx.font = "bold 72px monospace";
      dispCtx.fillText("00:00.00", 256, 174);
      dispCtx.fillStyle = "#4ade80";
      dispCtx.font = "bold 22px monospace";
      dispCtx.fillText("PRESS TO PAUSE TIME", 256, 236);
    } else if (mode === "paused") {
      dispCtx.fillStyle = "#38bdf8";
      dispCtx.font = "bold 28px monospace";
      dispCtx.fillText("TEMPORAL FIELD ACTIVE", 256, 82);
      dispCtx.fillStyle = "#7dd3fc";
      dispCtx.font = "bold 62px monospace";
      dispCtx.fillText("PAUSED", 256, 172);
      dispCtx.fillStyle = "#bae6fd";
      dispCtx.font = "bold 22px monospace";
      dispCtx.fillText("WORLD LOCKED", 256, 236);
    } else if (mode === "countdown") {
      const clamped = Math.max(0, countdownSec);
      const secs = Math.floor(clamped);
      const cs = Math.floor((clamped - secs) * 100);
      const text = `00:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
      dispCtx.fillStyle = "#fca5a5";
      dispCtx.font = "bold 24px monospace";
      dispCtx.fillText("WARNING: REVERSE TIMER", 256, 62);
      dispCtx.fillStyle = "#ff2a2a";
      dispCtx.font = "bold 84px monospace";
      dispCtx.fillText(text, 256, 168);
      const blinkOn = frame % 12 < 8;
      dispCtx.fillStyle = blinkOn ? "#ef4444" : "#7f1d1d";
      dispCtx.fillRect(66, 204, 380, 44);
      dispCtx.fillStyle = "#ffffff";
      dispCtx.font = "bold 24px monospace";
      dispCtx.fillText("CONTROLS LOCKED", 256, 234);
    } else {
      dispCtx.fillStyle = "#ef4444";
      dispCtx.font = "bold 84px monospace";
      dispCtx.fillText("00:00.00", 256, 140);
      dispCtx.fillStyle = "#fca5a5";
      dispCtx.font = "bold 26px monospace";
      dispCtx.fillText("OVERRIDE FAILED", 256, 198);
      dispCtx.fillStyle = "#f87171";
      dispCtx.font = "bold 22px monospace";
      dispCtx.fillText("FIELD PERMANENT", 256, 238);
    }
    dispTex.needsUpdate = true;
  };

  const setMachineState = (state: TimeMachineState) => {
    const {
      mode,
      countdownSec,
      instability,
      buttonPressed = false,
      wiringOpen = false,
      dead = false,
      frame,
    } = state;

    drawDisplay(mode, countdownSec, dead, frame);
    btnDome.position.y = buttonPressed ? 0.948 : 0.965;
    wiringPanelPivot.rotation.y = wiringOpen ? -1.45 : 0;

    if (dead) {
      coreMat.color.setRGB(0.08, 0.12, 0.18);
      auraMat.opacity = 0;
      baseRingMat.color.setRGB(0.08, 0.12, 0.18);
      topBeaconMat.color.setRGB(0.1, 0.12, 0.16);
      btnDomeMat.color.setRGB(0.15, 0.15, 0.2);
      sparks.forEach((s) => (s.visible = false));
      baySpark.visible = false;
      coreGroup.position.set(0, 1.18, 0);
      return;
    }

    const isRed = mode === "countdown" || mode === "zero";
    const jitter = instability * 0.025;
    coreGroup.position.set(
      Math.sin(frame * 1.9) * jitter,
      1.18 + Math.cos(frame * 2.3) * jitter * 0.6,
      Math.cos(frame * 1.7) * jitter
    );

    const spinRate = 0.03 + instability * 0.14;
    gyroOuter.rotation.set(frame * spinRate, frame * spinRate * 0.7, 0);
    gyroInner.rotation.set(-frame * spinRate * 1.3, 0, frame * spinRate * 1.1);

    if (isRed) {
      const pulse = 0.8 + 0.4 * Math.sin(frame * 0.6);
      coreMat.color.setRGB(2.4 * pulse, 0.35, 0.25);
      auraMat.color.setRGB(2.0, 0.2, 0.15);
      auraMat.opacity = 0.28 + instability * 0.25;
      baseRingMat.color.setRGB(2.2, 0.25, 0.2);
      topBeaconMat.color.setRGB(2.5 * pulse, 0.2, 0.2);
      btnDomeMat.color.setRGB(2.0, 0.2, 0.2);
    } else {
      coreMat.color.setRGB(0.45, 1.85, 2.65);
      auraMat.color.setRGB(0.25, 1.2, 2.2);
      auraMat.opacity = mode === "paused" ? 0.36 : 0.22;
      baseRingMat.color.setRGB(0.25, 1.5, 2.2);
      topBeaconMat.color.setRGB(0.3, 1.6, 2.3);
      btnDomeMat.color.setRGB(0.2, 1.6, 2.1);
    }

    sparks.forEach((s, idx) => {
      s.visible = instability > 0.2 && (frame + idx * 3) % 5 < 3;
      if (s.visible) {
        const a = frame * 0.7 + idx * 1.57;
        s.position.set(Math.cos(a) * 0.26, Math.sin(a * 1.3) * 0.18, Math.sin(a) * 0.26);
        s.rotation.set(a, a * 0.5, a * 0.8);
      }
    });

    baySpark.visible = wiringOpen && frame % 7 < 3;
    if (baySpark.visible) {
      baySpark.position.set(
        -0.08 + ((frame * 17) % 16) * 0.01,
        0.42 + ((frame * 13) % 10) * 0.01,
        0.28
      );
    }
  };

  return { root, consoleGroup, wiringPanelPivot, setMachineState };
}

export interface FrozenRainHandle {
  root: THREE.Group;
  update: (tSec: number, frozen: boolean) => void;
}

/**
 * 180 individual 3D glossy teardrop raindrops (0.014-0.022 m radius, 0.042-0.062 m tall)
 * suspended midair across the street corridor when frozen = true.
 */
export function createFrozenRain(count = 180): FrozenRainHandle {
  const root = new THREE.Group();
  const geo = new THREE.ConeGeometry(0.016, 0.056, 7);
  // Flip cone so round base is down (teardrop)
  geo.rotateX(Math.PI);

  const dropMat = new THREE.MeshPhongMaterial({
    color: "#bae6fd",
    emissive: "#38bdf8",
    emissiveIntensity: 0.35,
    specular: "#ffffff",
    shininess: 110,
    transparent: true,
    opacity: 0.88,
  });

  const drops: Array<{
    mesh: THREE.Mesh;
    x: number;
    baseY: number;
    z: number;
    speed: number;
  }> = [];

  for (let i = 0; i < count; i++) {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233) * 24634.6345;
    const s3 = Math.sin(i * 39.425) * 15973.1234;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);

    const x = -3.4 + r1 * 6.8;
    const baseY = 0.35 + r2 * 3.85;
    const z = -5.4 + r3 * 9.8;
    const sc = 0.85 + (i % 5) * 0.1;

    const m = new THREE.Mesh(geo, dropMat);
    m.scale.setScalar(sc);
    m.position.set(x, baseY, z);
    m.layers.set(NOINK);
    root.add(m);
    drops.push({ mesh: m, x, baseY, z, speed: 6.5 + (i % 4) * 1.1 });
  }

  const update = (tSec: number, frozen: boolean) => {
    for (const d of drops) {
      if (frozen) {
        d.mesh.position.set(d.x, d.baseY, d.z);
      } else {
        const y = 4.2 - (((4.2 - d.baseY) + tSec * d.speed) % 3.9);
        d.mesh.position.set(d.x, y, d.z);
      }
    }
  };

  return { root, update };
}

export interface FrozenBirdsHandle {
  root: THREE.Group;
}

/**
 * 5 sculpted 3D birds (0.46-0.54 m wingspan) frozen midflight at varied heights and banking angles.
 */
export function createFrozenBirds(): FrozenBirdsHandle {
  const root = new THREE.Group();
  const bodyMat = mat("#334155", 20);
  const wingMat = mat("#475569", 15);
  const beakMat = mat("#f59e0b", 30);

  const specs = [
    { pos: [-1.15, 2.55, -2.4] as [number, number, number], rot: [0.12, 0.45, -0.22] as [number, number, number], wingTilt: 0.35, scale: 1.0 },
    { pos: [0.95, 2.85, -3.2] as [number, number, number], rot: [-0.08, -0.52, 0.18] as [number, number, number], wingTilt: -0.25, scale: 0.95 },
    { pos: [-0.25, 3.25, -4.1] as [number, number, number], rot: [0.05, 0.25, 0.10] as [number, number, number], wingTilt: 0.45, scale: 1.08 },
    { pos: [1.55, 2.25, -1.6] as [number, number, number], rot: [0.15, -0.85, -0.15] as [number, number, number], wingTilt: 0.15, scale: 0.92 },
    { pos: [-1.85, 3.05, -3.8] as [number, number, number], rot: [-0.1, 0.65, 0.26] as [number, number, number], wingTilt: -0.30, scale: 1.02 },
  ];

  for (const sp of specs) {
    const bird = new THREE.Group();
    bird.position.set(...sp.pos);
    bird.rotation.set(...sp.rot);
    bird.scale.setScalar(sp.scale);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), bodyMat);
    torso.scale.set(0.85, 0.85, 1.85);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), bodyMat);
    head.position.set(0, 0.032, 0.11);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.045, 6), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.028, 0.16);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.11), wingMat);
    tail.position.set(0, 0.01, -0.14);
    tail.rotation.x = -0.15;

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.095), wingMat);
      wing.position.set(side * 0.13, 0.03, 0.01);
      wing.rotation.z = side * sp.wingTilt;
      wing.rotation.y = side * -0.22;
      bird.add(wing);
    }

    bird.add(torso, head, beak, tail);
    root.add(bird);
  }

  return { root };
}

export interface FrozenSteamHandle {
  root: THREE.Group;
  update: (tSec: number, frozen: boolean) => void;
}

/**
 * Translucent 3D curling steam wisps (0.06-0.14 m wide, rising 0.28 m above a 0.095 m coffee cup).
 */
export function createFrozenSteamCluster(): FrozenSteamHandle {
  const root = new THREE.Group();
  const steamMat = new THREE.MeshBasicMaterial({
    color: "#f1f5f9",
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });

  const wisps: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
  for (let i = 0; i < 4; i++) {
    const wisp = new THREE.Mesh(
      new THREE.TorusGeometry(0.026 + i * 0.008, 0.009, 8, 16, Math.PI * 1.25),
      steamMat
    );
    const baseY = 0.05 + i * 0.065;
    wisp.position.set((i % 2 === 0 ? 1 : -1) * 0.015, baseY, 0);
    wisp.rotation.z = i * 1.1;
    wisp.rotation.y = i * 0.8;
    wisp.layers.set(NOINK);
    root.add(wisp);
    wisps.push({ mesh: wisp, baseY, phase: i * 1.4 });
  }

  const update = (tSec: number, frozen: boolean) => {
    for (const w of wisps) {
      if (frozen) {
        w.mesh.position.y = w.baseY;
      } else {
        w.mesh.position.y = w.baseY + Math.sin(tSec * 2.4 + w.phase) * 0.022;
        w.mesh.rotation.y = w.phase + tSec * 1.1;
      }
    }
  };

  return { root, update };
}
