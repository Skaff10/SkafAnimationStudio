import * as THREE from "three";
import {
  Batch,
  V,
  boxGeo,
  quad,
  lam,
  prop,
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
  type V3,
} from "../../studio";
import { FURNITURE_PRESETS } from "../../../../../channels/bobsaysso/characters/bob-anim";
import { assertActorClearOfSeat } from "../../../../../channels/bobsaysso/environments/seatClearance";

export const TERRACE_Y = 0.08;

export const TERRACE_ACTORS = {
  cal: { x: -0.68, y: TERRACE_Y, z: -0.30 },
  jack: { x: 0.68, y: TERRACE_Y, z: -0.30 },
} as const;

export const BOB_ARRIVAL = {
  x: 1.32,
  y: TERRACE_Y,
  z: 0.30,
} as const;

export interface StopTheWeddingPt2EnvHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
  dust: DustMotes;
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

  const legR = 0.022;
  for (const lx of [-halfW + 0.03, halfW - 0.03]) {
    for (const lz of [backZ + 0.03, frontZ - 0.03]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(legR, legR * 0.85, seatHeight - seatThick * 0.5, 10),
        darkMat
      );
      leg.position.set(
        cx + lx * Math.cos(yaw) - (lz - cz) * Math.sin(yaw),
        floorY + (seatHeight - seatThick * 0.5) * 0.5,
        cz + lx * Math.sin(yaw) + (lz - cz) * Math.cos(yaw)
      );
      leg.castShadow = true;
      leg.receiveShadow = true;
      group.add(leg);
    }
  }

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

export function createStopTheWeddingPt2Env(kit: Kit): StopTheWeddingPt2EnvHandle {
  const root = new THREE.Group();
  root.name = "stop-the-wedding-pt2-env";

  const rig = new StudioLightingRig(root, {
    enableSky: true,
    enableClouds: true,
    shadowMapSize: 4096,
  });

  const b = new Batch();
  const customGroup = new THREE.Group();
  const cobbleMat = lam("stw2Cobble", () => ({ map: cobbleHD() }));
  const stoneMat = lam("stw2Stone", () => ({ map: stoneHD("stw2StoneTex") }));
  const grassMat = lam("stw2Grass", () => ({ map: grassHD() }));
  const plankMat = lam("stw2Plank", () => ({ map: planksHD() }));
  const beamMat = lam("stw2Beam", () => ({ map: beamHD() }));

  const cushionMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f3ead8" }));
  const tableTopMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e8dcc6" }));
  const metalMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2c333d" }));
  const cupGlassMat = twoTone(new THREE.MeshLambertMaterial({ color: "#bfe6f2" }));
  const icedTeaMat = twoTone(new THREE.MeshLambertMaterial({ color: "#d97b34" }));
  const strawMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e84a5f" }));

  // =========================================================================
  // SUNLIT GARDEN TERRACE
  // =========================================================================
  b.add(quad(V(-35, 0, 12), V(22, 0, 12), V(22, 0, -45), V(-35, 0, -45), 10, 10), grassMat);

  b.add(boxGeo(V(-4.8, -0.05, -2.4), V(4.8, TERRACE_Y, 3.2), 2), cobbleMat);

  b.add(boxGeo(V(-4.8, TERRACE_Y, -2.45), V(4.8, TERRACE_Y + 0.78, -2.15), 2), stoneMat);
  b.add(boxGeo(V(-4.9, TERRACE_Y + 0.76, -2.52), V(4.9, TERRACE_Y + 0.88, -2.08), 2), stoneMat);

  b.add(boxGeo(V(-4.5, TERRACE_Y, -2.0), V(-3.1, TERRACE_Y + 0.56, 1.4), 1), plankMat);
  b.add(boxGeo(V(3.1, TERRACE_Y, -2.0), V(4.5, TERRACE_Y + 0.56, 1.4), 1), plankMat);

  for (const px of [-3.4, 3.4]) {
    for (const pz of [-2.05, 1.8]) {
      b.add(boxGeo(V(px - 0.1, TERRACE_Y, pz - 0.1), V(px + 0.1, TERRACE_Y + 2.95, pz + 0.1)), beamMat);
    }
    b.add(boxGeo(V(px - 0.12, TERRACE_Y + 2.85, -2.3), V(px + 0.12, TERRACE_Y + 3.08, 2.1)), beamMat);
  }
  for (let bz = -2.0; bz <= 1.8; bz += 0.68) {
    b.add(boxGeo(V(-3.7, TERRACE_Y + 3.04, bz - 0.06), V(3.7, TERRACE_Y + 3.2, bz + 0.06)), beamMat);
  }

  // Round terrace table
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

  // Iced drinks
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

  // Patio chairs
  const calChairFrontZ = buildPatioChair(
    customGroup,
    TERRACE_ACTORS.cal.x,
    TERRACE_Y,
    -0.45,
    0.12,
    plankMat,
    cushionMat,
    metalMat
  );
  const jackChairFrontZ = buildPatioChair(
    customGroup,
    TERRACE_ACTORS.jack.x,
    TERRACE_Y,
    -0.45,
    -0.12,
    plankMat,
    cushionMat,
    metalMat
  );

  assertActorClearOfSeat({
    actorZ: TERRACE_ACTORS.cal.z,
    frontFaces: [{ z: calChairFrontZ, label: "Cal patio chair front" }],
  });
  assertActorClearOfSeat({
    actorZ: TERRACE_ACTORS.jack.z,
    frontFaces: [{ z: jackChairFrontZ, label: "Jack patio chair front" }],
  });

  // Greenery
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

  prop(b, kit, "tree_oak", -4.8, 0, -5.6, 6.2, 0.3);
  prop(b, kit, "tree_detailed", -0.6, 0, -6.8, 6.8, 1.1);
  prop(b, kit, "tree-high-round", 4.6, 0, -5.8, 6.0, -0.4);
  prop(b, kit, "grass_large", -1.6, 0, -3.5, 1.5, 0.2);
  prop(b, kit, "grass_large", 1.8, 0, -3.6, 1.5, 0.9);

  b.build(root);
  root.add(customGroup);

  // =========================================================================
  // BOB'S PROPS — ladder, bags, fish
  // =========================================================================
  const bagMatA = twoTone(new THREE.MeshLambertMaterial({ color: "#7a4a2c" }));
  const bagMatB = twoTone(new THREE.MeshLambertMaterial({ color: "#3b5a45" }));
  const bagMatC = twoTone(new THREE.MeshLambertMaterial({ color: "#4a3a55" }));
  const zipMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2a2a30" }));

  function duffel(mat: THREE.Material, x: number, z: number, yaw: number, scale = 1) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.13 * scale, 0.28 * scale, 4, 10), mat);
    body.rotation.z = Math.PI * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.26 * scale, 0.012, 0.02), zipMat);
    zip.position.set(0, 0.075 * scale, 0.055 * scale);
    g.add(zip);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06 * scale, 0.011, 6, 12, Math.PI), zipMat);
    handle.position.set(0, 0.15 * scale, 0);
    g.add(handle);
    g.position.set(x, TERRACE_Y + 0.13 * scale, z);
    g.rotation.y = yaw;
    customGroup.add(g);
  }

  duffel(bagMatA, BOB_ARRIVAL.x + 0.34, BOB_ARRIVAL.z + 0.34, 0.3, 1.05);
  duffel(bagMatB, BOB_ARRIVAL.x + 0.62, BOB_ARRIVAL.z + 0.10, -0.5, 0.95);
  duffel(bagMatC, BOB_ARRIVAL.x + 0.22, BOB_ARRIVAL.z + 0.62, 0.85, 0.9);

  // Ladder leaning against the left pergola post
  {
    const ladder = new THREE.Group();
    const railMat = twoTone(new THREE.MeshLambertMaterial({ color: "#b78445" }));
    const railH = 2.3;
    for (const sx of [-0.2, 0.2]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, railH, 0.055), railMat);
      rail.position.set(sx, railH * 0.5, 0);
      rail.castShadow = true;
      rail.receiveShadow = true;
      ladder.add(rail);
    }
    for (let i = 1; i <= 7; i++) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 8), railMat);
      rung.rotation.z = Math.PI * 0.5;
      rung.position.set(0, i * 0.28, 0);
      rung.castShadow = true;
      ladder.add(rung);
    }
    ladder.position.set(-3.05, TERRACE_Y, -1.55);
    ladder.rotation.set(-0.16, 0.35, 0.08);
    customGroup.add(ladder);
  }

  // Two fish in a clear bag on the table
  {
    const fishBag = new THREE.Group();
    const bagMat = new THREE.MeshPhysicalMaterial({
      color: "#e8f6ff",
      transparent: true,
      opacity: 0.28,
      roughness: 0.15,
      metalness: 0,
      transmission: 0.6,
      thickness: 0.02,
    });
    const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.16, 4, 12), bagMat);
    bag.scale.set(1, 0.85, 1);
    bag.castShadow = true;
    fishBag.add(bag);

    const fishMatA = twoTone(new THREE.MeshLambertMaterial({ color: "#b9c6cf" }));
    const fishMatB = twoTone(new THREE.MeshLambertMaterial({ color: "#9fb3c2" }));
    for (const [fx, fy, fz, yaw, mat] of [
      [-0.045, -0.03, 0.02, 0.5, fishMatA],
      [0.05, -0.05, -0.01, -0.6, fishMatB],
    ] as const) {
      const fish = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 8), mat);
      body.scale.set(1.9, 0.85, 0.7);
      body.castShadow = true;
      fish.add(body);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.07, 6), mat);
      tail.rotation.z = Math.PI * 0.5;
      tail.position.x = -0.11;
      fish.add(tail);
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.008, 8, 6),
        new THREE.MeshBasicMaterial({ color: "#141414" })
      );
      eye.position.set(0.07, 0.016, 0.038);
      fish.add(eye);
      fish.position.set(fx, fy, fz);
      fish.rotation.y = yaw;
      fishBag.add(fish);
    }

    fishBag.position.set(0.12, TERRACE_Y + tableH + 0.12, tableZ + 0.16);
    fishBag.rotation.y = -0.3;
    customGroup.add(fishBag);
  }

  // =========================================================================
  // PHONE (in Cal's hand, back facing camera)
  // =========================================================================
  const phoneGroup = new THREE.Group();
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.185, 0.014),
    twoTone(new THREE.MeshLambertMaterial({ color: "#1d222b" }))
  );
  phoneGroup.add(phoneBody);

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

  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.082, 0.165),
    new THREE.MeshBasicMaterial({ color: "#e9f6ff" })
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
    setPhoneState: (visible: boolean, handPos?: V3, angleRad = 0) => {
      phoneGroup.visible = visible && Boolean(handPos);
      if (!visible || !handPos) return;
      phoneGroup.position.set(handPos[0], handPos[1] + 0.03, handPos[2] + 0.035);
      phoneGroup.rotation.set(0.08, -0.22, Math.max(-0.35, Math.min(0.35, angleRad * 0.15)));
    },
    update: (t: number) => {
      dust.update(t);
    },
  };
}
