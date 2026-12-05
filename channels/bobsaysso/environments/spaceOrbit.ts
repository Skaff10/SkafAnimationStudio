// Reusable 3D Space Orbit, Observatory Dome, and Twin-Moon Coastal Night Sky for Episode 4.
import * as THREE from "three";
import { twoTone, TONE, CHAR } from "../../../apps/renderer/src/videos/bridge/shade";
import { ctex } from "../../../apps/renderer/src/videos/bridge/paint";
import { LIGHTS, LightPreset } from "../../../apps/renderer/src/videos/bridge/lights";

export type SpaceWorldMood = "space" | "observatoryAlert" | "nightSky";

const SPACE_PRESETS: Record<SpaceWorldMood, LightPreset> = {
  space: {
    ...LIGHTS.day,
    az: 60,
    el: 22,
    lit: [1.45, 1.45, 1.52],
    shade: [0.12, 0.14, 0.25],
    lift: [0.02, 0.03, 0.06],
    charTint: [1, 1, 1],
    charShade: 0.85,
    charGrad: 0.05,
    bodyGrad: 0.15,
    sideTint: [0.85, 0.92, 1.0],
    top: "#020617",
    hor: "#090d16",
    fog: "#020617",
    fogNear: 50,
    fogFar: 250,
    sunCol: "#fffbeb",
    sunI: 3.1,
    sky: "#1e293b",
    ground: "#020617",
    hemiI: 0.32,
  },
  observatoryAlert: {
    ...LIGHTS.day,
    az: 30,
    el: 40,
    lit: [1.32, 0.96, 1.02],
    shade: [0.28, 0.16, 0.28],
    lift: [0.06, 0.03, 0.06],
    charTint: [1.0, 0.92, 0.95],
    charShade: 0.84,
    charGrad: 0.08,
    bodyGrad: 0.20,
    sideTint: [0.95, 0.82, 0.88],
    top: "#1e1b4b",
    hor: "#312e81",
    fog: "#1e1b4b",
    fogNear: 14,
    fogFar: 60,
    sunCol: "#fecaca",
    sunI: 1.9,
    sky: "#6366f1",
    ground: "#1e1b4b",
    hemiI: 0.62,
  },
  nightSky: {
    ...LIGHTS.day,
    az: 25,
    el: 45,
    lit: [1.10, 1.20, 1.45],
    shade: [0.16, 0.20, 0.34],
    lift: [0.04, 0.05, 0.10],
    charTint: [0.85, 0.92, 1.05],
    charShade: 0.84,
    charGrad: 0.07,
    bodyGrad: 0.20,
    sideTint: [0.82, 0.88, 1.0],
    top: "#020617",
    hor: "#0f172a",
    fog: "#0f172a",
    fogNear: 25,
    fogFar: 120,
    sunCol: "#e0f2fe",
    sunI: 1.9,
    sky: "#334155",
    ground: "#0f172a",
    hemiI: 0.55,
  },
};

const mat = (color: string, shininess = 0) =>
  shininess > 0
    ? twoTone(new THREE.MeshPhongMaterial({ color, specular: "#ffffff", shininess }), 0.25)
    : twoTone(new THREE.MeshLambertMaterial({ color }));

export interface SpaceOrbitEnv {
  root: THREE.Group;
  spaceGroup: THREE.Group;
  observatoryGroup: THREE.Group;
  coastGroup: THREE.Group;
  earthGroup: THREE.Group;
  familiarMoon: THREE.Mesh;
  secondMoon: THREE.Mesh;
  gravityBeam: THREE.Mesh;
  oceanWaves: THREE.Mesh[];
  applyLighting: (mood: SpaceWorldMood, scene: THREE.Scene, frame: number) => void;
}

export function createSpaceOrbit(): SpaceOrbitEnv {
  const root = new THREE.Group();

  // ---------------- 1. SPACE ORBIT GROUP ----------------
  const spaceGroup = new THREE.Group();
  root.add(spaceGroup);

  const starTex = ctex("deepSpaceStars", 1024, 512, (g, r) => {
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#020617");
    grad.addColorStop(0.5, "#090d1a");
    grad.addColorStop(1, "#020617");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 512);
    // Subtle nebula band
    g.fillStyle = "rgba(56, 189, 248, 0.08)";
    g.beginPath();
    g.ellipse(512, 240, 420, 95, -0.25, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 650; i++) {
      g.fillStyle = r() > 0.8 ? "#e0f2fe" : r() > 0.4 ? "#cbd5e1" : "#64748b";
      g.beginPath();
      g.arc(r() * 1024, r() * 512, 0.7 + r() * 2.0, 0, Math.PI * 2);
      g.fill();
    }
  });
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(48, 24, 16),
    new THREE.MeshBasicMaterial({ map: starTex, side: THREE.BackSide, toneMapped: false })
  );
  spaceGroup.add(skyDome);

  // Earth
  const earthGroup = new THREE.Group();
  spaceGroup.add(earthGroup);

  const earthTex = ctex("planetEarth", 512, 256, (g, r) => {
    g.fillStyle = "#1d4ed8";
    g.fillRect(0, 0, 512, 256);
    // Continents
    const landCols = ["#22c55e", "#16a34a", "#4ade80", "#84cc16"];
    for (let i = 0; i < 18; i++) {
      g.fillStyle = landCols[i % landCols.length];
      g.beginPath();
      g.ellipse(40 + r() * 432, 35 + r() * 186, 22 + r() * 52, 14 + r() * 34, r() * 2, 0, Math.PI * 2);
      g.fill();
    }
    // Polar caps
    g.fillStyle = "#f8fafc";
    g.fillRect(0, 0, 512, 18);
    g.fillRect(0, 238, 512, 18);
  });
  const earthMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.15, 32, 24),
    twoTone(new THREE.MeshLambertMaterial({ map: earthTex }))
  );
  const atmosMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.26, 28, 20),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.35, 0.85, 1.5),
      transparent: true,
      opacity: 0.24,
      side: THREE.BackSide,
      toneMapped: false,
    })
  );
  earthGroup.add(earthMesh, atmosMesh);

  // Familiar Silver Cratered Moon
  const moon1Tex = ctex("familiarMoon", 256, 128, (g, r) => {
    g.fillStyle = "#e2e8f0";
    g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 24; i++) {
      g.fillStyle = "#cbd5e1";
      g.beginPath();
      g.arc(r() * 256, r() * 128, 4 + r() * 11, 0, Math.PI * 2);
      g.fill();
    }
  });
  const familiarMoon = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 24, 18),
    twoTone(new THREE.MeshLambertMaterial({ map: moon1Tex }))
  );
  familiarMoon.position.set(-2.35, 1.85, -1.6);
  spaceGroup.add(familiarMoon);

  // Visually Distinct Jagged Terracotta-Slate Second Moon
  const moon2Tex = ctex("secondMoonRock", 256, 128, (g, r) => {
    g.fillStyle = "#c2593f";
    g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 28; i++) {
      g.fillStyle = i % 2 ? "#7c2d12" : "#fdba74";
      g.beginPath();
      g.arc(r() * 256, r() * 128, 3 + r() * 12, 0, Math.PI * 2);
      g.fill();
    }
  });
  const jaggedGeo = new THREE.IcosahedronGeometry(0.92, 2);
  const pos = jaggedGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const disp = 1 + 0.19 * Math.sin(vx * 7.5 + vy * 9.2) * Math.cos(vz * 8.1);
    pos.setXYZ(i, vx * disp, vy * disp, vz * disp);
  }
  jaggedGeo.computeVertexNormals();
  const secondMoon = new THREE.Mesh(
    jaggedGeo,
    twoTone(new THREE.MeshLambertMaterial({ map: moon2Tex }))
  );
  secondMoon.position.set(1.65, 2.25, -0.2);
  spaceGroup.add(secondMoon);

  // Glowing blue-white gravity tractor beam
  const gravityBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.04, 5.2, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.45, 1.6, 2.5),
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      toneMapped: false,
    })
  );
  gravityBeam.position.set(0.75, 1.1, -0.05);
  gravityBeam.rotation.z = -0.62;
  spaceGroup.add(gravityBeam);

  // ---------------- 2. OBSERVATORY DOME GROUP ----------------
  const observatoryGroup = new THREE.Group();
  root.add(observatoryGroup);

  const obsFloor = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.15, 24), mat("#1e293b"));
  obsFloor.position.y = -0.075;
  obsFloor.receiveShadow = true;
  const obsWall = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.4, 3.6, 24, 1, true),
    mat("#334155")
  );
  obsWall.position.y = 1.8;
  obsWall.material.side = THREE.BackSide;

  // Giant Brass Telescope
  const scopeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.35, 12), mat("#475569", 40));
  scopeBase.position.set(0.65, 0.675, -0.65);
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.9, 14), mat("#d97706", 70));
  scopeTube.position.set(0.55, 1.75, -0.85);
  scopeTube.rotation.set(-0.62, 0, -0.25);

  // Dual-moon Radar Screen
  const radarTex = ctex("obsRadar", 256, 192, (g) => {
    g.fillStyle = "#020617";
    g.fillRect(0, 0, 256, 192);
    g.strokeStyle = "#22d3ee";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(128, 96, 70, 0, Math.PI * 2);
    g.arc(128, 96, 42, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "#2563eb";
    g.beginPath();
    g.arc(128, 96, 16, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#e2e8f0";
    g.beginPath();
    g.arc(82, 66, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ef4444";
    g.beginPath();
    g.arc(178, 118, 13, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#f87171";
    g.font = "bold 18px sans-serif";
    g.fillText("ALERT: 2 MOONS!", 48, 26);
  });
  const radarBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.1, 0.1),
    mat("#0f172a", 20)
  );
  radarBoard.position.set(-0.55, 1.65, -1.65);
  const radarFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 0.96),
    new THREE.MeshBasicMaterial({ map: radarTex, toneMapped: false })
  );
  radarFace.position.set(-0.55, 1.65, -1.59);
  observatoryGroup.add(obsFloor, obsWall, scopeBase, scopeTube, radarBoard, radarFace);

  // ---------------- 3. COASTAL TWIN-MOON NIGHT SKY GROUP ----------------
  const coastGroup = new THREE.Group();
  root.add(coastGroup);

  const coastBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 14),
    new THREE.MeshBasicMaterial({ map: starTex, toneMapped: false })
  );
  coastBackdrop.position.set(0, 4.2, -9.5);
  coastGroup.add(coastBackdrop);

  // Huge twin moons in night sky
  const skyMoon1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.78, 20, 20),
    new THREE.MeshBasicMaterial({ color: "#e2e8f0", toneMapped: false })
  );
  skyMoon1.position.set(-1.35, 3.85, -7.2);
  const skyMoon2 = new THREE.Mesh(
    jaggedGeo,
    new THREE.MeshBasicMaterial({ color: "#e07a5f", toneMapped: false })
  );
  skyMoon2.scale.setScalar(1.05);
  skyMoon2.position.set(1.25, 3.65, -7.0);
  coastGroup.add(skyMoon1, skyMoon2);

  // Pier / boardwalk ground + surging ocean wave strips
  const pier = new THREE.Mesh(new THREE.BoxGeometry(8, 0.35, 3.2), mat("#334155"));
  pier.position.set(0, -0.17, 0.4);
  coastGroup.add(pier);

  const oceanWaves: THREE.Mesh[] = [];
  const waveCols = ["#0369a1", "#0284c7", "#38bdf8"];
  for (let i = 0; i < 3; i++) {
    const w = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.9, 0.45),
      mat(waveCols[i], 30)
    );
    w.position.set(0, 0.15, -2.2 - i * 1.1);
    coastGroup.add(w);
    oceanWaves.push(w);
  }

  // Lights
  const sun = new THREE.DirectionalLight("#fffbeb", 2.8);
  sun.position.set(6, 5, 5);
  const hemi = new THREE.HemisphereLight("#334155", "#020617", 0.5);
  const alertLight = new THREE.PointLight("#ef4444", 0, 14);
  alertLight.position.set(0, 2.9, 0.5);
  root.add(sun, hemi, alertLight);

  const applyLighting = (mood: SpaceWorldMood, scene: THREE.Scene, frame: number) => {
    const p = SPACE_PRESETS[mood];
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

    alertLight.intensity = mood === "observatoryAlert" && Math.sin(frame * 0.55) > 0 ? 5.5 : 0;
  };

  return {
    root,
    spaceGroup,
    observatoryGroup,
    coastGroup,
    earthGroup,
    familiarMoon,
    secondMoon,
    gravityBeam,
    oceanWaves,
    applyLighting,
  };
}
