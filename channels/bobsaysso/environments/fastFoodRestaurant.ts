import * as THREE from "three";
import {
  Batch,
  V,
  boxGeo,
  lam,
  twoTone,
  ctex,
  NOINK,
  StudioLightingRig,
  createDiegeticSign,
  DustMotes,
  kitClone,
  type Kit,
  type PracticalLightHandle,
} from "../../../apps/renderer/src/studio";
import { createCafeTable, createCafeChair } from "../../../apps/renderer/src/videos/gravity/props";
import {
  createRegisterProp,
  createServingTrayProp,
  createCondimentSetProp,
  createNapkinDispenserProp,
  createTableTentProp,
  type RegisterPropHandle,
} from "../props/restaurantProps";

/**
 * BURGER BARN — reusable fast-food restaurant set for Bob Says So.
 *
 * Coverage is reverse-angle only:
 *  - Bob/Jack frames are shot from behind the counter (z ≈ -4.1) looking +Z, so
 *    the blurred diners sit behind them and the cashier is never in frame.
 *  - Cashier frames are shot from between the two customers (z ≈ -0.35) looking
 *    -Z, so neither Bob nor Jack enters frame.
 * Every actor card sits clear of the counter/tables; no prop is hand-held.
 */
export const FF_ANCHORS = {
  floorY: 0,
  ceilingY: 3.05,
  room: { minX: -4.3, maxX: 4.3, minZ: -5.6, maxZ: 5.0 },
  counter: { frontZ: -2.2, backZ: -2.9, topY: 1.04, halfWidth: 3.1 },
  bob: [-1.0, 0, -1.15] as [number, number, number],
  jack: [-0.1, 0, -1.15] as [number, number, number],
  cashier: [2.25, 0, -3.45] as [number, number, number],
  register: [2.85, 1.04, -2.5] as [number, number, number],
  orderScreen: [2.85, 1.34, -2.42] as [number, number, number],
  tray: [2.25, 1.06, -2.78] as [number, number, number],
  trayShownZ: -2.42,
  menuBoard: [0.3, 2.45, -5.5] as [number, number, number],
  prepCounter: { z: -4.6, topY: 0.95 },
  // Background diners 0/1 sit left of Bob, facing the room (+Z), tables in front of them.
  // Diners 2/3 fill the right dining area, facing the counter (-Z).
  tables: [{ x: -2.85, z: -0.85 }],
  dinerSeats: [{ x: -3.15, z: -1.4 }],
  dinerFacing: [1] as const,
  door: { x: -4.25, z: 3.1 },
  camera: {
    duo: [2.3, 1.42, 0.95] as [number, number, number],
    bob: [0.2, 1.42, 1.25] as [number, number, number],
    jack: [0.8, 1.44, 1.25] as [number, number, number],
    cash: [2.25, 1.34, -0.2] as [number, number, number],
    register: [2.85, 1.52, -1.5] as [number, number, number],
  },
} as const;

export const FF_CLEARANCE = {
  actorZ: -1.15,
  counterFrontZ: -2.2,
  actorToCounterFrontM: 1.05,
  trayZ: -2.42,
  actorToTrayM: 1.27,
  cashierZ: -3.55,
  counterBackZ: -2.9,
  cashierBehindCounterM: 0.65,
  counterTopY: 1.04,
  tableTopY: 0.74,
  dinerSeatZ: [-1.4],
  tableZ: [-0.85],
  note: "No actor card intersects counter, table, chair, register, tray, or menu volume. No prop is ever hand-held.",
} as const;

export interface FastFoodRestaurantHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
  register: RegisterPropHandle;
  tray: THREE.Group;
  door: THREE.Group;
  practicals: {
    ceilingA: PracticalLightHandle;
    ceilingB: PracticalLightHandle;
    ceilingC: PracticalLightHandle;
    ceilingD: PracticalLightHandle;
    ceilingFill: PracticalLightHandle;
    counterKey: PracticalLightHandle;
    menuWash: PracticalLightHandle;
    fryGlow: PracticalLightHandle;
    registerGlow: PracticalLightHandle;
  };
  setOrderName: (name: string) => void;
  setTrayVisible: (v: boolean) => void;
  setTrayProgress: (progress: number) => void;
  update: (t: number) => void;
}

// ---------------------------------------------------------------------------
// Procedural textures
// ---------------------------------------------------------------------------
const floorTex = () =>
  ctex("ffrFloor", 1024, 1024, (g, r) => {
    g.fillStyle = "#e7dfcf";
    g.fillRect(0, 0, 1024, 1024);
    const tiles = 8;
    const sz = 1024 / tiles;
    for (let i = 0; i < tiles; i++) {
      for (let j = 0; j < tiles; j++) {
        const alt = (i + j) % 2 === 0;
        g.fillStyle = alt ? "#ece4d4" : "#d9d3c2";
        g.fillRect(i * sz, j * sz, sz, sz);
        // speckle
        for (let k = 0; k < 26; k++) {
          const x = i * sz + r() * sz;
          const y = j * sz + r() * sz;
          g.fillStyle = r() > 0.5 ? "rgba(90,82,70,0.10)" : "rgba(255,255,255,0.18)";
          g.fillRect(x, y, 2 + r() * 3, 2 + r() * 3);
        }
      }
    }
    g.strokeStyle = "rgba(80,72,62,0.28)";
    g.lineWidth = 3;
    for (let i = 0; i <= tiles; i++) {
      g.beginPath();
      g.moveTo(i * sz, 0);
      g.lineTo(i * sz, 1024);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i * sz);
      g.lineTo(1024, i * sz);
      g.stroke();
    }
  });

const menuTileTex = (key: string, title: string, sub: string, price: string, accent: string) =>
  ctex(`ffrMenu_${key}`, 512, 320, (g) => {
    g.fillStyle = "#191d23";
    g.fillRect(0, 0, 512, 320);
    g.fillStyle = accent;
    g.fillRect(0, 0, 512, 18);
    g.fillStyle = "#fdf6e6";
    g.font = "900 74px 'Arial Black', Impact, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(title, 256, 116, 460);
    g.fillStyle = "#e7c880";
    g.font = "800 34px 'Segoe UI', Arial, sans-serif";
    g.fillText(sub, 256, 186, 440);
    g.fillStyle = "#ffe9a8";
    g.font = "900 64px 'Arial Black', Impact, sans-serif";
    g.fillText(price, 256, 260, 420);
    g.strokeStyle = "rgba(255,233,168,0.55)";
    g.lineWidth = 5;
    g.strokeRect(12, 32, 488, 276);
  });

const headerTex = () =>
  ctex("ffrMenuHeader", 1024, 160, (g) => {
    g.fillStyle = "#b83227";
    g.fillRect(0, 0, 1024, 160);
    g.fillStyle = "#f8e9c4";
    g.font = "900 96px 'Arial Black', Impact, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("BURGER BARN", 512, 78, 940);
    g.fillStyle = "#ffcf5a";
    g.font = "800 30px 'Segoe UI', Arial, sans-serif";
    g.fillText("FLAME-GRILLED · ALWAYS FRIENDLY", 512, 136, 900);
  });

const comboStripTex = () =>
  ctex("ffrComboStrip", 1024, 96, (g) => {
    g.fillStyle = "#f2c14e";
    g.fillRect(0, 0, 1024, 96);
    g.fillStyle = "#7a3a10";
    g.font = "900 54px 'Arial Black', Impact, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("MAKE IT A COMBO — FRIES + DRINK", 512, 50, 960);
  });

const posterTex = (key: string, line1: string, line2: string) =>
  ctex(`ffrPoster_${key}`, 512, 640, (g) => {
    g.fillStyle = "#f3e7d3";
    g.fillRect(0, 0, 512, 640);
    g.strokeStyle = "#b83227";
    g.lineWidth = 18;
    g.strokeRect(12, 12, 488, 616);
    g.fillStyle = "#b83227";
    g.font = "900 70px 'Arial Black', Impact, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(line1, 256, 230, 430);
    g.fillStyle = "#241726";
    g.font = "900 56px 'Arial Black', Impact, sans-serif";
    g.fillText(line2, 256, 330, 430);
    g.fillStyle = "#e7c880";
    g.beginPath();
    g.arc(256, 480, 92, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#b83227";
    g.font = "900 40px 'Arial Black', Impact, sans-serif";
    g.fillText("$5.99", 256, 486, 150);
  });

const drawMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

// ---------------------------------------------------------------------------
// Environment
// ---------------------------------------------------------------------------
export function createFastFoodRestaurant(kit: Kit): FastFoodRestaurantHandle {
  const root = new THREE.Group();
  root.name = "bobsaysso-fast-food-restaurant";

  const rig = new StudioLightingRig(root, {
    enableSky: false,
    enableClouds: false,
    shadowMapSize: 4096,
    minFrustum: 6,
    maxFrustum: 24,
  });

  const b = new Batch();

  // ---- Materials (lam / twoTone only) ----
  const floorMat = lam("ffrFloorMat", () => ({ map: floorTex() }));
  const wallMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f3e7d3" }));
  const bandMat = twoTone(new THREE.MeshLambertMaterial({ color: "#b23a2e" }));
  const trimMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e7d9be" }));
  const ceilingBeamMat = lam("ffrCeilBeam", () => ({ color: "#c9c1b4" }));
  const counterMat = lam("ffrCounter", () => ({ color: "#b83227" }));
  const counterSeamMat = lam("ffrCounterSeam", () => ({ color: "#8f241d" }));
  const kickMat = twoTone(new THREE.MeshLambertMaterial({ color: "#23262e" }));
  const steelMat = twoTone(
    new THREE.MeshPhongMaterial({ color: "#aab4c4", specular: "#ffffff", shininess: 70 }),
    0.15
  );
  const darkSteel = twoTone(
    new THREE.MeshPhongMaterial({ color: "#3a424e", specular: "#8f9bac", shininess: 55 }),
    0.2
  );
  const blackMat = lam("ffrBlack", () => ({ color: "#171a1f" }));
  const paperMat = twoTone(new THREE.MeshLambertMaterial({ color: "#fbf7ee" }));
  const glassMat = twoTone(
    new THREE.MeshLambertMaterial({ color: "#cfe9f2", transparent: true, opacity: 0.32 }),
    0.1
  );

  // =========================================================================
  // 1. SHELL
  // =========================================================================
  b.add(boxGeo(V(-4.3, -0.14, -5.6), V(4.3, 0, 5.0), 2), floorMat);
  const ceilingSlab = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.11, 10.6),
    new THREE.MeshBasicMaterial({ color: "#e9e1d2" })
  );
  ceilingSlab.position.set(0, 3.105, -0.3);
  root.add(ceilingSlab);

  b.add(boxGeo(V(-4.3, 0, -5.6), V(4.3, 3.05, -5.46)), wallMat); // back
  b.add(boxGeo(V(-4.3, 0, -5.6), V(-4.16, 3.05, 5.0)), wallMat); // left
  b.add(boxGeo(V(4.16, 0, -5.6), V(4.3, 3.05, 5.0)), wallMat); // right

  // red wainscot band + trim
  b.add(boxGeo(V(-4.29, 0, -5.459), V(4.29, 0.92, -5.44)), bandMat);
  b.add(boxGeo(V(-4.16, 0.92, -5.459), V(4.16, 0.98, -5.43)), trimMat);
  b.add(boxGeo(V(-4.17, 0, -5.44), V(-4.14, 0.92, 4.98)), bandMat);
  b.add(boxGeo(V(-4.17, 0.92, -5.44), V(-4.14, 0.98, 4.98)), trimMat);
  b.add(boxGeo(V(4.14, 0, -5.44), V(4.17, 0.92, 4.98)), bandMat);
  b.add(boxGeo(V(4.14, 0.92, -5.44), V(4.17, 0.98, 4.98)), trimMat);
  b.add(boxGeo(V(-4.3, 0, -5.6), V(4.3, 0.12, -5.44)), trimMat);

  // ceiling grid beams
  for (const z of [-4.2, -2.4, -0.6, 1.2, 3.0]) {
    b.add(boxGeo(V(-4.3, 2.94, z - 0.06), V(4.3, 3.05, z + 0.06)), ceilingBeamMat);
  }
  for (const x of [-3.2, -1.1, 1.1, 3.2]) {
    b.add(boxGeo(V(x - 0.05, 2.94, -5.6), V(x + 0.05, 3.05, 5.0)), ceilingBeamMat);
  }

  // fluorescent panels (emissive, NOINK)
  for (const [px, pz] of [
    [-1.6, -2.6],
    [1.6, -2.6],
    [-1.6, 0.4],
    [1.6, 0.4],
  ] as const) {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.42),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.12, 1.14, 1.08) })
    );
    panel.rotation.x = Math.PI / 2;
    panel.position.set(px, 3.035, pz);
    panel.layers.set(NOINK);
    root.add(panel);
  }

  // =========================================================================
  // 2. COUNTER + BACK OF HOUSE
  // =========================================================================
  // counter body with kick plinth
  b.add(boxGeo(V(-3.1, 0.1, -2.9), V(3.1, 1.0, -2.2)), counterMat);
  b.add(boxGeo(V(-2.96, 0, -2.86), V(2.96, 0.14, -2.5)), kickMat);
  // vertical seams
  for (let x = -2.8; x <= 2.81; x += 0.62) {
    b.add(boxGeo(V(x - 0.014, 0.14, -2.205), V(x + 0.014, 0.98, -2.19)), counterSeamMat);
  }
  // stainless top with overhang
  b.add(boxGeo(V(-3.18, 1.0, -2.98), V(3.18, 1.06, -2.12)), steelMat);
  // stainless riser at the pass
  b.add(boxGeo(V(-3.1, 1.06, -2.96), V(3.1, 1.1, -2.9)), steelMat);

  // rear prep counter
  b.add(boxGeo(V(-3.1, 0, -4.9), V(3.1, 0.9, -4.35)), steelMat);
  b.add(boxGeo(V(-3.16, 0.9, -4.96), V(3.16, 0.95, -4.29)), darkSteel);
  // shelf + ticket rail
  b.add(boxGeo(V(-3.0, 1.5, -5.02), V(3.0, 1.56, -4.6)), darkSteel);
  b.add(boxGeo(V(-3.0, 1.56, -4.66), V(3.0, 2.0, -4.62)), steelMat);

  // soda fountain
  for (const dx of [2.15, 2.45, 2.75]) {
    b.add(boxGeo(V(dx - 0.06, 0.95, -4.82), V(dx + 0.06, 1.12, -4.7)), darkSteel);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 10), steelMat);
    nozzle.position.set(dx, 0.93, -4.68);
    root.add(nozzle);
  }
  b.add(boxGeo(V(1.98, 0.95, -4.86), V(2.92, 1.08, -4.78)), blackMat);
  // cup stacks
  for (const dx of [2.2, 2.5]) {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.18, 12), paperMat);
    stack.position.set(dx, 1.04, -4.66);
    root.add(stack);
  }

  // fry station with warm glow
  b.add(boxGeo(V(-2.95, 0.95, -4.86), V(-1.95, 1.22, -4.64)), darkSteel);
  b.add(boxGeo(V(-2.9, 1.22, -4.84), V(-2.0, 1.25, -4.66)), steelMat);
  for (const dx of [-2.72, -2.2]) {
    b.add(boxGeo(V(dx - 0.08, 1.25, -4.8), V(dx + 0.08, 1.29, -4.7)), kickMat);
  }
  const fryGlowBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.03, 0.06),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.05, 0.4) })
  );
  fryGlowBar.position.set(-2.45, 1.34, -4.7);
  fryGlowBar.layers.set(NOINK);
  root.add(fryGlowBar);

  // =========================================================================
  // 3. MENU BOARD
  // =========================================================================
  b.add(boxGeo(V(-2.85, 1.88, -5.5), V(2.25, 3.04, -5.38)), blackMat);
  const header = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 0.38),
    new THREE.MeshBasicMaterial({ map: headerTex() })
  );
  header.position.set(-0.3, 2.79, -5.375);
  header.layers.set(NOINK);
  root.add(header);

  const tiles = [
    { key: "beef", title: "BEEF", sub: "CLASSIC STACK", price: "$6.49", accent: "#b83227", x: -1.55 },
    { key: "chicken", title: "CHICKEN", sub: "CRISPY DELUXE", price: "$6.99", accent: "#d99a2e", x: 0 },
    { key: "veggie", title: "VEGGIE", sub: "GARDEN MELT", price: "$5.99", accent: "#5d8a46", x: 1.55 },
  ];
  for (const t of tiles) {
    const tile = new THREE.Mesh(
      new THREE.PlaneGeometry(1.34, 0.62),
      new THREE.MeshBasicMaterial({ map: menuTileTex(t.key, t.title, t.sub, t.price, t.accent) })
    );
    tile.position.set(t.x - 0.3, 2.4, -5.375);
    tile.layers.set(NOINK);
    root.add(tile);
  }
  const comboStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 0.22),
    new THREE.MeshBasicMaterial({ map: comboStripTex() })
  );
  comboStrip.position.set(-0.3, 1.98, -5.375);
  comboStrip.layers.set(NOINK);
  root.add(comboStrip);

  // =========================================================================
  // 4. REGISTER, TRAY, ORDER-HERE STAND
  // =========================================================================
  const register = createRegisterProp();
  register.group.position.set(...FF_ANCHORS.register);
  register.group.rotation.y = 0;
  root.add(register.group);

  const tray = createServingTrayProp();
  tray.position.set(...FF_ANCHORS.tray);
  tray.visible = false;
  root.add(tray);

  const orderHere = createDiegeticSign({
    key: "ffOrderHere",
    title: "ORDER HERE",
    subtitle: "BURGER BARN",
    width: 0.34,
    height: 0.18,
    postHeight: 0.3,
  });
  orderHere.position.set(1.35, 1.04, -2.16);
  orderHere.rotation.y = 0.06;
  root.add(orderHere);

  // =========================================================================
  // 5. DINING ROOM
  // =========================================================================
  FF_ANCHORS.tables.forEach((t, i) => {
    const table = createCafeTable();
    table.position.set(t.x, 0, t.z);
    root.add(table);

    const chair = createCafeChair();
    const seat = FF_ANCHORS.dinerSeats[i];
    const facesRoom = FF_ANCHORS.dinerFacing[i] > 0;
    chair.position.set(seat.x, 0, seat.z + (facesRoom ? -0.34 : 0.34));
    chair.rotation.y = facesRoom ? 0 : Math.PI;
    root.add(chair);

    if (i < 2) {
      const condiments = createCondimentSetProp();
      condiments.position.set(t.x - 0.1, 0.74, t.z + 0.04);
      root.add(condiments);
      const tent = createTableTentProp();
      tent.position.set(t.x + 0.06, 0.74, t.z - 0.02);
      tent.rotation.y = -0.2;
      root.add(tent);
    }
    if (i === 0) {
      const napkins = createNapkinDispenserProp();
      napkins.position.set(t.x + 0.16, 0.74, t.z + 0.12);
      root.add(napkins);
    }
  });

  // entrance door (left wall, set dressing)
  const door = new THREE.Group();
  door.name = "ffr-entrance-door";
  const doorFrameMat = darkSteel;
  const frameL = drawMesh(new THREE.BoxGeometry(0.1, 2.2, 0.12), doorFrameMat, -4.14, 1.1, 2.45);
  const frameR = drawMesh(new THREE.BoxGeometry(0.1, 2.2, 0.12), doorFrameMat, -4.14, 1.1, 3.75);
  const frameT = drawMesh(new THREE.BoxGeometry(0.1, 0.12, 1.42), doorFrameMat, -4.14, 2.2, 3.1);
  const pane = drawMesh(new THREE.BoxGeometry(0.04, 2.02, 1.2), glassMat, -4.1, 1.06, 3.1);
  pane.receiveShadow = false;
  pane.castShadow = false;
  pane.layers.set(NOINK);
  const pushBar = drawMesh(new THREE.BoxGeometry(0.06, 0.06, 1.0), steelMat, -4.06, 1.05, 3.1);
  door.add(frameL, frameR, frameT, pane, pushBar);
  root.add(door);

  // decor posters
  const posterA = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.9),
    new THREE.MeshBasicMaterial({ map: posterTex("combo", "COMBO", "UP") })
  );
  posterA.position.set(-4.15, 1.9, 0.4);
  posterA.rotation.y = Math.PI / 2;
  posterA.layers.set(NOINK);
  root.add(posterA);

  const posterB = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.9),
    new THREE.MeshBasicMaterial({ map: posterTex("friendly", "SMILE", "YOU'RE NEXT") })
  );
  posterB.position.set(4.15, 1.9, -1.4);
  posterB.rotation.y = -Math.PI / 2;
  posterB.layers.set(NOINK);
  root.add(posterB);

  // out-of-the-way plants
  const plantA = kitClone(kit, "plant_bushDetailed", 1.05);
  if (plantA) {
    plantA.position.set(-4.0, 0, -4.9);
    plantA.rotation.y = 0.4;
    root.add(plantA);
  }
  const plantB = kitClone(kit, "plant_bushDetailed", 0.9);
  if (plantB) {
    plantB.position.set(4.0, 0, -4.95);
    plantB.rotation.y = -0.6;
    root.add(plantB);
  }

  b.build(root);

  // =========================================================================
  // 6. PRACTICALS (invisible points, no cones / pools / sprites)
  // =========================================================================
  const practicals = {
    ceilingA: rig.addPracticalLight(root, {
      position: [-1.6, 2.72, -0.2],
      color: "#eaf2ff",
      intensity: 3.0,
      distance: 8,
      decay: 1.35,
    }),
    ceilingB: rig.addPracticalLight(root, {
      position: [1.6, 2.72, -0.2],
      color: "#eaf2ff",
      intensity: 3.0,
      distance: 8,
      decay: 1.35,
    }),
    ceilingC: rig.addPracticalLight(root, {
      position: [-1.6, 2.72, 1.8],
      color: "#eaf2ff",
      intensity: 2.6,
      distance: 8,
      decay: 1.35,
    }),
    ceilingD: rig.addPracticalLight(root, {
      position: [1.6, 2.72, 1.8],
      color: "#eaf2ff",
      intensity: 2.6,
      distance: 8,
      decay: 1.35,
    }),
    // soft upward-facing ceiling fill so the grid reads bright, not navy
    ceilingFill: rig.addPracticalLight(root, {
      position: [0, 2.86, 0.1],
      color: "#fff6e6",
      intensity: 1.15,
      distance: 4.2,
      decay: 1.5,
    }),
    counterKey: rig.addPracticalLight(root, {
      position: [0.9, 2.6, -2.5],
      color: "#fff4e0",
      intensity: 2.7,
      distance: 6,
      decay: 1.4,
    }),
    menuWash: rig.addPracticalLight(root, {
      position: [0, 2.3, -5.0],
      color: "#ffe3b0",
      intensity: 2.3,
      distance: 5,
      decay: 1.5,
    }),
    fryGlow: rig.addPracticalLight(root, {
      position: [-2.45, 1.6, -4.5],
      color: "#ffb35c",
      intensity: 1.1,
      distance: 4,
      decay: 1.6,
    }),
    registerGlow: rig.addPracticalLight(root, {
      position: [2.85, 1.34, -2.44],
      color: "#b7ffd9",
      intensity: 0.15,
      distance: 0.55,
      decay: 1.8,
    }),
  };

  const dust = new DustMotes(root, {
    center: [0, 1.9, -0.6],
    bounds: [5.2, 1.4, 5.6],
    count: 28,
    color: "#e8f4ff",
    size: 0.011,
    seed: 414,
  });
  dust.update(0, 0.35);

  const setOrderName = (name: string) => register.setName(name);
  const setTrayVisible = (v: boolean) => {
    tray.visible = v;
  };
  const setTrayProgress = (progress: number) => {
    const p = Math.max(0, Math.min(1, progress));
    tray.position.z = FF_ANCHORS.tray[2] + (FF_ANCHORS.trayShownZ - FF_ANCHORS.tray[2]) * p;
  };

  const update = (t: number) => {
    dust.update(t, 0.35);
    practicals.registerGlow.setIntensity(0.14 + 0.02 * Math.sin(t * 3.1));
    practicals.fryGlow.setIntensity(1.05 + 0.05 * Math.sin(t * 1.7));
  };

  return {
    root,
    rig,
    register,
    tray,
    door,
    practicals,
    setOrderName,
    setTrayVisible,
    setTrayProgress,
    update,
  };
}
