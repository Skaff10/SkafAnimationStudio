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
  planksHD,
  stoneHD,
  NOINK,
  noInkFallback,
  StudioLightingRig,
  type Kit,
} from "../../studio";

export interface ExpiredSoupUpdateParams {
  /** Clearance bin fill level 0..1 (1 = full 40 cans, 0 = empty) */
  binFill: number;
  /** Shopping cart fill level 0..1 (0 = empty, 1 = 40 cans piled high) */
  cartFill: number;
  /** Shopping cart world position [x, z] and Y rotation */
  cartPos: [number, number];
  cartRotY: number;
  /** Checkout conveyor belt phase 0..1 */
  beltPhase: number;
  /** Register LED display state: 0 = "$0.31", 1 = "$6.20", 2 = "$12.40" */
  registerStage: 0 | 1 | 2;
  /** Visibility of $12.40 cash & coins on counter */
  cashVisible: boolean;
  /** Automatic sliding glass storefront doors 0..1 */
  doorOpen: number;
  /** Beat 3 planted-clue / Beat 5 macro can inspection rig */
  macroCanVisible: boolean;
  /** Macro can flip angle: 0 = upright, Math.PI = upside-down showing gold rim + BATCH #G-77 */
  macroCanFlip: number;
  /** Golden highlight ring glow on macro can 0..1 */
  macroGlow: number;
  /** Time in seconds for subtle secondary motion */
  timeSec: number;
}

export interface ExpiredSoupWorldHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
  update: (p: ExpiredSoupUpdateParams) => void;
}

function markNoInk(obj: THREE.Object3D): void {
  obj.traverse((c) => {
    c.layers.set(NOINK);
    noInkFallback(c);
  });
}

const cbox = (w: number, h: number, d: number) =>
  boxGeo(V(-w / 2, -h / 2, -d / 2), V(w / 2, h / 2, d / 2), 0, true);

// ---------------------------------------------------------------------------
// HD Procedural Textures
// ---------------------------------------------------------------------------

const linoleumFloorTex = () =>
  ctex("es_linoleum", 1024, 1024, (g) => {
    const tiles = 8;
    const sz = 1024 / tiles;
    for (let r = 0; r < tiles; r++) {
      for (let c = 0; c < tiles; c++) {
        g.fillStyle = (r + c) % 2 === 0 ? "#ede4d3" : "#d8d5c5";
        g.fillRect(c * sz, r * sz, sz, sz);
      }
    }
    g.strokeStyle = "rgba(85, 78, 68, 0.25)";
    g.lineWidth = 4;
    for (let i = 0; i <= tiles; i++) {
      const p = i * sz;
      g.beginPath();
      g.moveTo(p, 0);
      g.lineTo(p, 1024);
      g.stroke();
      g.beginPath();
      g.moveTo(0, p);
      g.lineTo(1024, p);
      g.stroke();
    }
    // Subtle aisle scuff marks
    g.strokeStyle = "rgba(95, 82, 70, 0.14)";
    g.lineWidth = 6;
    for (let k = 0; k < 14; k++) {
      const x = (k * 173) % 900 + 40;
      const y = (k * 241) % 900 + 40;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 42, y + 18);
      g.stroke();
    }
  });

const soupLabelTex = () =>
  ctex("es_soupLabel", 512, 256, (g) => {
    // Classic cream & crimson soup can label
    g.fillStyle = "#c42c24";
    g.fillRect(0, 0, 512, 124);
    g.fillStyle = "#f7eed7";
    g.fillRect(0, 124, 512, 132);
    g.fillStyle = "#d99b26";
    g.fillRect(0, 118, 512, 12);

    for (const cx of [128, 384]) {
      g.fillStyle = "#f9e8b2";
      g.font = "bold 32px 'Arial Black', sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("OLD MILL", cx, 52);
      g.fillStyle = "#241726";
      g.font = "bold 30px 'Arial Black', sans-serif";
      g.fillText("TOMATO", cx, 165);
      g.fillStyle = "#b91c1c";
      g.font = "bold 22px 'Arial Black', sans-serif";
      g.fillText("31¢ CLEARANCE", cx, 212);
    }

    // Subtle dent crease lines
    g.strokeStyle = "rgba(36, 23, 38, 0.25)";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(45, 35);
    g.lineTo(95, 95);
    g.moveTo(310, 150);
    g.lineTo(355, 225);
    g.stroke();
  });

const goldBottomTex = () =>
  ctex("es_goldBottom", 512, 512, (g) => {
    const cx = 256;
    const cy = 256;
    // Brushed metallic gold rim
    const grad = g.createRadialGradient(cx, cy, 40, cx, cy, 252);
    grad.addColorStop(0, "#f5d77f");
    grad.addColorStop(0.72, "#dfb03a");
    grad.addColorStop(0.88, "#f9e8a2");
    grad.addColorStop(1, "#9b6d14");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);

    // Concentric stamped rings
    g.strokeStyle = "#7a520b";
    g.lineWidth = 10;
    g.beginPath();
    g.arc(cx, cy, 224, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = "#fff3c4";
    g.lineWidth = 6;
    g.beginPath();
    g.arc(cx, cy, 198, 0, Math.PI * 2);
    g.stroke();

    // Inner stamped batch badge
    g.fillStyle = "#241726";
    g.fillRect(92, 184, 328, 144);
    g.strokeStyle = "#facc15";
    g.lineWidth = 7;
    g.strokeRect(100, 192, 312, 128);

    g.fillStyle = "#fde047";
    g.font = "bold 46px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("BATCH #G-77", cx, 238);
    g.fillStyle = "#ffffff";
    g.font = "bold 26px 'Arial Black', sans-serif";
    g.fillText("GOLD-RIM EDITION", cx, 290);
  });

const signTex = (key: string, bg: string, border: string, fg: string, line1: string, line2?: string) =>
  ctex(key, 512, 256, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = border;
    g.lineWidth = 16;
    g.strokeRect(10, 10, 492, 236);
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (line2) {
      g.font = "bold 54px 'Arial Black', sans-serif";
      g.fillText(line1, 256, 94);
      g.font = "bold 44px 'Arial Black', sans-serif";
      g.fillText(line2, 256, 170);
    } else {
      g.font = "bold 66px 'Arial Black', sans-serif";
      g.fillText(line1, 256, 128);
    }
  });

const promoPosterTex = () =>
  ctex("es_promoPoster", 512, 768, (g) => {
    // High-contrast yellow/gold promotional poster taped to window
    g.fillStyle = "#fef08a";
    g.fillRect(0, 0, 512, 768);
    g.strokeStyle = "#b91c1c";
    g.lineWidth = 22;
    g.strokeRect(14, 14, 484, 740);

    // Top red header
    g.fillStyle = "#b91c1c";
    g.fillRect(26, 26, 460, 130);
    g.fillStyle = "#fef08a";
    g.font = "bold 42px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("OLD MILL SOUP", 256, 68);
    g.fillStyle = "#ffffff";
    g.font = "bold 30px 'Arial Black', sans-serif";
    g.fillText("GOLD-RIM SWEEPSTAKES!", 256, 120);

    // Main prize headline
    g.fillStyle = "#241726";
    g.font = "bold 44px 'Arial Black', sans-serif";
    g.fillText("1 IN 50 CANS WINS", 256, 224);

    g.fillStyle = "#15803d";
    g.font = "bold 96px 'Arial Black', sans-serif";
    g.fillText("$10,000", 256, 326);

    // Can bottom illustration
    g.fillStyle = "#eab308";
    g.beginPath();
    g.arc(256, 510, 108, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#241726";
    g.lineWidth = 10;
    g.stroke();

    g.fillStyle = "#241726";
    g.fillRect(156, 482, 200, 56);
    g.fillStyle = "#fde047";
    g.font = "bold 28px 'Arial Black', sans-serif";
    g.fillText("BATCH #G-77", 256, 512);

    // Footer instruction
    g.fillStyle = "#991b1b";
    g.font = "bold 28px 'Arial Black', sans-serif";
    g.fillText("CHECK UNDER THE CAN!", 256, 672);
    g.fillStyle = "#241726";
    g.font = "bold 22px 'Arial Black', sans-serif";
    g.fillText("LIMITED EDITION GOLD RIM", 256, 712);
  });

const registerLedTex = (amount: string) =>
  ctex(`es_led_${amount}`, 256, 128, (g) => {
    g.fillStyle = "#121a16";
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = "#334155";
    g.lineWidth = 8;
    g.strokeRect(4, 4, 248, 120);
    g.fillStyle = "#4ade80";
    g.font = "bold 56px 'Courier New', monospace";
    g.textAlign = "right";
    g.textBaseline = "middle";
    g.fillText(amount, 232, 64);
  });

const shelfProductTex = () =>
  ctex("es_shelfProducts", 512, 256, (g) => {
    const colors = ["#d9534f", "#f0ad4e", "#5bc0de", "#5cb85c", "#a855f7", "#ec4899"];
    const w = 512 / 8;
    for (let i = 0; i < 8; i++) {
      g.fillStyle = colors[i % colors.length];
      g.fillRect(i * w, 0, w - 4, 256);
      g.fillStyle = "#ffffff";
      g.fillRect(i * w + 8, 36, w - 20, 64);
      g.fillStyle = "#241726";
      g.fillRect(i * w + 12, 120, w - 28, 18);
    }
  });

const glassSheenTex = () =>
  ctex("es_glassSheen", 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    const grad = g.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, "rgba(185, 228, 250, 0.20)");
    grad.addColorStop(0.5, "rgba(225, 246, 255, 0.08)");
    grad.addColorStop(1, "rgba(160, 212, 242, 0.22)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(255, 255, 255, 0.34)";
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(40, 460);
    g.lineTo(240, 40);
    g.moveTo(130, 470);
    g.lineTo(295, 115);
    g.stroke();
  });

// ---------------------------------------------------------------------------
// Helper to construct a 3D dented soup can (body + gold bottom rim)
// ---------------------------------------------------------------------------
function makeSoupCan(
  labelMat: THREE.Material,
  goldMat: THREE.Material,
  silverMat: THREE.Material,
  radius = 0.085,
  height = 0.21
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.96, height, 14), labelMat);
  body.castShadow = true;
  body.receiveShadow = true;
  const topLid = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.02, radius * 1.02, 0.015, 14), silverMat);
  topLid.position.y = height / 2;
  const bottomGold = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.03, radius * 1.03, 0.022, 16), goldMat);
  bottomGold.position.y = -height / 2;
  g.add(body, topLid, bottomGold);
  return g;
}

// ---------------------------------------------------------------------------
// World Builder
// ---------------------------------------------------------------------------

export function createExpiredSoupWorld(kit: Kit): ExpiredSoupWorldHandle {
  const root = new THREE.Group();
  root.name = "expired-soup-grocery";
  const rig = new StudioLightingRig(root, {
    enableSky: true,
    enableClouds: true,
    shadowMapSize: 4096,
    minFrustum: 7,
    maxFrustum: 26,
  });

  const b = new Batch();

  // Materials (all Bridge lam / twoTone — zero raw MeshStandardMaterial)
  const floorMat = lam("es_floor", () => ({ map: linoleumFloorTex() }));
  const sidewalkMat = lam("es_sidewalk", () => ({ map: stoneHD("copeHD") }));
  const asphaltMat = lam("es_asphalt", () => ({ color: "#343b46" }));
  const wallCreamMat = lam("es_wallCream", () => ({ color: "#f6efe2" }));
  const wallTealMat = lam("es_wallTeal", () => ({ color: "#2d6a62" }));
  const woodBinMat = lam("es_woodBin", () => ({ map: planksHD() }));
  const redBinMat = lam("es_redBin", () => ({ color: "#c9382c" }));
  const yellowSignMat = lam("es_yellowSign", () => ({ color: "#facc15" }));
  const metalMat = lam("es_metal", () => ({ color: "#7b8794" }));
  const darkMetalMat = lam("es_darkMetal", () => ({ color: "#27313d" }));
  const beltMat = lam("es_belt", () => ({ color: "#1c2128" }));
  const shelfProdMat = lam("es_shelfProd", () => ({ map: shelfProductTex() }));
  const labelMat = lam("es_soupLabelMat", () => ({ map: soupLabelTex() }));
  const goldMat = twoTone(
    new THREE.MeshPhongMaterial({ map: goldBottomTex(), specular: "#fff7cc", shininess: 80 }),
    0.22
  );
  const silverMat = twoTone(
    new THREE.MeshPhongMaterial({ color: "#cfd8e3", specular: "#ffffff", shininess: 70 }),
    0.25
  );
  const paperBagMat = lam("es_paperBag", () => ({ color: "#c89d6c" }));
  const cashGreenMat = lam("es_cashGreen", () => ({ color: "#4d9b58" }));
  const glassMat = twoTone(
    new THREE.MeshLambertMaterial({
      map: glassSheenTex(),
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    0.35
  );

  // =========================================================================
  // 1. STORE ARCHITECTURE & EXTERIOR SIDEWALK
  // =========================================================================
  // Store interior floor (x: -9..9, z: -4.2..7.5)
  b.add(quad(V(-9, 0, 7.5), V(9, 0, 7.5), V(9, 0, -4.2), V(-9, 0, -4.2)), floorMat);

  // Exterior concrete sidewalk & street (z: -4.2..-24)
  b.add(quad(V(-20, -0.02, -4.2), V(20, -0.02, -4.2), V(20, -0.02, -9.5), V(-20, -0.02, -9.5)), sidewalkMat);
  b.add(boxGeo(V(-20, -0.18, -9.7), V(20, -0.01, -9.4)), sidewalkMat); // curb
  b.add(quad(V(-26, -0.16, -9.7), V(26, -0.16, -9.7), V(26, -0.16, -28), V(-26, -0.16, -28)), asphaltMat);

  // Interior walls (left, back, right) with teal lower wainscoting
  b.add(boxGeo(V(-9.2, 0, -4.3), V(-8.8, 4.8, 7.5)), wallCreamMat);
  b.add(boxGeo(V(-8.82, 0, -4.2), V(-8.74, 1.15, 7.5)), wallTealMat);
  b.add(boxGeo(V(8.8, 0, -4.3), V(9.2, 4.8, 7.5)), wallCreamMat);
  b.add(boxGeo(V(8.74, 0, -4.2), V(8.82, 1.15, 7.5)), wallTealMat);
  b.add(boxGeo(V(-9.0, 0, 7.3), V(9.0, 4.8, 7.7)), wallCreamMat);
  b.add(boxGeo(V(-9.0, 0, 7.22), V(9.0, 1.15, 7.32)), wallTealMat);

  // Storefront frame columns & header beam (z = -4.2)
  b.add(cbox(0.45, 4.8, 0.45), wallTealMat, new THREE.Matrix4().setPosition(-8.8, 2.4, -4.2));
  b.add(cbox(0.35, 4.8, 0.35), darkMetalMat, new THREE.Matrix4().setPosition(-3.8, 2.4, -4.2));
  b.add(cbox(0.35, 4.8, 0.35), darkMetalMat, new THREE.Matrix4().setPosition(1.8, 2.4, -4.2));
  b.add(cbox(0.45, 4.8, 0.45), wallTealMat, new THREE.Matrix4().setPosition(8.8, 2.4, -4.2));
  b.add(cbox(18.0, 0.85, 0.48), wallTealMat, new THREE.Matrix4().setPosition(0, 4.35, -4.2));
  b.add(cbox(5.6, 0.65, 0.25), wallTealMat, new THREE.Matrix4().setPosition(5.3, 0.32, -4.2)); // window sill wall

  // Fixed storefront glass windows (NOINK)
  const leftWindowGlass = new THREE.Mesh(cbox(4.8, 3.6, 0.06), glassMat);
  leftWindowGlass.position.set(-6.3, 2.2, -4.2);
  markNoInk(leftWindowGlass);
  root.add(leftWindowGlass);

  const posterWindowGlass = new THREE.Mesh(cbox(6.7, 3.1, 0.06), glassMat);
  posterWindowGlass.position.set(5.3, 2.25, -4.2);
  markNoInk(posterWindowGlass);
  root.add(posterWindowGlass);

  // Automatic Sliding Glass Doors (x: -3.6..1.6, z = -4.2)
  const leftDoor = new THREE.Mesh(cbox(2.55, 3.6, 0.07), glassMat);
  leftDoor.position.set(-2.35, 1.8, -4.2);
  const rightDoor = new THREE.Mesh(cbox(2.55, 3.6, 0.07), glassMat);
  rightDoor.position.set(0.35, 1.8, -4.2);
  markNoInk(leftDoor);
  markNoInk(rightDoor);
  root.add(leftDoor, rightDoor);

  // Ceiling joists & fluorescent light strips (NOINK)
  for (const cz of [-1.5, 2.0, 5.5]) {
    b.add(cbox(17.8, 0.22, 0.24), darkMetalMat, new THREE.Matrix4().setPosition(0, 4.65, cz));
    const tube = new THREE.Mesh(
      cbox(4.2, 0.10, 0.22),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.45, 1.35) })
    );
    tube.position.set(-3.8, 4.5, cz);
    const tube2 = tube.clone();
    tube2.position.set(3.8, 4.5, cz);
    markNoInk(tube);
    markNoInk(tube2);
    root.add(tube, tube2);
  }

  // =========================================================================
  // 2. AISLE 3 SHELVES & CLEARANCE BIN (x: -7.5..-1.5, z: -2.0..5.5)
  // =========================================================================
  for (const gx of [-6.8, -4.6]) {
    b.add(cbox(0.75, 2.5, 5.6), darkMetalMat, new THREE.Matrix4().setPosition(gx, 1.25, 2.4));
    for (let s = 0; s < 4; s++) {
      const sy = 0.45 + s * 0.56;
      b.add(cbox(0.84, 0.06, 5.7), metalMat, new THREE.Matrix4().setPosition(gx, sy, 2.4));
      b.add(cbox(0.80, 0.36, 5.4), shelfProdMat, new THREE.Matrix4().setPosition(gx, sy + 0.21, 2.4));
    }
  }

  // Hanging Aisle 3 Sign
  const aisleSignMat = lam("es_aisleSign", () => ({
    map: signTex("es_aisleSign", "#1d6b58", "#facc15", "#ffffff", "AISLE 3", "CANNED GOODS"),
  }));
  b.add(
    quad(V(-0.95, -0.45, 0), V(0.95, -0.45, 0), V(0.95, 0.45, 0), V(-0.95, 0.45, 0)),
    aisleSignMat,
    new THREE.Matrix4().setPosition(-5.6, 3.35, -0.3)
  );

  // Hero Clearance Dump Bin (centered at x = -3.0, z = -1.4)
  b.add(cbox(1.55, 0.88, 1.25), redBinMat, new THREE.Matrix4().setPosition(-3.0, 0.44, -1.4));
  b.add(cbox(1.62, 0.12, 1.32), woodBinMat, new THREE.Matrix4().setPosition(-3.0, 0.90, -1.4));
  // Clearance sign sticking up from bin
  const clearSignMat = lam("es_clearSign", () => ({
    map: signTex("es_clearSign", "#fde047", "#b91c1c", "#991b1b", "CLEARANCE", "DENTED 31¢"),
  }));
  b.add(cbox(0.08, 0.75, 0.08), darkMetalMat, new THREE.Matrix4().setPosition(-3.65, 1.25, -1.98));
  b.add(
    quad(V(-0.62, -0.32, 0), V(0.62, -0.32, 0), V(0.62, 0.32, 0), V(-0.62, 0.32, 0)),
    clearSignMat,
    new THREE.Matrix4().setPosition(-3.65, 1.72, -1.86)
  );

  // 28 dynamic soup cans inside Clearance Bin (deplete as binFill drops 1 -> 0)
  const binCans: THREE.Group[] = [];
  for (let i = 0; i < 28; i++) {
    const can = makeSoupCan(labelMat, goldMat, silverMat);
    const col = i % 5;
    const row = Math.floor(i / 5) % 3;
    const layer = Math.floor(i / 15);
    can.position.set(
      -3.52 + col * 0.25 + ((i * 7) % 3) * 0.02,
      0.98 + layer * 0.21,
      -1.75 + row * 0.32
    );
    can.rotation.set(((i * 5) % 7) * 0.08, (i * 1.1) % 6, ((i * 3) % 5) * 0.08);
    root.add(can);
    binCans.push(can);
  }

  // =========================================================================
  // 3. ANIMATED SHOPPING CART WITH 40 SOUP CANS
  // =========================================================================
  const cartGroup = new THREE.Group();
  const cartBasket = new THREE.Mesh(cbox(0.78, 0.46, 1.05), metalMat);
  cartBasket.position.set(0, 0.68, 0);
  cartBasket.castShadow = true;
  const cartBase = new THREE.Mesh(cbox(0.72, 0.06, 1.02), darkMetalMat);
  cartBase.position.set(0, 0.18, 0);
  const cartHandle = new THREE.Mesh(cbox(0.78, 0.07, 0.07), redBinMat);
  cartHandle.position.set(0, 0.98, 0.56);
  cartGroup.add(cartBasket, cartBase, cartHandle);
  for (const wx of [-0.32, 0.32]) {
    for (const wz of [-0.42, 0.42]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10), darkMetalMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.08, wz);
      cartGroup.add(wheel);
    }
  }
  const cartCans: THREE.Group[] = [];
  for (let i = 0; i < 40; i++) {
    const can = makeSoupCan(labelMat, goldMat, silverMat, 0.078, 0.19);
    const col = i % 4;
    const row = Math.floor(i / 4) % 4;
    const layer = Math.floor(i / 16);
    can.position.set(
      -0.25 + col * 0.17 + ((i * 3) % 3) * 0.015,
      0.86 + layer * 0.18,
      -0.36 + row * 0.23
    );
    can.rotation.set(((i * 11) % 7) * 0.12 - 0.3, (i * 0.9) % 6, ((i * 5) % 7) * 0.12 - 0.3);
    cartGroup.add(can);
    cartCans.push(can);
  }
  root.add(cartGroup);

  // =========================================================================
  // 4. CHECKOUT COUNTER, CONVEYOR, REGISTER & CASH PROP (x: 2.2..5.5, z: -0.6..2.8)
  // =========================================================================
  b.add(cbox(1.35, 0.92, 3.2), wallTealMat, new THREE.Matrix4().setPosition(3.6, 0.46, 0.8));
  b.add(cbox(0.85, 0.06, 2.3), beltMat, new THREE.Matrix4().setPosition(3.55, 0.95, 1.2));
  // Scanner glass pad + red laser glow
  b.add(cbox(0.52, 0.04, 0.48), silverMat, new THREE.Matrix4().setPosition(3.6, 0.95, -0.2));
  const scannerLaser = new THREE.Mesh(
    cbox(0.36, 0.02, 0.32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 0.25, 0.22) })
  );
  scannerLaser.position.set(3.6, 0.975, -0.2);
  markNoInk(scannerLaser);
  root.add(scannerLaser);

  // Cash Register housing + dynamic LED screen
  b.add(cbox(0.55, 0.32, 0.48), darkMetalMat, new THREE.Matrix4().setPosition(4.05, 1.08, -0.55));
  const ledMats = [
    lam("es_led0", () => ({ map: registerLedTex("$0.31") })),
    lam("es_led1", () => ({ map: registerLedTex("$6.20") })),
    lam("es_led2", () => ({ map: registerLedTex("$12.40") })),
  ];
  const ledMesh = new THREE.Mesh(
    quad(V(-0.24, -0.12, 0), V(0.24, -0.12, 0), V(0.24, 0.12, 0), V(-0.24, 0.12, 0)),
    ledMats[0]
  );
  ledMesh.position.set(4.05, 1.38, -0.45);
  ledMesh.rotation.y = -0.35;
  root.add(ledMesh);

  // Brown paper grocery bags at end of counter
  b.add(cbox(0.32, 0.42, 0.24), paperBagMat, new THREE.Matrix4().setPosition(3.2, 1.13, -0.65));
  b.add(cbox(0.32, 0.42, 0.24), paperBagMat, new THREE.Matrix4().setPosition(3.55, 1.13, -0.75));

  // Animated cans sliding along conveyor belt
  const beltCans: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const bc = makeSoupCan(labelMat, goldMat, silverMat);
    bc.position.set(3.55, 1.08, 0.3 + i * 0.45);
    root.add(bc);
    beltCans.push(bc);
  }

  // $12.40 Cash & Coins Prop on counter
  const cashGroup = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const bill = new THREE.Mesh(cbox(0.22, 0.015, 0.11), cashGreenMat);
    bill.position.set(0, i * 0.016, i * 0.02);
    bill.rotation.y = (i - 1) * 0.18;
    cashGroup.add(bill);
  }
  for (let c = 0; c < 4; c++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 12), silverMat);
    coin.position.set(0.18 + (c % 2) * 0.06, 0.01, -0.02 + Math.floor(c / 2) * 0.06);
    cashGroup.add(coin);
  }
  cashGroup.position.set(3.35, 0.96, 0.08);
  root.add(cashGroup);

  // =========================================================================
  // 5. HERO WINDOW PROMOTIONAL POSTER (taped inside front glass at x = 4.6, z = -4.08)
  // =========================================================================
  const posterMat = lam("es_posterMat", () => ({ map: promoPosterTex(), side: THREE.DoubleSide }));
  const posterMesh = new THREE.Mesh(
    quad(V(-0.85, -1.25, 0), V(0.85, -1.25, 0), V(0.85, 1.25, 0), V(-0.85, 1.25, 0)),
    posterMat
  );
  posterMesh.position.set(4.6, 2.05, -4.06);
  root.add(posterMesh);
  // Red tape strips holding poster
  b.add(cbox(0.28, 0.08, 0.04), yellowSignMat, new THREE.Matrix4().setPosition(3.85, 3.25, -4.05));
  b.add(cbox(0.28, 0.08, 0.04), yellowSignMat, new THREE.Matrix4().setPosition(5.35, 3.25, -4.05));

  // =========================================================================
  // 6. BEAT 5 HERO MACRO CAN INSPECTION RIG (oversized high-detail can)
  // =========================================================================
  const macroCanGroup = new THREE.Group();
  const macroCan = makeSoupCan(labelMat, goldMat, silverMat, 0.34, 0.82);
  macroCanGroup.add(macroCan);
  const macroGlowRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.035, 12, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.55, 0.35), transparent: true, opacity: 0.9 })
  );
  macroGlowRing.rotation.x = Math.PI / 2;
  macroGlowRing.position.y = 0.42;
  markNoInk(macroGlowRing);
  macroCanGroup.add(macroGlowRing);
  macroCanGroup.position.set(4.6, 1.85, -5.8);
  macroCanGroup.visible = false;
  root.add(macroCanGroup);

  // =========================================================================
  // 7. KENNEY PROPS & EXTERIOR GREENERY (for depth & bokeh)
  // =========================================================================
  prop(b, kit, "pottedPlant", -1.4, 0, -3.5, 1.35, 0); // foreground/entrance bokeh
  prop(b, kit, "pottedPlant", 2.2, 0, -3.5, 1.35, 0.5);
  prop(b, kit, "tree_oak", -7.5, 0, -11.8, 1.6, 0.3);
  prop(b, kit, "tree_fat", 8.2, 0, -12.4, 1.5, 1.1);
  prop(b, kit, "plant_bush", -4.8, 0, -8.8, 1.2, 0);
  prop(b, kit, "plant_bushDetailed", 6.2, 0, -8.8, 1.2, 0.8);

  const fgPlant = kitClone(kit, "plant_bush", 0.9);
  if (fgPlant) {
    fgPlant.position.set(-1.35, 0.0, 3.1);
    root.add(fgPlant);
  }

  b.build(root);

  // =========================================================================
  // PER-FRAME UPDATE
  // =========================================================================
  function update(p: ExpiredSoupUpdateParams) {
    // Clearance bin can depletion
    const visibleBinCount = Math.round(p.binFill * binCans.length);
    for (let i = 0; i < binCans.length; i++) {
      binCans[i].visible = i < visibleBinCount;
    }

    // Shopping cart position & fill
    cartGroup.position.set(p.cartPos[0], 0, p.cartPos[1]);
    cartGroup.rotation.y = p.cartRotY;
    const visibleCartCount = Math.round(p.cartFill * cartCans.length);
    for (let i = 0; i < cartCans.length; i++) {
      cartCans[i].visible = i < visibleCartCount;
    }

    // Conveyor belt cans
    for (let i = 0; i < beltCans.length; i++) {
      const z = 0.05 + ((i * 0.45 + p.beltPhase * 1.8) % 1.8);
      beltCans[i].position.z = z;
      beltCans[i].rotation.y = p.timeSec * 0.6 + i;
    }

    // Register LED stage
    ledMesh.material = ledMats[p.registerStage];
    cashGroup.visible = p.cashVisible;

    // Sliding glass doors
    leftDoor.position.x = -2.35 - p.doorOpen * 1.65;
    rightDoor.position.x = 0.35 + p.doorOpen * 1.65;

    // Macro gold-rim can reveal
    macroCanGroup.visible = p.macroCanVisible;
    if (p.macroCanVisible) {
      macroCan.rotation.x = p.macroCanFlip;
      macroCan.rotation.y = p.timeSec * 0.55;
      macroGlowRing.visible = p.macroGlow > 0.05;
      (macroGlowRing.material as THREE.MeshBasicMaterial).opacity = 0.9 * p.macroGlow;
      const pulse = 1 + Math.sin(p.timeSec * 5) * 0.05;
      macroGlowRing.scale.set(pulse, pulse, pulse);
    }
  }

  return { root, rig, update };
}
