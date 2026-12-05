// Reusable 3D Gravity Machine, Floating Garage Tools, and Electric Arcs for Bob Says So Episode 4.
import * as THREE from "three";
import { twoTone } from "../../../apps/renderer/src/videos/bridge/shade";
import { ctex } from "../../../apps/renderer/src/videos/bridge/paint";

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

export interface GravityMachineHandle {
  root: THREE.Group;
  leverPivot: THREE.Group;
  setPower: (level: number, frame: number, leverOn: boolean) => void;
}

/**
 * Hero Gravity Machine: heavy bolted pedestal, 3 counter-rotating metallic gimbal rings
 * with plasma inlays, 4 corner Tesla coils, braided floor cables, angled control console
 * with physical breaker lever, and a multi-layered glowing energy core.
 */
export function createGravityMachine(): GravityMachineHandle {
  const root = new THREE.Group();

  // Hazard-striped concrete/steel base platform
  const hazardTex = ctex("hazardBase", 256, 64, (g) => {
    g.fillStyle = "#eab308";
    g.fillRect(0, 0, 256, 64);
    g.fillStyle = "#1e293b";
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
    new THREE.CylinderGeometry(0.92, 1.02, 0.16, 16),
    mat("#334155", 25)
  );
  basePlinth.position.y = 0.08;
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;

  const hazardBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.93, 0.95, 0.07, 16),
    twoTone(new THREE.MeshLambertMaterial({ map: hazardTex }))
  );
  hazardBand.position.y = 0.14;

  const upperDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.88, 0.14, 16),
    mat("#475569", 35)
  );
  upperDeck.position.y = 0.23;
  upperDeck.castShadow = true;
  upperDeck.receiveShadow = true;
  root.add(basePlinth, hazardBand, upperDeck);

  // Two curved steel yoke uprights supporting the gimbal rings
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.22), mat("#64748b", 40));
    leg.position.set(side * 0.72, 0.85, 0);
    leg.rotation.z = side * 0.08;
    leg.castShadow = true;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 12), mat("#1e293b", 30));
    collar.rotation.z = Math.PI / 2;
    collar.position.set(side * 0.68, 1.38, 0);
    root.add(leg, collar);
  }

  // 4 corner Tesla coils with copper windings and glowing plasma tips
  const coilTips: THREE.MeshBasicMaterial[] = [];
  const coilAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  for (const ang of coilAngles) {
    const cx = Math.cos(ang) * 0.72;
    const cz = Math.sin(ang) * 0.72;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.62, 10), mat("#1e293b", 20));
    post.position.set(cx, 0.54, cz);
    post.castShadow = true;
    const copper = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.28, 12), mat("#b45309", 60));
    copper.position.set(cx, 0.62, cz);
    const tipMat = glowMat(0.4, 1.4, 2.2);
    coilTips.push(tipMat);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), tipMat);
    tip.position.set(cx, 0.90, cz);
    root.add(post, copper, tip);
  }

  // 3 nested counter-rotating gimbal rings
  const gimbalCenter = new THREE.Group();
  gimbalCenter.position.set(0, 1.38, 0);
  root.add(gimbalCenter);

  const outerRing = new THREE.Group();
  const outerTorus = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.058, 12, 36), mat("#94a3b8", 65));
  outerTorus.castShadow = true;
  const outerGlowMat = glowMat(0.3, 1.3, 2.1);
  const outerInlay = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.018, 8, 36), outerGlowMat);
  outerRing.add(outerTorus, outerInlay);
  // 4 bolted brackets on outer ring
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.15), mat("#334155", 30));
    b.position.set(Math.cos(a) * 0.64, Math.sin(a) * 0.64, 0);
    b.rotation.z = a;
    outerRing.add(b);
  }
  gimbalCenter.add(outerRing);

  const midRing = new THREE.Group();
  const midTorus = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.048, 12, 32), mat("#cbd5e1", 70));
  midTorus.castShadow = true;
  const midGlowMat = glowMat(0.4, 1.6, 2.4);
  const midInlay = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.016, 8, 32), midGlowMat);
  midRing.add(midTorus, midInlay);
  gimbalCenter.add(midRing);

  const innerRing = new THREE.Group();
  const innerTorus = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.038, 10, 28), mat("#f59e0b", 70));
  innerTorus.castShadow = true;
  const innerGlowMat = glowMat(0.6, 1.9, 2.6);
  const innerInlay = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.014, 8, 28), innerGlowMat);
  innerRing.add(innerTorus, innerInlay);
  gimbalCenter.add(innerRing);

  // Multi-layered central energy core
  const coreMat = glowMat(0.7, 2.2, 3.0);
  const coreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 20), coreMat);
  const auraMat = glowMat(0.25, 1.2, 2.2, 0.35);
  const auraMesh = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 18), auraMat);
  gimbalCenter.add(coreMesh, auraMesh);

  // Control Console Pedestal (front-right of machine)
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(0.95, 0, 0.58);
  consoleGroup.rotation.y = -0.45;
  root.add(consoleGroup);

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.34), mat("#334155", 20));
  stand.position.y = 0.46;
  stand.castShadow = true;
  stand.receiveShadow = true;

  const panelTex = ctex("gravityConsole", 256, 128, (g) => {
    g.fillStyle = "#0f172a";
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = "#38bdf8";
    g.lineWidth = 4;
    g.strokeRect(8, 8, 240, 112);
    // Dial gauge
    g.beginPath();
    g.arc(68, 68, 36, Math.PI, 0);
    g.strokeStyle = "#e2e8f0";
    g.lineWidth = 4;
    g.stroke();
    g.beginPath();
    g.moveTo(68, 68);
    g.lineTo(92, 42);
    g.strokeStyle = "#ef4444";
    g.lineWidth = 4;
    g.stroke();
    // Waveform
    g.beginPath();
    g.moveTo(124, 64);
    for (let x = 0; x <= 108; x += 6) {
      g.lineTo(124 + x, 64 + Math.sin(x * 0.22) * 18);
    }
    g.strokeStyle = "#22d3ee";
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = "#facc15";
    g.font = "bold 16px sans-serif";
    g.fillText("GRAV-CORE MK1", 122, 28);
  });

  const consoleHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.14, 0.42),
    mat("#475569", 30)
  );
  consoleHead.position.set(0, 0.96, 0);
  consoleHead.rotation.x = 0.35;
  consoleHead.castShadow = true;

  const screenPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.24),
    new THREE.MeshBasicMaterial({ map: panelTex, toneMapped: false })
  );
  screenPlane.position.set(0, 1.03, 0.03);
  screenPlane.rotation.x = -Math.PI / 2 + 0.35;

  // Physical Breaker Lever
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0.29, 0.92, 0.02);
  const leverArm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 8), mat("#cbd5e1", 70));
  leverArm.position.y = 0.14;
  const leverKnob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), mat("#ef4444", 50));
  leverKnob.position.y = 0.28;
  leverPivot.add(leverArm, leverKnob);
  consoleGroup.add(stand, consoleHead, screenPlane, leverPivot);

  // Braided floor cables connecting console to machine base
  const cableCurves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.78, 0.05, 0.48),
      new THREE.Vector3(0.55, 0.04, 0.65),
      new THREE.Vector3(0.32, 0.05, 0.45),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.82, 0.05, 0.56),
      new THREE.Vector3(0.42, 0.04, 0.85),
      new THREE.Vector3(0.10, 0.06, 0.68),
    ]),
  ];
  cableCurves.forEach((curve, idx) => {
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.028, 8, false),
      mat(idx === 0 ? "#1e293b" : "#b91c1c", 20)
    );
    tube.castShadow = true;
    root.add(tube);
  });

  const setPower = (level: number, frame: number, leverOn: boolean) => {
    const p = Math.max(0, Math.min(1.5, level));
    // Smooth ring rotation speeds driven by power level
    const spd = 0.015 + p * 0.14;
    outerRing.rotation.y = frame * spd;
    outerRing.rotation.x = Math.sin(frame * spd * 0.5) * 0.25;
    midRing.rotation.x = frame * spd * 1.35 + 0.6;
    midRing.rotation.z = frame * spd * 0.7;
    innerRing.rotation.y = -frame * spd * 1.8;
    innerRing.rotation.z = Math.cos(frame * spd * 0.8) * 0.5;

    // Core pulse & bloom brightness
    const pulse = 1 + Math.sin(frame * (0.18 + p * 0.35)) * (0.08 + p * 0.12);
    const coreScale = (0.35 + p * 0.95) * pulse;
    coreMesh.scale.setScalar(coreScale);
    auraMesh.scale.setScalar(coreScale * 1.35);
    coreMesh.visible = p > 0.02;
    auraMesh.visible = p > 0.05;

    const glowK = 0.15 + p * 1.9;
    coreMat.color.setRGB(0.6 * glowK, 1.5 * glowK, 2.2 * glowK);
    auraMat.opacity = Math.min(0.65, p * 0.45);
    outerGlowMat.color.setRGB(0.2 * glowK, 0.9 * glowK, 1.5 * glowK);
    midGlowMat.color.setRGB(0.25 * glowK, 1.0 * glowK, 1.7 * glowK);
    innerGlowMat.color.setRGB(0.35 * glowK, 1.2 * glowK, 1.9 * glowK);
    for (const cm of coilTips) {
      cm.color.setRGB(0.3 * glowK, 1.1 * glowK, 1.8 * glowK);
    }

    leverPivot.rotation.x = leverOn ? 0.65 : -0.65;
  };

  return { root, leverPivot, setPower };
}

export interface FloatingToolsHandle {
  root: THREE.Group;
  heroBolt: THREE.Group;
  updateTools: (floatAmount: number, shakeAmount: number, frame: number) => void;
}

interface ToolItem {
  mesh: THREE.Object3D;
  restPos: THREE.Vector3;
  restRot: THREE.Euler;
  orbitR: number;
  orbitH: number;
  speed: number;
  phase: number;
}

/**
 * 18+ procedural 3D garage tools (wrenches, screwdrivers, hammer, gears, hex bolts,
 * coffee mug, hero tiny workbench bolt) that rattle, float, and tumble during the surge.
 */
export function createFloatingTools(): FloatingToolsHandle {
  const root = new THREE.Group();
  const items: ToolItem[] = [];

  const addTool = (
    mesh: THREE.Object3D,
    restPos: [number, number, number],
    restRot: [number, number, number],
    orbitR: number,
    orbitH: number,
    speed: number,
    phase: number
  ) => {
    mesh.position.set(...restPos);
    mesh.rotation.set(...restRot);
    root.add(mesh);
    items.push({
      mesh,
      restPos: new THREE.Vector3(...restPos),
      restRot: new THREE.Euler(...restRot),
      orbitR,
      orbitH,
      speed,
      phase,
    });
  };

  // Hero tiny bolt sitting center-front on the workbench (-1.15, 0.88, 0.65)
  const heroBolt = new THREE.Group();
  const boltHead = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.025, 6), mat("#cbd5e1", 80));
  boltHead.position.y = 0.045;
  const boltShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 8), mat("#94a3b8", 70));
  boltShaft.position.y = 0.015;
  heroBolt.add(boltHead, boltShaft);
  addTool(heroBolt, [-1.08, 0.88, 0.68], [0, 0.3, 0], 0.85, 1.55, 0.07, 0.2);

  // 4 Open-end Wrenches
  for (let i = 0; i < 4; i++) {
    const w = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.042), mat("#cbd5e1", 75));
    const head1 = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.014, 6, 10, Math.PI * 1.4), mat("#cbd5e1", 75));
    head1.rotation.x = Math.PI / 2;
    head1.position.x = 0.13;
    w.add(shaft, head1);
    addTool(
      w,
      [-1.25 + i * 0.18, 0.89, 0.35 + (i % 2) * 0.25],
      [0, i * 0.7, 0],
      0.95 + i * 0.12,
      1.1 + i * 0.22,
      0.045 + i * 0.01,
      i * 1.4
    );
  }

  // 4 Screwdrivers (red/blue/yellow handles)
  const handleCols = ["#ef4444", "#3b82f6", "#f59e0b", "#22c55e"];
  for (let i = 0; i < 4; i++) {
    const sd = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.12, 8), mat(handleCols[i], 45));
    handle.rotation.z = Math.PI / 2;
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6), mat("#e2e8f0", 80));
    tip.rotation.z = Math.PI / 2;
    tip.position.x = 0.13;
    sd.add(handle, tip);
    addTool(
      sd,
      [-0.95 - i * 0.15, 0.89, 0.82 - i * 0.12],
      [0, 0.4 + i * 0.5, 0],
      0.78 + i * 0.15,
      1.3 + i * 0.18,
      0.06 + i * 0.01,
      i * 1.9 + 0.6
    );
  }

  // 2 Claw Hammers
  for (let i = 0; i < 2; i++) {
    const hm = new THREE.Group();
    const hHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.32, 8), mat("#b45309", 20));
    const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), mat("#475569", 60));
    hHead.position.y = 0.15;
    hm.add(hHandle, hHead);
    addTool(
      hm,
      [-1.42 + i * 0.25, 0.90, 0.55 + i * 0.2],
      [Math.PI / 2, i * 1.1, 0],
      1.15 + i * 0.2,
      1.45 + i * 0.3,
      0.04 + i * 0.015,
      i * 2.5
    );
  }

  // 4 Brass Gears
  for (let i = 0; i < 4; i++) {
    const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.026, 10), mat("#d97706", 65));
    addTool(
      gear,
      [-1.05 + i * 0.14, 0.89, 0.15 + i * 0.12],
      [0, i * 0.4, 0],
      0.7 + i * 0.16,
      0.95 + i * 0.28,
      0.055 + i * 0.012,
      i * 1.2 + 2.0
    );
  }

  // 4 Extra Hex Nuts / Bolts
  for (let i = 0; i < 4; i++) {
    const nut = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.014, 6, 6), mat("#94a3b8", 70));
    addTool(
      nut,
      [-1.18 + i * 0.1, 0.88, 0.62 + (i % 2) * 0.1],
      [Math.PI / 2, 0, i * 0.5],
      0.62 + i * 0.14,
      1.65 + i * 0.15,
      0.075 + i * 0.01,
      i * 1.7 + 3.1
    );
  }

  const updateTools = (floatAmount: number, shakeAmount: number, frame: number) => {
    const fl = Math.max(0, Math.min(1, floatAmount));
    const sh = Math.max(0, Math.min(1, shakeAmount));
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (fl <= 0.001) {
        const jx = sh > 0 ? Math.sin(frame * 1.9 + i * 3.1) * 0.018 * sh : 0;
        const jy = sh > 0 ? Math.abs(Math.sin(frame * 2.4 + i * 2.3)) * 0.025 * sh : 0;
        it.mesh.position.set(it.restPos.x + jx, it.restPos.y + jy, it.restPos.z);
        it.mesh.rotation.copy(it.restRot);
      } else {
        const ang = it.phase + frame * it.speed;
        const tx = Math.cos(ang) * it.orbitR;
        const tz = Math.sin(ang) * it.orbitR * 0.85;
        const ty = it.orbitH + Math.sin(frame * 0.12 + it.phase) * 0.22;
        it.mesh.position.set(
          it.restPos.x + (tx - it.restPos.x) * fl,
          it.restPos.y + (ty - it.restPos.y) * fl,
          it.restPos.z + (tz - it.restPos.z) * fl
        );
        it.mesh.rotation.set(
          it.restRot.x + frame * (0.08 + (i % 3) * 0.04) * fl,
          it.restRot.y + frame * (0.06 + (i % 4) * 0.03) * fl,
          it.restRot.z + frame * 0.05 * fl
        );
      }
    }
  };

  return { root, heroBolt, updateTools };
}

export interface ElectricArcsHandle {
  root: THREE.Group;
  updateArcs: (intensity: number, frame: number) => void;
}

/**
 * 6 animated high-emissive cyan-white lightning arcs radiating from the gravity machine core.
 */
export function createElectricArcs(): ElectricArcsHandle {
  const root = new THREE.Group();
  const bolts: THREE.Mesh[] = [];
  const arcMat = glowMat(0.75, 2.1, 3.0);

  for (let i = 0; i < 6; i++) {
    const pts: THREE.Vector3[] = [];
    const baseAngle = (i / 6) * Math.PI * 2;
    for (let s = 0; s <= 6; s++) {
      const t = s / 6;
      const r = 0.15 + t * 1.15;
      const jitter = s === 0 || s === 6 ? 0 : Math.sin(s * 2.7 + i * 1.9) * 0.16;
      pts.push(
        new THREE.Vector3(
          Math.cos(baseAngle + jitter) * r,
          1.38 + (t - 0.3) * 0.55 + Math.cos(s * 3.1 + i) * 0.12,
          Math.sin(baseAngle + jitter) * r
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.016, 5, false), arcMat);
    root.add(mesh);
    bolts.push(mesh);
  }

  const updateArcs = (intensity: number, frame: number) => {
    const active = intensity > 0.05;
    root.visible = active;
    if (!active) return;
    arcMat.color.setRGB(0.6 * intensity * 2.4, 1.7 * intensity * 2.4, 2.8 * intensity * 2.4);
    bolts.forEach((b, i) => {
      const flicker = ((frame * 7 + i * 13) % 5) < 3;
      b.visible = flicker;
      b.rotation.y = (frame * 0.35 + i * 1.1) % (Math.PI * 2);
      b.rotation.z = Math.sin(frame * 0.7 + i) * 0.35;
      b.scale.setScalar(0.75 + intensity * 0.45);
    });
  };

  return { root, updateArcs };
}
