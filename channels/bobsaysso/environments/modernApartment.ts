import * as THREE from "three";
import {
  Batch,
  V,
  boxGeo,
  lam,
  kitClone,
  twoTone,
  ctex,
  planksHD,
  beamHD,
  NOINK,
  StudioLightingRig,
  type Kit,
  type PracticalLightHandle,
} from "../../../apps/renderer/src/studio";
import {
  createMicrowaveProp,
  createSmokeDetectorProp,
  createWoodenChairProp,
  createBroomProp,
  createPillowProp,
  createSmartphoneProp,
  createKitchenTowelProp,
  createPopcornBowlProp,
  createPopcornBagProp,
  createPizzaBoxProp,
  createCoffeeMugProp,
  createTvRemoteProp,
  createSofaCushionProp,
  createWallClockProp,
  type MicrowavePropHandle,
  type SmokeDetectorPropHandle,
  type KitchenTowelPropHandle,
  type WallClockPropHandle,
  type PopcornBagPropHandle,
} from "../props/apartmentProps";
import { assertActorClearOfSeat } from "./seatClearance";

/**
 * Shared spatial anchors (in meters) for the connected Modern Apartment Living Room + Kitchen.
 * Floor Y = 0.00m, Ceiling Y = 3.25m.
 * Living Room: x in [-4.6, 0.9] | Kitchen: x in [0.9, 5.4] | Wide open pass-through at x = 0.9.
 */
export const APARTMENT_ANCHORS = {
  floorY: 0,
  ceilingY: 3.25,
  sofaSeatY: 0.42,
  sofaSeats: {
    bob: [-2.55, 0, -1.96] as [number, number, number],
    cal: [-1.82, 0, -1.96] as [number, number, number],
    jack: [-1.10, 0, -1.96] as [number, number, number],
  },
  coffeeTableCenter: [-1.85, 0.44, -0.95] as [number, number, number],
  smokeDetectorPos: [-0.45, 3.24, -1.45] as [number, number, number],
  chairRestPos: [0.18, 0, -2.75] as [number, number, number],
  chairUnderAlarmPos: [-0.45, 0, -1.45] as [number, number, number],
  broomRestPos: [1.08, 0, -2.85] as [number, number, number],
  heroPillowRestPos: [-3.12, 0.72, -2.18] as [number, number, number],
  microwavePos: [2.45, 0.90, -2.92] as [number, number, number],
  kitchenStandPos: [2.45, 0, -2.02] as [number, number, number],
  kitchenWindowPos: [3.85, 1.88, -3.48] as [number, number, number],
  kitchenWindowStandPos: [3.85, 0, -2.15] as [number, number, number],
  livingRoomCenter: [-1.2, 0, -1.2] as [number, number, number],
} as const;

export interface ModernApartmentHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
  microwave: MicrowavePropHandle;
  smokeDetector: SmokeDetectorPropHandle;
  woodenChair: THREE.Group;
  broom: THREE.Group;
  heroPillow: THREE.Group;
  jackPhone: THREE.Group;
  bobPhone: THREE.Group;
  kitchenTowel: KitchenTowelPropHandle;
  popcornBowl: THREE.Group;
  popcornBag: PopcornBagPropHandle;
  pizzaBox: THREE.Group;
  wallClock: WallClockPropHandle;
  kitchenWindowSash: THREE.Group;
  floorLampLight: PracticalLightHandle;
  kitchenLight: PracticalLightHandle;
  sunbeamShaft: THREE.Mesh;
  setKitchenWindowOpen: (openFrac: number) => void;
}

const kitchenTileTex = () =>
  ctex("aptKitchenTile", 512, 512, (g) => {
    g.fillStyle = "#e8e3d5";
    g.fillRect(0, 0, 512, 512);
    const sz = 128;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        g.fillStyle = (x + y) % 2 === 0 ? "#ebe5d8" : "#d5d0c3";
        g.fillRect(x * sz, y * sz, sz, sz);
        g.strokeStyle = "#b8b1a1";
        g.lineWidth = 4;
        g.strokeRect(x * sz + 2, y * sz + 2, sz - 4, sz - 4);
      }
    }
  });

const backsplashTex = () =>
  ctex("aptBacksplash", 512, 256, (g) => {
    g.fillStyle = "#cfe0d7";
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "#e8f0ec";
    g.lineWidth = 4;
    for (let r = 0; r < 8; r++) {
      const y = r * 32;
      const off = (r % 2) * 32;
      for (let c = -1; c < 9; c++) {
        g.strokeRect(c * 64 + off, y, 64, 32);
      }
    }
  });

const livingRugTex = () =>
  ctex("aptLivingRug", 512, 512, (g) => {
    g.fillStyle = "#d9cdb8";
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#3b6e8c";
    g.lineWidth = 18;
    g.strokeRect(24, 24, 464, 464);
    g.strokeStyle = "#c96a42";
    g.lineWidth = 10;
    for (let i = 0; i < 4; i++) {
      const y = 105 + i * 98;
      g.beginPath();
      g.moveTo(56, y);
      for (let x = 56; x <= 456; x += 40) {
        g.lineTo(x, y + ((x / 40) % 2 === 0 ? -16 : 16));
      }
      g.stroke();
    }
  });

const wallArtTex = (key: string, bg: string, c1: string, c2: string) =>
  ctex(`aptArt_${key}`, 256, 320, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 320);
    g.fillStyle = c1;
    g.beginPath();
    g.arc(128, 122, 66, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = c2;
    g.fillRect(42, 188, 172, 92);
  });

/**
 * Reusable Connected Modern Apartment Environment (Living Room + Kitchen).
 * Uses StudioLightingRig (4096x4096 shadows), Batch, twoTone/lam materials, and all 14 props.
 */
export function createModernApartment(kit: Kit): ModernApartmentHandle {
  const root = new THREE.Group();
  root.name = "bobsaysso-modern-apartment";

  const rig = new StudioLightingRig(root, {
    enableSky: false,
    enableClouds: false,
    shadowMapSize: 4096,
    minFrustum: 6,
    maxFrustum: 20,
  });

  const b = new Batch();

  const SOFA_FRONT_Z = -2.02;
  assertActorClearOfSeat({
    actorZ: APARTMENT_ANCHORS.sofaSeats.bob[2],
    frontFaces: [
      { z: SOFA_FRONT_Z, label: "apartment sofa plinth" },
      { z: SOFA_FRONT_Z, label: "apartment seat cushions" },
      { z: SOFA_FRONT_Z, label: "apartment armrests" },
    ],
  });

  // ---- World Materials (strictly twoTone / lam — ZERO MeshStandardMaterial) ----
  const woodFloorMat = lam("aptWoodFloor", () => ({ map: planksHD(), color: "#d4a674" }));
  const tileFloorMat = lam("aptTileFloor", () => ({ map: kitchenTileTex() }));
  const backsplashMat = lam("aptBacksplashMat", () => ({ map: backsplashTex() }));
  const rugMat = lam("aptRugMat", () => ({ map: livingRugTex() }));
  const beamMat = lam("aptBeam", () => ({ map: beamHD() }));

  const wallWarmMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f3eadb" }));
  const wallAccentMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e5dccb" }));
  const trimMat = twoTone(new THREE.MeshLambertMaterial({ color: "#faf7f0" }));
  const ceilingMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f6f2ea" }));
  const walnutMat = twoTone(new THREE.MeshLambertMaterial({ color: "#68442a" }));
  const oakMat = twoTone(new THREE.MeshLambertMaterial({ color: "#b68552" }));
  const sofaMainMat = twoTone(new THREE.MeshLambertMaterial({ color: "#3d6b7c" }));
  const sofaDarkMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2d5160" }));
  const curtainMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e8dcc6" }));
  const cabinetMat = twoTone(new THREE.MeshLambertMaterial({ color: "#527868" }));
  const cabinetUpperMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f5f1e6" }));
  const counterMat = twoTone(new THREE.MeshPhongMaterial({ color: "#f7f5f0", specular: "#ffffff", shininess: 55 }), 0.2);
  const fridgeMat = twoTone(new THREE.MeshPhongMaterial({ color: "#d5e6dc", specular: "#ffffff", shininess: 75 }), 0.18);
  const steelMat = twoTone(new THREE.MeshPhongMaterial({ color: "#cbd5e1", specular: "#ffffff", shininess: 90 }), 0.2);
  const darkMetalMat = twoTone(new THREE.MeshPhongMaterial({ color: "#272e3a", specular: "#94a3b8", shininess: 70 }), 0.2);
  const brassMat = twoTone(new THREE.MeshPhongMaterial({ color: "#dda948", specular: "#fff7d6", shininess: 80 }), 0.2);
  const terraMat = twoTone(new THREE.MeshLambertMaterial({ color: "#c26c4c" }));
  const doorMat = twoTone(new THREE.MeshLambertMaterial({ color: "#9c663b" }));

  // =========================================================================
  // 1. ARCHITECTURAL SHELL: CONNECTED LIVING ROOM (X: -4.6..0.9) + KITCHEN (X: 0.9..5.4)
  // =========================================================================
  // Living room oak floor & kitchen checkered ceramic tile floor
  b.add(boxGeo(V(-4.65, -0.12, -3.65), V(0.92, 0, 4.4), 2), woodFloorMat);
  b.add(boxGeo(V(0.92, -0.12, -3.65), V(5.45, 0, 4.4), 2), tileFloorMat);
  // Brass threshold strip between living room & kitchen
  b.add(boxGeo(V(0.89, 0, -3.55), V(0.95, 0.012, 4.2)), brassMat);

  // Back North wall (-3.55) split around Living Room window (x: -3.0..-0.7) and Kitchen window (x: 3.15..4.55)
  // Living room wall below & above window + side piers
  b.add(boxGeo(V(-4.65, 0, -3.72), V(-3.0, 3.28, -3.52)), wallWarmMat);
  b.add(boxGeo(V(-3.0, 0, -3.72), V(-0.7, 1.15, -3.52)), wallWarmMat);
  b.add(boxGeo(V(-3.0, 2.72, -3.72), V(-0.7, 3.28, -3.52)), wallWarmMat);
  b.add(boxGeo(V(-0.7, 0, -3.72), V(0.92, 3.28, -3.52)), wallWarmMat);

  // Kitchen back wall + backsplash + window cutout (x: 3.15..4.55, y: 1.32..2.45)
  b.add(boxGeo(V(0.92, 0, -3.72), V(3.15, 3.28, -3.52)), wallAccentMat);
  b.add(boxGeo(V(3.15, 0, -3.72), V(4.55, 1.32, -3.52)), wallAccentMat);
  b.add(boxGeo(V(3.15, 2.45, -3.72), V(4.55, 3.28, -3.52)), wallAccentMat);
  b.add(boxGeo(V(4.55, 0, -3.72), V(5.45, 3.28, -3.52)), wallAccentMat);
  // Kitchen sage tile backsplash
  b.add(boxGeo(V(1.88, 0.90, -3.52), V(3.15, 1.68, -3.48)), backsplashMat);
  b.add(boxGeo(V(3.15, 0.90, -3.52), V(4.55, 1.32, -3.48)), backsplashMat);
  b.add(boxGeo(V(4.55, 0.90, -3.52), V(5.32, 1.68, -3.48)), backsplashMat);

  // West wall (Living Room left, x = -4.6) & East wall (Kitchen right, x = 5.4)
  b.add(boxGeo(V(-4.78, 0, -3.65), V(-4.58, 3.28, 4.4)), wallAccentMat);
  b.add(boxGeo(V(5.32, 0, -3.65), V(5.52, 3.28, 4.4)), wallAccentMat);

  // Ceiling + Decorative Timber Ceiling Beams + Crown & Baseboard Moldings
  b.add(boxGeo(V(-4.7, 3.25, -3.7), V(5.5, 3.42, 4.4)), ceilingMat);
  b.add(boxGeo(V(-4.58, 0, -3.52), V(0.9, 0.14, -3.46)), trimMat); // North baseboard
  b.add(boxGeo(V(-4.58, 0, -3.52), V(-4.52, 0.14, 4.2)), trimMat); // West baseboard
  b.add(boxGeo(V(-4.58, 3.12, -3.52), V(5.32, 3.25, -3.45)), trimMat); // Crown molding

  // Open-Plan Archway / Pass-Through Divider at x = 0.90 (wide walkable opening z: [-2.55..+2.8])
  b.add(boxGeo(V(0.76, 0, -3.52), V(1.04, 3.25, -3.05)), wallWarmMat); // Back pier
  b.add(boxGeo(V(0.74, 2.78, -3.52), V(1.06, 3.25, 3.6)), beamMat); // Overhead divider beam
  b.add(boxGeo(V(-2.2, 3.06, -3.52), V(-1.95, 3.25, 3.6)), beamMat); // Living room accent beam
  b.add(boxGeo(V(3.15, 3.06, -3.52), V(3.38, 3.25, 3.6)), beamMat); // Kitchen accent beam

  // =========================================================================
  // 2. ENVIRONMENT A — MODERN APARTMENT LIVING ROOM (X: -4.5 .. 0.8)
  // =========================================================================
  // Woven Area Rug
  b.add(boxGeo(V(-3.45, 0.004, -2.55), V(-0.25, 0.022, 0.25)), rugMat);

  // Living Room Mullioned Window + Brass Curtain Rod + Draped Linen Curtains (x: -3.0..-0.7)
  b.add(boxGeo(V(-3.06, 1.12, -3.56), V(-0.64, 1.22, -3.38)), trimMat); // Sill
  b.add(boxGeo(V(-3.06, 2.68, -3.56), V(-0.64, 2.78, -3.40)), trimMat); // Header
  for (const wx of [-3.02, -1.85, -0.68]) {
    b.add(boxGeo(V(wx - 0.045, 1.18, -3.54), V(wx + 0.045, 2.72, -3.44)), trimMat);
  }
  b.add(boxGeo(V(-3.02, 1.92, -3.54), V(-0.68, 1.99, -3.46)), trimMat);
  // Curtain rod & side panels
  b.add(new THREE.CylinderGeometry(0.018, 0.018, 2.95, 10).rotateZ(Math.PI / 2).translate(-1.85, 2.86, -3.36), brassMat);
  b.add(boxGeo(V(-3.26, 0.25, -3.42), V(-2.82, 2.84, -3.26)), curtainMat);
  b.add(boxGeo(V(-0.88, 0.25, -3.42), V(-0.44, 2.84, -3.26)), curtainMat);

  // 3-Seater Modern Sofa (x: -3.25..-0.45, z: -2.62..-1.75, seatHeight = 0.42m!)
  const seatH = APARTMENT_ANCHORS.sofaSeatY;
  b.add(boxGeo(V(-3.20, 0.10, -2.62), V(-0.50, seatH - 0.12, SOFA_FRONT_Z)), sofaDarkMat); // Base plinth
  // 3 plush seat cushions
  for (let c = 0; c < 3; c++) {
    const cx0 = -3.02 + c * 0.80;
    b.add(boxGeo(V(cx0, seatH - 0.12, -2.52), V(cx0 + 0.77, seatH, SOFA_FRONT_Z)), sofaMainMat);
  }
  // Backrest & 3 back pillows
  b.add(boxGeo(V(-3.20, seatH, -2.64), V(-0.50, seatH + 0.56, -2.42)), sofaDarkMat);
  for (let c = 0; c < 3; c++) {
    const cx0 = -3.02 + c * 0.80;
    b.add(boxGeo(V(cx0 + 0.02, seatH + 0.02, -2.44), V(cx0 + 0.75, seatH + 0.50, -2.28)), sofaMainMat);
  }
  // Armrests + Tapered walnut legs
  b.add(boxGeo(V(-3.24, 0.10, -2.64), V(-3.04, seatH + 0.28, SOFA_FRONT_Z)), sofaDarkMat);
  b.add(boxGeo(V(-0.66, 0.10, -2.64), V(-0.46, seatH + 0.28, SOFA_FRONT_Z)), sofaDarkMat);
  for (const lx of [-3.12, -0.58]) {
    for (const lz of [-2.54, -2.16]) {
      b.add(new THREE.CylinderGeometry(0.032, 0.022, 0.12, 8).translate(lx, 0.06, lz), walnutMat);
    }
  }

  // Modern Walnut Coffee Table (x: -2.55..-1.15, z: -1.30..-0.60, height = 0.44m)
  b.add(boxGeo(V(-2.55, 0.39, -1.30), V(-1.15, 0.44, -0.60), 2), oakMat);
  b.add(boxGeo(V(-2.42, 0.15, -1.20), V(-1.28, 0.18, -0.70)), walnutMat);
  for (const lx of [-2.44, -1.26]) {
    for (const lz of [-1.22, -0.68]) {
      b.add(boxGeo(V(lx - 0.03, 0, lz - 0.03), V(lx + 0.03, 0.39, lz + 0.03)), walnutMat);
    }
  }

  // Television & Walnut TV Stand along West Wall (x: -4.52..-3.95, z: -1.75..-0.15)
  b.add(boxGeo(V(-4.52, 0.08, -1.78), V(-3.98, 0.56, -0.12)), walnutMat);
  b.add(boxGeo(V(-4.54, 0.56, -1.82), V(-3.95, 0.60, -0.08)), oakMat);
  // TV Stand & Flat-Screen TV
  b.add(boxGeo(V(-4.34, 0.60, -1.06), V(-4.24, 0.74, -0.84)), darkMetalMat);
  b.add(boxGeo(V(-4.36, 0.72, -1.58), V(-4.26, 1.48, -0.32)), darkMetalMat);

  // Front Apartment Door on West Wall (x = -4.56, z: 0.75..1.65)
  b.add(boxGeo(V(-4.59, 0, 0.70), V(-4.51, 2.18, 0.78)), trimMat);
  b.add(boxGeo(V(-4.59, 0, 1.62), V(-4.51, 2.18, 1.70)), trimMat);
  b.add(boxGeo(V(-4.59, 2.10, 0.70), V(-4.51, 2.20, 1.70)), trimMat);
  b.add(boxGeo(V(-4.57, 0.01, 0.78), V(-4.52, 2.10, 1.62)), doorMat);
  b.add(new THREE.SphereGeometry(0.038, 10, 8).translate(-4.48, 0.98, 1.50), brassMat);

  // Tall Brass Floor Lamp (x = -3.72, z = -2.85)
  b.add(new THREE.CylinderGeometry(0.18, 0.20, 0.04, 16).translate(-3.72, 0.02, -2.85), brassMat);
  b.add(new THREE.CylinderGeometry(0.02, 0.024, 1.72, 10).translate(-3.72, 0.88, -2.85), brassMat);

  // Framed Wall Art & Floating Shelf
  b.add(boxGeo(V(-4.15, 1.62, -3.52), V(-3.35, 2.48, -3.45)), walnutMat);
  b.add(boxGeo(V(-4.08, 1.69, -3.46), V(-3.42, 2.41, -3.42)), lam("aptArt1", () => ({ map: wallArtTex("sun", "#f7efe0", "#d97742", "#3b6e8c") })));
  b.add(boxGeo(V(-0.35, 1.25, -3.52), V(0.55, 1.31, -3.26)), oakMat); // Floating shelf
  // Books on shelf
  const bookCols = ["#b83a2d", "#3b6e8c", "#d6912e", "#3f6b4e"];
  for (let i = 0; i < 4; i++) {
    const bm = lam(`aptShelfBk_${i}`, () => ({ color: bookCols[i] }));
    b.add(boxGeo(V(-0.22 + i * 0.09, 1.31, -3.46), V(-0.15 + i * 0.09, 1.55 + (i % 2) * 0.05, -3.30)), bm);
  }

  // Indoor Planter Pots (Living Room corner & foreground bokeh pot)
  b.add(new THREE.CylinderGeometry(0.22, 0.16, 0.36, 14).translate(-3.82, 0.18, -2.05), terraMat);
  b.add(new THREE.CylinderGeometry(0.20, 0.15, 0.32, 14).translate(0.56, 0.16, -3.05), terraMat);

  // =========================================================================
  // 3. ENVIRONMENT B — MODERN APARTMENT KITCHEN (X: 0.92 .. 5.32)
  // =========================================================================
  // Retro-Modern Refrigerator (x: 1.18..1.92, z: -3.45..-2.62, height = 2.02m)
  b.add(boxGeo(V(1.18, 0.02, -3.45), V(1.92, 2.02, -2.64)), fridgeMat);
  b.add(boxGeo(V(1.19, 1.34, -2.65), V(1.91, 1.37, -2.60)), darkMetalMat); // Freezer seam
  b.add(boxGeo(V(1.80, 1.48, -2.62), V(1.84, 1.84, -2.56)), steelMat); // Top handle
  b.add(boxGeo(V(1.80, 0.84, -2.62), V(1.84, 1.24, -2.56)), steelMat); // Main handle
  // Fridge sticky notes
  b.add(boxGeo(V(1.36, 1.58, -2.64), V(1.48, 1.70, -2.62)), twoTone(new THREE.MeshLambertMaterial({ color: "#fde047" })));
  b.add(boxGeo(V(1.54, 1.52, -2.64), V(1.66, 1.64, -2.62)), twoTone(new THREE.MeshLambertMaterial({ color: "#fda4af" })));

  // North Lower Kitchen Cabinets + Quartz Countertop (x: 1.94..5.30, z: -3.48..-2.62, y: 0..0.90)
  b.add(boxGeo(V(1.94, 0, -3.48), V(5.30, 0.85, -2.66)), cabinetMat);
  b.add(boxGeo(V(1.92, 0.85, -3.50), V(5.32, 0.90, -2.58)), counterMat);
  // Cabinet door panel relief + brass pulls
  for (let i = 0; i < 4; i++) {
    const cx0 = 2.02 + i * 0.78;
    b.add(boxGeo(V(cx0, 0.12, -2.66), V(cx0 + 0.70, 0.78, -2.62)), cabinetMat);
    b.add(boxGeo(V(cx0 + 0.28, 0.68, -2.62), V(cx0 + 0.42, 0.71, -2.58)), brassMat);
  }

  // Upper Wall Cabinets (left of kitchen window: x: 1.94..3.10, y: 1.68..2.52; right: x: 4.62..5.30)
  b.add(boxGeo(V(1.94, 1.68, -3.48), V(3.10, 2.52, -3.02)), cabinetUpperMat);
  b.add(boxGeo(V(2.44, 1.78, -3.02), V(2.48, 1.94, -2.98)), brassMat);
  b.add(boxGeo(V(2.58, 1.78, -3.02), V(2.62, 1.94, -2.98)), brassMat);
  b.add(boxGeo(V(4.62, 1.68, -3.48), V(5.30, 2.52, -3.02)), cabinetUpperMat);

  // Kitchen Sink Basin & Gooseneck Faucet (x = 3.85, z = -3.05, beneath window)
  b.add(boxGeo(V(3.48, 0.87, -3.32), V(4.22, 0.915, -2.78)), steelMat);
  b.add(boxGeo(V(3.55, 0.895, -3.26), V(4.15, 0.918, -2.84)), darkMetalMat); // Recessed basin illusion
  b.add(new THREE.CylinderGeometry(0.022, 0.026, 0.26, 10).translate(3.85, 1.03, -3.36), steelMat);
  b.add(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 10).rotateX(Math.PI / 2).translate(3.85, 1.15, -3.28), steelMat);

  // Kitchen Window Frame (x: 3.15..4.55, y: 1.32..2.45)
  b.add(boxGeo(V(3.12, 1.29, -3.56), V(4.58, 1.36, -3.38)), trimMat);
  b.add(boxGeo(V(3.12, 2.42, -3.56), V(4.58, 2.50, -3.38)), trimMat);
  b.add(boxGeo(V(3.12, 1.34, -3.54), V(3.19, 2.44, -3.44)), trimMat);
  b.add(boxGeo(V(4.51, 1.34, -3.54), V(4.58, 2.44, -3.44)), trimMat);

  // East Return Counter + Stove / Oven + Range Hood (x: 4.50..5.30, z: -2.58..0.60)
  b.add(boxGeo(V(4.52, 0, -2.58), V(5.30, 0.85, -1.92)), cabinetMat);
  b.add(boxGeo(V(4.48, 0.85, -2.58), V(5.32, 0.90, -1.90)), counterMat);
  // Stove (z: -1.90..-1.05)
  b.add(boxGeo(V(4.52, 0, -1.90), V(5.30, 0.89, -1.05)), steelMat);
  b.add(boxGeo(V(4.50, 0.22, -1.80), V(4.54, 0.68, -1.15)), darkMetalMat); // Oven window
  b.add(boxGeo(V(4.46, 0.72, -1.80), V(4.51, 0.75, -1.15)), steelMat); // Oven handle
  // 4 Burners + Red Kettle on burner
  for (const bx of [4.74, 5.06]) {
    for (const bz of [-1.68, -1.28]) {
      b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.018, 14).translate(bx, 0.905, bz), darkMetalMat);
    }
  }
  b.add(new THREE.SphereGeometry(0.11, 12, 10).translate(4.74, 0.99, -1.68), twoTone(new THREE.MeshPhongMaterial({ color: "#c93b2b", specular: "#ffffff", shininess: 70 }), 0.2));
  // Range hood above stove
  b.add(boxGeo(V(4.56, 1.88, -1.92), V(5.30, 2.12, -1.04)), steelMat);
  b.add(boxGeo(V(4.84, 2.12, -1.68), V(5.30, 3.25, -1.28)), steelMat);
  // Counter extension South of stove
  b.add(boxGeo(V(4.52, 0, -1.05), V(5.30, 0.85, 0.45)), cabinetMat);
  b.add(boxGeo(V(4.48, 0.85, -1.05), V(5.32, 0.90, 0.48)), counterMat);

  // Kitchen Accessories: Knife Block, Fruit Bowl, Hanging Pendant Lamps
  b.add(boxGeo(V(4.75, 0.90, -2.35), V(4.95, 1.12, -2.18)), walnutMat);
  b.add(new THREE.CylinderGeometry(0.14, 0.08, 0.08, 14).translate(4.85, 0.94, -0.45), oakMat);
  for (const px of [2.45, 3.85]) {
    b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 8).translate(px, 2.94, -2.55), darkMetalMat);
    b.add(new THREE.ConeGeometry(0.18, 0.16, 16).translate(px, 2.58, -2.55), brassMat);
  }

  // Kitchen Peninsula Island Bar (partial stub on South side x: 0.95..1.55, z: 1.55..2.85 — keeps walkthrough huge!)
  b.add(boxGeo(V(0.95, 0, 1.65), V(1.65, 0.86, 2.95)), cabinetMat);
  b.add(boxGeo(V(0.90, 0.86, 1.60), V(1.70, 0.91, 3.00)), counterMat);

  b.build(root);

  // =========================================================================
  // 4. EMISSIVE WINDOW BACKDROPS, SUNBEAM, TV GLOW & PRACTICAL LIGHTS (NOINK)
  // =========================================================================
  // Living room bright afternoon sky backdrop
  const lrWinPane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.36, 1.56),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.42, 1.55, 1.72), fog: false })
  );
  lrWinPane.position.set(-1.85, 1.95, -3.58);
  lrWinPane.layers.set(NOINK);
  root.add(lrWinPane);

  // Subtle sunlit afternoon shaft from living room window
  const sunbeamShaft = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.4),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#fff3cf"),
      transparent: true,
      opacity: 0.09,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  sunbeamShaft.position.set(-1.85, 1.98, -3.12);
  sunbeamShaft.rotation.x = -0.45;
  sunbeamShaft.layers.set(NOINK);
  root.add(sunbeamShaft);

  // Kitchen sky backdrop + animated sliding sash
  const kitWinPane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 1.10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.38, 1.54, 1.76), fog: false })
  );
  kitWinPane.position.set(3.85, 1.88, -3.58);
  kitWinPane.layers.set(NOINK);
  root.add(kitWinPane);

  const kitchenWindowSash = new THREE.Group();
  kitchenWindowSash.position.set(3.85, 1.62, -3.46);
  const sashBar = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.055, 0.045), trimMat);
  const sashGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.28, 0.52),
    new THREE.MeshBasicMaterial({ color: "#dbeafe", transparent: true, opacity: 0.22, fog: false })
  );
  sashGlass.layers.set(NOINK);
  sashBar.position.y = 0.27;
  kitchenWindowSash.add(sashBar, sashGlass);
  root.add(kitchenWindowSash);

  // TV glowing screen
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.16, 0.66),
    new THREE.MeshBasicMaterial({ color: new THREE.Color("#5ca4d8").multiplyScalar(1.15), fog: false })
  );
  tvScreen.position.set(-4.25, 1.10, -0.95);
  tvScreen.rotation.y = Math.PI / 2;
  tvScreen.layers.set(NOINK);
  root.add(tvScreen);

  // Floor lamp glowing fabric shade
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 0.34, 18),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.55, 0.95), fog: false })
  );
  lampShade.position.set(-3.72, 1.84, -2.85);
  lampShade.layers.set(NOINK);
  root.add(lampShade);

  // Practical Lights (Floor Lamp + Kitchen Overhead)
  const floorLampLight = rig.addPracticalLight(root, {
    position: [-3.72, 1.78, -2.85],
    color: "#ffd08a",
    intensity: 4.0,
    distance: 9,
    decay: 1.5,
    cone: { radius: 1.5, height: 1.9, opacity: 0.12 },
    groundPool: { radius: 2.2, opacity: 0.22, y: 0.025 },
    bulbRadius: 0.24,
  });

  const kitchenLight = rig.addPracticalLight(root, {
    position: [2.85, 2.42, -2.45],
    color: "#ffebc4",
    intensity: 4.8,
    distance: 9.5,
    decay: 1.5,
    cone: { radius: 1.9, height: 2.4, opacity: 0.11 },
    groundPool: { radius: 2.6, opacity: 0.18, y: 0.025 },
    bulbRadius: 0.22,
  });

  // Indoor Kenney Foliage Plants
  const cornerPlant = kitClone(kit, "plant_bushDetailed", 0.78);
  if (cornerPlant) {
    cornerPlant.position.set(-3.82, 0.34, -2.05);
    root.add(cornerPlant);
  }
  const midPlant = kitClone(kit, "plant_bush", 0.65);
  if (midPlant) {
    midPlant.position.set(0.56, 0.30, -3.05);
    root.add(midPlant);
  }

  // =========================================================================
  // 5. ALL 14 REUSABLE HERO & DRESSING PROPS
  // =========================================================================
  // Prop 1: Microwave on Kitchen Counter
  const microwave = createMicrowaveProp(rig, APARTMENT_ANCHORS.microwavePos);
  microwave.group.position.set(...APARTMENT_ANCHORS.microwavePos);
  root.add(microwave.group);

  // Prop 2: Ceiling Smoke Detector
  const smokeDetector = createSmokeDetectorProp(rig);
  smokeDetector.group.position.set(...APARTMENT_ANCHORS.smokeDetectorPos);
  root.add(smokeDetector.group);

  // Prop 3: Wooden Chair (starts near wall, Bob moves it under alarm in Scene 3!)
  const woodenChair = createWoodenChairProp();
  woodenChair.position.set(...APARTMENT_ANCHORS.chairRestPos);
  root.add(woodenChair);

  // Prop 4: Household Broom (leans against archway pier, Cal grabs it in Scene 4!)
  const broom = createBroomProp();
  broom.position.set(...APARTMENT_ANCHORS.broomRestPos);
  broom.rotation.z = 0.14;
  root.add(broom);

  // Prop 5: Hero Sofa Pillow (starts on left sofa armrest, Bob throws it in Scene 4!)
  const heroPillow = createPillowProp("#d97742", "#faf0dc");
  heroPillow.position.set(...APARTMENT_ANCHORS.heroPillowRestPos);
  heroPillow.rotation.set(0.1, 0.35, -0.22);
  root.add(heroPillow);

  // Prop 6: Smartphones (Jack's phone for calling fire dept + Bob's phone for pizza)
  const jackPhone = createSmartphoneProp("#60a5fa");
  jackPhone.visible = false;
  root.add(jackPhone);
  const bobPhone = createSmartphoneProp("#fbbf24");
  bobPhone.visible = false;
  root.add(bobPhone);

  // Prop 7: Kitchen Towel (hangs near counter, Jack waves it in Scene 6!)
  const kitchenTowel = createKitchenTowelProp();
  kitchenTowel.group.position.set(3.22, 0.82, -2.56);
  root.add(kitchenTowel.group);

  // Prop 8: Popcorn Bowl on Coffee Table
  const popcornBowl = createPopcornBowlProp();
  popcornBowl.position.set(-1.55, 0.44, -0.92);
  root.add(popcornBowl);

  // Prop 9: Microwave Popcorn Bag (Jack puts it inside microwave!)
  const popcornBag = createPopcornBagProp();
  popcornBag.group.position.set(2.96, 0.90, -2.85);
  root.add(popcornBag.group);

  // Prop 10: Pizza Box (empty yesterday box tucked on kitchen island / counter as visual gag!)
  const pizzaBox = createPizzaBoxProp();
  pizzaBox.position.set(1.30, 0.91, 2.25);
  pizzaBox.rotation.y = 0.22;
  root.add(pizzaBox);

  // Prop 11: Coffee Mugs on Coffee Table
  const mug1 = createCoffeeMugProp("#f6f2e8");
  mug1.position.set(-2.22, 0.44, -0.82);
  mug1.rotation.y = 0.6;
  root.add(mug1);
  const mug2 = createCoffeeMugProp("#d97742");
  mug2.position.set(-1.92, 0.44, -1.08);
  mug2.rotation.y = -0.8;
  root.add(mug2);

  // Prop 12: Television Remote on Coffee Table
  const tvRemote = createTvRemoteProp();
  tvRemote.position.set(-1.96, 0.44, -0.76);
  tvRemote.rotation.y = 0.35;
  root.add(tvRemote);

  // Prop 13: Sofa Accent Cushions
  const cushionR = createSofaCushionProp("#e0a94f");
  cushionR.position.set(-0.62, 0.68, -2.22);
  cushionR.rotation.set(-0.18, -0.45, 0.14);
  root.add(cushionR);

  // Prop 14: Wall Clock (mounted on Living Room North wall, visible in wide & medium shots)
  const wallClock = createWallClockProp();
  wallClock.group.position.set(0.05, 2.24, -3.49);
  root.add(wallClock.group);

  return {
    root,
    rig,
    microwave,
    smokeDetector,
    woodenChair,
    broom,
    heroPillow,
    jackPhone,
    bobPhone,
    kitchenTowel,
    popcornBowl,
    popcornBag,
    pizzaBox,
    wallClock,
    kitchenWindowSash,
    floorLampLight,
    kitchenLight,
    sunbeamShaft,
    setKitchenWindowOpen(openFrac: number) {
      const k = Math.max(0, Math.min(1, openFrac));
      kitchenWindowSash.position.y = 1.62 + k * 0.46;
    },
  };
}
