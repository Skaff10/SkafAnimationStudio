// Reusable procedural 3D hero props for the Sidewalk Café & Gravity Short.
// All opaque/matte materials are wrapped in twoTone() from bridge/shade.ts so they match the world lighting and InkPass.
import * as THREE from "three";
import { twoTone } from "../bridge/shade";
import { ctex } from "../bridge/paint";
import { Kit, Batch } from "../bridge/build";

const makeTwoTone = (color: string, shininess = 0) => {
  if (shininess > 0) {
    return twoTone(
      new THREE.MeshPhongMaterial({ color, specular: "#ffe8cc", shininess }),
      0.35
    );
  }
  return twoTone(new THREE.MeshLambertMaterial({ color }));
};

/** Hollow ceramic coffee mug with teal accent band, espresso fill, and curved handle. */
export const createCoffeeMug = (): THREE.Group => {
  const g = new THREE.Group();
  g.name = "prop-coffee-mug";

  const ceramic = makeTwoTone("#f8f4ec", 25);
  const teal = makeTwoTone("#2a7f8e", 20);
  const espresso = makeTwoTone("#3b1a0c", 60);

  // Outer cylinder
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.043, 0.105, 18), ceramic);
  body.position.y = 0.0525;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Teal accent stripe
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.0475, 0.022, 18), teal);
  band.position.y = 0.058;
  g.add(band);

  // Coffee surface disc near top
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.006, 16), espresso);
  liquid.position.y = 0.098;
  g.add(liquid);

  // Handle torus arc
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0075, 8, 16, Math.PI), ceramic);
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.045, 0.055, 0);
  handle.castShadow = true;
  g.add(handle);

  return g;
};

/** Glossy floating amber coffee spheres suspended above a mug. */
export const createFloatingCoffee = (): THREE.Group => {
  const g = new THREE.Group();
  g.name = "prop-floating-coffee";

  const coffeeMat = twoTone(
    new THREE.MeshPhongMaterial({
      color: "#5e2c12",
      specular: "#ffcf8c",
      shininess: 110,
      emissive: "#240d03",
      emissiveIntensity: 0.25,
    }),
    0.25
  );

  const specs: { pos: [number, number, number]; r: number; sy?: number }[] = [
    { pos: [0.0, 0.14, 0.0], r: 0.036, sy: 1.08 },
    { pos: [-0.042, 0.22, 0.022], r: 0.021 },
    { pos: [0.038, 0.27, -0.016], r: 0.017 },
    { pos: [-0.016, 0.34, -0.028], r: 0.013 },
    { pos: [0.052, 0.17, 0.03], r: 0.012 },
    { pos: [-0.056, 0.12, -0.02], r: 0.01 },
    { pos: [0.012, 0.41, 0.015], r: 0.009 },
  ];

  specs.forEach((s, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(s.r, 16, 12), coffeeMat);
    m.position.set(...s.pos);
    m.scale.set(1, s.sy ?? 1, 1);
    m.userData = { basePos: s.pos, phase: i * 1.15 };
    m.castShadow = true;
    g.add(m);
  });

  return g;
};

/** Deterministic gentle wobble for floating coffee spheres. */
export const updateFloatingCoffee = (g: THREE.Group, t: number) => {
  g.children.forEach((child, idx) => {
    const { basePos, phase } = child.userData as { basePos?: [number, number, number]; phase?: number };
    if (!basePos) return;
    const p = phase ?? idx;
    child.position.set(
      basePos[0] + Math.sin(t * 2.1 + p) * 0.008,
      basePos[1] + Math.sin(t * 1.7 + p * 1.3) * 0.014,
      basePos[2] + Math.cos(t * 1.9 + p) * 0.008
    );
    const squish = 1 + 0.08 * Math.sin(t * 3.5 + p);
    child.scale.set(1 / Math.sqrt(squish), squish, 1 / Math.sqrt(squish));
  });
};

/** Parisian bistro table: cream marble top with brass rim, dark iron pedestal & 3-foot base. */
export const createCafeTable = (): THREE.Group => {
  const g = new THREE.Group();
  g.name = "prop-cafe-table";

  const topMat = makeTwoTone("#f2eadc", 18);
  const brassMat = makeTwoTone("#cfa14a", 55);
  const ironMat = makeTwoTone("#2c303a", 25);

  // Table top
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.032, 24), topMat);
  top.position.y = 0.74;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // Brass rim
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.432, 0.432, 0.022, 24), brassMat);
  rim.position.y = 0.735;
  g.add(rim);

  // Pedestal column
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.044, 0.71, 12), ironMat);
  col.position.y = 0.37;
  col.castShadow = true;
  g.add(col);

  // 3-legged base
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.34), ironMat);
    leg.position.set(Math.sin(a) * 0.16, 0.025, Math.cos(a) * 0.16);
    leg.rotation.y = a;
    leg.castShadow = true;
    g.add(leg);
  }

  return g;
};

/** Stylized bistro chair: warm wood seat, dark iron legs & curved spindle backrest. */
export const createCafeChair = (): THREE.Group => {
  const g = new THREE.Group();
  g.name = "prop-cafe-chair";

  const woodMat = makeTwoTone("#b87a46", 12);
  const ironMat = makeTwoTone("#2c303a", 25);

  // Seat
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.032, 18), woodMat);
  seat.position.y = 0.45;
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);

  // 4 legs
  for (const [lx, lz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.012, 0.44, 8), ironMat);
    leg.position.set(lx, 0.22, lz);
    leg.castShadow = true;
    g.add(leg);
  }

  // Backrest uprights + top arch
  for (const sx of [-0.15, 0.15]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 8), ironMat);
    post.position.set(sx, 0.66, -0.16);
    post.castShadow = true;
    g.add(post);
  }
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.03), woodMat);
  topRail.position.set(0, 0.85, -0.16);
  topRail.castShadow = true;
  g.add(topRail);

  const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.025, 0.022), ironMat);
  midRail.position.set(0, 0.68, -0.16);
  g.add(midRail);

  return g;
};

/** Brushed silver serving tray with saucer, espresso cup, and golden croissant. */
export const createServingTray = (): THREE.Group => {
  const g = new THREE.Group();
  g.name = "prop-serving-tray";

  const metal = makeTwoTone("#cfd6df", 70);
  const ceramic = makeTwoTone("#faf6ee", 25);
  const pastry = makeTwoTone("#d88c3a", 8);
  const espresso = makeTwoTone("#3b1a0c", 60);

  // Tray base + rim
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.014, 24), metal);
  base.position.y = 0.007;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.008, 8, 24), metal);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.016;
  g.add(lip);

  // Saucer + mini espresso cup
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.045, 0.01, 16), ceramic);
  saucer.position.set(-0.06, 0.019, 0.02);
  g.add(saucer);

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.056, 14), ceramic);
  cup.position.set(-0.06, 0.05, 0.02);
  cup.castShadow = true;
  g.add(cup);

  const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.005, 12), espresso);
  coffee.position.set(-0.06, 0.076, 0.02);
  g.add(coffee);

  // Croissant (curved 3-segment pastry)
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.009, 16), ceramic);
  plate.position.set(0.07, 0.018, -0.03);
  g.add(plate);

  const crois = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.017, 8, 12, Math.PI * 1.15), pastry);
  crois.rotation.x = Math.PI / 2;
  crois.rotation.z = 0.4;
  crois.position.set(0.07, 0.038, -0.03);
  crois.castShadow = true;
  g.add(crois);

  return g;
};

/** Sidewalk A-frame chalkboard menu sign with hand-painted canvas texture. */
export const createChalkboardSign = (): THREE.Group => {
  const g = new THREE.Group();
  g.name = "prop-chalkboard-sign";

  const boardTex = ctex("cafeChalk", 256, 384, (ctx) => {
    ctx.fillStyle = "#262b30";
    ctx.fillRect(0, 0, 256, 384);
    ctx.strokeStyle = "#f2ead8";
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 228, 356);
    ctx.fillStyle = "#f5c55a";
    ctx.font = "bold 30px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SUNNY BEAN", 128, 66);
    ctx.fillStyle = "#f8f4ec";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("FRESH", 128, 120);
    ctx.fillText("COFFEE", 128, 150);
    // Cute chalk cup icon
    ctx.strokeStyle = "#8cd3ff";
    ctx.lineWidth = 5;
    ctx.strokeRect(94, 185, 68, 56);
    ctx.beginPath();
    ctx.arc(162, 212, 16, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = "#f5c55a";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText("$3.00", 128, 315);
  });

  const woodMat = makeTwoTone("#7a4d2c", 8);
  const faceMat = twoTone(new THREE.MeshLambertMaterial({ map: boardTex }));

  for (const [side, rot] of [[-1, 0.2], [1, -0.2]] as const) {
    const panel = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.96, 0.036), woodMat);
    frame.castShadow = true;
    frame.receiveShadow = true;
    panel.add(frame);

    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.78), faceMat);
    face.position.set(0, 0.04, side < 0 ? -0.019 : 0.019);
    if (side < 0) face.rotation.y = Math.PI;
    panel.add(face);

    panel.position.set(0, 0.48, side * 0.19);
    panel.rotation.x = rot;
    g.add(panel);
  }

  return g;
};

/** Stylized cartoon sedan with glazed windows, headlights & glowing brake lights. */
export const createStylizedCar = (bodyColor = "#3b6ea5"): THREE.Group => {
  const g = new THREE.Group();
  g.name = "prop-stylized-car";

  const paintMat = makeTwoTone(bodyColor, 45);
  const cabinMat = makeTwoTone("#dce6f2", 40);
  const glassMat = makeTwoTone("#576ca8", 90);
  const bumperMat = makeTwoTone("#d0d5dd", 65);
  const tireMat = makeTwoTone("#242730", 8);
  const hubMat = makeTwoTone("#e2e6ec", 60);
  const headMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.0, 1.4) });
  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.35, 0.25) });

  // Lower body
  const lower = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.62, 1.68), paintMat);
  lower.position.y = 0.56;
  lower.castShadow = true;
  lower.receiveShadow = true;
  g.add(lower);

  // Upper cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.54, 1.46), cabinMat);
  cabin.position.set(-0.15, 1.12, 0);
  cabin.castShadow = true;
  g.add(cabin);

  // Windows band
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.36, 1.49), glassMat);
  win.position.set(-0.15, 1.1, 0);
  g.add(win);

  const windshields = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.36, 1.32), glassMat);
  windshields.position.set(-0.15, 1.1, 0);
  g.add(windshields);

  // Bumpers
  for (const sx of [-1.88, 1.88]) {
    const bmp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 1.72), bumperMat);
    bmp.position.set(sx, 0.34, 0);
    g.add(bmp);
  }

  // Headlights (+x) & taillights (-x)
  for (const sz of [-0.58, 0.58]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12), headMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(1.85, 0.62, sz);
    g.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.24), tailMat);
    tl.position.set(-1.85, 0.64, sz);
    g.add(tl);
  }

  // 4 wheels
  for (const [wx, wz] of [[-1.12, -0.84], [1.12, -0.84], [-1.12, 0.84], [1.12, 0.84]]) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 18), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(wx, 0.32, wz);
    tire.castShadow = true;
    g.add(tire);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.24, 12), hubMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.32, wz);
    g.add(hub);
  }

  return g;
};

/** Wood planter box populated with Kenney CC0 shrubs/flowers. */
export const createPlanterBox = (kit: Kit, seed = 0): THREE.Group => {
  const g = new THREE.Group();
  g.name = "prop-planter-box";
  const b = new Batch();

  const woodMat = makeTwoTone("#966038", 6);
  const soilMat = makeTwoTone("#4a3525", 0);

  b.add(
    new THREE.BoxGeometry(1.1, 0.42, 0.44),
    woodMat,
    new THREE.Matrix4().makeTranslation(0, 0.21, 0)
  );
  b.add(
    new THREE.BoxGeometry(1.0, 0.06, 0.34),
    soilMat,
    new THREE.Matrix4().makeTranslation(0, 0.41, 0)
  );

  const bush = kit.plant_bush ?? kit.plant_bushDetailed;
  if (bush) {
    for (const ox of [-0.28, 0.28]) {
      const m = bush.clone();
      b.addObject(m, new THREE.Matrix4().compose(new THREE.Vector3(ox, 0.42, 0), new THREE.Quaternion(), new THREE.Vector3(0.45, 0.42, 0.45)));
    }
  }
  const flowerNames = ["flower_redA", "flower_yellowA", "flower_purpleA"];
  const fl = kit[flowerNames[seed % flowerNames.length]];
  if (fl) {
    for (const ox of [-0.1, 0.12]) {
      const m = fl.clone();
      b.addObject(m, new THREE.Matrix4().compose(new THREE.Vector3(ox, 0.43, 0.05), new THREE.Quaternion(), new THREE.Vector3(0.65, 0.65, 0.65)));
    }
  }

  b.build(g, true);
  return g;
};

export interface MerryGoRoundHandle {
  group: THREE.Group;
  disc: THREE.Group;
  mug: THREE.Group;
  arrow: THREE.Group;
}

/** 3D spinning playground merry-go-round + detachable mug + tangent inertia arrow for Shot 4. */
export const createMerryGoRound = (): MerryGoRoundHandle => {
  const group = new THREE.Group();
  group.name = "prop-merry-go-round";

  const redMat = makeTwoTone("#d44638", 35);
  const yellowMat = makeTwoTone("#f0b83a", 35);
  const chromeMat = makeTwoTone("#dce2ea", 85);
  const baseMat = makeTwoTone("#454b58", 20);

  // Center post & base
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.9, 14), baseMat);
  post.position.y = 0.45;
  post.castShadow = true;
  group.add(post);

  const disc = new THREE.Group();
  disc.position.y = 0.22;
  group.add(disc);

  // Segmented 8-slice colored platform
  const R = 1.45;
  for (let i = 0; i < 8; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(R, R, 0.1, 6, 1, false, (i * Math.PI) / 4, Math.PI / 4),
      i % 2 === 0 ? redMat : yellowMat
    );
    seg.castShadow = true;
    seg.receiveShadow = true;
    disc.add(seg);
  }

  // Rim ring
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.045, 8, 36), chromeMat);
  rim.rotation.x = Math.PI / 2;
  disc.add(rim);

  // 4 chrome handrail loops
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const rail = new THREE.Group();
    rail.rotation.y = a;

    const u1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.65, 8), chromeMat);
    u1.position.set(0.35, 0.36, 0);
    u1.castShadow = true;
    rail.add(u1);

    const u2 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.65, 8), chromeMat);
    u2.position.set(1.25, 0.36, 0);
    u2.castShadow = true;
    rail.add(u2);

    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.94, 8), chromeMat);
    top.rotation.z = Math.PI / 2;
    top.position.set(0.8, 0.68, 0);
    top.castShadow = true;
    rail.add(top);

    disc.add(rail);
  }

  // Detachable miniature mug (positioned in group space so it can fly straight off on a tangent)
  const mug = createCoffeeMug();
  mug.scale.set(1.35, 1.35, 1.35);
  group.add(mug);

  // Glowing tangent arrow showing straight-line inertia
  const arrow = new THREE.Group();
  const arrowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.65, 0.25) });
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 1.4), arrowMat);
  shaft.position.z = 0.7;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 4), arrowMat);
  head.rotation.x = Math.PI / 2;
  head.position.z = 1.5;
  arrow.add(shaft, head);
  arrow.visible = false;
  group.add(arrow);

  return { group, disc, mug, arrow };
};
