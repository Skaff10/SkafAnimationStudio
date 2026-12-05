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
  createAshtrayProp,
  createJointProp,
  createLighterProp,
  createRollingPapersProp,
  createCashStackProp,
  createSodaCanProp,
  createBuzzPhoneProp,
  type AshtrayPropHandle,
  type JointPropHandle,
  type LighterPropHandle,
  type BuzzPhonePropHandle,
  type BuzzPhoneMode,
} from "../props/stonerProps";
import { assertActorClearOfSeat } from "./seatClearance";

/**
 * Cal's Living Room — dedicated, reusable set for Bob Says So.
 *
 * Staging is sitcom-style: three-seater against the back wall, coffee table in front,
 * camera looking -Z. All anchors are clearance-audited (see CAL_LIVING_CLEARANCE) so
 * seated knees, feet, and resting hands NEVER intersect the sofa arms or coffee table.
 */
export const CAL_LIVING_ANCHORS = {
  floorY: 0,
  ceilingY: 2.85,
  sofaSeatY: 0.45,
  sofaSeats: {
    bob: [-0.95, 0, -1.96] as [number, number, number],
    jack: [0.05, 0, -1.96] as [number, number, number],
    cal: [1.02, 0, -1.96] as [number, number, number],
  },
  coffeeTableCenter: [0, 0.3, -0.95] as [number, number, number],
  tableTopY: 0.3,
  tableBackZ: -1.26,
  tableFrontZ: -0.64,
  livingRoomCenter: [0, 0, -0.9] as [number, number, number],
  ashtrayPos: [0.12, 0.3, -1.0] as [number, number, number],
  jointPos: [-0.12, 0.307, -1.04] as [number, number, number],
  lighterPos: [0.3, 0.3, -0.72] as [number, number, number],
  papersPos: [-0.28, 0.3, -0.97] as [number, number, number],
  cashPos: [0.0, 0.3, -1.13] as [number, number, number],
  phonePos: [0.42, 0.3065, -0.8] as [number, number, number],
  canPosA: [-0.5, 0.3, -0.86] as [number, number, number],
  canPosB: [0.5, 0.3, -0.92] as [number, number, number],
  lampPos: [-2.55, 0, -1.55] as [number, number, number],
  pendantPos: [0.35, 2.85, -0.35] as [number, number, number],
  tvPos: [-3.24, 1.24, -0.55] as [number, number, number],
  windowPos: [1.35, 1.8, -2.86] as [number, number, number],
} as const;

/**
 * Hard no-clip budget used while authoring and while animating.
 * Hip sits at seat z=-1.96; thigh (0.35m) puts the knee at z≈-1.61,
 * leaving 0.35m clear of the table's back edge at z=-1.26 (0.31m for Cal at 1.13).
 * Resting hand reach is 0.356m for Cal (1.13 scale) — arm inner faces are at ±1.55.
 */
export const CAL_LIVING_CLEARANCE = {
  seatFrontZ: -2.02,
  actorZ: -1.96,
  actorClearanceM: 0.06,
  kneeZ: -1.61,
  tableBackZ: -1.26,
  kneeGapM: 0.35,
  calHandRestX: 1.376,
  armInnerX: 1.55,
  handArmGapM: 0.174,
  bobHandRestX: -1.306,
  bobArmGapM: 0.244,
  tableTopY: 0.3,
  propSurfaces: "All loose props sit at y >= tableTopY; nothing hovers inside limb swing arcs.",
} as const;

export interface CalLivingRoomHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
  ashtray: AshtrayPropHandle;
  joint: JointPropHandle;
  lighter: LighterPropHandle;
  papers: THREE.Group;
  cash: THREE.Group;
  phone: BuzzPhonePropHandle;
  tvScreenMat: THREE.MeshBasicMaterial;
  windowPane: THREE.Mesh;
  lampLight: PracticalLightHandle;
  pendantLight: PracticalLightHandle;
  tvLight: PracticalLightHandle;
  setPhoneMode: (mode: BuzzPhoneMode) => void;
}

// ---------------------------------------------------------------------------
// Procedural set textures
// ---------------------------------------------------------------------------
const fabricTex = () =>
  ctex("calSofaFabric", 512, 512, (g, r) => {
    g.fillStyle = "#8a4a3a";
    g.fillRect(0, 0, 512, 512);
    // woven weave lines
    g.strokeStyle = "rgba(52,24,18,0.16)";
    g.lineWidth = 2;
    for (let i = 0; i < 128; i++) {
      const p = i * 4;
      g.beginPath();
      g.moveTo(0, p);
      g.lineTo(512, p);
      g.stroke();
      g.beginPath();
      g.moveTo(p, 0);
      g.lineTo(p, 512);
      g.stroke();
    }
    // worn pale flecks + pulled threads
    for (let i = 0; i < 900; i++) {
      const x = r() * 512;
      const y = r() * 512;
      g.fillStyle = r() > 0.55 ? "rgba(214,178,146,0.22)" : "rgba(40,18,14,0.18)";
      g.fillRect(x, y, 1 + r() * 3, 1 + r() * 2);
    }
    // sag shadow at cushion seams
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "rgba(0,0,0,0.10)");
    gr.addColorStop(0.5, "rgba(0,0,0,0)");
    gr.addColorStop(1, "rgba(0,0,0,0.14)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
  });

const rugTex = () =>
  ctex("calRug", 512, 512, (g, r) => {
    g.fillStyle = "#5d4a3a";
    g.fillRect(0, 0, 512, 512);
    // faded kiln-stripe motif
    const bands = ["#7a5b44", "#8f6a4c", "#4e3f34", "#9c7350"];
    for (let i = 0; i < 10; i++) {
      g.fillStyle = bands[i % bands.length];
      g.globalAlpha = 0.55;
      g.fillRect(0, i * 52, 512, 24 + (i % 3) * 8);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(232,214,186,0.10)" : "rgba(24,16,12,0.14)";
      g.fillRect(r() * 512, r() * 512, 2, 2);
    }
    // worn corners
    const rg = g.createRadialGradient(256, 256, 120, 256, 256, 330);
    rg.addColorStop(0, "rgba(0,0,0,0)");
    rg.addColorStop(1, "rgba(0,0,0,0.28)");
    g.fillStyle = rg;
    g.fillRect(0, 0, 512, 512);
  });

const posterTex = (key: string, bg: string, a: string, b: string, label: string) =>
  ctex(`calPoster_${key}`, 256, 352, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 352);
    g.fillStyle = a;
    g.beginPath();
    g.arc(128, 132, 74, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = b;
    g.beginPath();
    g.moveTo(40, 352);
    g.lineTo(128, 176);
    g.lineTo(216, 352);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(246,240,224,0.92)";
    g.font = "900 30px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.fillText(label, 128, 318);
  });

const duskWindowTex = () =>
  ctex("calDuskCity", 1024, 1024, (g, r) => {
    const gr = g.createLinearGradient(0, 0, 0, 1024);
    gr.addColorStop(0, "#0d1533");
    gr.addColorStop(0.32, "#2b2a5c");
    gr.addColorStop(0.55, "#7a3d6b");
    gr.addColorStop(0.72, "#c9556b");
    gr.addColorStop(0.86, "#f09a5c");
    gr.addColorStop(1, "#2a1f2e");
    g.fillStyle = gr;
    g.fillRect(0, 0, 1024, 1024);
    const sun = g.createRadialGradient(760, 600, 10, 760, 600, 280);
    sun.addColorStop(0, "rgba(255,180,120,0.55)");
    sun.addColorStop(1, "rgba(255,150,90,0)");
    g.fillStyle = sun;
    g.fillRect(0, 0, 1024, 1024);
    const layers = [
      { col: "#241d3e", n: 14, seed: 11 },
      { col: "#1a1730", n: 18, seed: 23 },
      { col: "#0e0d1c", n: 22, seed: 37 },
    ];
    for (const L of layers) {
      g.fillStyle = L.col;
      for (let i = 0; i < L.n; i++) {
        const w = 30 + ((i * 37 + L.seed) % 60);
        const h = 220 + ((i * 73 + L.seed * 17) % 340);
        const x = (i * 1024) / L.n + ((i * 19) % 14) - 10;
        g.fillRect(x, 1024 - h, w, h);
      }
    }
    const winCols = ["#ffcf8a", "#ffb066", "#8fd8ff"];
    let placed = 0;
    for (let i = 0; i < 330; i++) {
      const x = (i * 67 + (i * i) % 53) % 1000;
      const y = 560 + ((i * 41) % 430);
      if (r() > 0.62) continue;
      g.globalAlpha = 0.45 + r() * 0.5;
      g.fillStyle = winCols[i % winCols.length];
      g.fillRect(x, y, 4, 6);
      placed++;
      if (placed > 280) break;
    }
    g.globalAlpha = 1;
    const neon = ["#ff3ea5", "#2ee6e6", "#ff9f43", "#8a6bff"];
    for (let i = 0; i < 8; i++) {
      const x = 60 + ((i * 131) % 840);
      const y = 560 + ((i * 89) % 330);
      const vertical = i % 2 === 0;
      g.shadowColor = neon[i % neon.length];
      g.shadowBlur = 14;
      g.fillStyle = neon[i % neon.length];
      g.globalAlpha = 0.85;
      g.fillRect(x, y, vertical ? 5 : 46 + (i % 3) * 14, vertical ? 38 + (i % 4) * 18 : 5);
    }
    g.globalAlpha = 1;
    g.shadowBlur = 0;
    const haze = g.createLinearGradient(0, 600, 0, 1024);
    haze.addColorStop(0, "rgba(120,90,160,0)");
    haze.addColorStop(1, "rgba(120,90,160,0.24)");
    g.fillStyle = haze;
    g.fillRect(0, 600, 1024, 424);
  });

// ---------------------------------------------------------------------------
// Environment
// ---------------------------------------------------------------------------
export function createCalLivingRoom(kit: Kit): CalLivingRoomHandle {
  const root = new THREE.Group();
  root.name = "bobsaysso-cal-living-room";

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
    actorZ: CAL_LIVING_ANCHORS.sofaSeats.bob[2],
    frontFaces: [
      { z: SOFA_FRONT_Z, label: "sofa plinth" },
      { z: SOFA_FRONT_Z, label: "seat cushions" },
      { z: SOFA_FRONT_Z, label: "sofa arms" },
    ],
  });

  // ---- World materials (twoTone / lam only) ----
  const floorMat = lam("calFloor", () => ({ map: planksHD(), color: "#8a5a3b" }));
  const wallMat = twoTone(new THREE.MeshLambertMaterial({ color: "#cbb79c" }));
  const accentWallMat = twoTone(new THREE.MeshLambertMaterial({ color: "#41595c" }));
  const trimMat = twoTone(new THREE.MeshLambertMaterial({ color: "#efe6d4" }));
  const ceilingMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e9dfcd" }));
  const beamMat = lam("calBeam", () => ({ map: beamHD() }));
  const sofaMat = lam("calSofa", () => ({ map: fabricTex() }));
  const sofaDarkMat = twoTone(new THREE.MeshLambertMaterial({ color: "#6a382c" }));
  const sofaCushionMat = lam("calSofaCushion", () => ({ map: fabricTex(), color: "#b06a52" }));
  const rugMat = lam("calRugMat", () => ({ map: rugTex() }));
  const tableMat = lam("calTable", () => ({ map: planksHD(), color: "#6a4a34" }));
  const tableDarkMat = twoTone(new THREE.MeshLambertMaterial({ color: "#4a3222" }));
  const metalMat = twoTone(new THREE.MeshPhongMaterial({ color: "#2c3038", specular: "#aab4c4", shininess: 80 }), 0.2);
  const brassMat = twoTone(new THREE.MeshPhongMaterial({ color: "#c79a4a", specular: "#fff3cc", shininess: 70 }), 0.2);
  const curtainMat = twoTone(new THREE.MeshLambertMaterial({ color: "#7b5a48" }));
  const shelfMat = lam("calShelf", () => ({ map: planksHD(), color: "#7a5638" }));
  const doorMat = twoTone(new THREE.MeshLambertMaterial({ color: "#8a5a3b" }));
  const tvFrameMat = twoTone(new THREE.MeshPhongMaterial({ color: "#15181e", specular: "#5b6474", shininess: 60 }), 0.2);

  // =========================================================================
  // 1. ARCHITECTURAL SHELL — 6.8m x 5.5m room, ceiling 2.85m
  // =========================================================================
  b.add(boxGeo(V(-3.42, -0.14, -2.92), V(3.42, 0, 2.62), 2), floorMat);
  b.add(boxGeo(V(-3.42, 2.85, -2.92), V(3.42, 3.0, 2.62)), ceilingMat);

  // Back wall with dusk-window cutout x:0.35..2.35, y:1.05..2.55
  b.add(boxGeo(V(-3.42, 0, -2.92), V(0.35, 2.85, -2.78)), accentWallMat);
  b.add(boxGeo(V(0.35, 0, -2.92), V(2.35, 1.05, -2.78)), accentWallMat);
  b.add(boxGeo(V(0.35, 2.55, -2.92), V(2.35, 2.85, -2.78)), accentWallMat);
  b.add(boxGeo(V(2.35, 0, -2.92), V(3.42, 2.85, -2.78)), accentWallMat);

  // Left / right walls
  b.add(boxGeo(V(-3.42, 0, -2.92), V(-3.28, 2.85, 2.62)), wallMat);
  b.add(boxGeo(V(3.28, 0, -2.92), V(3.42, 2.85, 2.62)), wallMat);

  // Baseboards + crown
  b.add(boxGeo(V(-3.28, 0, -2.78), V(3.28, 0.12, -2.72)), trimMat);
  b.add(boxGeo(V(-3.28, 2.72, -2.78), V(3.28, 2.85, -2.70)), trimMat);
  b.add(boxGeo(V(-3.28, 0, -2.72), V(-3.22, 0.12, 2.58)), trimMat);
  b.add(boxGeo(V(3.22, 0, -2.72), V(3.28, 0.12, 2.58)), trimMat);

  // Ceiling timber beam
  b.add(boxGeo(V(-3.42, 2.68, -1.05), V(3.42, 2.85, -0.82)), beamMat);

  // Window frame + sill + mullions (opening x 0.35..2.35, y 1.05..2.55)
  b.add(boxGeo(V(0.31, 1.01, -2.9), V(2.39, 1.09, -2.74)), trimMat);
  b.add(boxGeo(V(0.31, 2.51, -2.9), V(2.39, 2.59, -2.74)), trimMat);
  b.add(boxGeo(V(0.31, 1.05, -2.9), V(0.39, 2.55, -2.76)), trimMat);
  b.add(boxGeo(V(2.31, 1.05, -2.9), V(2.39, 2.55, -2.76)), trimMat);
  b.add(boxGeo(V(1.01, 1.05, -2.88), V(1.09, 2.55, -2.78)), trimMat);
  b.add(boxGeo(V(1.61, 1.05, -2.88), V(1.69, 2.55, -2.78)), trimMat);
  b.add(boxGeo(V(0.35, 1.78, -2.88), V(2.35, 1.86, -2.78)), trimMat);
  // Curtain rod + side panels
  b.add(new THREE.CylinderGeometry(0.016, 0.016, 2.55, 10).rotateZ(Math.PI / 2).translate(1.35, 2.62, -2.7), brassMat);
  b.add(boxGeo(V(0.23, 1.13, -2.74), V(0.47, 2.55, -2.62)), curtainMat);
  b.add(boxGeo(V(2.23, 1.13, -2.74), V(2.47, 2.55, -2.62)), curtainMat);

  // Front door on right wall (z 1.6..2.4) as set dressing
  b.add(boxGeo(V(3.22, 0, 1.58), V(3.3, 2.1, 1.68)), trimMat);
  b.add(boxGeo(V(3.22, 0, 2.32), V(3.3, 2.1, 2.42)), trimMat);
  b.add(boxGeo(V(3.22, 2.02, 1.58), V(3.3, 2.12, 2.42)), trimMat);
  b.add(boxGeo(V(3.26, 0.02, 1.68), V(3.31, 2.02, 2.32)), doorMat);
  b.add(new THREE.SphereGeometry(0.034, 10, 8).translate(3.18, 1.0, 2.2), brassMat);

  // =========================================================================
  // 2. DRESSING — rug, posters, shelf, plants
  // =========================================================================
  b.add(boxGeo(V(-2.35, 0.004, -1.72), V(2.35, 0.02, 0.72), 1.4), rugMat);

  // Framed posters on the accent wall
  const posterA = lam("calPosterA", () => ({ map: posterTex("a", "#2f4858", "#d97742", "#e8dcc6", "LIVE") }));
  const posterB = lam("calPosterB", () => ({ map: posterTex("b", "#4a3b52", "#86a17a", "#d9c6a0", "NOISE") }));
  b.add(boxGeo(V(-3.02, 1.44, -2.79), V(-2.28, 2.36, -2.73)), tableDarkMat);
  b.add(boxGeo(V(-2.98, 1.48, -2.72), V(-2.32, 2.32, -2.7)), posterA);
  b.add(boxGeo(V(-2.12, 1.56, -2.79), V(-1.46, 2.32, -2.73)), tableDarkMat);
  b.add(boxGeo(V(-2.08, 1.6, -2.72), V(-1.5, 2.28, -2.7)), posterB);

  // Floating shelf + vinyl records (left of window)
  b.add(boxGeo(V(-0.55, 1.72, -2.9), V(0.17, 1.78, -2.62)), shelfMat);
  for (let i = 0; i < 7; i++) {
    const recMat = lam(`calVinyl_${i}`, () => ({
      color: ["#2f4858", "#d97742", "#4a3b52", "#86a17a", "#c79a4a", "#3b6e8c", "#8a4a3a"][i],
    }));
    b.add(boxGeo(V(-0.47 + i * 0.085, 1.78, -2.82), V(-0.4 + i * 0.085, 2.05, -2.66)), recMat);
  }

  b.build(root);

  // =========================================================================
  // 3. SOFA (seat 0.45m) — clearance-audited arm faces at x=±1.55
  // =========================================================================
  const seatH = CAL_LIVING_ANCHORS.sofaSeatY;
  b.add(boxGeo(V(-1.7, 0.1, -2.64), V(1.7, seatH - 0.12, SOFA_FRONT_Z)), sofaDarkMat); // plinth
  // seat cushions (top 0.45m) — actors sit at z=-1.96, well in front of the back cushions
  const seatXs = [-0.95, 0.05, 1.02];
  for (const cx of seatXs) {
    b.add(boxGeo(V(cx - 0.39, seatH - 0.13, -2.5), V(cx + 0.39, seatH, SOFA_FRONT_Z)), sofaCushionMat);
  }
  // backrest frame sits BEHIND the characters; back cushions end at z=-2.3
  b.add(boxGeo(V(-1.7, seatH, -2.66), V(1.7, seatH + 0.6, -2.46)), sofaDarkMat);
  for (const cx of seatXs) {
    b.add(boxGeo(V(cx - 0.36, seatH + 0.02, -2.47), V(cx + 0.36, seatH + 0.52, -2.3)), sofaMat);
  }
  // arms (inner faces ±1.55, tops at 0.73)
  b.add(boxGeo(V(-1.7, 0.1, -2.66), V(-1.55, 0.73, SOFA_FRONT_Z)), sofaMat);
  b.add(boxGeo(V(1.55, 0.1, -2.66), V(1.7, 0.73, SOFA_FRONT_Z)), sofaMat);
  // tapered wood feet
  for (const fx of [-1.62, 1.62]) {
    for (const fz of [-2.56, -2.16]) {
      b.add(new THREE.CylinderGeometry(0.03, 0.022, 0.1, 8).translate(fx, 0.05, fz), tableDarkMat);
    }
  }
  // throw blanket over the left arm
  const blanketMat = twoTone(new THREE.MeshLambertMaterial({ color: "#c9b28a" }));
  b.add(boxGeo(V(-1.72, 0.72, -2.6), V(-1.5, 0.76, -2.24)), blanketMat);
  b.add(boxGeo(V(-1.72, 0.42, -2.6), V(-1.64, 0.72, -2.26)), blanketMat);

  // =========================================================================
  // 4. COFFEE TABLE — low top (0.30m), narrow so seated thighs show at both sides
  // =========================================================================
  b.add(boxGeo(V(-0.62, 0.26, -1.26), V(0.62, 0.3, -0.64), 1.2), tableMat);
  b.add(boxGeo(V(-0.54, 0.18, -1.2), V(0.54, 0.22, -0.7)), tableDarkMat); // apron
  for (const lx of [-0.54, 0.54]) {
    for (const lz of [-1.18, -0.72]) {
      b.add(boxGeo(V(lx - 0.035, 0, lz - 0.035), V(lx + 0.035, 0.26, lz + 0.035)), tableDarkMat);
    }
  }
  // scars / ring stains on the top
  for (let i = 0; i < 4; i++) {
    b.add(new THREE.TorusGeometry(0.055 + i * 0.012, 0.0025, 6, 18).rotateX(Math.PI / 2).translate(-0.36 + i * 0.24, 0.301, -1.02 + (i % 2) * 0.18), tableDarkMat);
  }

  // =========================================================================
  // 5. SIDE DRESSING — lamp, TV on the left wall, pendant, plants
  // =========================================================================
  // Floor lamp
  b.add(new THREE.CylinderGeometry(0.17, 0.19, 0.035, 16).translate(-2.55, 0.018, -1.55), metalMat);
  b.add(new THREE.CylinderGeometry(0.018, 0.022, 1.66, 10).translate(-2.55, 0.85, -1.55), metalMat);
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.23, 0.32, 18),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.85, 1.42, 0.86), fog: false })
  );
  lampShade.position.set(-2.55, 1.76, -1.55);
  lampShade.layers.set(NOINK);
  root.add(lampShade);

  // Flat-screen TV on the left wall (facing +X, toward the sofa)
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.78, 1.28), tvFrameMat);
  tvFrame.position.set(-3.2, 1.24, -0.55);
  tvFrame.castShadow = true;
  root.add(tvFrame);
  const tvScreenMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#7fb6e8").multiplyScalar(1.25),
    fog: false,
  });
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.68), tvScreenMat);
  tvScreen.rotation.y = Math.PI / 2;
  tvScreen.position.set(-3.16, 1.24, -0.55);
  tvScreen.layers.set(NOINK);
  root.add(tvScreen);
  // TV console
  b.add(boxGeo(V(-3.26, 0.05, -1.3), V(-2.86, 0.42, 0.2)), shelfMat);
  b.add(boxGeo(V(-2.9, 0.42, -1.26), V(-2.84, 0.46, 0.16)), tableDarkMat);
  b.build(root);

  // Pendant lamp over the table
  const cordMat = twoTone(new THREE.MeshLambertMaterial({ color: "#241b16" }));
  const pendantCord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.62, 8), cordMat);
  pendantCord.position.set(0.35, 2.54, -0.35);
  root.add(pendantCord);
  const pendantShade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 18), metalMat);
  pendantShade.position.set(0.35, 2.2, -0.35);
  pendantShade.rotation.x = Math.PI;
  pendantShade.castShadow = true;
  root.add(pendantShade);
  const bulbDisc = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 1.6, 0.95), fog: false })
  );
  bulbDisc.position.set(0.35, 2.12, -0.35);
  bulbDisc.layers.set(NOINK);
  root.add(bulbDisc);

  // =========================================================================
  // 6. WINDOW PANE (dusk) + practical lights
  // =========================================================================
  const windowPane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.96, 1.46),
    new THREE.MeshBasicMaterial({ map: duskWindowTex(), fog: false })
  );
  windowPane.position.set(1.35, 1.8, -2.86);
  windowPane.layers.set(NOINK);
  root.add(windowPane);

  const lampLight = rig.addPracticalLight(root, {
    position: [-2.55, 1.72, -1.55],
    color: "#ffbe78",
    intensity: 4.2,
    distance: 8.5,
    decay: 1.6,
    cone: { radius: 1.6, height: 2.1, opacity: 0.11 },
    groundPool: { radius: 2.2, opacity: 0.2, y: 0.024 },
    bulbRadius: 0.24,
  });

  const pendantLight = rig.addPracticalLight(root, {
    position: [0.35, 2.06, -0.35],
    color: "#ffd39a",
    intensity: 5.2,
    distance: 9,
    decay: 1.5,
    groundPool: { radius: 2.6, opacity: 0.14, y: 0.024 },
    bulbRadius: 0.2,
  });

  const tvLight = rig.addPracticalLight(root, {
    position: [-3.05, 1.24, -0.55],
    color: "#8fc4ff",
    intensity: 1.9,
    distance: 6,
    decay: 1.8,
    bulbRadius: 0,
  });

  // Kenney foliage — one near-camera bokeh framing plant
  const plantNear = kitClone(kit, "plant_bushDetailed", 0.82);
  if (plantNear) {
    plantNear.position.set(-2.95, 0.36, 1.05);
    root.add(plantNear);
  }
  const plantFar = kitClone(kit, "plant_bush", 0.6);
  if (plantFar) {
    plantFar.position.set(2.98, 0.28, 0.36);
    root.add(plantFar);
  }
  // terracotta pots under the Kenney clones
  const potMat = twoTone(new THREE.MeshLambertMaterial({ color: "#b8633f" }));
  const pot1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.34, 14), potMat);
  pot1.position.set(-2.95, 0.17, 1.05);
  pot1.castShadow = true;
  root.add(pot1);
  const pot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.28, 14), potMat);
  pot2.position.set(2.98, 0.14, 0.36);
  pot2.castShadow = true;
  root.add(pot2);

  // =========================================================================
  // 7. LOOSE PROPS — all sit ON the table top, outside every limb swing arc
  // =========================================================================
  const ashtray = createAshtrayProp();
  ashtray.group.position.set(...CAL_LIVING_ANCHORS.ashtrayPos);
  ashtray.group.rotation.y = 0.2;
  root.add(ashtray.group);

  const joint = createJointProp();
  joint.group.position.set(...CAL_LIVING_ANCHORS.jointPos);
  joint.group.rotation.set(0, 1.05, 0.02);
  root.add(joint.group);

  const lighter = createLighterProp("#c9483a");
  lighter.group.position.set(...CAL_LIVING_ANCHORS.lighterPos);
  lighter.group.rotation.y = -0.5;
  root.add(lighter.group);

  const papers = createRollingPapersProp();
  papers.position.set(...CAL_LIVING_ANCHORS.papersPos);
  papers.rotation.y = 0.32;
  root.add(papers);

  const cash = createCashStackProp(6);
  cash.position.set(...CAL_LIVING_ANCHORS.cashPos);
  cash.rotation.y = 0.08;
  root.add(cash);

  const canA = createSodaCanProp("#3b6e8c");
  canA.position.set(...CAL_LIVING_ANCHORS.canPosA);
  root.add(canA);
  const canB = createSodaCanProp("#8a4a3a", "#d9c6a0");
  canB.position.set(...CAL_LIVING_ANCHORS.canPosB);
  canB.rotation.z = 0.0;
  root.add(canB);

  const phone = createBuzzPhoneProp("#1f2430");
  phone.group.position.set(...CAL_LIVING_ANCHORS.phonePos);
  phone.group.rotation.set(-Math.PI / 2 + 0.04, 0, 0.16);
  root.add(phone.group);

  return {
    root,
    rig,
    ashtray,
    joint,
    lighter,
    papers,
    cash,
    phone,
    tvScreenMat,
    windowPane,
    lampLight,
    pendantLight,
    tvLight,
    setPhoneMode: (mode) => phone.setMode(mode),
  };
}
