import * as THREE from "three";
import {
  Batch,
  V,
  boxGeo,
  quad,
  tri,
  lam,
  prop,
  kitClone,
  twoTone,
  ctex,
  cobbleHD,
  stoneHD,
  grassHD,
  facadeHD,
  roofHD,
  planksHD,
  brick,
  rep,
  StudioLightingRig,
  type Kit,
} from "../../studio";

const SIDEWALK_Y = 0.14;

const awningTex = () =>
  ctex("benchAwning", 512, 256, (g) => {
    const sw = 512 / 10;
    for (let i = 0; i < 10; i++) {
      g.fillStyle = i % 2 === 0 ? "#c44d3c" : "#f5ecda";
      g.fillRect(i * sw, 0, sw, 256);
    }
    g.fillStyle = "rgba(45, 20, 15, 0.16)";
    g.fillRect(0, 214, 512, 42);
  });

const bookshopSignTex = () =>
  ctex("benchBookshopSign", 1024, 192, (g) => {
    g.fillStyle = "#223b35";
    g.fillRect(0, 0, 1024, 192);
    g.strokeStyle = "#dfb35c";
    g.lineWidth = 10;
    g.strokeRect(12, 12, 1000, 168);
    g.fillStyle = "#f9f1de";
    g.font = "bold 84px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("BOB'S BOOKS", 512, 98);
  });

function addTownhouse(
  b: Batch,
  x: number,
  z: number,
  yaw: number,
  w: number,
  d: number,
  h: number,
  style: { wall: string; shutter: string; roof: string; timber?: boolean; brick?: boolean; key: string },
  y = 0
) {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  const hw = w / 2;
  const hd = d / 2;
  const rh = d * 0.42;
  const o = 0.35;

  const frontMat = lam(`bmF_${style.key}_${w}_${h}`, () => ({
    map: facadeHD(`bmF_${style.key}_${w}_${h}`, w, h, { ...style, door: true }),
  }));
  const sideMat = lam(`bmS_${style.key}_${h}`, () => ({
    map: facadeHD(`bmS_${style.key}_${h}`, 8, h, style),
  }));
  const gableMat = lam(`bmG_${style.wall}_${style.brick ? 1 : 0}`, () => ({
    color: style.brick ? "#c8643f" : style.wall,
  }));
  const roofMat = lam(`bmR_${style.roof}`, () => ({
    map: roofHD(style.roof, style.roof === "#7f8a9e"),
    side: THREE.DoubleSide,
  }));
  const trimMat = lam("bmTrim", () => ({ color: "#efe3c8" }));
  const plinthMat = lam("bmPlinth", () => ({ map: stoneHD("copeHD") }));

  // Main body + gables
  b.add(quad(V(-hw, 0, hd), V(hw, 0, hd), V(hw, h, hd), V(-hw, h, hd)), frontMat, m);
  b.add(quad(V(hw, 0, -hd), V(-hw, 0, -hd), V(-hw, h, -hd), V(hw, h, -hd)), sideMat, m);
  b.add(quad(V(-hw, 0, -hd), V(-hw, 0, hd), V(-hw, h, hd), V(-hw, h, -hd)), sideMat, m);
  b.add(quad(V(hw, 0, hd), V(hw, 0, -hd), V(hw, h, -hd), V(hw, h, hd)), sideMat, m);
  b.add(tri(V(-hw, h, -hd), V(-hw, h, hd), V(-hw, h + rh, 0)), gableMat, m);
  b.add(tri(V(hw, h, hd), V(hw, h, -hd), V(hw, h + rh, 0)), gableMat, m);

  // Pitched roof
  const ru = (w + 2 * o) / 4;
  const rv = Math.hypot(hd + o, rh) / 4;
  b.add(
    quad(V(-hw - o, h - 0.25, hd + o), V(hw + o, h - 0.25, hd + o), V(hw + o, h + rh, 0), V(-hw - o, h + rh, 0), ru, rv),
    roofMat,
    m
  );
  b.add(
    quad(V(hw + o, h - 0.25, -hd - o), V(-hw - o, h - 0.25, -hd - o), V(-hw - o, h + rh, 0), V(hw + o, h + rh, 0), ru, rv),
    roofMat,
    m
  );

  // 3D architectural relief: stone plinth, eaves cornice, window sills & lintel hoods, door step, chimney + pot
  b.add(boxGeo(V(-hw - 0.08, -0.05, -hd - 0.08), V(hw + 0.08, 0.45, hd + 0.08), 2), plinthMat, m);
  b.add(boxGeo(V(-hw - 0.14, h - 0.5, hd), V(hw + 0.14, h - 0.24, hd + 0.18)), trimMat, m);
  b.add(boxGeo(V(-hw - 0.14, h - 0.5, -hd - 0.18), V(hw + 0.14, h - 0.24, -hd)), trimMat, m);

  const floors = Math.max(1, Math.floor(h / 2.8));
  const nWin = Math.max(1, Math.floor(w / 2.2));
  for (let fl = 0; fl < floors; fl++) {
    for (let i = 0; i < nWin; i++) {
      const px = -hw + ((i + 0.5) / nWin) * w;
      const yb = fl * 2.8 + 0.9;
      if (fl === 0 && i === Math.floor(nWin / 2)) {
        b.add(boxGeo(V(px - 0.8, 0, hd), V(px + 0.8, 0.2, hd + 0.48)), plinthMat, m);
        b.add(boxGeo(V(px - 0.76, 2.28, hd), V(px + 0.76, 2.42, hd + 0.34)), trimMat, m);
        continue;
      }
      b.add(boxGeo(V(px - 0.58, yb - 0.18, hd), V(px + 0.58, yb - 0.06, hd + 0.15)), trimMat, m);
      b.add(boxGeo(V(px - 0.54, yb + 1.32, hd), V(px + 0.54, yb + 1.42, hd + 0.1)), trimMat, m);
    }
  }

  const chx = hw * 0.42;
  const cz = -hd * 0.32;
  const top = h + rh + 1.0;
  b.add(
    boxGeo(V(chx - 0.42, h + rh * 0.3, cz - 0.42), V(chx + 0.42, top, cz + 0.42), 2),
    lam("bmChim", () => ({ map: rep(brick(), 1, 1) })),
    m
  );
  b.add(boxGeo(V(chx - 0.52, top, cz - 0.52), V(chx + 0.52, top + 0.16, cz + 0.52)), lam("bmChimCap", () => ({ color: "#9a8778" })), m);
  b.add(
    new THREE.CylinderGeometry(0.13, 0.16, 0.42, 10).translate(0, 0.21, 0),
    lam("bmChimPot", () => ({ color: "#b8684a" })),
    m.clone().multiply(new THREE.Matrix4().makeTranslation(chx, top + 0.16, cz))
  );
}

export interface BenchmarkSquareHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
}

/**
 * Brand-new reference-grade benchmark environment: Sunlit Corner Bookshop & Cobblestone Market Square.
 * Uses Bridge Batch, paint.ts HD textures, 3D architectural relief, Kenney GLB/vegetation props, and StudioLightingRig.
 */
export function createBenchmarkSquare(kit: Kit): BenchmarkSquareHandle {
  const root = new THREE.Group();
  root.name = "benchmark-market-square";

  const rig = new StudioLightingRig(root, {
    enableSky: true,
    enableClouds: true,
    shadowMapSize: 4096,
  });

  const b = new Batch();
  const cobbleMat = lam("bmCobble", () => ({ map: cobbleHD() }));
  const stoneMat = lam("bmStone", () => ({ map: stoneHD("copeHD") }));
  const grassMat = lam("bmGrass", () => ({ map: grassHD() }));
  const plankMat = lam("bmPlank", () => ({ map: planksHD() }));
  const woodDarkMat = twoTone(new THREE.MeshLambertMaterial({ color: "#784e32" }));
  const ironMat = twoTone(new THREE.MeshPhongMaterial({ color: "#323742", specular: "#9aa4b2", shininess: 48 }), 0.2);
  const ceramicMat = twoTone(new THREE.MeshPhongMaterial({ color: "#f6f0e4", specular: "#ffffff", shininess: 65 }), 0.2);

  // 1. Ground planes: cobblestone plaza + raised stone terrace/sidewalk + park lawn edge
  b.add(quad(V(-60, 0, 14), V(60, 0, 14), V(60, 0, -90), V(-60, 0, -90), 15, 13), cobbleMat);
  b.add(boxGeo(V(-14, -0.1, -3.6), V(8, SIDEWALK_Y, 4.0), 2), stoneMat);
  b.add(boxGeo(V(-14, 0, -3.68), V(8, SIDEWALK_Y + 0.02, -3.52), 2), stoneMat);
  b.add(quad(V(8, 0.01, 14), V(45, 0.01, 14), V(45, 0.01, -90), V(8, 0.01, -90), 9, 26), grassMat);
  b.add(quad(V(-60, 0.01, -30), V(-12, 0.01, -30), V(-12, 0.01, -90), V(-60, 0.01, -90), 12, 15), grassMat);

  // 2. Hero Corner Bookshop ("BOB'S BOOKS") + flanking & receding street townhouses
  addTownhouse(b, -4.4, -7.8, 0, 8.6, 7.6, 8.4, {
    wall: "#ecdab2",
    shutter: "#2f5f6a",
    roof: "#c9775a",
    timber: true,
    key: "heroShop",
  });
  // Striped awning + wooden signboard on the hero bookshop
  const awningMat = lam("bmAwning", () => ({ map: awningTex(), side: THREE.DoubleSide }));
  const signMat = lam("bmBookSign", () => ({ map: bookshopSignTex() }));
  const awnM = new THREE.Matrix4().makeRotationX(0.32).setPosition(-4.4, 2.95, -3.25);
  b.add(boxGeo(V(-2.8, -0.06, -0.75), V(2.8, 0.06, 0.75)), awningMat, awnM);
  b.add(boxGeo(V(-7.1, 3.35, -3.98), V(-1.7, 3.92, -3.86)), signMat);

  // Neighboring townhouses on left & right of the receding square
  addTownhouse(b, -13.6, -8.2, 0.08, 7.6, 7.4, 7.4, {
    wall: "#d8a95f",
    shutter: "#2f6a43",
    roof: "#b8644f",
    key: "left1",
  });
  addTownhouse(b, -7.2, -16.8, Math.PI / 2, 8.4, 7.2, 9.2, {
    wall: "#c47a5c",
    shutter: "#3f6fb5",
    roof: "#7f8a9e",
    brick: true,
    key: "streetL1",
  });
  addTownhouse(b, -7.4, -27.2, Math.PI / 2, 8.0, 7.2, 8.2, {
    wall: "#e2c49a",
    shutter: "#8c3b4a",
    roof: "#c9775a",
    key: "streetL2",
  });
  addTownhouse(b, 6.2, -14.2, -Math.PI / 2, 8.6, 7.4, 8.6, {
    wall: "#efdcb8",
    shutter: "#2f5f6a",
    roof: "#d27a62",
    timber: true,
    key: "streetR1",
  });
  addTownhouse(b, 6.4, -25.4, -Math.PI / 2, 9.0, 7.6, 9.6, {
    wall: "#ddbd78",
    shutter: "#5a3b2a",
    roof: "#7f8a9e",
    key: "streetR2",
  });
  addTownhouse(b, -0.8, -39.0, 0, 11.0, 8.0, 9.8, {
    wall: "#e3d2b8",
    shutter: "#2f6a43",
    roof: "#b8644f",
    brick: true,
    key: "farEnd",
  });

  // Distant rolling hills behind the town
  const hillGeo = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const hillA = lam("bmHillA", () => ({ color: "#78b257" }));
  const hillB = lam("bmHillB", () => ({ color: "#6aa24e" }));
  b.add(hillGeo, hillA, new THREE.Matrix4().compose(V(-110, 0, -170), new THREE.Quaternion(), V(130, 38, 90)));
  b.add(hillGeo, hillB, new THREE.Matrix4().compose(V(95, 0, -190), new THREE.Quaternion(), V(150, 44, 100)));

  // 3. Outdoor cafe table, bench, and wooden deck planter on the sidewalk
  b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 18).translate(-1.95, SIDEWALK_Y + 0.76, -0.75), plankMat);
  b.add(new THREE.CylinderGeometry(0.045, 0.055, 0.75, 10).translate(-1.95, SIDEWALK_Y + 0.375, -0.75), ironMat);
  b.add(new THREE.CylinderGeometry(0.24, 0.26, 0.035, 14).translate(-1.95, SIDEWALK_Y + 0.018, -0.75), ironMat);
  b.add(new THREE.CylinderGeometry(0.055, 0.048, 0.11, 12).translate(-1.86, SIDEWALK_Y + 0.84, -0.68), ceramicMat);
  b.add(boxGeo(V(-2.7, SIDEWALK_Y, -1.65), V(-1.2, SIDEWALK_Y + 0.46, -1.25)), woodDarkMat);

  // 4. Kenney GLB & smooth cartoon vegetation props via Bridge prop()
  prop(b, kit, "stall-red", 2.9, 0, -8.5, 2.6, -0.35);
  prop(b, kit, "stall-green", 2.4, 0, -18.5, 2.6, -1.4);
  prop(b, kit, "stall-bench", 1.8, 0, -9.8, 0.85, -0.35);
  prop(b, kit, "cart", -3.4, 0, -13.2, 1.1, 0.65);
  prop(b, kit, "lantern", -0.2, SIDEWALK_Y, -3.3, 2.9, 0);
  prop(b, kit, "lantern", -3.1, 0, -11.4, 2.9, 0);
  prop(b, kit, "lantern", 2.1, 0, -15.6, 2.9, 0);
  prop(b, kit, "banner-red", -7.8, 0, -4.1, 3.2, 0);
  prop(b, kit, "tree_oak", 8.6, 0, -5.2, 7.8, 0.5);
  prop(b, kit, "tree_detailed", -3.8, 0, -21.5, 8.2, 1.2);
  prop(b, kit, "tree-high-round", 4.2, 0, -31.5, 9.0, 0.2);
  prop(b, kit, "tree_oak", -12.5, 0, -34.0, 8.6, 2.1);
  prop(b, kit, "hedge", 5.8, 0, -3.5, 1.15, 0);
  prop(b, kit, "plant_bushDetailed", 2.3, SIDEWALK_Y, -2.6, 1.05, 0.4);
  prop(b, kit, "plant_bushLarge", -6.2, SIDEWALK_Y, -3.4, 1.25, 1.1);
  prop(b, kit, "flower_redA", 1.6, SIDEWALK_Y, -2.9, 0.38, 0);
  prop(b, kit, "flower_yellowA", 2.0, SIDEWALK_Y, -3.1, 0.36, 0.8);
  prop(b, kit, "flower_purpleA", 2.6, SIDEWALK_Y, -2.8, 0.38, 1.5);

  b.build(root);

  // 5. Near-camera foreground framing bush (softly blurred by thin-lens DOF)
  const fgBush = kitClone(kit, "plant_bushDetailed", 1.15);
  if (fgBush) {
    fgBush.position.set(1.35, SIDEWALK_Y, 2.35);
    fgBush.rotation.y = 0.45;
    root.add(fgBush);
  }

  return { root, rig };
}
