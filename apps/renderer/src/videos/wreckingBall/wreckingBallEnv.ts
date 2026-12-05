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
  stoneHD,
  planksHD,
  facadeHD,
  NOINK,
  noInkFallback,
  StudioLightingRig,
  type Kit,
} from "../../studio";

export type WreckingBallZone = "interior" | "exterior" | "cutaway";

export interface WreckingBallUpdateParams {
  zone: WreckingBallZone;
  /** Damper pendulum angle in radians (positive = swung right) */
  sphereAngle: number;
  /** Hero skyscraper sway angle in radians (negative = leaning left) */
  towerLean: number;
  /** Neighboring skyscrapers violent flex (0..1) */
  neighborFlex: number;
  /** Popping window pane progress for 3 panes [p0, p1, p2] in 0..1 */
  panePop: [number, number, number];
  /** Storm rain intensity 0..1 */
  rainIntensity: number;
  /** Lightning flash 0..1 */
  lightning: number;
  /** Glass elevator vertical position 0..1 */
  elevatorPhase: number;
  /** Wall calendar month index 0..5 (JAN..JUN) */
  calendarMonth: number;
  /** Cutaway vector & piston glow 0..1 */
  cutawayGlow: number;
  /** Sticky note peel progress 0..1 */
  notePeel: number;
  /** Time in seconds for continuous secondary motion */
  timeSec: number;
}

export interface WreckingBallWorldHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
  update: (p: WreckingBallUpdateParams) => void;
}

// ---------------------------------------------------------------------------
// HD Procedural Textures (via ctex)
// ---------------------------------------------------------------------------

const sphere660Tex = () =>
  ctex("wb_sphere660", 1024, 512, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#f2c65a");
    grad.addColorStop(0.5, "#d89d2b");
    grad.addColorStop(1, "#9c6b16");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 512);

    // Welded steel plate seams
    g.strokeStyle = "rgba(46, 30, 10, 0.35)";
    g.lineWidth = 5;
    for (let y = 96; y <= 416; y += 80) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(1024, y);
      g.stroke();
    }
    for (let x = 0; x < 1024; x += 128) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 512);
      g.stroke();
    }

    // Stenciled 660T badge on front & back
    for (const cx of [256, 768]) {
      g.fillStyle = "#241726";
      g.fillRect(cx - 110, 206, 220, 100);
      g.strokeStyle = "#f9e08a";
      g.lineWidth = 6;
      g.strokeRect(cx - 102, 214, 204, 84);
      g.fillStyle = "#f9e08a";
      g.font = "bold 60px 'Arial Black', sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("660T", cx, 258);
    }
  });

const floorArcTex = () =>
  ctex("wb_floorArc", 1024, 1024, (g) => {
    // Polished warm atrium marble base
    g.fillStyle = "#cfd6df";
    g.fillRect(0, 0, 1024, 1024);

    // Subtle tile grid
    g.strokeStyle = "rgba(70, 86, 106, 0.25)";
    g.lineWidth = 3;
    for (let i = 0; i <= 8; i++) {
      const p = i * 128;
      g.beginPath();
      g.moveTo(p, 0);
      g.lineTo(p, 1024);
      g.stroke();
      g.beginPath();
      g.moveTo(0, p);
      g.lineTo(1024, p);
      g.stroke();
    }

    // Calibration measurement arc
    const cx = 512;
    const cy = 512;
    g.strokeStyle = "#241726";
    g.lineWidth = 10;
    g.beginPath();
    g.arc(cx, cy, 380, 0, Math.PI * 2);
    g.stroke();

    // Inner red danger ring (5 FT)
    g.strokeStyle = "#c9382c";
    g.lineWidth = 16;
    g.beginPath();
    g.arc(cx, cy, 330, -0.45, 0.45);
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, 330, Math.PI - 0.45, Math.PI + 0.45);
    g.stroke();

    // Crosshair & ticks
    g.strokeStyle = "#241726";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(110, cy);
    g.lineTo(914, cy);
    g.stroke();

    const marks = [
      { x: 560, label: "1 IN", color: "#2d5a88" },
      { x: 640, label: "3 IN", color: "#d97706" },
      { x: 740, label: "1 FT", color: "#b91c1c" },
      { x: 860, label: "5 FT", color: "#991b1b" },
    ];
    for (const m of marks) {
      g.strokeStyle = m.color;
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(m.x, cy - 45);
      g.lineTo(m.x, cy + 45);
      g.stroke();

      g.fillStyle = m.color;
      g.font = "bold 36px 'Arial Black', sans-serif";
      g.textAlign = "center";
      g.fillText(m.label, m.x, cy + 92);
    }
  });

const signTex = (key: string, bg: string, border: string, fg: string, line1: string, line2?: string) =>
  ctex(key, 512, 256, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = border;
    g.lineWidth = 14;
    g.strokeRect(10, 10, 492, 236);
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (line2) {
      g.font = "bold 56px 'Arial Black', sans-serif";
      g.fillText(line1, 256, 94);
      g.font = "bold 44px 'Arial Black', sans-serif";
      g.fillText(line2, 256, 168);
    } else {
      g.font = "bold 72px 'Arial Black', sans-serif";
      g.fillText(line1, 256, 128);
    }
  });

const marbleTex = () =>
  ctex("wb_marble", 512, 512, (g) => {
    g.fillStyle = "#efeae0";
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(155, 145, 132, 0.35)";
    g.lineWidth = 5;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.moveTo(0, i * 62);
      g.bezierCurveTo(160, i * 62 + 30, 340, i * 62 - 35, 512, i * 62 + 15);
      g.stroke();
    }
  });

const calendarTex = (monthLabel: string) =>
  ctex(`wb_cal_${monthLabel}`, 256, 320, (g) => {
    g.fillStyle = "#faf6ee";
    g.fillRect(0, 0, 256, 320);
    g.fillStyle = "#c9382c";
    g.fillRect(0, 0, 256, 86);
    g.fillStyle = "#ffffff";
    g.font = "bold 52px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(monthLabel, 128, 46);
    g.strokeStyle = "#241726";
    g.lineWidth = 8;
    g.strokeRect(4, 4, 248, 312);
    g.fillStyle = "#241726";
    g.font = "bold 96px 'Arial Black', sans-serif";
    g.fillText("01", 128, 206);
  });

const glassSheenTex = () =>
  ctex("wb_glassSheen", 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    const grad = g.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, "rgba(180, 224, 250, 0.24)");
    grad.addColorStop(0.5, "rgba(220, 245, 255, 0.10)");
    grad.addColorStop(1, "rgba(150, 205, 240, 0.22)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(255, 255, 255, 0.30)";
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(40, 460);
    g.lineTo(240, 40);
    g.moveTo(120, 470);
    g.lineTo(290, 110);
    g.stroke();
  });

const skyscraperFacadeTex = (tint: string) =>
  ctex(`wb_tower_${tint}`, 512, 1024, (g) => {
    g.fillStyle = tint;
    g.fillRect(0, 0, 512, 1024);
    const cols = 6;
    const rows = 18;
    const cw = 512 / cols;
    const rh = 1024 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        g.fillStyle = (r + c) % 5 === 0 ? "#8fd3f4" : "#4a7fa8";
        g.fillRect(c * cw + 8, r * rh + 8, cw - 16, rh - 18);
      }
    }
    g.strokeStyle = "#1c2836";
    g.lineWidth = 6;
    for (let c = 0; c <= cols; c++) {
      g.beginPath();
      g.moveTo(c * cw, 0);
      g.lineTo(c * cw, 1024);
      g.stroke();
    }
  });

// ---------------------------------------------------------------------------
// Helper to tag transparent/emissive meshes as NOINK
// ---------------------------------------------------------------------------

function markNoInk(obj: THREE.Object3D): void {
  obj.traverse((c) => {
    c.layers.set(NOINK);
    noInkFallback(c);
  });
}

const cbox = (w: number, h: number, d: number) =>
  boxGeo(V(-w / 2, -h / 2, -d / 2), V(w / 2, h / 2, d / 2), 0, true);

// ---------------------------------------------------------------------------
// World Builder
// ---------------------------------------------------------------------------

export function createWreckingBallWorld(kit: Kit): WreckingBallWorldHandle {
  const root = new THREE.Group();
  const rig = new StudioLightingRig(root);

  // Zone groups
  const interiorRoot = new THREE.Group();
  const exteriorRoot = new THREE.Group();
  root.add(interiorRoot, exteriorRoot);

  const bInt = new Batch();
  const bExt = new Batch();

  // Materials
  const steelDarkMat = lam("wb_steelDark", () => ({ color: "#2c3846" }));
  const steelMidMat = lam("wb_steelMid", () => ({ color: "#4d5e70" }));
  const floorStoneMat = lam("wb_floorStone", () => ({ map: stoneHD("copeHD") }));
  const arcFloorMat = lam("wb_arcFloor", () => ({ map: floorArcTex() }));
  const woodDeskMat = lam("wb_woodDesk", () => ({ map: planksHD() }));
  const marbleMat = lam("wb_marbleMat", () => ({ map: marbleTex() }));
  const redVelvetMat = lam("wb_redVelvet", () => ({ color: "#9e2a2b" }));
  const brassMat = lam("wb_brass", () => ({ color: "#d49b38" }));
  const sphereMat = lam("wb_sphere660Mat", () => ({ map: sphere660Tex() }));
  const glassMat = twoTone(
    new THREE.MeshLambertMaterial({
      map: glassSheenTex(),
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    0.4
  );

  // =========================================================================
  // 1. ATRIUM & 4-STORY HOLLOW CORE (x: -7..6.2, z: -7..7, y: 0..22)
  // =========================================================================
  // Atrium floor (y = 0)
  bInt.add(quad(V(-9, 0, 9), V(17, 0, 9), V(17, 0, -9), V(-9, 0, -9)), floorStoneMat);
  // Calibration arc pad directly under sphere
  bInt.add(quad(V(-3.4, 0.015, 3.4), V(3.4, 0.015, 3.4), V(3.4, 0.015, -3.4), V(-3.4, 0.015, -3.4)), arcFloorMat);

  // 4-story structural steel columns (88F - 92F)
  for (const cx of [-5.8, 5.8]) {
    for (const cz of [-5.8, 5.8]) {
      bInt.add(cbox(0.55, 22, 0.55), steelDarkMat, new THREE.Matrix4().setPosition(cx, 11, cz));
    }
  }
  // Horizontal I-beams at each floor level (88F, 89F, 90F, 91F, 92F)
  const floorLevels = [
    { y: 0.2, label: "88F" },
    { y: 5.5, label: "89F" },
    { y: 11.0, label: "90F" },
    { y: 16.5, label: "91F" },
    { y: 21.5, label: "92F" },
  ];
  for (const fl of floorLevels) {
    // Perimeter beams
    bInt.add(cbox(12.2, 0.42, 0.42), steelMidMat, new THREE.Matrix4().setPosition(0, fl.y, -5.8));
    bInt.add(cbox(0.42, 0.42, 12.2), steelMidMat, new THREE.Matrix4().setPosition(-5.8, fl.y, 0));
    bInt.add(cbox(0.42, 0.42, 12.2), steelMidMat, new THREE.Matrix4().setPosition(5.8, fl.y, 0));

    // Hanging floor-number sign on back steel column
    const flSignMat = lam(`wb_fl_${fl.label}`, () => ({
      map: signTex(`wb_fl_${fl.label}`, "#1c2836", "#e6b85c", "#f9e08a", fl.label),
    }));
    bInt.add(
      quad(V(-0.7, -0.35, 0), V(0.7, -0.35, 0), V(0.7, 0.35, 0), V(-0.7, 0.35, 0)),
      flSignMat,
      new THREE.Matrix4().setPosition(-4.4, fl.y + 0.7, -5.52)
    );
  }

  // Velvet-roped observation railing around hollow void
  for (const rx of [-3.6, -1.8, 0, 1.8, 3.6]) {
    bInt.add(cbox(0.10, 0.95, 0.10), brassMat, new THREE.Matrix4().setPosition(rx, 0.48, 4.2));
  }
  bInt.add(cbox(7.3, 0.08, 0.08), redVelvetMat, new THREE.Matrix4().setPosition(0, 0.85, 4.2));

  // Easel sign: "4 LUXURY FLOORS: EMPTY"
  const easelMat = lam("wb_easel", () => ({
    map: signTex("wb_easel", "#faf4e8", "#241726", "#991b1b", "4 LUXURY FLOORS", "EMPTY"),
  }));
  bInt.add(cbox(0.12, 1.65, 0.12), woodDeskMat, new THREE.Matrix4().setPosition(-2.7, 0.82, 2.4));
  bInt.add(
    quad(V(-0.85, -0.45, 0.08), V(0.85, -0.45, 0.08), V(0.85, 0.45, 0.08), V(-0.85, 0.45, 0.08)),
    easelMat,
    new THREE.Matrix4().makeRotationY(0.28).setPosition(-2.7, 1.45, 2.45)
  );

  // Moving glass elevator in background shaft (z = -6.8)
  const elevatorGroup = new THREE.Group();
  const elevCab = new THREE.Mesh(cbox(2.2, 2.8, 1.6), steelMidMat);
  const elevGlass = new THREE.Mesh(cbox(2.0, 2.4, 1.7), glassMat);
  markNoInk(elevGlass);
  elevatorGroup.add(elevCab, elevGlass);
  elevatorGroup.position.set(-2.4, 4.0, -6.8);
  interiorRoot.add(elevatorGroup);

  // -------------------------------------------------------------------------
  // 660-Ton Sphere Pendulum Assembly (pivots from y = 19.5)
  // -------------------------------------------------------------------------
  const spherePivot = new THREE.Group();
  spherePivot.position.set(0, 19.5, 0);
  interiorRoot.add(spherePivot);

  // 8 braided steel cables from pivot down to sphere
  const cableMat = lam("wb_cableMat", () => ({ color: "#1d2733" }));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const cx = Math.cos(a) * 0.95;
    const cz = Math.sin(a) * 0.95;
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 16.2, 8), cableMat);
    cable.position.set(cx, -8.1, cz);
    cable.castShadow = true;
    spherePivot.add(cable);
  }

  // The giant 660-ton matte-gold sphere (centered at y = -16.8 relative to pivot -> world y = 2.7)
  const sphereMesh = new THREE.Mesh(new THREE.SphereGeometry(2.05, 32, 24), sphereMat);
  sphereMesh.position.set(0, -16.8, 0);
  sphereMesh.castShadow = true;
  sphereMesh.receiveShadow = true;
  spherePivot.add(sphereMesh);

  // Bottom pointer needle hovering just above floor arc
  const needleMesh = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.58, 12), redVelvetMat);
  needleMesh.rotation.x = Math.PI;
  needleMesh.position.set(0, -19.05, 0);
  needleMesh.castShadow = true;
  spherePivot.add(needleMesh);

  // Hydraulic shock pistons below sphere (glow warm orange in Beat 5)
  const pistonMats: THREE.MeshLambertMaterial[] = [];
  const pistonMeshes: THREE.Mesh[] = [];
  for (const px of [-2.4, 2.4]) {
    const pMat = lam(`wb_piston_${px}`, () => ({ color: "#3d4f63", emissive: "#000000" }));
    pistonMats.push(pMat);
    const pMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.8, 12), pMat);
    pMesh.position.set(px, 0.65, 0);
    pMesh.rotation.z = px < 0 ? -1.15 : 1.15;
    pMesh.castShadow = true;
    interiorRoot.add(pMesh);
    pistonMeshes.push(pMesh);
  }

  // Cutaway glowing vector arrows (NOINK, visible in Beat 5)
  const vectorGroup = new THREE.Group();
  const cyanVecMat = new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.9 });
  const orangeVecMat = new THREE.MeshBasicMaterial({ color: "#fb923c", transparent: true, opacity: 0.9 });
  // WIND -> arrow on left
  const windShaft = new THREE.Mesh(cbox(2.2, 0.24, 0.24), cyanVecMat);
  windShaft.position.set(-3.8, 5.2, 1.4);
  const windTip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 8), cyanVecMat);
  windTip.rotation.z = -Math.PI / 2;
  windTip.position.set(-2.4, 5.2, 1.4);
  // <- 660T COUNTER-SWAY arrow on right
  const swayShaft = new THREE.Mesh(cbox(2.4, 0.26, 0.26), orangeVecMat);
  swayShaft.position.set(2.4, 2.8, 2.3);
  const swayTip = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.88, 8), orangeVecMat);
  swayTip.rotation.z = Math.PI / 2;
  swayTip.position.set(0.9, 2.8, 2.3);
  vectorGroup.add(windShaft, windTip, swayShaft, swayTip);
  markNoInk(vectorGroup);
  vectorGroup.visible = false;
  interiorRoot.add(vectorGroup);

  // =========================================================================
  // 2. PENTHOUSE OFFICE (x: 6.2..16.5, separated by glass wall at x = 6.2)
  // =========================================================================
  // Glass partition wall between Atrium and Penthouse at x = 6.2
  const partitionGlass = new THREE.Mesh(cbox(0.08, 6.2, 12.0), glassMat);
  partitionGlass.position.set(6.2, 3.1, 0);
  markNoInk(partitionGlass);
  interiorRoot.add(partitionGlass);

  // Sticky note on glass: "WRECKING BALL GUY"
  const stickyMat = lam("wb_sticky", () => ({
    map: signTex("wb_sticky", "#fde047", "#ca8a04", "#241726", "WRECKING", "BALL GUY"),
  }));
  const stickyNote = new THREE.Mesh(
    quad(V(0, -0.26, -0.34), V(0, -0.26, 0.34), V(0, 0.26, 0.34), V(0, 0.26, -0.34)),
    stickyMat
  );
  stickyNote.rotation.y = Math.PI;
  stickyNote.position.set(6.26, 1.72, 0.55);
  interiorRoot.add(stickyNote);

  // Plush marble executive desk at x = 10.6, z = 0.2
  bInt.add(cbox(2.4, 0.82, 1.15), woodDeskMat, new THREE.Matrix4().setPosition(10.6, 0.41, 0.2));
  bInt.add(cbox(2.55, 0.12, 1.3), marbleMat, new THREE.Matrix4().setPosition(10.6, 0.88, 0.2));

  // Brass desk lamp (with warm bulb glow)
  bInt.add(cbox(0.24, 0.06, 0.24), brassMat, new THREE.Matrix4().setPosition(11.4, 0.97, -0.15));
  bInt.add(cbox(0.06, 0.45, 0.06), brassMat, new THREE.Matrix4().setPosition(11.4, 1.20, -0.15));
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 12), brassMat);
  lampShade.position.set(11.25, 1.42, -0.15);
  lampShade.rotation.z = 0.35;
  interiorRoot.add(lampShade);

  // Developer's White Porcelain Coffee Cup (dead-still callback prop!)
  const cupGroup = new THREE.Group();
  const porcelainMat = lam("wb_porcelain", () => ({ color: "#fbfaf7" }));
  const coffeeSurfaceMat = lam("wb_coffeeDark", () => ({ color: "#2b160c" }));
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.03, 16), porcelainMat);
  const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.17, 16), porcelainMat);
  cupBody.position.y = 0.10;
  const coffeeTop = new THREE.Mesh(new THREE.CircleGeometry(0.108, 16), coffeeSurfaceMat);
  coffeeTop.rotation.x = -Math.PI / 2;
  coffeeTop.position.y = 0.186;
  cupGroup.add(saucer, cupBody, coffeeTop);
  cupGroup.position.set(9.85, 0.955, 0.32);
  cupGroup.traverse((c) => {
    if (c instanceof THREE.Mesh) c.castShadow = true;
  });
  interiorRoot.add(cupGroup);

  // Wall calendar in penthouse (updates JAN -> JUN)
  const calMonths = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN"];
  const calMats = calMonths.map((m) => lam(`wb_calMat_${m}`, () => ({ map: calendarTex(m) })));
  const calMesh = new THREE.Mesh(
    quad(V(-0.36, -0.45, 0), V(0.36, -0.45, 0), V(0.36, 0.45, 0), V(-0.36, 0.45, 0)),
    calMats[0]
  );
  calMesh.position.set(13.2, 2.2, -3.6);
  interiorRoot.add(calMesh);

  // Kenney props inside penthouse / atrium
  prop(bInt, kit, "pottedPlant", 12.8, 0, -2.5, 1.35, 0);
  prop(bInt, kit, "chair", 10.6, 0, -0.8, 1.05, Math.PI);

  // =========================================================================
  // 3. EXTERIOR SKYLINE & TYPHOON ZONE (for Shots 7, 11, 12 & window backdrop)
  // =========================================================================
  // City ground plane far below
  bExt.add(quad(V(-90, -28, 40), V(90, -28, 40), V(90, -28, -90), V(-90, -28, -90)), floorStoneMat);

  // Hero skyscraper (pivots from base y = -28)
  const heroTowerGroup = new THREE.Group();
  heroTowerGroup.position.set(0, -28, -32);
  exteriorRoot.add(heroTowerGroup);
  const heroTowerMat = lam("wb_heroTower", () => ({ map: skyscraperFacadeTex("#1e3a5f") }));
  const heroTowerMesh = new THREE.Mesh(cbox(8.5, 48, 8.5), heroTowerMat);
  heroTowerMesh.position.y = 24;
  heroTowerMesh.castShadow = true;
  heroTowerGroup.add(heroTowerMesh);

  // Gold atrium band near top of hero tower
  const goldBand = new THREE.Mesh(cbox(8.7, 4.2, 8.7), sphereMat);
  goldBand.position.y = 43.5;
  heroTowerGroup.add(goldBand);

  // Rooftop anemometer spinning in storm
  const anemometerGroup = new THREE.Group();
  anemometerGroup.position.set(0, 48.8, 0);
  const anemMast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.8, 8), steelDarkMat);
  anemometerGroup.add(anemMast);
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Mesh(cbox(1.6, 0.08, 0.08), redVelvetMat);
    arm.position.y = 0.8;
    arm.rotation.y = (i / 3) * Math.PI * 2;
    anemometerGroup.add(arm);
  }
  heroTowerGroup.add(anemometerGroup);

  // Neighboring towers that flex violently in Beat 4
  const neighborTowers: { group: THREE.Group; baseX: number; phase: number }[] = [];
  const neighborSpecs = [
    { x: -13, z: -36, w: 7.5, h: 42, tint: "#2b4560", phase: 0.0 },
    { x: 13.5, z: -35, w: 8.0, h: 45, tint: "#23394f", phase: 1.4 },
    { x: -24, z: -48, w: 9.0, h: 38, tint: "#324c66", phase: 2.3 },
    { x: 25, z: -46, w: 8.5, h: 40, tint: "#2a4158", phase: 0.8 },
  ];
  for (const ns of neighborSpecs) {
    const g = new THREE.Group();
    g.position.set(ns.x, -28, ns.z);
    const tMat = lam(`wb_nTower_${ns.x}`, () => ({ map: skyscraperFacadeTex(ns.tint) }));
    const mesh = new THREE.Mesh(cbox(ns.w, ns.h, ns.w), tMat);
    mesh.position.y = ns.h / 2;
    mesh.castShadow = true;
    g.add(mesh);
    exteriorRoot.add(g);
    neighborTowers.push({ group: g, baseX: ns.x, phase: ns.phase });
  }

  // 3 Popping Glass Window Panels (champagne cork effect in Shot 12)
  const poppingPanes: THREE.Mesh[] = [];
  const paneStarts: [number, number, number][] = [
    [-11.2, 8.0, -31.8],
    [11.4, 11.5, -30.8],
    [-13.0, 14.5, -31.8],
  ];
  for (let i = 0; i < 3; i++) {
    const pane = new THREE.Mesh(cbox(1.8, 2.2, 0.1), glassMat);
    markNoInk(pane);
    pane.position.set(...paneStarts[i]);
    exteriorRoot.add(pane);
    poppingPanes.push(pane);
  }

  // Diagonal Storm Rain Streaks (NOINK)
  const rainGroup = new THREE.Group();
  const rainMat = new THREE.MeshBasicMaterial({ color: "#b8dcff", transparent: true, opacity: 0.55 });
  const rainDrops: { mesh: THREE.Mesh; x0: number; y0: number; z0: number; speed: number }[] = [];
  for (let i = 0; i < 70; i++) {
    const drop = new THREE.Mesh(cbox(0.05, 1.8, 0.05), rainMat);
    drop.rotation.z = -0.68; // 45-degree diagonal storm slant
    const x0 = ((i * 37) % 44) - 22;
    const y0 = ((i * 23) % 28) - 4;
    const z0 = -16 - ((i * 19) % 24);
    drop.position.set(x0, y0, z0);
    rainGroup.add(drop);
    rainDrops.push({ mesh: drop, x0, y0, z0, speed: 24 + (i % 7) * 3 });
  }
  markNoInk(rainGroup);
  rainGroup.visible = false;
  exteriorRoot.add(rainGroup);

  // Subtle distant clouds via Kenney/kitClone if available (no-op fallback)
  void kitClone;

  // Build static batches into zone roots
  bInt.build(interiorRoot);
  bExt.build(exteriorRoot);

  // =========================================================================
  // PER-FRAME UPDATE
  // =========================================================================
  function update(p: WreckingBallUpdateParams) {
    // Zone visibility
    interiorRoot.visible = p.zone === "interior" || p.zone === "cutaway";
    exteriorRoot.visible = p.zone === "exterior" || p.zone === "interior";

    // Damper pendulum swing
    spherePivot.rotation.z = p.sphereAngle;

    // Hydraulic pistons compress & glow warm orange in Beat 5
    for (let i = 0; i < pistonMeshes.length; i++) {
      const sign = i === 0 ? -1 : 1;
      const compression = Math.max(0, sign * p.sphereAngle * 1.4);
      pistonMeshes[i].scale.y = 1 - compression * 0.28;
      pistonMats[i].emissive.setRGB(
        0.95 * p.cutawayGlow * (0.4 + compression),
        0.42 * p.cutawayGlow * (0.4 + compression),
        0.06 * p.cutawayGlow
      );
    }

    // Cutaway vector arrows
    vectorGroup.visible = p.cutawayGlow > 0.05;
    cyanVecMat.opacity = 0.9 * p.cutawayGlow;
    orangeVecMat.opacity = 0.9 * p.cutawayGlow;

    // Glass elevator subtle motion
    elevatorGroup.position.y = 2.5 + Math.sin(p.elevatorPhase * Math.PI * 2) * 3.5 + 3.5;

    // Calendar month
    const mIdx = Math.max(0, Math.min(calMats.length - 1, Math.floor(p.calendarMonth)));
    calMesh.material = calMats[mIdx];

    // Sticky note peel
    stickyNote.position.y = 1.72 - p.notePeel * 1.1;
    stickyNote.rotation.x = p.notePeel * 0.9;
    stickyNote.visible = p.notePeel < 0.98;

    // Exterior towers & storm
    heroTowerGroup.rotation.z = p.towerLean;
    anemometerGroup.rotation.y = p.timeSec * (p.rainIntensity > 0.1 ? 18 : 2.5);

    for (const nt of neighborTowers) {
      nt.group.rotation.z = Math.sin(p.timeSec * 5.2 + nt.phase) * 0.065 * p.neighborFlex;
    }

    for (let i = 0; i < 3; i++) {
      const pop = p.panePop[i];
      const pane = poppingPanes[i];
      pane.visible = p.zone === "exterior" && pop > 0.01 && pop < 0.98;
      if (pane.visible) {
        const [sx, sy, sz] = paneStarts[i];
        pane.position.set(sx + pop * (i % 2 === 0 ? -4.5 : 4.5), sy - pop * 3.0, sz + pop * 14.0);
        pane.rotation.set(pop * 4.2, pop * 3.1, pop * 2.5);
      }
    }

    rainGroup.visible = p.rainIntensity > 0.05;
    if (rainGroup.visible) {
      rainMat.opacity = 0.55 * p.rainIntensity;
      for (const rd of rainDrops) {
        const t = (p.timeSec * rd.speed) % 28;
        rd.mesh.position.set(rd.x0 + t * 0.72, rd.y0 - t + 14, rd.z0);
      }
    }
  }

  return { root, rig, update };
}
