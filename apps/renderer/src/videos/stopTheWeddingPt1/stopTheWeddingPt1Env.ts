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
  cobbleHD,
  stoneHD,
  planksHD,
  beamHD,
  grassHD,
  NOINK,
  DustMotes,
  StudioLightingRig,
  type Kit,
  type PracticalLightHandle,
  type V3,
} from "../../studio";
import { FURNITURE_PRESETS } from "../../../../../channels/bobsaysso/characters/bob-anim";
import { assertActorClearOfSeat } from "../../../../../channels/bobsaysso/environments/seatClearance";

export const TERRACE_Y = 0.08;
export const BOB_ROOM_X = 40;
export const BOB_ROOM_Y = 0;

export const TERRACE_ACTORS = {
  cal: { x: -0.68, y: TERRACE_Y, z: -0.30 },
  jack: { x: 0.68, y: TERRACE_Y, z: -0.30 },
} as const;

export const BOB_ROOM_ACTOR = {
  bob: { x: BOB_ROOM_X, y: BOB_ROOM_Y, z: -0.10 },
} as const;

export interface StopTheWeddingPt1EnvHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
  dust: DustMotes;
  bobLamp: PracticalLightHandle;
  setPhoneState: (visible: boolean, handPos?: V3, angleRad?: number) => void;
  update: (t: number) => void;
}

function buildPatioChair(
  group: THREE.Group,
  cx: number,
  floorY: number,
  cz: number,
  yaw: number,
  woodMat: THREE.Material,
  cushionMat: THREE.Material,
  darkMat: THREE.Material
): number {
  const { seatHeight, seatDepth, seatWidth = 0.46, backrestHeight = 0.96 } = FURNITURE_PRESETS.chair;
  const halfW = seatWidth * 0.5;
  const seatThick = 0.055;
  const backZ = cz - seatDepth * 0.52;
  const frontZ = cz + seatDepth * 0.14;

  // Frame legs
  const legR = 0.022;
  for (const lx of [-halfW + 0.03, halfW - 0.03]) {
    for (const lz of [backZ + 0.03, frontZ - 0.03]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(legR, legR * 0.85, seatHeight - seatThick * 0.5, 10),
        darkMat
      );
      leg.position.set(cx + lx * Math.cos(yaw) - (lz - cz) * Math.sin(yaw), floorY + (seatHeight - seatThick * 0.5) * 0.5, cz + lx * Math.sin(yaw) + (lz - cz) * Math.cos(yaw));
      leg.castShadow = true;
      leg.receiveShadow = true;
      group.add(leg);
    }
  }

  // Seat base & cushion (kept behind actor card z)
  const seatGroup = new THREE.Group();
  seatGroup.position.set(cx, floorY, cz);
  seatGroup.rotation.y = yaw;

  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(seatWidth, seatThick, seatDepth * 0.68), woodMat);
  seatBase.position.set(0, seatHeight - seatThick * 0.5, -seatDepth * 0.18);
  seatBase.castShadow = true;
  seatBase.receiveShadow = true;
  seatGroup.add(seatBase);

  const cushion = new THREE.Mesh(new THREE.BoxGeometry(seatWidth - 0.04, 0.04, seatDepth * 0.62), cushionMat);
  cushion.position.set(0, seatHeight + 0.015, -seatDepth * 0.18);
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  seatGroup.add(cushion);

  const backH = backrestHeight - seatHeight;
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(seatWidth, backH, 0.05), woodMat);
  backrest.position.set(0, seatHeight + backH * 0.5, -seatDepth * 0.49);
  backrest.castShadow = true;
  backrest.receiveShadow = true;
  seatGroup.add(backrest);

  group.add(seatGroup);
  return cz + seatDepth * 0.16;
}

export function createStopTheWeddingPt1Env(kit: Kit): StopTheWeddingPt1EnvHandle {
  const root = new THREE.Group();
  root.name = "stop-the-wedding-pt1-env";

  const rig = new StudioLightingRig(root, {
    enableSky: true,
    enableClouds: true,
    shadowMapSize: 4096,
  });

  const b = new Batch();
  const customGroup = new THREE.Group();
  const cobbleMat = lam("stwCobble", () => ({ map: cobbleHD() }));
  const stoneMat = lam("stwStone", () => ({ map: stoneHD("stwStoneTex") }));
  const grassMat = lam("stwGrass", () => ({ map: grassHD() }));
  const plankMat = lam("stwPlank", () => ({ map: planksHD() }));
  const beamMat = lam("stwBeam", () => ({ map: beamHD() }));

  const terracottaMat = twoTone(new THREE.MeshLambertMaterial({ color: "#c96f4b" }));
  const cushionMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f3ead8" }));
  const tableTopMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e8dcc6" }));
  const metalMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2c333d" }));
  const cupGlassMat = twoTone(new THREE.MeshLambertMaterial({ color: "#bfe6f2" }));
  const icedTeaMat = twoTone(new THREE.MeshLambertMaterial({ color: "#d97b34" }));
  const strawMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e84a5f" }));

  // =========================================================================
  // SET A: SUNLIT GARDEN TERRACE (x = 0, z = 0)
  // =========================================================================
  // Surrounding lawn & garden bed
  b.add(quad(V(-35, 0, 12), V(22, 0, 12), V(22, 0, -45), V(-35, 0, -45), 10, 10), grassMat);

  // Raised stone terrace deck
  b.add(boxGeo(V(-4.8, -0.05, -2.4), V(4.8, TERRACE_Y, 3.2), 2), cobbleMat);

  // Low stone parapet wall + coping relief behind the terrace
  b.add(boxGeo(V(-4.8, TERRACE_Y, -2.45), V(4.8, TERRACE_Y + 0.78, -2.15), 2), stoneMat);
  b.add(boxGeo(V(-4.9, TERRACE_Y + 0.76, -2.52), V(4.9, TERRACE_Y + 0.88, -2.08), 2), stoneMat);

  // Side wooden planter boxes
  b.add(boxGeo(V(-4.5, TERRACE_Y, -2.0), V(-3.1, TERRACE_Y + 0.56, 1.4), 1), plankMat);
  b.add(boxGeo(V(3.1, TERRACE_Y, -2.0), V(4.5, TERRACE_Y + 0.56, 1.4), 1), plankMat);

  // Pergola posts + overhead beams (casts warm afternoon shadow stripes)
  for (const px of [-3.4, 3.4]) {
    for (const pz of [-2.05, 1.8]) {
      b.add(boxGeo(V(px - 0.1, TERRACE_Y, pz - 0.1), V(px + 0.1, TERRACE_Y + 2.95, pz + 0.1)), beamMat);
    }
    b.add(boxGeo(V(px - 0.12, TERRACE_Y + 2.85, -2.3), V(px + 0.12, TERRACE_Y + 3.08, 2.1)), beamMat);
  }
  for (let bz = -2.0; bz <= 1.8; bz += 0.68) {
    b.add(boxGeo(V(-3.7, TERRACE_Y + 3.04, bz - 0.06), V(3.7, TERRACE_Y + 3.2, bz + 0.06)), beamMat);
  }

  // Round Terrace Cafe Table (between Cal & Jack, z = -0.18 so it sits cleanly in front of seated knees)
  const tableX = 0;
  const tableZ = -0.18;
  const tableH = 0.74;
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, tableH - 0.05, 12), metalMat);
  pedestal.position.set(tableX, TERRACE_Y + (tableH - 0.05) * 0.5, tableZ);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  customGroup.add(pedestal);

  const tableFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.04, 16), metalMat);
  tableFoot.position.set(tableX, TERRACE_Y + 0.02, tableZ);
  tableFoot.receiveShadow = true;
  customGroup.add(tableFoot);

  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.045, 24), tableTopMat);
  tableTop.position.set(tableX, TERRACE_Y + tableH - 0.022, tableZ);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  customGroup.add(tableTop);

  // Two iced drinks on the table
  for (const [dx, dz] of [
    [-0.22, -0.16],
    [0.24, -0.12],
  ]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.13, 12), cupGlassMat);
    cup.position.set(dx, TERRACE_Y + tableH + 0.065, dz);
    cup.castShadow = true;
    customGroup.add(cup);

    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.029, 0.095, 12), icedTeaMat);
    liquid.position.set(dx, TERRACE_Y + tableH + 0.05, dz);
    customGroup.add(liquid);

    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.18, 6), strawMat);
    straw.position.set(dx + 0.012, TERRACE_Y + tableH + 0.11, dz);
    straw.rotation.z = -0.18;
    customGroup.add(straw);
  }

  // Patio Chairs for Cal (left) and Jack (right)
  const calChairFrontZ = buildPatioChair(customGroup, TERRACE_ACTORS.cal.x, TERRACE_Y, -0.45, 0.12, plankMat, cushionMat, metalMat);
  const jackChairFrontZ = buildPatioChair(customGroup, TERRACE_ACTORS.jack.x, TERRACE_Y, -0.45, -0.12, plankMat, cushionMat, metalMat);

  assertActorClearOfSeat({
    actorZ: TERRACE_ACTORS.cal.z,
    frontFaces: [{ z: calChairFrontZ, label: "Cal patio chair front" }],
  });
  assertActorClearOfSeat({
    actorZ: TERRACE_ACTORS.jack.z,
    frontFaces: [{ z: jackChairFrontZ, label: "Jack patio chair front" }],
  });

  // Lush Greenery Surround (Kenney .glb kit)
  prop(b, kit, "hedge", -2.6, 0, -2.85, 1.4, 0);
  prop(b, kit, "hedge", -0.8, 0, -2.9, 1.4, 0);
  prop(b, kit, "hedge", 0.9, 0, -2.9, 1.4, 0);
  prop(b, kit, "hedge", 2.7, 0, -2.85, 1.4, 0);

  prop(b, kit, "plant_bushLarge", -3.8, TERRACE_Y + 0.56, -1.2, 1.1, 0.3);
  prop(b, kit, "plant_bushDetailed", -3.6, TERRACE_Y + 0.56, 0.1, 1.0, 0.8);
  prop(b, kit, "flower_yellowA", -3.4, TERRACE_Y + 0.56, 0.85, 0.9, 0.2);

  prop(b, kit, "plant_bushLarge", 3.8, TERRACE_Y + 0.56, -1.2, 1.1, -0.4);
  prop(b, kit, "plant_bushDetailed", 3.6, TERRACE_Y + 0.56, 0.15, 1.0, 1.2);
  prop(b, kit, "flower_purpleA", 3.4, TERRACE_Y + 0.56, 0.9, 0.9, 0.5);

  prop(b, kit, "plant_bush", -1.9, TERRACE_Y, -1.9, 1.15, 0.4);
  prop(b, kit, "plant_bush", 1.95, TERRACE_Y, -1.9, 1.15, -0.5);
  prop(b, kit, "flower_redA", -2.35, TERRACE_Y, -1.6, 0.95, 0.2);
  prop(b, kit, "flower_yellowA", 2.35, TERRACE_Y, -1.6, 0.95, 0.7);
  prop(b, kit, "lantern", -2.7, TERRACE_Y + 0.88, -2.28, 1.4, 0);
  prop(b, kit, "lantern", 2.7, TERRACE_Y + 0.88, -2.28, 1.4, 0);

  // Background trees beyond the terrace parapet
  prop(b, kit, "tree_oak", -4.8, 0, -5.6, 6.2, 0.3);
  prop(b, kit, "tree_detailed", -0.6, 0, -6.8, 6.8, 1.1);
  prop(b, kit, "tree-high-round", 4.6, 0, -5.8, 6.0, -0.4);
  prop(b, kit, "grass_large", -1.6, 0, -3.5, 1.5, 0.2);
  prop(b, kit, "grass_large", 1.8, 0, -3.6, 1.5, 0.9);

  // =========================================================================
  // SET B: BOB'S LIVING ROOM CORNER (x = BOB_ROOM_X, z = 0)
  // =========================================================================
  const rx = BOB_ROOM_X;
  const wallMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e5d5bc" }));
  const sofaMat = twoTone(new THREE.MeshLambertMaterial({ color: "#3d6b7d" }));
  const sofaCushionMat = twoTone(new THREE.MeshLambertMaterial({ color: "#4d8196" }));
  const frameMat = twoTone(new THREE.MeshLambertMaterial({ color: "#3b2c22" }));
  const artMat = twoTone(new THREE.MeshLambertMaterial({ color: "#d9924c" }));
  const lampShadeMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f6ead4" }));

  // Floor & walls
  b.add(quad(V(rx - 5, BOB_ROOM_Y, 4), V(rx + 5, BOB_ROOM_Y, 4), V(rx + 5, BOB_ROOM_Y, -3.5), V(rx - 5, BOB_ROOM_Y, -3.5), 4, 4), plankMat);
  b.add(boxGeo(V(rx - 5, BOB_ROOM_Y, -2.1), V(rx + 5, BOB_ROOM_Y + 4.2, -1.85)), wallMat);
  b.add(boxGeo(V(rx - 5, BOB_ROOM_Y, -1.85), V(rx + 5, BOB_ROOM_Y + 0.14, -1.8)), plankMat);

  // Framed wall art behind Bob
  b.add(boxGeo(V(rx - 0.58, 1.48, -1.84), V(rx + 0.58, 2.24, -1.78)), frameMat);
  b.add(boxGeo(V(rx - 0.50, 1.56, -1.78), V(rx + 0.50, 2.16, -1.76)), artMat);

  // Bob's Sofa built to FURNITURE_PRESETS.sofa dimensions (front edge at z = -0.22, Bob at z = -0.10)
  const sofaPreset = FURNITURE_PRESETS.sofa;
  const sofaZ = -0.58;
  const sofaFrontZ = sofaZ + sofaPreset.seatDepth * 0.5; // -0.27
  b.add(
    boxGeo(
      V(rx - sofaPreset.seatWidth! * 0.5, BOB_ROOM_Y, sofaZ - sofaPreset.seatDepth * 0.5),
      V(rx + sofaPreset.seatWidth! * 0.5, BOB_ROOM_Y + sofaPreset.seatHeight - 0.04, sofaFrontZ)
    ),
    sofaMat
  );
  b.add(
    boxGeo(
      V(rx - sofaPreset.seatWidth! * 0.48, BOB_ROOM_Y + sofaPreset.seatHeight - 0.04, sofaZ - sofaPreset.seatDepth * 0.44),
      V(rx + sofaPreset.seatWidth! * 0.48, BOB_ROOM_Y + sofaPreset.seatHeight + 0.02, sofaFrontZ + 0.02)
    ),
    sofaCushionMat
  );
  // Sofa backrest & armrests
  b.add(
    boxGeo(
      V(rx - sofaPreset.seatWidth! * 0.5, BOB_ROOM_Y + sofaPreset.seatHeight - 0.05, sofaZ - sofaPreset.seatDepth * 0.5),
      V(rx + sofaPreset.seatWidth! * 0.5, BOB_ROOM_Y + sofaPreset.backrestHeight!, sofaZ - sofaPreset.seatDepth * 0.25)
    ),
    sofaMat
  );
  for (const side of [-1, 1]) {
    const ax0 = rx + side * (sofaPreset.seatWidth! * 0.5 - 0.08);
    b.add(
      boxGeo(
        V(ax0 - 0.08, BOB_ROOM_Y, sofaZ - sofaPreset.seatDepth * 0.5),
        V(ax0 + 0.08, BOB_ROOM_Y + sofaPreset.armrestHeight!, sofaFrontZ)
      ),
      sofaMat
    );
  }

  assertActorClearOfSeat({
    actorZ: BOB_ROOM_ACTOR.bob.z,
    frontFaces: [{ z: sofaFrontZ + 0.02, label: "Bob sofa cushion front" }],
  });

  // Side table + mug + table lamp next to sofa
  const stX = rx + 1.15;
  const stZ = -0.55;
  b.add(boxGeo(V(stX - 0.25, BOB_ROOM_Y, stZ - 0.25), V(stX + 0.25, BOB_ROOM_Y + 0.56, stZ + 0.25)), plankMat);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.24, 12), terracottaMat);
  lampBase.position.set(stX, BOB_ROOM_Y + 0.56 + 0.12, stZ);
  lampBase.castShadow = true;
  customGroup.add(lampBase);

  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.22, 16, 1, true), lampShadeMat);
  lampShade.position.set(stX, BOB_ROOM_Y + 0.56 + 0.34, stZ);
  customGroup.add(lampShade);

  b.build(root);
  root.add(customGroup);

  // Practical warm light inside Bob's table lamp
  const bobLamp = rig.addPracticalLight(root, {
    position: [stX, BOB_ROOM_Y + 0.56 + 0.32, stZ],
    color: "#ffbe73",
    intensity: 2.2,
    distance: 4.5,
    groundPool: { radius: 1.4, opacity: 0.4, y: BOB_ROOM_Y + 0.01 },
    bulbRadius: 0.045,
  });

  // Near-camera foreground foliage for Terrace bokeh depth
  const fgLeft = kitClone(kit, "plant_bushDetailed", 1.05);
  if (fgLeft) {
    fgLeft.position.set(-1.55, TERRACE_Y, 1.95);
    fgLeft.rotation.y = 0.55;
    root.add(fgLeft);
  }
  const fgRight = kitClone(kit, "plant_bush", 0.95);
  if (fgRight) {
    fgRight.position.set(1.62, TERRACE_Y, 2.05);
    fgRight.rotation.y = -0.65;
    root.add(fgRight);
  }

  // Stylized smartphone prop (held in Jack's hand, BACK facing +Z toward camera)
  const phoneGroup = new THREE.Group();
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.185, 0.014),
    twoTone(new THREE.MeshLambertMaterial({ color: "#1d222b" }))
  );
  phoneGroup.add(phoneBody);

  // Camera bump & lenses on +Z (back of phone facing camera)
  const camBump = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.044, 0.006),
    twoTone(new THREE.MeshLambertMaterial({ color: "#11141a" }))
  );
  camBump.position.set(-0.02, 0.058, 0.009);
  phoneGroup.add(camBump);

  const lensMat = twoTone(new THREE.MeshLambertMaterial({ color: "#080a0f" }));
  for (const ly of [0.068, 0.048]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.004, 10), lensMat);
    lens.rotation.x = Math.PI * 0.5;
    lens.position.set(-0.025, ly, 0.013);
    phoneGroup.add(lens);
  }
  const flashDot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0035, 0.0035, 0.003, 8),
    new THREE.MeshBasicMaterial({ color: "#fff7cc" })
  );
  flashDot.rotation.x = Math.PI * 0.5;
  flashDot.position.set(-0.011, 0.058, 0.013);
  flashDot.layers.set(NOINK);
  phoneGroup.add(flashDot);

  // Glowing screen on -Z (facing Jack/Cal, hidden from camera)
  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.082, 0.165),
    new THREE.MeshBasicMaterial({ color: "#4de0a8" })
  );
  phoneScreen.position.z = -0.008;
  phoneScreen.rotation.y = Math.PI;
  phoneScreen.layers.set(NOINK);
  phoneGroup.add(phoneScreen);
  phoneGroup.visible = false;
  root.add(phoneGroup);

  const dust = new DustMotes(root, {
    count: 28,
    center: [0, 1.5, -0.2],
    bounds: [5.6, 2.3, 3.2],
    color: "#fff3cc",
    size: 0.022,
  });

  return {
    root,
    rig,
    dust,
    bobLamp,
    setPhoneState: (visible: boolean, handPos?: V3, angleRad = 0) => {
      phoneGroup.visible = visible && Boolean(handPos);
      if (!visible || !handPos) return;
      // Lock cleanly onto Jack's hand in front of his 2D card (+0.035 Z) with back facing camera
      phoneGroup.position.set(handPos[0], handPos[1] + 0.03, handPos[2] + 0.035);
      phoneGroup.rotation.set(0.08, -0.22, Math.max(-0.35, Math.min(0.35, angleRad * 0.15)));
    },
    update: (t: number) => {
      dust.update(t);
    },
  };
}
