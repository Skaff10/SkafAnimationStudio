import * as THREE from "three";
import {
  Batch,
  V,
  boxGeo,
  quad,
  lam,
  prop,
  kitClone,
  twoTone,
  ctex,
  cobbleHD,
  stoneHD,
  planksHD,
  facadeHD,
  roofHD,
  NOINK,
  StudioLightingRig,
  type Kit,
} from "../../studio";

export type MirrorEnvMode = "bathroom" | "office" | "lab" | "cityNight";

const bathroomTileTex = (tint = "#cfdbe4", grout = "#9fb0bd") =>
  ctex(`bathTile_${tint}`, 512, 512, (g) => {
    g.fillStyle = tint;
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = grout;
    g.lineWidth = 3;
    const rows = 8;
    const cols = 4;
    const rh = 512 / rows;
    const cw = 512 / cols;
    for (let r = 0; r <= rows; r++) {
      const y = r * rh;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(512, y);
      g.stroke();
      const offset = (r % 2) * (cw / 2);
      for (let c = 0; c <= cols; c++) {
        const x = (c * cw + offset) % 512;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + rh);
        g.stroke();
      }
    }
  });

const slateFloorTex = () =>
  ctex("bathSlateFloor", 512, 512, (g) => {
    g.fillStyle = "#5c6a78";
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#3e4a56";
    g.lineWidth = 4;
    for (let i = 0; i <= 4; i++) {
      const p = i * 128;
      g.beginPath();
      g.moveTo(p, 0);
      g.lineTo(p, 512);
      g.stroke();
      g.beginPath();
      g.moveTo(0, p);
      g.lineTo(512, p);
      g.stroke();
    }
  });

const glassSheenTex = () =>
  ctex("mirrorGlassSheen", 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    const grad = g.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, "rgba(185, 225, 250, 0.22)");
    grad.addColorStop(0.32, "rgba(215, 240, 255, 0.06)");
    grad.addColorStop(0.5, "rgba(230, 248, 255, 0.26)");
    grad.addColorStop(0.68, "rgba(180, 220, 245, 0.05)");
    grad.addColorStop(1, "rgba(160, 210, 240, 0.18)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);

    g.strokeStyle = "rgba(255, 255, 255, 0.28)";
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(40, 440);
    g.lineTo(220, 60);
    g.moveTo(110, 460);
    g.lineTo(260, 120);
    g.stroke();
  });

const digitalClockTex = (timeStr: string, label: string, accent: string) =>
  ctex(`clock_${timeStr}_${label}`, 512, 192, (g) => {
    g.fillStyle = "#0b121c";
    g.fillRect(0, 0, 512, 192);
    g.strokeStyle = accent;
    g.lineWidth = 6;
    g.strokeRect(8, 8, 496, 176);
    g.fillStyle = accent;
    g.font = "bold 26px monospace";
    g.textAlign = "center";
    g.fillText(label, 256, 44);
    g.fillStyle = "#e8f6ff";
    g.font = "bold 84px monospace";
    g.fillText(timeStr, 256, 142);
  });

export interface MirrorWorldHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
  setMode: (mode: MirrorEnvMode) => void;
  updateMirrorFx: (opts: {
    fogOpacity: number;
    writeProgress: number;
    doorwayShadow: number;
    shatteredGlass: boolean;
    emergencyProps: boolean;
  }) => void;
}

export function createMirrorWorld(kit: Kit): MirrorWorldHandle {
  const root = new THREE.Group();
  root.name = "future-mirrors-world";

  const rig = new StudioLightingRig(root, {
    enableSky: true,
    enableClouds: true,
    shadowMapSize: 4096,
    minFrustum: 6,
    maxFrustum: 22,
  });

  // =========================================================================
  // 1. BATHROOM SET (Shots 1, 6, 7, 8, 9, 10) — Real Room + Recessed Mirror
  // =========================================================================
  const bathroomGroup = new THREE.Group();
  bathroomGroup.name = "env-bathroom";
  const bBath = new Batch();

  const tileMat = lam("bathTile", () => ({ map: bathroomTileTex("#c8d6e2", "#94a6b5") }));
  const mirrorTileMat = lam("bathMirrorTile", () => ({ map: bathroomTileTex("#adc4d6", "#7e95a8") }));
  const floorMat = lam("bathFloor", () => ({ map: slateFloorTex() }));
  const ceilingMat = twoTone(new THREE.MeshLambertMaterial({ color: "#b6c5d1" }));
  const vanityMat = twoTone(new THREE.MeshLambertMaterial({ color: "#4a5a68" }));
  const counterMat = twoTone(new THREE.MeshPhongMaterial({ color: "#dce6ee", specular: "#ffffff", shininess: 55 }), 0.2);
  const chromeMat = twoTone(new THREE.MeshPhongMaterial({ color: "#b8cad8", specular: "#ffffff", shininess: 95 }), 0.2);
  const frameMat = twoTone(new THREE.MeshPhongMaterial({ color: "#2d3844", specular: "#8aa0b5", shininess: 40 }), 0.2);
  const doorMat = twoTone(new THREE.MeshLambertMaterial({ color: "#35424f" }));
  const darkVoidMat = twoTone(new THREE.MeshLambertMaterial({ color: "#151d26" }));

  // Real bathroom floor, ceiling, side walls, and back wall WITH mirror cutout (-1.15..1.15, 0.98..2.62)
  bBath.add(boxGeo(V(-3.4, -0.1, -2.5), V(3.4, 0, 4.2), 2), floorMat);
  bBath.add(boxGeo(V(-3.4, 3.5, -2.5), V(3.4, 3.7, 4.2)), ceilingMat);
  bBath.add(boxGeo(V(-3.5, 0, -2.5), V(-3.3, 3.5, 4.2)), tileMat);
  bBath.add(boxGeo(V(3.3, 0, -2.5), V(3.5, 3.5, 4.2)), tileMat);
  // Back wall around mirror opening (z = -2.42)
  bBath.add(boxGeo(V(-3.4, 0, -2.52), V(3.4, 0.98, -2.38)), tileMat);
  bBath.add(boxGeo(V(-3.4, 2.62, -2.52), V(3.4, 3.55, -2.38)), tileMat);
  bBath.add(boxGeo(V(-3.4, 0.98, -2.52), V(-1.15, 2.62, -2.38)), tileMat);
  bBath.add(boxGeo(V(1.15, 0.98, -2.52), V(3.4, 2.62, -2.38)), tileMat);

  // Mirror frame relief
  bBath.add(boxGeo(V(-1.22, 0.92, -2.42), V(1.22, 1.0, -2.3)), frameMat);
  bBath.add(boxGeo(V(-1.22, 2.6, -2.42), V(1.22, 2.68, -2.3)), frameMat);
  bBath.add(boxGeo(V(-1.22, 0.98, -2.42), V(-1.13, 2.62, -2.3)), frameMat);
  bBath.add(boxGeo(V(1.13, 0.98, -2.42), V(1.22, 2.62, -2.3)), frameMat);

  // Real Vanity + Sink + Faucet (z = -2.38..-1.58)
  bBath.add(boxGeo(V(-1.45, 0, -2.38), V(1.45, 0.88, -1.62)), vanityMat);
  bBath.add(boxGeo(V(-1.5, 0.88, -2.4), V(1.5, 0.95, -1.58)), counterMat);
  bBath.add(boxGeo(V(-0.42, 0.91, -2.22), V(0.42, 0.98, -1.72)), chromeMat);
  bBath.add(boxGeo(V(-0.04, 0.95, -2.3), V(0.04, 1.18, -2.22)), chromeMat);
  bBath.add(boxGeo(V(-0.04, 1.12, -2.24), V(0.04, 1.18, -2.02)), chromeMat);

  // Recessed 3D Mirror Room (z = -2.45 .. -5.6) — cool-tinted reflection of the bathroom
  bBath.add(boxGeo(V(-3.4, -0.1, -5.6), V(3.4, 0, -2.45), 2), floorMat);
  bBath.add(boxGeo(V(-3.4, 3.5, -5.6), V(3.4, 3.7, -2.45)), ceilingMat);
  bBath.add(boxGeo(V(-3.4, 0, -5.6), V(-3.2, 3.5, -2.45)), mirrorTileMat);
  bBath.add(boxGeo(V(3.2, 0, -5.6), V(3.4, 3.5, -2.45)), mirrorTileMat);
  // Reflected back wall with open doorway on right-center (x: 0.35..1.35)
  bBath.add(boxGeo(V(-3.4, 0, -5.65), V(0.35, 3.5, -5.45)), mirrorTileMat);
  bBath.add(boxGeo(V(1.35, 0, -5.65), V(3.4, 3.5, -5.45)), mirrorTileMat);
  bBath.add(boxGeo(V(0.35, 2.35, -5.65), V(1.35, 3.5, -5.45)), mirrorTileMat);
  bBath.add(boxGeo(V(0.35, 0, -6.4), V(1.35, 2.35, -5.55)), darkVoidMat);
  bBath.add(boxGeo(V(1.28, 0, -5.5), V(1.36, 2.35, -4.75)), doorMat);

  // Reflected vanity inside mirror (z = -3.22..-2.46)
  bBath.add(boxGeo(V(-1.45, 0, -3.22), V(1.45, 0.88, -2.46)), vanityMat);
  bBath.add(boxGeo(V(-1.5, 0.88, -3.26), V(1.5, 0.95, -2.44)), counterMat);
  bBath.add(boxGeo(V(-0.42, 0.91, -3.12), V(0.42, 0.98, -2.62)), chromeMat);

  // Near-camera bathroom towel rack / plant prop for bokeh depth
  const bathFgPlant = kitClone(kit, "plant_bushDetailed", 0.55);
  if (bathFgPlant) {
    bathFgPlant.position.set(1.45, 0.95, -1.85);
    bathroomGroup.add(bathFgPlant);
  }
  bBath.build(bathroomGroup);

  // Glass sheen plane (NOINK)
  const sheenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.26, 1.6),
    new THREE.MeshBasicMaterial({
      map: glassSheenTex(),
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    })
  );
  sheenMesh.position.set(0, 1.8, -2.37);
  sheenMesh.layers.set(NOINK);
  bathroomGroup.add(sheenMesh);

  // Dynamic condensation + "BEHIND YOU." canvas plane (NOINK)
  const fogCanvas = document.createElement("canvas");
  fogCanvas.width = 640;
  fogCanvas.height = 480;
  const fogCtx = fogCanvas.getContext("2d")!;
  const fogTex = new THREE.CanvasTexture(fogCanvas);
  const fogMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.22, 1.58),
    new THREE.MeshBasicMaterial({
      map: fogTex,
      transparent: true,
      opacity: 1,
      depthWrite: false,
    })
  );
  fogMesh.position.set(0, 1.8, -2.35);
  fogMesh.layers.set(NOINK);
  bathroomGroup.add(fogMesh);

  // Shattered glass shards inside mirror (Shot 1)
  const shardsGroup = new THREE.Group();
  const shardMat = new THREE.MeshBasicMaterial({ color: "#d4f2ff", transparent: true, opacity: 0.85 });
  const shardOffsets: [number, number, number, number][] = [
    [-0.18, 0.99, -2.78, 0.3],
    [0.05, 0.99, -2.85, -0.4],
    [0.24, 0.99, -2.74, 0.8],
    [-0.08, 0.99, -2.96, 1.1],
    [0.14, 0.99, -2.92, -0.9],
  ];
  for (const [sx, sy, sz, rot] of shardOffsets) {
    const s = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 3), shardMat);
    s.position.set(sx, sy, sz);
    s.rotation.set(Math.PI / 2, rot, 0.2);
    s.layers.set(NOINK);
    shardsGroup.add(s);
  }
  bathroomGroup.add(shardsGroup);

  // Doorway silhouette inside the mirror (Shot 10)
  const shadowFigure = new THREE.Group();
  const shadowMat = new THREE.MeshBasicMaterial({ color: "#090d14" });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.05, 0.22), shadowMat);
  torso.position.set(0, 1.05, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), shadowMat);
  head.position.set(0, 1.76, 0);
  shadowFigure.add(torso, head);
  shadowFigure.position.set(0.85, 0, -5.2);
  shadowFigure.layers.set(NOINK);
  shadowFigure.traverse((o) => o.layers.set(NOINK));
  bathroomGroup.add(shadowFigure);

  root.add(bathroomGroup);

  // =========================================================================
  // 2. OFFICE / ELEVATOR LOBBY SET (Shot 2)
  // =========================================================================
  const officeGroup = new THREE.Group();
  officeGroup.name = "env-office";
  const bOff = new Batch();

  const offFloorMat = lam("offFloor", () => ({ map: planksHD() }));
  const offWallMat = twoTone(new THREE.MeshLambertMaterial({ color: "#c4d0db" }));
  const steelMat = twoTone(new THREE.MeshPhongMaterial({ color: "#9eb0c0", specular: "#eef7ff", shininess: 85 }), 0.2);
  const deskMat = twoTone(new THREE.MeshLambertMaterial({ color: "#51606e" }));

  bOff.add(boxGeo(V(-4.5, -0.1, -3.5), V(4.5, 0, 4.5), 2), offFloorMat);
  bOff.add(boxGeo(V(-4.5, 3.8, -3.5), V(4.5, 4.0, 4.5)), offWallMat);
  bOff.add(boxGeo(V(-4.6, 0, -3.5), V(-4.4, 3.8, 4.5)), offWallMat);
  bOff.add(boxGeo(V(4.4, 0, -3.5), V(4.6, 3.8, 4.5)), offWallMat);

  // Back wall with mirror/elevator glass opening (-1.4..1.4, 0.7..2.8)
  bOff.add(boxGeo(V(-4.5, 0, -2.5), V(4.5, 0.7, -2.35)), offWallMat);
  bOff.add(boxGeo(V(-4.5, 2.8, -2.5), V(4.5, 3.8, -2.35)), offWallMat);
  bOff.add(boxGeo(V(-4.5, 0.7, -2.5), V(-1.4, 2.8, -2.35)), offWallMat);
  bOff.add(boxGeo(V(1.4, 0.7, -2.5), V(4.5, 2.8, -2.35)), offWallMat);
  // Brushed steel elevator surround
  bOff.add(boxGeo(V(-1.52, 0, -2.42), V(-1.38, 2.85, -2.26)), steelMat);
  bOff.add(boxGeo(V(1.38, 0, -2.42), V(1.52, 2.85, -2.26)), steelMat);
  bOff.add(boxGeo(V(-1.52, 2.75, -2.42), V(1.52, 2.9, -2.26)), steelMat);

  // Recessed office reflection space (z = -2.45..-4.8)
  bOff.add(boxGeo(V(-3.2, -0.1, -4.8), V(3.2, 0, -2.45)), offFloorMat);
  bOff.add(boxGeo(V(-3.2, 0, -4.9), V(3.2, 3.8, -4.7)), offWallMat);
  bOff.add(boxGeo(V(-1.3, 0, -2.1), V(1.3, 0.76, -1.35)), deskMat);
  bOff.add(boxGeo(V(-1.3, 0, -3.1), V(1.3, 0.76, -2.46)), deskMat);

  const offPlant = kitClone(kit, "plant_bush", 0.75);
  if (offPlant) {
    offPlant.position.set(1.85, 0, -1.9);
    officeGroup.add(offPlant);
  }
  bOff.build(officeGroup);

  const offGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.76, 2.06),
    new THREE.MeshBasicMaterial({ map: glassSheenTex(), transparent: true, opacity: 0.34, depthWrite: false })
  );
  offGlass.position.set(0, 1.75, -2.33);
  offGlass.layers.set(NOINK);
  officeGroup.add(offGlass);

  // Glowing phone alert inside the office reflection
  const phoneGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.18),
    new THREE.MeshBasicMaterial({ color: "#4de1ff" })
  );
  phoneGlow.position.set(-0.35, 0.92, -2.72);
  phoneGlow.rotation.x = -0.5;
  phoneGlow.layers.set(NOINK);
  officeGroup.add(phoneGlow);

  root.add(officeGroup);

  // =========================================================================
  // 3. SCIENCE LAB SET (Shot 3) — Twin Clocks (+10.00s) & Test Mirror
  // =========================================================================
  const labGroup = new THREE.Group();
  labGroup.name = "env-lab";
  const bLab = new Batch();

  const labWallMat = twoTone(new THREE.MeshLambertMaterial({ color: "#bccad6" }));
  const labFloorMat = lam("labFloor", () => ({ map: slateFloorTex() }));
  const labBenchMat = twoTone(new THREE.MeshLambertMaterial({ color: "#3d4d5c" }));

  bLab.add(boxGeo(V(-4.5, -0.1, -4.5), V(4.5, 0, 4.5), 2), labFloorMat);
  bLab.add(boxGeo(V(-4.5, 3.8, -4.5), V(4.5, 4.0, 4.5)), labWallMat);
  bLab.add(boxGeo(V(-4.6, 0, -4.5), V(-4.4, 3.8, 4.5)), labWallMat);
  bLab.add(boxGeo(V(4.4, 0, -4.5), V(4.6, 3.8, 4.5)), labWallMat);
  bLab.add(boxGeo(V(-4.5, 0, -4.5), V(4.5, 3.8, -4.3)), labWallMat);

  // Freestanding vertical test mirror rig at z = -1.9
  bLab.add(boxGeo(V(-1.35, 0, -2.05), V(-1.2, 2.75, -1.8)), steelMat);
  bLab.add(boxGeo(V(1.2, 0, -2.05), V(1.35, 2.75, -1.8)), steelMat);
  bLab.add(boxGeo(V(-1.35, 2.6, -2.05), V(1.35, 2.75, -1.8)), steelMat);
  bLab.add(boxGeo(V(-1.35, 0, -2.05), V(1.35, 0.25, -1.8)), steelMat);
  bLab.add(boxGeo(V(-2.2, 0, -1.4), V(-1.3, 0.85, -0.7)), labBenchMat);
  bLab.build(labGroup);

  const labGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.35),
    new THREE.MeshBasicMaterial({ map: glassSheenTex(), transparent: true, opacity: 0.35, depthWrite: false })
  );
  labGlass.position.set(0, 1.42, -1.82);
  labGlass.layers.set(NOINK);
  labGroup.add(labGlass);

  // Twin Digital Clocks (NOINK)
  const realClock = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.36),
    new THREE.MeshBasicMaterial({ map: digitalClockTex("08:14:00", "REAL TIME", "#7ab8ff") })
  );
  realClock.position.set(-0.85, 2.32, -1.15);
  realClock.rotation.y = 0.22;
  realClock.layers.set(NOINK);
  labGroup.add(realClock);

  const mirrorClock = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 0.4),
    new THREE.MeshBasicMaterial({ map: digitalClockTex("08:14:10", "MIRROR (+10.0s)", "#4effd2") })
  );
  mirrorClock.position.set(0.32, 2.32, -2.25);
  mirrorClock.layers.set(NOINK);
  labGroup.add(mirrorClock);

  root.add(labGroup);

  // =========================================================================
  // 4. NIGHT CITY / SHOPFRONT SET (Shots 4 & 5)
  // =========================================================================
  const cityGroup = new THREE.Group();
  cityGroup.name = "env-cityNight";
  const bCity = new Batch();

  const roadMat = lam("cmRoad", () => ({ map: cobbleHD() }));
  const walkMat = lam("cmWalk", () => ({ map: stoneHD("curbHD") }));
  const shopWallMat = lam("cmShop", () => ({
    map: facadeHD("cmShopFac", 7, 5, { wall: "#66788a", shutter: "#2b3744", door: false }),
  }));
  const shopTrimMat = lam("cmTrim", () => ({ color: "#4d5c6b" }));
  const roofMat = lam("cmRoof", () => ({ map: roofHD("#424c5c", true), side: THREE.DoubleSide }));
  const barrierMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e06d3b" }));
  const stripeMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f2f5f8" }));

  // Street & Sidewalks
  bCity.add(boxGeo(V(-14, -0.1, -28), V(14, 0, 8), 2), roadMat);
  bCity.add(boxGeo(V(-14, 0, -28), V(-2.4, 0.14, 8), 2), walkMat);
  bCity.add(boxGeo(V(2.4, 0, -28), V(14, 0.14, 8), 2), walkMat);

  // Left Shopfront Building with recessed glass window opening (z = -3.2 .. -0.4)
  bCity.add(boxGeo(V(-7.5, 0.14, -4.8), V(-2.5, 0.65, 1.2)), shopTrimMat);
  bCity.add(boxGeo(V(-7.5, 2.85, -4.8), V(-2.5, 5.4, 1.2)), shopWallMat);
  bCity.add(boxGeo(V(-7.5, 0.65, -4.8), V(-2.5, 2.85, -3.2)), shopWallMat);
  bCity.add(boxGeo(V(-7.5, 0.65, -0.3), V(-2.5, 2.85, 1.2)), shopWallMat);
  bCity.add(boxGeo(V(-7.5, 0.65, -3.2), V(-5.2, 2.85, -0.3)), darkVoidMat);
  bCity.add(quad(V(-7.8, 5.4, 1.5), V(-2.2, 5.4, 1.5), V(-2.2, 6.8, -1.8), V(-7.8, 6.8, -1.8)), roofMat);

  // Background buildings along street
  bCity.add(boxGeo(V(-9, 0, -16), V(-3.2, 6.2, -8)), shopWallMat);
  bCity.add(boxGeo(V(3.2, 0, -16), V(9, 5.6, -7)), shopWallMat);

  // Kenney props
  prop(bCity, kit, "cart", 3.2, 0.14, -5.2, 1.1, -0.4);
  prop(bCity, kit, "tree_oak", 4.6, 0, -12.5, 6.8, 0.7);
  prop(bCity, kit, "hedge", -3.0, 0.14, 2.2, 1.1, Math.PI / 2);

  // Near-camera foreground foliage for bokeh depth
  const fgBush = kitClone(kit, "plant_bushDetailed", 0.95);
  if (fgBush) {
    fgBush.position.set(1.9, 0.14, 2.1);
    cityGroup.add(fgBush);
  }
  bCity.build(cityGroup);

  // Shopfront window glass sheen (NOINK)
  const shopGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.85, 2.15),
    new THREE.MeshBasicMaterial({ map: glassSheenTex(), transparent: true, opacity: 0.38, depthWrite: false })
  );
  shopGlass.position.set(-2.48, 1.75, -1.75);
  shopGlass.rotation.y = Math.PI / 2;
  shopGlass.layers.set(NOINK);
  cityGroup.add(shopGlass);

  // Emergency barricades (toggled for Shot 4)
  const emergencyGroup = new THREE.Group();
  const bEmerg = new Batch();
  for (const bx of [-1.2, 0.8]) {
    bEmerg.add(boxGeo(V(bx - 0.55, 0, -4.6), V(bx + 0.55, 0.55, -4.4)), barrierMat);
    bEmerg.add(boxGeo(V(bx - 0.55, 0.55, -4.6), V(bx + 0.55, 0.78, -4.4)), stripeMat);
  }
  bEmerg.build(emergencyGroup);
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 10),
    new THREE.MeshBasicMaterial({ color: "#4de1ff" })
  );
  beacon.position.set(-1.2, 0.92, -4.5);
  beacon.layers.set(NOINK);
  emergencyGroup.add(beacon);
  cityGroup.add(emergencyGroup);

  root.add(cityGroup);

  // Helper to redraw fog + "BEHIND YOU." text
  const drawCondensation = (fogOpacity: number, writeProgress: number) => {
    fogCtx.clearRect(0, 0, 640, 480);
    if (fogOpacity <= 0.01) {
      fogTex.needsUpdate = true;
      return;
    }
    const grad = fogCtx.createRadialGradient(320, 240, 40, 320, 240, 340);
    grad.addColorStop(0, `rgba(205, 226, 242, ${0.46 * fogOpacity})`);
    grad.addColorStop(1, `rgba(165, 195, 218, ${0.18 * fogOpacity})`);
    fogCtx.fillStyle = grad;
    fogCtx.fillRect(0, 0, 640, 480);

    if (writeProgress > 0.01) {
      const fullText = "BEHIND YOU.";
      const count = Math.max(1, Math.round(fullText.length * Math.min(1, writeProgress)));
      const shown = fullText.slice(0, count);
      fogCtx.save();
      fogCtx.globalCompositeOperation = "destination-out";
      fogCtx.font = "bold 46px 'Trebuchet MS', sans-serif";
      fogCtx.textAlign = "center";
      fogCtx.textBaseline = "middle";
      fogCtx.lineWidth = 8;
      fogCtx.strokeStyle = "rgba(0,0,0,0.92)";
      fogCtx.strokeText(shown, 320, 190);
      fogCtx.fillStyle = "rgba(0,0,0,0.95)";
      fogCtx.fillText(shown, 320, 190);
      fogCtx.restore();

      // Subtle dark outline so "BEHIND YOU." pops with razor clarity
      fogCtx.save();
      fogCtx.font = "bold 46px 'Trebuchet MS', sans-serif";
      fogCtx.textAlign = "center";
      fogCtx.textBaseline = "middle";
      fogCtx.strokeStyle = "rgba(18, 28, 42, 0.85)";
      fogCtx.lineWidth = 3;
      fogCtx.strokeText(shown, 320, 190);
      fogCtx.restore();
    }
    fogTex.needsUpdate = true;
  };

  return {
    root,
    rig,
    setMode: (mode: MirrorEnvMode) => {
      bathroomGroup.visible = mode === "bathroom";
      officeGroup.visible = mode === "office";
      labGroup.visible = mode === "lab";
      cityGroup.visible = mode === "cityNight";
    },
    updateMirrorFx: ({ fogOpacity, writeProgress, doorwayShadow, shatteredGlass, emergencyProps }) => {
      shardsGroup.visible = shatteredGlass;
      emergencyGroup.visible = emergencyProps;
      shadowFigure.visible = doorwayShadow > 0.01;
      shadowFigure.position.set(0.85 - doorwayShadow * 0.22, 0, -5.35 + doorwayShadow * 0.75);
      drawCondensation(fogOpacity, writeProgress);
    },
  };
}
