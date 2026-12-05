// Reusable 3D Cluttered Suburban Garage Environment for Bob Says So Episode 4.
import * as THREE from "three";
import { twoTone, TONE, CHAR } from "../../../apps/renderer/src/videos/bridge/shade";
import { ctex } from "../../../apps/renderer/src/videos/bridge/paint";
import { LIGHTS, LightPreset } from "../../../apps/renderer/src/videos/bridge/lights";

export type GarageMood = "garageWarm" | "garageSurge" | "garageTV" | "garageMoonlight";

const GARAGE_PRESETS: Record<GarageMood, LightPreset> = {
  garageWarm: {
    ...LIGHTS.day,
    az: 35,
    el: 55,
    lit: [1.35, 1.24, 1.08],
    shade: [0.34, 0.31, 0.40],
    lift: [0.06, 0.05, 0.08],
    charTint: [1.0, 0.95, 0.90],
    charShade: 0.85,
    charGrad: 0.07,
    bodyGrad: 0.20,
    sideTint: [0.92, 0.90, 0.95],
    top: "#1e293b",
    hor: "#334155",
    fog: "#1e293b",
    fogNear: 12,
    fogFar: 60,
    sunCol: "#ffedd5",
    sunI: 2.0,
    sky: "#94a3b8",
    ground: "#475569",
    hemiI: 0.65,
  },
  garageSurge: {
    ...LIGHTS.day,
    az: 20,
    el: 40,
    lit: [1.05, 1.38, 1.68],
    shade: [0.16, 0.24, 0.44],
    lift: [0.04, 0.10, 0.18],
    charTint: [0.85, 0.95, 1.05],
    charShade: 0.82,
    charGrad: 0.09,
    bodyGrad: 0.22,
    sideTint: [0.78, 0.92, 1.05],
    top: "#082f49",
    hor: "#0c4a6e",
    fog: "#082f49",
    fogNear: 10,
    fogFar: 50,
    sunCol: "#7dd3fc",
    sunI: 2.3,
    sky: "#38bdf8",
    ground: "#1e293b",
    hemiI: 0.75,
  },
  garageTV: {
    ...LIGHTS.day,
    az: -45,
    el: 35,
    lit: [0.88, 0.98, 1.18],
    shade: [0.18, 0.20, 0.30],
    lift: [0.04, 0.05, 0.09],
    charTint: [0.88, 0.94, 1.02],
    charShade: 0.82,
    charGrad: 0.08,
    bodyGrad: 0.20,
    sideTint: [0.84, 0.90, 1.0],
    top: "#0f172a",
    hor: "#1e293b",
    fog: "#0f172a",
    fogNear: 10,
    fogFar: 48,
    sunCol: "#bae6fd",
    sunI: 1.35,
    sky: "#475569",
    ground: "#1e293b",
    hemiI: 0.55,
  },
  garageMoonlight: {
    ...LIGHTS.day,
    az: 15,
    el: 38,
    lit: [0.95, 1.08, 1.32],
    shade: [0.20, 0.22, 0.34],
    lift: [0.05, 0.06, 0.11],
    charTint: [0.90, 0.94, 1.02],
    charShade: 0.82,
    charGrad: 0.08,
    bodyGrad: 0.20,
    sideTint: [0.85, 0.90, 1.0],
    top: "#090d16",
    hor: "#172554",
    fog: "#0f172a",
    fogNear: 12,
    fogFar: 52,
    sunCol: "#cbd5e1",
    sunI: 1.5,
    sky: "#64748b",
    ground: "#1e293b",
    hemiI: 0.52,
  },
};

const mat = (color: string, shininess = 0) =>
  shininess > 0
    ? twoTone(new THREE.MeshPhongMaterial({ color, specular: "#ffffff", shininess }), 0.25)
    : twoTone(new THREE.MeshLambertMaterial({ color }));

export interface GarageLabEnv {
  root: THREE.Group;
  tvGroup: THREE.Group;
  setOscilloscope: (frame: number, surge: number) => void;
  setTvNews: (frame: number, active: boolean) => void;
  applyLighting: (
    mood: GarageMood,
    camPos: THREE.Vector3,
    target: THREE.Vector3,
    scene: THREE.Scene,
    frame: number,
    surgeGlow?: number
  ) => void;
}

export function createGarageLab(): GarageLabEnv {
  const root = new THREE.Group();

  // Stained garage concrete floor
  const concreteTex = ctex("garageConcrete", 512, 512, (g, r) => {
    g.fillStyle = "#64748b";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 65; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(51,65,85,0.28)" : "rgba(148,163,184,0.18)";
      g.beginPath();
      g.ellipse(r() * 512, r() * 512, 18 + r() * 44, 12 + r() * 32, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = "rgba(30,41,59,0.55)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 256);
    g.lineTo(512, 256);
    g.moveTo(256, 0);
    g.lineTo(256, 512);
    g.stroke();
  });
  concreteTex.repeat.set(4, 4);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    twoTone(new THREE.MeshLambertMaterial({ map: concreteTex }))
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Back wall with framed window opening on the right (x = 0.8..2.0, y = 1.35..2.35)
  const wallTex = ctex("garageWall", 512, 512, (g) => {
    g.fillStyle = "#94a3b8";
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#78889c";
    for (let x = 0; x < 512; x += 64) {
      g.fillRect(x, 0, 8, 512);
    }
    g.fillStyle = "#64748b";
    g.fillRect(0, 440, 512, 72);
  });
  const wallMat = twoTone(new THREE.MeshLambertMaterial({ map: wallTex }));

  // Build back wall in 4 pieces around the window hole (window center x=1.35, y=1.85, w=1.15, h=0.95)
  const backLeft = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.0, 0.22), wallMat);
  backLeft.position.set(-1.82, 2.0, -2.55);
  backLeft.receiveShadow = true;
  const backRight = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.0, 0.22), wallMat);
  backRight.position.set(3.52, 2.0, -2.55);
  const backBottom = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.38, 0.22), wallMat);
  backBottom.position.set(1.35, 0.69, -2.55);
  const backTop = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.68, 0.22), wallMat);
  backTop.position.set(1.35, 3.16, -2.55);
  root.add(backLeft, backRight, backBottom, backTop);

  // Side walls (cramped garage feel)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.0, 10), wallMat);
  leftWall.position.set(-2.65, 2.0, 0.5);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.0, 10), wallMat);
  rightWall.position.set(2.85, 2.0, 0.5);
  root.add(leftWall, rightWall);

  // Exposed wooden ceiling rafters + hanging shop lamp
  for (let z = -2.0; z <= 2.2; z += 1.4) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 0.14), mat("#78350f"));
    beam.position.set(0.1, 3.45, z);
    root.add(beam);
  }
  const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.75, 6), mat("#1e293b"));
  lampCord.position.set(-0.2, 3.08, 0.1);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.20, 12, 1, true), mat("#334155", 40));
  lampShade.position.set(-0.2, 2.68, 0.1);
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 12, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.6, 1.1), toneMapped: false })
  );
  lampBulb.position.set(-0.2, 2.60, 0.1);
  root.add(lampCord, lampShade, lampBulb);

  // Window frame + mullions + recessed 3D night-sky diorama (with BOTH moons visible outside!)
  const winFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.09, 0.28), mat("#451a03"));
  winFrameTop.position.set(1.35, 2.34, -2.53);
  const winFrameBot = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.10, 0.30), mat("#451a03"));
  winFrameBot.position.set(1.35, 1.36, -2.52);
  const winMullionV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.96, 0.25), mat("#451a03"));
  winMullionV.position.set(1.35, 1.85, -2.53);
  const winMullionH = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.25), mat("#451a03"));
  winMullionH.position.set(1.35, 1.85, -2.53);
  root.add(winFrameTop, winFrameBot, winMullionV, winMullionH);

  // Recessed starry night sky behind the window
  const winSkyTex = ctex("windowNightSky", 512, 512, (g, r) => {
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#020617");
    grad.addColorStop(1, "#0f172a");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = r() > 0.7 ? "#e0f2fe" : "#94a3b8";
      g.beginPath();
      g.arc(r() * 512, r() * 512, 0.8 + r() * 1.8, 0, Math.PI * 2);
      g.fill();
    }
  });
  const winSkyPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.6),
    new THREE.MeshBasicMaterial({ map: winSkyTex, toneMapped: false })
  );
  winSkyPlane.position.set(1.35, 1.95, -4.4);
  root.add(winSkyPlane);

  // Familiar pale cratered Moon outside window (upper-left pane)
  const winMoon1Tex = ctex("winMoon1", 128, 128, (g, r) => {
    g.fillStyle = "#e2e8f0";
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 12; i++) {
      g.fillStyle = "#94a3b8";
      g.beginPath();
      g.arc(16 + r() * 96, 16 + r() * 96, 4 + r() * 10, 0, Math.PI * 2);
      g.fill();
    }
  });
  const winMoon1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 18, 18),
    new THREE.MeshBasicMaterial({ map: winMoon1Tex, toneMapped: false })
  );
  winMoon1.position.set(1.04, 2.08, -3.7);
  // Distinct jagged reddish-slate Second Moon outside window (right pane)
  const winMoon2Tex = ctex("winMoon2", 128, 128, (g, r) => {
    g.fillStyle = "#c2593f";
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 14; i++) {
      g.fillStyle = i % 2 ? "#7c2d12" : "#fdba74";
      g.beginPath();
      g.arc(14 + r() * 100, 14 + r() * 100, 4 + r() * 11, 0, Math.PI * 2);
      g.fill();
    }
  });
  const jaggedGeo = new THREE.IcosahedronGeometry(0.27, 1);
  const pos = jaggedGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const k = 1 + 0.16 * Math.sin(vx * 13 + vy * 17) * Math.cos(vz * 11);
    pos.setXYZ(i, vx * k, vy * k, vz * k);
  }
  jaggedGeo.computeVertexNormals();
  const winMoon2 = new THREE.Mesh(
    jaggedGeo,
    new THREE.MeshBasicMaterial({ map: winMoon2Tex, toneMapped: false })
  );
  winMoon2.position.set(1.66, 2.00, -3.65);
  root.add(winMoon1, winMoon2);

  // Wooden Workbench (left side)
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.10, 1.65), mat("#b45309", 15));
  benchTop.position.set(-1.35, 0.82, 0.45);
  benchTop.castShadow = true;
  benchTop.receiveShadow = true;
  const benchBody = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.78, 1.55), mat("#78350f"));
  benchBody.position.set(-1.38, 0.39, 0.45);
  benchBody.castShadow = true;
  root.add(benchTop, benchBody);

  // Blueprint sheet on workbench
  const bpTex = ctex("garageBlueprint", 256, 256, (g) => {
    g.fillStyle = "#1d4ed8";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#bfdbfe";
    g.lineWidth = 2;
    g.strokeRect(12, 12, 232, 232);
    g.beginPath();
    g.arc(128, 128, 72, 0, Math.PI * 2);
    g.arc(128, 128, 44, 0, Math.PI * 2);
    g.stroke();
  });
  const bpPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.44),
    twoTone(new THREE.MeshLambertMaterial({ map: bpTex }))
  );
  bpPlane.rotation.x = -Math.PI / 2;
  bpPlane.rotation.z = 0.14;
  bpPlane.position.set(-1.28, 0.875, 0.15);
  root.add(bpPlane);

  // Oscilloscope on workbench with live animated CanvasTexture screen
  const oscBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.34), mat("#475569", 30));
  oscBox.position.set(-1.58, 1.03, -0.05);
  oscBox.rotation.y = 0.45;
  oscBox.castShadow = true;
  const oscCanvas = document.createElement("canvas");
  oscCanvas.width = 256;
  oscCanvas.height = 160;
  const oscCtx = oscCanvas.getContext("2d")!;
  const oscTex = new THREE.CanvasTexture(oscCanvas);
  oscTex.colorSpace = THREE.SRGBColorSpace;
  const oscScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.18),
    new THREE.MeshBasicMaterial({ map: oscTex, toneMapped: false })
  );
  oscScreen.position.set(-1.42, 1.05, 0.04);
  oscScreen.rotation.y = 0.45 + Math.PI / 2;
  root.add(oscBox, oscScreen);

  const setOscilloscope = (frame: number, surge: number) => {
    oscCtx.fillStyle = "#052e16";
    oscCtx.fillRect(0, 0, 256, 160);
    oscCtx.strokeStyle = surge > 0.3 ? "#38bdf8" : "#4ade80";
    oscCtx.lineWidth = 4;
    oscCtx.beginPath();
    const amp = 18 + surge * 46;
    const freq = 0.08 + surge * 0.18;
    for (let x = 0; x <= 256; x += 6) {
      const y = 80 + Math.sin(x * freq + frame * 0.45) * amp;
      if (x === 0) oscCtx.moveTo(x, y);
      else oscCtx.lineTo(x, y);
    }
    oscCtx.stroke();
    oscTex.needsUpdate = true;
  };

  // Pegboard + background storage shelves + boxes + wire spools
  const pegboard = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.15, 0.06), mat("#b45309"));
  pegboard.position.set(-1.25, 1.75, -2.42);
  root.add(pegboard);

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.9, 0.55), mat("#475569", 20));
  shelf.position.set(-0.2, 0.95, -2.18);
  shelf.castShadow = true;
  const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.42), mat("#d97706"));
  box1.position.set(-0.52, 2.08, -2.15);
  const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.38), mat("#ca8a04"));
  box2.position.set(0.15, 2.04, -2.18);
  root.add(shelf, box1, box2);

  // Rolling Cart + Vintage CRT TV (right-front, visible in Shot 5)
  const tvGroup = new THREE.Group();
  tvGroup.position.set(1.55, 0, 0.65);
  tvGroup.rotation.y = -0.68;
  root.add(tvGroup);

  const tvCart = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.82, 0.54), mat("#334155", 20));
  tvCart.position.y = 0.41;
  tvCart.castShadow = true;
  const tvBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.54, 0.48), mat("#1e293b", 35));
  tvBody.position.y = 1.09;
  tvBody.castShadow = true;

  const tvCanvas = document.createElement("canvas");
  tvCanvas.width = 320;
  tvCanvas.height = 240;
  const tvCtx = tvCanvas.getContext("2d")!;
  const tvTex = new THREE.CanvasTexture(tvCanvas);
  tvTex.colorSpace = THREE.SRGBColorSpace;
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.40),
    new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false })
  );
  tvScreen.position.set(0, 1.11, 0.245);
  tvGroup.add(tvCart, tvBody, tvScreen);

  const setTvNews = (frame: number, active: boolean) => {
    if (!active) {
      tvCtx.fillStyle = "#090d16";
      tvCtx.fillRect(0, 0, 320, 240);
      tvTex.needsUpdate = true;
      return;
    }
    tvCtx.fillStyle = "#0f172a";
    tvCtx.fillRect(0, 0, 320, 240);
    // Earth + two moons graphic inside TV
    tvCtx.fillStyle = "#2563eb";
    tvCtx.beginPath();
    tvCtx.arc(100, 108, 42, 0, Math.PI * 2);
    tvCtx.fill();
    tvCtx.fillStyle = "#e2e8f0";
    tvCtx.beginPath();
    tvCtx.arc(185, 76, 16, 0, Math.PI * 2);
    tvCtx.fill();
    tvCtx.fillStyle = "#e07a5f";
    tvCtx.beginPath();
    tvCtx.arc(235 + Math.sin(frame * 0.08) * 6, 122, 22, 0, Math.PI * 2);
    tvCtx.fill();
    // Red BREAKING NEWS banner
    tvCtx.fillStyle = frame % 12 < 8 ? "#dc2626" : "#b91c1c";
    tvCtx.fillRect(0, 178, 320, 62);
    tvCtx.fillStyle = "#ffffff";
    tvCtx.font = "bold 24px sans-serif";
    tvCtx.fillText("BREAKING: 2ND MOON!", 18, 214);
    tvTex.needsUpdate = true;
  };

  // Lights
  const sun = new THREE.DirectionalLight("#ffedd5", 2.0);
  sun.position.set(2.5, 5.5, 3.5);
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

  const hemi = new THREE.HemisphereLight("#94a3b8", "#334155", 0.65);
  const surgeLight = new THREE.PointLight("#38bdf8", 0, 10);
  surgeLight.position.set(0, 1.45, 0.25);
  const tvLight = new THREE.PointLight("#60a5fa", 0, 6);
  tvLight.position.set(1.25, 1.15, 0.85);
  root.add(hemi, surgeLight, tvLight);

  const applyLighting = (
    mood: GarageMood,
    _camPos: THREE.Vector3,
    _target: THREE.Vector3,
    scene: THREE.Scene,
    frame: number,
    surgeGlow = 0
  ) => {
    const p = GARAGE_PRESETS[mood];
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

    surgeLight.intensity = surgeGlow * (4.5 + Math.sin(frame * 0.8) * 1.4);
    tvLight.intensity = mood === "garageTV" ? 2.4 + Math.sin(frame * 0.6) * 0.45 : 0;
  };

  return { root, tvGroup, setOscilloscope, setTvNews, applyLighting };
}
